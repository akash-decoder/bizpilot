import { createClient } from "@supabase/supabase-js";
import { Resolver } from "node:dns/promises";
import { get } from "node:https";
import ipaddr from "ipaddr.js";
import { load } from "cheerio";
import { z } from "zod";
export const runtime = "nodejs";
function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
// Connect to the validated IPv4 address directly. Never follow redirects.
function homepage(host: string, ip: string) {
  return new Promise<string>((resolve, reject) => {
    const req = get(
      {
        hostname: ip,
        servername: host,
        headers: {
          Host: host,
          Accept: "text/html",
          "Accept-Encoding": "identity",
        },
        agent: false,
        signal: AbortSignal.timeout(7000),
      },
      (res) => {
        const chunks: Buffer[] = [];
        let bytes = 0;
        res.on("error", reject);
        if (
          res.statusCode !== 200 ||
          !res.headers["content-type"]?.includes("text/html")
        ) {
          res.destroy();
          reject(Error("Expected HTML"));
          return;
        }
        res.on("data", (b: Buffer) => {
          bytes += b.length;
          if (bytes > 2_000_000) res.destroy(Error("Page too large"));
          else chunks.push(b);
        });
        res.on("end", () => resolve(Buffer.concat(chunks).toString()));
      },
    );
    req.on("error", reject);
  });
}
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return fail("Sign in first.", 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fail("Cloud access required.", 503);
  const db = createClient(url, key, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false },
  });
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return fail("Sign in again.", 401);
  const id = z.uuid().safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return fail("Invalid workspace.", 400);
  const { data: w } = await db
    .from("workspaces")
    .select("domain")
    .eq("id", id.data)
    .eq("owner_id", user.id)
    .single();
  if (!w) return fail("Workspace owner required.", 403);
  const host = w.domain;
  if (!/^([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/.test(host))
    return fail("Save a valid domain in Settings.", 400);
  const dns = new Resolver({ timeout: 2000, tries: 2 });
  const txt = await dns.resolveTxt("_bizpilot." + host).catch(() => []);
  if (!txt.some((parts) => parts.join("") === "bizpilot=" + id.data))
    return fail(
      "DNS verification failed. Check the TXT record and allow time for DNS changes.",
      403,
    );
  try {
    const [ip] = await dns.resolve4(host);
    if (ipaddr.parse(ip).range() !== "unicast")
      return fail("Public IPv4 required.", 400);
    const $ = load(await homepage(host, ip));
    const checks = [
      {
        title: "HTTPS homepage",
        passed: true,
        detail: "A valid certificate and HTTP 200 response were received.",
      },
      {
        title: "Page title",
        passed: !!$("title").text().trim(),
        detail: "Include a descriptive title.",
      },
      {
        title: "Meta description",
        passed: !!$('meta[name="description"]').attr("content")?.trim(),
        detail: "Add a short page description.",
      },
      {
        title: "Mobile viewport",
        passed: !!$('meta[name="viewport"]')
          .attr("content")
          ?.includes("width=device-width"),
        detail: "Use width=device-width.",
      },
      {
        title: "Main heading",
        passed: !!$("h1").text().trim(),
        detail: "Add a descriptive H1.",
      },
      {
        title: "Image alternatives",
        passed: !$("img:not([alt])").length,
        detail: "Provide an alt attribute for every image.",
      },
    ];
    const { error } = await db
      .from("audits")
      .insert({ workspace_id: id.data, domain: host, checks });
    if (error) return fail("Could not save audit.", 500);
    return Response.json({ checks });
  } catch {
    return fail(
      "Could not read the HTTPS homepage. Use the final domain without redirects, a valid certificate and HTML under 2 MB.",
      422,
    );
  }
}
