import { test, expect } from "@playwright/test";
test("invalid audit requests fail before contacting cloud services", async ({
  request,
}) => {
  test.skip(!!process.env.BIZPILOT_TEST_URL, "Local contract check");
  for (const [url, token, status] of [
    ["/api/audit", "Basic invalid", 401],
    ["/api/audit?id=invalid", "Bearer demo", 400],
    [
      "/api/audit?id=" + crypto.randomUUID() + "&id=" + crypto.randomUUID(),
      "Bearer demo",
      400,
    ],
    ["/api/audit?id=" + crypto.randomUUID(), "Bearer demo", 503],
  ] as const) {
    const response = await request.post(url, {
      headers: { Authorization: token },
    });
    expect(response.status()).toBe(status);
    expect(await response.json()).toEqual({ error: expect.any(String) });
  }
});
