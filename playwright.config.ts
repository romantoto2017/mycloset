import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { ...devices["iPhone 13"], browserName: "chromium", baseURL: "http://localhost:3123" },
  webServer: { command: "npx serve out -l 3123 --no-clipboard", port: 3123, reuseExistingServer: true },
});
