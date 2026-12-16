import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import legacyPlugin from "./vite-legacy-plugin.js";

// react-router's exports map lists only dist/development. Its dist/production differs by ENABLE_DEV_WARNINGS = false.
// Build only: dev server and vitest keep the development build for its warnings.
function routerProduction(command) {
  if (command !== "build") return [];
  const dir = path.dirname(fileURLToPath(import.meta.resolve("react-router/package.json")));
  const file = path.join(dir, "dist/production/index.mjs");
  if (!existsSync(file)) throw new Error(`react-router production build not found at ${file}; the bundle would ship the development build.`);
  return [{ find: /^react-router$/, replacement: file }];
}

// Writes which source modules ended up in which chunk (test-results/bundle-modules.json) for tests/scripts/bundle.test.js. Not part of dist/.
const REPO = path.dirname(fileURLToPath(import.meta.url));
function bundleModulesReport() {
  return {
    name: "bundle-modules-report",
    apply: "build",
    generateBundle(_, bundle) {
      const chunks = {};
      for (const [file, c] of Object.entries(bundle)) {
        if (c.type !== "chunk") continue;
        const modules = Object.entries(c.modules ?? {})
          .filter(([, m]) => m.renderedLength > 0)
          .map(([id]) => path.relative(REPO, id.split("?")[0]));
        // sizes: rendered bytes per module (pre-minify rendering is not available; this is the rendered length), for bundle audits.
        const sizes = Object.fromEntries(
          Object.entries(c.modules ?? {})
            .filter(([, m]) => m.renderedLength > 0)
            .map(([id, m]) => [path.relative(REPO, id.split("?")[0]), m.renderedLength]),
        );
        chunks[file] = { isEntry: c.isEntry, modules, sizes };
      }
      mkdirSync(path.join(REPO, "test-results"), { recursive: true });
      writeFileSync(path.join(REPO, "test-results/bundle-modules.json"), JSON.stringify({ chunks }, null, 1));
    },
  };
}

export default defineConfig(({ command }) => ({
  root: "app",
  base: "./",
  plugins: [react(), legacyPlugin(), bundleModulesReport()],
  resolve: { alias: routerProduction(command) },
  build: { outDir: "../dist", emptyOutDir: true },
  server: { fs: { allow: [".."] } },
}));
