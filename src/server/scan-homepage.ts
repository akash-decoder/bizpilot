import { Resolver } from "node:dns/promises";
import { get } from "node:https";
import ipaddr from "ipaddr.js";
import { checkHomepage } from "@/lib/health";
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
          res.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
            "text/html"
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
export async function scanHomepage(host: string, workspaceId: string) {
  const dns = new Resolver({ timeout: 2000, tries: 2 });
  const records = await dns.resolveTxt("_bizpilot." + host).catch(() => []);
  if (!records.some((parts) => parts.join("") === "bizpilot=" + workspaceId))
    return {
      status: 403,
      error:
        "DNS verification failed. Check the TXT record and allow time for DNS changes.",
    } as const;
  try {
    const [ip] = await dns.resolve4(host);
    if (!ip || ipaddr.parse(ip).range() !== "unicast")
      return { status: 400, error: "Public IPv4 required." } as const;
    return {
      status: 200,
      checks: checkHomepage(await homepage(host, ip)),
    } as const;
  } catch {
    return {
      status: 422,
      error:
        "Could not read the HTTPS homepage. Use the final domain without redirects, a valid certificate and HTML under 2 MB.",
    } as const;
  }
}
