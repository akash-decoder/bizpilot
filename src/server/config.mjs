// Runs in Node before Next.js bundles any NEXT_PUBLIC_* values.
export function checkCloudConfig({
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
}) {
  if (!url && !key) return;
  if (!url || !key)
    throw new Error(
      "Set both public Supabase variables or leave both empty for demo mode.",
    );
  if (!URL.canParse(url)) throw new Error("Invalid Supabase project URL.");
  const endpoint = new URL(url);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
  if (
    (endpoint.protocol !== "https:" &&
      !(local && endpoint.protocol === "http:")) ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new Error(
      "Use a Supabase HTTPS project URL without credentials, query or fragment.",
    );
  }
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return;
  // Legacy public anon JWTs remain compatible. This is a format check only.
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      if (
        JSON.parse(Buffer.from(parts[1], "base64url").toString()).role ===
        "anon"
      )
        return;
    } catch {
      /* Return one error without printing input values. */
    }
  }
  throw new Error("Use a public Supabase publishable key or legacy anon key.");
}
