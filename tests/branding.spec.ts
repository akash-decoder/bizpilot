import { expect, test } from "@playwright/test";

test("BizPilot uses the supplied mark in login, navigation, and the tab", async ({
  page,
  request,
}) => {
  test.skip(!!process.env.BIZPILOT_TEST_URL, "Demo-only branding smoke test");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  const mark = page.locator('.brand img[src="/bizpilot-logo.webp"]:visible');
  await expect(mark).toBeVisible();
  await expect
    .poll(() =>
      mark.evaluate((node) => (node as HTMLImageElement).naturalWidth),
    )
    .toBe(128);
  const tabIcon = await page
    .locator('head link[rel="icon"]')
    .first()
    .getAttribute("href");
  expect(tabIcon).toMatch(/^\/favicon\.ico(?:\?|$)/);
  const response = await request.get(tabIcon!);
  expect(response.ok()).toBeTruthy();
  expect((await response.body()).subarray(0, 4)).toEqual(
    Buffer.from([0, 0, 1, 0]),
  );

  await page.getByRole("button", { name: "Open local demo" }).click();
  await page.getByLabel("Business name").fill("Brand test");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Dashboard Overview" }),
  ).toBeVisible();
  await expect(mark).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(mark).toBeVisible();
});

