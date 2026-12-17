import { test } from "node:test";
import assert from "node:assert/strict";
import { validDomain } from "../src/lib/domain.ts";
import { checkHomepage } from "../src/lib/health.ts";
test("validate DNS host labels before attempting verification", () => {
  assert.ok(validDomain("shop.example.com"));
  for (const name of [
    "-shop.example.org",
    "shop-.example.org",
    "localhost",
    "127.0.0.1",
    "a".repeat(64) + ".org",
    "example.com/path",
  ])
    assert.ok(!validDomain(name));
});
test("all six page checks and missing content", () => {
  const html =
    '<title>Shop</title><meta name="description" content="Shop"><meta name="viewport" content="width=device-width"><h1>Shop</h1><img alt="" src="shop.jpg">';
  assert.deepEqual(
    checkHomepage(html).map((x) => x.passed),
    [true, true, true, true, true, true],
  );
  assert.deepEqual(
    checkHomepage('<img src="x">').map((x) => x.passed),
    [true, false, false, false, false, false],
  );
});
