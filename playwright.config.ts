import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests against the production build.
 * PW_CHROMIUM_PATH lets sandboxed environments point at a preinstalled
 * Chromium when the Playwright CDN is unreachable.
 */
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    launchOptions: { executablePath },
  },
  projects: [
    // Pure domain tests: no browser, run once.
    { name: "domain", testDir: "tests/domain" },
    { name: "desktop", testDir: "tests/e2e", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", testDir: "tests/e2e", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "pnpm start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 60_000 },
});
