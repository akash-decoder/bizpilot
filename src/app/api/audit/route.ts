import { validDomain } from "@/lib/domain";
import { createClient } from "@supabase/supabase-js";
import { scanHomepage } from "@/server/scan-homepage";
import { z } from "zod";
export const runtime = "nodejs";

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
export async function POST(req: Request) {
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return fail("Sign in first.", 401);
  const ids = new URL(req.url).searchParams.getAll("id");
  const id = z.uuid().safeParse(ids[0]);
  if (ids.length !== 1 || !id.success) return fail("Invalid workspace.", 400);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fail("Cloud access required.", 503);
  try {
    const db = createClient(url, key, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
      error: authError,
    } = await db.auth.getUser(token);
    if (authError && (!authError.status || authError.status >= 500))
      return fail("Unable to verify your session. Try again.", 503);
    if (!user) return fail("Sign in again.", 401);
    const { data: workspace, error: readError } = await db
      .from("workspaces")
      .select("domain")
      .eq("id", id.data)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (readError) return fail("Could not load workspace. Try again.", 503);
    if (!workspace) return fail("Workspace owner required.", 403);
    const host = workspace.domain;
    if (!validDomain(host))
      return fail("Save a valid domain in Settings.", 400);
    const result = await scanHomepage(host, id.data);
    if (result.status !== 200) return fail(result.error, result.status);
    const { checks } = result;
    const { error } = await db
      .from("audits")
      .insert({ workspace_id: id.data, domain: host, checks });
    if (error) return fail("Could not save audit.", 500);
    return Response.json({ checks });
  } catch {
    return fail("Audit service unavailable. Please try again.", 503);
  }
}
