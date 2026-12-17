import assert from "node:assert/strict";
import test from "node:test";
import { metrics as dashboardMetrics } from "../src/features/dashboard-metrics.ts";

test("dashboard uses workspace month boundaries and excludes pending orders from sales", () => {
  const sample = {
    workspace_id: "example",
    product_id: "serum",
    product_name: "Serum",
    quantity: 1,
    label: "Returning",
  };
  const entries = [
    {
      ...sample,
      id: "1",
      kind: "sale",
      amount: 200,
      created_at: "2026-11-30T15:59:00Z",
    },
    {
      ...sample,
      id: "2",
      kind: "sale",
      amount: 400,
      created_at: "2026-11-30T16:00:00Z",
    },
    {
      ...sample,
      id: "3",
      kind: "sale",
      amount: 700,
      quantity: 2,
      label: "First",
      created_at: "2026-12-01T00:00:00Z",
    },
    {
      ...sample,
      id: "4",
      kind: "pending",
      amount: 800,
      created_at: "2026-12-01T00:00:00Z",
    },
    {
      ...sample,
      id: "5",
      kind: "expense",
      amount: 900,
      created_at: "2026-12-01T00:00:00Z",
    },
  ];
  const metrics = dashboardMetrics(
    entries,
    [],
    "Asia/Kuala_Lumpur",
    6,
    new Date("2026-11-30T18:00:00Z"),
  );
  assert.equal(metrics.revenue, 1100);
  assert.equal(metrics.series.at(-2).value, 200);
  assert.equal(metrics.orders, 2);
  assert.equal(metrics.outstanding, 1);
  assert.equal(metrics.expenses, 900);
  assert.equal(metrics.repeat, 1);
  assert.equal(metrics.first, 1);
  assert.deepEqual(metrics.series.slice(-2), [
    { label: "Nov", value: 200 },
    { label: "Dec", value: 1100 },
  ]);
  assert.deepEqual(
    metrics.top.map(({ name, count, amount }) => ({ name, count, amount })),
    [{ name: "Serum", count: 3, amount: 1100 }],
  );
});
