import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: process.env.APP_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
    extraHTTPHeaders: { Origin: process.env.APP_URL ?? "http://127.0.0.1:3000" }
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }]
});
