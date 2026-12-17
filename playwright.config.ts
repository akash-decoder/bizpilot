import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: process.env.BIZPILOT_TEST_URL || "http://127.0.0.1:3100",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: process.env.BIZPILOT_TEST_URL
    ? undefined
    : {
        command: "npm start -- -H 127.0.0.1 -p 3100",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: true,
      },
});
