// Playwright for the React app: chromium only, vite dev server on its own port, hash-router URLs (/#/u2-4-1).
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.APP_PW_PORT ?? 5188);
const BASE = `http://localhost:${PORT}`;
const WEBGL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

export default defineConfig({
  testDir: "tests/app-e2e",
  testIgnore: "**/_*.spec.js", // throwaway measure specs: skipped in the suite
  outputDir: `test-results/app-${PORT}`,
  workers: Number(process.env.APP_PW_WORKERS ?? 4), // 4 at most: the dev server and timing specs share one machine
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE, trace: "retain-on-failure" },
  // WebGL for the 3D figures: SwiftShader is the software GL. These flags let headless chromium use it on machines with no GPU
  // (the default may refuse it). Probed on the dev machine: WebGL2 is present with or without them, so they are a guard for CI.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], headless: true, launchOptions: { args: WEBGL_ARGS } } }],
  webServer: {
    command: `yarn vite --port ${PORT} --strictPort --bypass-lock`,
    url: BASE,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
  },
});
