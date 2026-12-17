import { cloud } from "@/lib/supabase/client";

export async function runWebsiteAudit(workspaceId: string): Promise<void> {
  if (!cloud) throw new Error("Cloud access required.");
  const { data, error } = await cloud.auth.getSession();
  if (error || !data.session) throw new Error("Sign in again.");
  const params = new URLSearchParams({ id: workspaceId });
  const response = await fetch("/api/audit?" + params, {
    method: "POST",
    headers: { Authorization: "Bearer " + data.session.access_token },
  });
  if (response.ok) return;
  const payload: unknown = await response.json().catch(() => null);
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
