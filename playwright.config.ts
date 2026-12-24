import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";

const baseURL = "http://127.0.0.1:4191";
const localChrome = process.platform === "win32" &&
  [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]
    .some((root) => root && existsSync(join(root, "Google/Chrome/Application/chrome.exe")));

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: {
    baseURL,
    viewport: { width: 1440, height: 1040 },
    channel: process.env.PW_CHANNEL || (localChrome ? "chrome" : undefined),
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  globalSetup: "./tests/preview.ts",
});
