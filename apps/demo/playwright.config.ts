import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "html",
  use: {
    baseURL: "http://127.0.0.1:4173/tradesmans-field-calculator/",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-390", use: { browserName: "chromium", viewport: { width: 390, height: 844 } } },
    { name: "mobile-360", use: { browserName: "chromium", viewport: { width: 360, height: 800 } } },
  ],
  webServer: {
    command: "npm run build && npm run preview --workspace @tfc/demo",
    cwd: "../..",
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
