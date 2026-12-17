import { expect, test } from "@playwright/test";

// Run with a disposable, confirmed account with no memberships.
// The test creates a workspace and product. Remove the account after testing.
test("Supabase inventory survives a new browser session", async ({
  browser,
}) => {
  const email = process.env.BIZPILOT_TEST_EMAIL;
  const password = process.env.BIZPILOT_TEST_PASSWORD;
  test.skip(!email || !password, "Needs a dedicated Supabase test user");
  test.setTimeout(90000);
  const sku = "VERIFY-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const login = async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill(email!);
    await page.getByLabel("Password", { exact: true }).fill(password!);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    return page;
  };
  const first = await login();
  await first
    .getByRole("heading", { name: "Create workspace" })
    .waitFor({ timeout: 15000 });
  await first.getByLabel("Business name").fill("Smoke test " + sku);
  await first.getByRole("button", { name: "Create workspace" }).click();
  await first.getByRole("heading", { name: "Dashboard Overview" }).waitFor();
  await first.getByRole("link", { name: "Products List" }).click();
  await first.getByRole("button", { name: "Add Product" }).click();
  await first.getByLabel("Product name").fill("Test serum");
  await first.locator("[name=sku]").fill(sku);
  await first.locator("[name=price]").fill("24.95");
  await first.locator("[name=stock]").fill("20");
  const inserted = first.waitForResponse(
    (r) =>
      r.url().includes("/rest/v1/products") && r.request().method() === "POST",
  );
  await first.getByRole("button", { name: "Save product" }).click();
  expect((await inserted).status()).toBe(201);
  await expect(
    first.getByText(sku, { exact: true }).filter({ visible: true }),
  ).toBeVisible({
    timeout: 12000,
  });
  await first.getByRole("button", { name: "Account", exact: true }).click();
  await first.getByRole("button", { name: "Sign out" }).click();
  await expect(first.getByLabel("Email", { exact: true })).toBeVisible();
  await first.context().close();
  const second = await login();
  await second.getByRole("link", { name: "Products List" }).click();
  await expect(
    second.getByText(sku, { exact: true }).filter({ visible: true }),
  ).toBeVisible({
    timeout: 12000,
  });
  await second.getByRole("button", { name: "Account", exact: true }).click();
  await second.getByRole("button", { name: "Sign out" }).click();
  await expect(second.getByLabel("Email", { exact: true })).toBeVisible();
  await second.context().close();
});
