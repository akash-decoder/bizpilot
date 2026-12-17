import { cloud } from "@/lib/supabase/client";

export async function runWebsiteAudit(workspaceId: string): Promise<void> {
  if (!cloud) throw new Error("Cloud access required.");
  const { data, error } = await cloud.auth.getSession();
  if (error || !data.session) throw new Error("Sign in again.");
  const params = new URLSearchParams({ id: workspaceId });
  const response = await fetch("/api/audit?" + params, {
    method: "POST",
    signal: AbortSignal.timeout(30000),
    headers: { Authorization: "Bearer " + data.session.access_token },
  }).catch(() => {
    throw Error(
      "The audit service did not respond. Check the audit history before retrying.",
    );
  });
  const payload: unknown = await response.json().catch(() => null);
  if (
    response.ok &&
    payload &&
    typeof payload === "object" &&
    "checks" in payload &&
    Array.isArray(payload.checks)
  )
    return;
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    payload.error.trim()
  ) {
    throw new Error(payload.error);
  }
  throw new Error("The audit could not be completed. Please try again.");
}
