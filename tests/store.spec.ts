import { test, expect } from "@playwright/test";
for (const width of [1440, 390]) {
  test("workspace to inventory and order " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const click = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .filter({ visible: true })
        .first()
        .click({ timeout: 4500 });
    const fill = (name: string, value: string) =>
      page.locator('[name="' + name + '"]').fill(value, { timeout: 4000 });
    const fit = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await page.goto("/");
    await click("Open local demo");
    await fill("name", "Luma Botanicals");
    await click("Create workspace");
    await page
      .getByRole("link", { name: "Add Product" })
      .click({ timeout: 5000 });
    await click("Add Product");
    await fill("name", "Neroli Barrier Serum");
    await fill("sku", "LB-104");
    await fill("price", "54");
    await fill("stock", "12");
    await click("Save product");
    await expect(
      page.getByText("LB-104", { exact: false }).filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Total Products", level: 2 }),
    ).toHaveCount(1);
    await page.reload();
    await expect(
      page.getByText("Neroli Barrier Serum").filter({ visible: true }),
    ).toBeVisible();
    await expect(page.locator("svg.app-icon path:not([d])")).toHaveCount(0);
    await fit();
    await page.waitForTimeout(350);
    await page.screenshot({ path: "test-results/products" + width + ".png" });
    await page.getByRole("link", { name: "Dashboard Overview" }).click();
    await click("Record order");
    await fill("label", "Customer 1");
    await fill("qty", "3");
    await click("Save");
    await expect(page.getByText("3 sold")).toBeVisible();
    await fit();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: "test-results/dashboard" + width + ".png",
      fullPage: true,
    });
    await page.getByRole("link", { name: "Competitor Analysis" }).click();
    await click("Add Competitor");
    await fill("rival", "Botanica");
    await fill("price", "50");
    await click("Save price");
    await expect(page.getByText(/Botanica sells/)).toBeVisible();
    await fit();
    await page.getByRole("link", { name: "Website Health" }).click();
    await expect(page.getByText("No audit yet")).toBeVisible();
    await fit();
    await page.getByRole("link", { name: "Products List" }).click();
    await click("Edit Neroli Barrier Serum");
    await expect(page.locator("[name=stock]")).toHaveValue("9");
    await fill("name", "Serum");
    await click("Save product");
    await page.getByRole("button", { name: /Import/ }).click();
    await page.locator("[name=csv]").setInputFiles({
      name: "sample.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("name,sku,price,cost,stock\nOil,T100,12,3,24"),
    });
    await click("Import products");
    await click("Delete Oil");
    await click("Confirm delete");
    await expect(page.getByRole("button", { name: "Delete Oil" })).toHaveCount(
      0,
    );
    await page.getByRole("link", { name: "Settings" }).click();
    await click("Create workspace");
    await page.locator("dialog [name=name]").fill("Second");
    await page.locator("dialog button[type=submit]").click();
    await expect(page.getByRole("heading", { name: "Second" })).toBeVisible();
    await page.getByRole("link", { name: "Products List" }).click();
    await expect(page.getByText(/Add your first product/)).toBeVisible();
  });
}
test("audit rejects anonymous requests", async ({ request }) => {
  expect((await request.post("/api/audit")).status()).toBe(401);
});
