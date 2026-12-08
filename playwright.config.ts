import { defineConfig, devices } from "@playwright/test";

// Smoke + accessibility suite against the production build (vite preview).
// PW_CHROME may point at a locally installed Chromium when the pinned browser is absent.
const launchOptions = process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {};
const port = 4173;

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}/`,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
    launchOptions,
  },
  projects: [
    {
      name: "mobile-dark",
      use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, hasTouch: true, colorScheme: "dark" },
      metadata: { theme: "dark" },
    },
    {
      name: "mobile-light",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 375, height: 812 },
        hasTouch: true,
        colorScheme: "light",
      },
      metadata: { theme: "light" },
    },
    {
      name: "desktop-dark",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, colorScheme: "dark" },
      metadata: { theme: "dark" },
    },
    {
      name: "desktop-light",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, colorScheme: "light" },
      metadata: { theme: "light" },
    },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
