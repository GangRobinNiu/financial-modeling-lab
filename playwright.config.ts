import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4191";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: {
    baseURL,
    viewport: { width: 1440, height: 1040 },
    channel: process.env.PW_CHANNEL || undefined,
  },
  globalSetup: "./tests/preview.ts",
});
