"use client";
import { useEffect, useState } from "react";
import { authModes, submitAuth, type AuthMode } from "./api";
import { cloud } from "@/lib/supabase/client";
import { Button, errorText } from "@/components/UI";
import BrandMark from "@/components/BrandMark";
export default function AuthPanel({
  start,
  recovery,
  done,
}: {
  start: () => void;
  recovery: boolean;
  done: () => void;
}) {
  const [mode, set] = useState<AuthMode>("Sign in"),
    [message, msg] = useState(""),
    [busy, wait] = useState(false);
  const action = recovery ? "Set password" : mode;
  useEffect(() => {
    if (!cloud || recovery) return;
    const hash = new URLSearchParams(location.hash.slice(1));
    if (!hash.has("error")) return;
    // Never display arbitrary text from an email link or retain it in history.
    msg(
      hash.get("error_code") === "otp_expired"
        ? "This email link is invalid or expired. Request a new link and use the latest email."
        : "We could not verify this link. Please try again.",
    );
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
  }, [recovery]);
  return (
    <section className="skeuo-card panel w-full max-w-sm">
      <div className="flex items-center gap-3">
        <span className="brand">
          <BrandMark />
        </span>
        <h1>BizPilot</h1>
      </div>
      {!cloud ? (
        <>
          <h2>Workspace preview</h2>
          <p>
            Demo data stays in this browser. Use sample information only. Cloud
            sign-in is unavailable.
          </p>
          <Button primary onClick={start} icon="arrow_forward">
            Open local demo
          </Button>
        </>
      ) : (
        <>
          <h2>{action}</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!cloud) return;
              wait(true);
              msg("");
              try {
                msg(await submitAuth(action, new FormData(e.currentTarget)));
                if (recovery) done();
              } catch (e) {
                msg(errorText(e));
              } finally {
                wait(false);
              }
            }}
          >
            {!recovery && (
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </label>
            )}
            {action !== "Reset password" && (
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  autoComplete={
                    action === "Sign in" ? "current-password" : "new-password"
                  }
                />
              </label>
            )}
            <Button primary disabled={busy} type="submit">
              {action}
            </Button>
          </form>
          {!recovery && (
            <div className="line">
              {authModes
                .filter((m) => m !== mode)
                .map((m) => (
                  <button
                    key={m}
                    disabled={busy}
                    onClick={() => {
                      set(m);
                      msg("");
                    }}
                  >
                    {m}
                  </button>
                ))}
            </div>
          )}
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}
