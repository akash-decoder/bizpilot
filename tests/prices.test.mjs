import { test } from "node:test";
import assert from "node:assert/strict";
import { comparePrices } from "../src/features/prices.ts";

test("price drops and undercuts are distinct but only notify once per product and rival", () => {
  const result = comparePrices(
    [
      { id: "ab", price: 120 },
      { id: "a", price: 50 },
    ],
    [
      { id: "new", product_id: "ab", rival: "c", price: 90 },
      { id: "second", product_id: "a", rival: "bc", price: 0 },
      { id: "older", product_id: "ab", rival: "c", price: 100 },
      { id: "first", product_id: "ab", rival: "c", price: 80 },
    ],
  );
  assert.equal(result.priceFor("ab", "c"), 90);
  assert.equal(result.priceFor("a", "bc"), 0);
  assert.equal(result.priceFor("ab", "bc"), undefined);
  assert.deepEqual(
    result.deals.map((p) => p.id),
    ["new", "second"],
  );
  assert.equal(result.drops.length, 1);
  assert.equal(result.alerts.length, 2);
});
