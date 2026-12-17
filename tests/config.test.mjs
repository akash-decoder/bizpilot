import { test } from "node:test";
import assert from "node:assert/strict";
import { checkCloudConfig } from "../src/server/config.mjs";
test("allow demo, public cloud and local development configurations only", () => {
  const options = {
    NEXT_PUBLIC_SUPABASE_URL: "https://store.example.org",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  };
  checkCloudConfig({});
  checkCloudConfig(options);
  checkCloudConfig({
    ...options,
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
  });
  for (const url of [
    "",
    "invalid",
    "http://example.org",
    "https://user:pass@example.org",
    "https://example.org/?token=test",
  ])
    assert.throws(() =>
      checkCloudConfig({ ...options, NEXT_PUBLIC_SUPABASE_URL: url }),
    );
  const jwt = (role) =>
    "test." +
    Buffer.from(JSON.stringify({ role })).toString("base64url") +
    ".demo";
  checkCloudConfig({
    ...options,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("anon"),
  });
  for (const key of ["", "sb_secret_example", jwt("service_role")])
    assert.throws(() =>
      checkCloudConfig({
        ...options,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
      }),
    );
});
