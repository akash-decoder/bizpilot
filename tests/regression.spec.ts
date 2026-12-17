import { test, expect } from "@playwright/test";
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    sessionStorage.demo = "1";
    if (localStorage.getItem("bp:stores")) return;
    localStorage.setItem(
      "bp:stores",
      JSON.stringify([
        {
          id: "shop",
          name: "Test store",
          owner_id: "demo",
          currency: "MYR",
          country: "Malaysia",
          domain: "",
          timezone: "Asia/Kuala_Lumpur",
        },
      ]),
    );
    localStorage.setItem(
      "bp:shop",
      JSON.stringify({
        products: [
          {
            id: "one",
            name: "Oil",
            sku: "-A01",
            price: 2000,
            cost: 1000,
            category: "",
            image: "",
            stock: 10,
          },
        ],
        prices: [],
        entries: [],
        audits: [],
      }),
    );
  });
});
test("concurrent orders cannot oversell or be undone by a price edit", async ({
  context,
  page,
}) => {
  await page.goto("/products");
  await page.getByRole("button", { name: "Edit Oil" }).click();
  await page.locator("[name=price]").fill("22");
  const tabs = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all(
    tabs.map(async (t) => {
      await t.goto("/dashboard");
      await t.getByRole("button", { name: "Record order" }).click();
      await t.locator("[name=label]").fill("QA");
      await t.locator("[name=qty]").fill("7");
    }),
  );
  await Promise.all(
    tabs.map((t) =>
      t.getByRole("button", { name: "Save", exact: true }).click(),
    ),
  );
  await expect
    .poll(async () =>
      (
        await Promise.all(
          tabs.map((t) => t.getByText("Insufficient stock").count()),
        )
      ).reduce((a, b) => a + b),
    )
    .toBe(1);
  await page.getByRole("button", { name: "Save product" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("bp:shop")!),
  );
  expect(saved.products[0]).toMatchObject({ stock: 3, price: 2200 });
  expect(saved.entries).toHaveLength(1);
  expect(saved.entries[0].amount).toBe(14000);
});
test("settings clear saved state and reject invalid host labels", async ({
  page,
}) => {
  await page.goto("/settings");
  const domain = page.locator("[name=domain]");
  await domain.fill("shop.example.org");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved")).toBeVisible();
  await domain.fill("-bad.example.org");
  await expect(page.getByText("Settings saved")).toHaveCount(0);
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText(/valid domain/)).toBeVisible();
});
test("spreadsheet-safe SKU returns unchanged on import", async ({ page }) => {
  await page.goto("/products");
  const ready = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export/ }).click();
  const path = await (await ready).path();
  await page.getByRole("button", { name: /Import/ }).click();
  await page.locator("[name=csv]").setInputFiles(path);
  await page.getByRole("button", { name: "Import products" }).click();
  await expect(
    page.getByText("A product already uses that SKU."),
  ).toBeVisible();
});
