// Playwright for the React app: chromium only, vite dev server on its own port, hash-router URLs (/#/u2-4-1).
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.APP_PW_PORT ?? 5188);
const BASE = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/app-e2e",
  outputDir: `test-results/app-${PORT}`,
  workers: Number(process.env.APP_PW_WORKERS ?? 4), // 4 at most: the dev server and timing specs share one machine
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], headless: true } }],
  webServer: {
    command: `yarn vite --port ${PORT} --strictPort --bypass-lock`,
    url: BASE,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
  },
});
