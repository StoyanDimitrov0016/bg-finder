import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

/** The few journeys only a real browser can check, on the production build. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    // The game follows the browser's language; the tests read English.
    locale: "en-GB",
    trace: "retain-on-failure",
    // On a developer's computer, the Edge or Chrome that is already there.
    channel: process.env.CI ? "chromium" : (process.env.E2E_CHANNEL ?? "msedge"),
  },
  webServer: {
    command: `pnpm vite build && pnpm vite preview --port ${PORT} --strictPort`,
    port: PORT,
    env: { E2E: "1" },
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
