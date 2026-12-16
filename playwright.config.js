// Playwright: chromium only. Serves static site on PW_PORT (default 8765). Own port + outputDir per run so parallel runs never share server or artifacts.
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PW_PORT ?? 8765);
const BASE = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: `test-results/${PORT}`,
  // Stock http.server listen backlog is 5: an import burst under CPU load gets ERR_CONNECTION_RESET. serve-static raises it to 128.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/serve-static.mjs ${PORT}`,
    url: BASE,
    reuseExistingServer: !process.env.PW_PORT,
  },
});
