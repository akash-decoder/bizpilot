import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// Capture the recovery marker before the Auth client consumes the URL fragment.
let resetRequested =
  typeof window !== "undefined" &&
  new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
export function consumeRecoveryRequest() {
  const pending = resetRequested;
  resetRequested = false;
  return pending;
}
export const cloud = url && key ? createClient(url, key) : null;
