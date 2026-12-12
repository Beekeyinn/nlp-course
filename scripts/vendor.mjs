// postinstall: copy KaTeX dist assets into vendor/katex (committed; site is offline, no CDN).
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "katex", "dist");
const out = join(root, "vendor", "katex");

if (!existsSync(src)) {
  console.error("vendor: node_modules/katex/dist missing; run `yarn install` first");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// katex.mjs = ESM entry used by js/ui/katex.js; min.js kept for non-module use.
for (const f of ["katex.mjs", "katex.min.js", "katex.min.css"]) {
  cpSync(join(src, f), join(out, f));
}
cpSync(join(src, "fonts"), join(out, "fonts"), { recursive: true });
console.log("vendor: katex ->", out);
