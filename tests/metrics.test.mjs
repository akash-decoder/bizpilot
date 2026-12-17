import { test } from "node:test";
import assert from "node:assert/strict";
import { metrics } from "../src/features/dashboard-metrics.ts";
const now = new Date("2026-01-01T00:00:00Z");
const sale = {
  kind: "sale",
  amount: 100,
  label: "A",
  quantity: 1,
  created_at: "2025-12-31T16:00:00Z",
  product_id: null,
  product_name: "Tea",
  original_product_id: "old",
  product_sku: "T",
};
const report = (rows) => metrics(rows, [], "Asia/Kuala_Lumpur", 6, now);
test("month boundary, deleted products, reused names, pending orders and expenses", () => {
  const r = report([
    sale,
    { ...sale, product_id: "new", amount: 200 },
    { ...sale, created_at: "2025-12-31T15:59:59Z" },
    { ...sale, kind: "pending" },
    { ...sale, kind: "expense" },
  ]);
  assert.deepEqual(
    r.series.slice(-2).map((m) => m.value),
    [100, 300],
  );
  assert.deepEqual(
    [r.orders, r.revenue, r.outstanding, r.expenses, r.first, r.repeat],
    [2, 300, 1, 100, 0, 1],
  );
  assert.equal(r.top.length, 2);
  assert.equal(r.top[0].sku, "T");
});
test("10,000 sales with distinct customers and 500 products", () => {
  const r = report(
    Array.from({ length: 10000 }, (_, i) => ({
      ...sale,
      label: String(i),
      product_id: String(i % 500),
    })),
  );
  assert.deepEqual(
    [r.revenue, r.first, r.repeat, r.top.length, r.top[0].count],
    [1000000, 10000, 0, 5, 20],
  );
});
