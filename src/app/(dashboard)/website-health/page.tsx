"use client";
import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/App";
import { Button, Alert, errorText, Icon } from "@/components/UI";
import { cloud } from "@/lib/store";
export default function Health() {
  const {
    w,
    user,
    data: { audits },
    refresh,
  } = useStore();
  const [busy, B] = useState(false),
    [err, E] = useState(""),
    [id, I] = useState("");
  const report =
    audits.find((a) => a.id === id) ||
    audits.find((a) => a.domain === w.domain);
  const checks = report?.checks || [],
    passed = checks.filter((c) => c.passed).length;
  async function audit() {
    if (!cloud) return;
    B(true);
    E("");
    try {
      const { data } = await cloud.auth.getSession();
      const res = await fetch("/api/audit?id=" + w.id, {
        method: "POST",
        headers: { Authorization: "Bearer " + data.session?.access_token },
      });
      if (!res.ok) throw Error((await res.json()).error);
      await refresh();
      I("");
    } catch (e) {
      E(errorText(e));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <div className="line">
        <Link
          prefetch={false}
          href="/settings"
          className="btn skeuo-btn max-w-[55%]"
        >
          <Icon name="link" />
          <span className="truncate">{w.domain || "Set domain"}</span>
        </Link>
        <Button
          icon="sync"
          primary
          disabled={busy || !cloud || !w.domain || user !== w.owner_id}
          onClick={audit}
        >
          {busy ? "Checking…" : "Run Audit"}
        </Button>
      </div>
      <Alert message={err} />
      <div className="grid md:grid-cols-2 gap-5">
        <article className="panel skeuo-card">
          <h2>Website Health</h2>
          <div className="skeuo-chart-well rounded-md p-6 text-center">
            <p className="font-headline text-display-md">
              {checks.length ? Math.round((100 * passed) / checks.length) : "—"}{" "}
              / 100
            </p>
            {report ? (
              <>
                {report.domain} · {passed} passed · {checks.length - passed}{" "}
                issues
                <small className="block">
                  {new Date(report.created_at).toLocaleString()}
                </small>
              </>
            ) : (
              "No audit yet"
            )}
          </div>
          <small>Score is the percentage of homepage checks that passed.</small>
        </article>
        <article className="panel skeuo-card">
          <h2>Verify domain</h2>
          {!cloud ? (
            <p>
              Live checks require a signed-in cloud workspace. Demo mode makes
              no external requests.
            </p>
          ) : user !== w.owner_id ? (
            "Only the owner can run audits."
          ) : !w.domain ? (
            "Add your final HTTPS domain in Settings."
          ) : (
            <>
              <p>
                Add a DNS TXT record for{" "}
                <strong className="break-all">_bizpilot.{w.domain}</strong> with
                this value.
              </p>
              <code className="break-all select-all">bizpilot={w.id}</code>
            </>
          )}
          <p>
            Checks cover HTTPS, page title, description, mobile viewport, main
            heading and image alt attributes.
          </p>
        </article>
      </div>
      <section className="panel skeuo-card">
        <h2>Audit Findings</h2>
        {!checks.length && "Run a verified audit to see findings."}
        {checks.map((c) => (
          <div key={c.title} className="line">
            <span>
              {c.title} {!c.passed && <small>{c.detail}</small>}
            </span>
            <Icon name={c.passed ? "check_circle" : "warning"} />
          </div>
        ))}
      </section>
      <section className="panel skeuo-card">
        <h2>Audit History</h2>
        {!audits.length && "No saved reports."}
        {audits.map((a) => (
          <button key={a.id} className="text-left" onClick={() => I(a.id)}>
            {a.domain} · {new Date(a.created_at).toLocaleString()}
          </button>
        ))}
      </section>
    </>
  );
}
