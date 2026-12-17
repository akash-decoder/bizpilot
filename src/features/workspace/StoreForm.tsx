"use client";
import { useState } from "react";
import { workspace } from "@/lib/store";
import type { Workspace } from "@/types";
import { Alert, Button, errorText } from "@/components/UI";
export default function StoreForm({
  w,
  finish,
}: {
  w?: Workspace;
  finish: (id: string) => Promise<void>;
}) {
  const [err, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
          string,
          string
        >;
        f.name = f.name.trim();
        f.domain = f.domain
          .toLowerCase()
          .trim()
          .replace(/^https?:\/\//, "")
          .replace(/\/$/, "");
        if (
          !f.name ||
          (f.domain && !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(f.domain))
        )
          return set("Enter a name and a valid domain, such as store.com.");
        set("");
        wait(true);
        try {
          const result = await workspace(f, w?.id);
          await finish(result.id);
        } catch (e) {
          set(errorText(e));
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Business name
        <input name="name" required maxLength={100} defaultValue={w?.name} />
      </label>
      <label>
        Website domain
        <input name="domain" defaultValue={w?.domain} placeholder="store.com" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Country
          <input name="country" defaultValue={w?.country} maxLength={80} />
        </label>
        <label>
          Currency
          <select
            disabled={!!w}
            name="currency"
            defaultValue={w?.currency || "MYR"}
          >
            {"MYR USD BDT EUR GBP SGD INR AUD CAD".split(" ").map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Time zone
        <select
          name="timezone"
          defaultValue={
            w?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        >
          {Array.from(
            new Set([
              "UTC",
              Intl.DateTimeFormat().resolvedOptions().timeZone,
              ...Intl.supportedValuesOf("timeZone"),
            ]),
          ).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <Alert message={err} />
      <Button type="submit" disabled={busy} primary>
        {w ? "Save settings" : "Create workspace"}
      </Button>
    </form>
  );
}
