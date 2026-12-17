import { expect, test } from "@playwright/test";

test("a newly created demo workspace starts empty without a page reload", async ({
  page,
}) => {
  test.skip(!!process.env.BIZPILOT_TEST_URL, "Demo-only isolation regression");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Open local demo" }).click();
  await page.getByLabel("Business name").fill("First store");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await page.getByRole("link", { name: "Products List" }).click();
  await page.getByRole("button", { name: "Add Product", exact: true }).click();
  const editor = page.getByRole("dialog");
  await editor.locator('[name="name"]').fill("First store only");
  await editor.locator('[name="sku"]').fill("FIRST-01");
  await editor.locator('[name="price"]').fill("24");
  await editor.locator('[name="stock"]').fill("10");
  await editor.getByRole("button", { name: "Save product" }).click();
  await expect(
    page.getByText("FIRST-01").filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Create workspace" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Business name").fill("Second store");
  await form.getByRole("button", { name: "Create workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Second store" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Products List" }).click();
  await expect(page.getByText(/Add your first product/)).toBeVisible();
  await expect(
    page.getByText("FIRST-01").filter({ visible: true }),
  ).toHaveCount(0);
});

