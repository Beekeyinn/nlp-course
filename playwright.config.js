// Playwright: chromium only. Serves static site on PW_PORT (default 8765). Own port + outputDir per run so parallel runs never share server or artifacts.
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PW_PORT ?? 8765);
const BASE = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: `test-results/${PORT}`,
  // python http.server listen backlog is 5: one page's import burst under CPU load gets ERR_CONNECTION_RESET, mount fails. Server below raises it to 128.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `uv run python -c "import socketserver,sys,runpy; socketserver.TCPServer.request_queue_size=128; sys.argv=['http.server','${PORT}']; runpy.run_module('http.server', run_name='__main__')"`,
    url: BASE,
    reuseExistingServer: !process.env.PW_PORT,
  },
});
