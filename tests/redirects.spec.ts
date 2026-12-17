import { test, expect } from "@playwright/test";
test.describe("Production email links", () => {
  const site = process.env.BIZPILOT_TEST_URL;
  const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
  test.skip(
    !site || !api,
    "Requires a live BizPilot deployment and Supabase project.",
  );
  for (const type of ["signup", "recovery"]) {
    test(type + " returns to the live app", async ({ request, page }) => {
      const destination = new URL("/login", site);
      // A synthetic invalid link tests the redirect without sending email.
      const verify = new URL("/auth/v1/verify", api);
      verify.searchParams.set("type", type);
      verify.searchParams.set("token", "invalid-bizpilot-test");
      verify.searchParams.set("redirect_to", destination.href);
      const response = await request.get(verify.href, { maxRedirects: 0 });
      expect([302, 303]).toContain(response.status());
      const redirect = new URL(response.headers().location);
      expect(redirect.origin).toBe(destination.origin);
      expect(redirect.pathname).toBe(destination.pathname);
      await page.goto(redirect.href);
      await expect(page.getByRole("status")).toContainText(
        "invalid or expired",
      );
      await expect(page).toHaveURL(destination.href);
    });
  }
});
