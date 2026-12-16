import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Old static site rides along at /legacy/. Build: copy into dist/legacy. Dev/preview: serve from repo root.
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ENTRIES = ["index.html", "css", "js", "vendor"]; // only these; never .git, node_modules, notes
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".map": "application/json",
};

function notFound(res) {
  res.statusCode = 404;
  res.end();
}

// Owns every /legacy URL: serve, redirect, or 404. Never next(): Vite's SPA fallback would answer 200 text/html.
function middleware(req, res, next) {
  // Raw path, not URL-normalised: "/legacy/../x" must reach the guard, not become "/x".
  const [pathname, ...q] = req.url.split("?");
  const url = { pathname, search: q.length ? "?" + q.join("?") : "" };
  if (url.pathname !== "/legacy" && !url.pathname.startsWith("/legacy/")) return next();
  if (url.pathname === "/legacy") {
    // Trailing slash needed: legacy index.html uses relative css/ and js/ URLs.
    res.statusCode = 301;
    res.setHeader("Location", "/legacy/" + url.search);
    return res.end();
  }
  try {
    const rel = decodeURIComponent(url.pathname.slice("/legacy/".length)) || "index.html";
    const file = path.resolve(ROOT, rel);
    // Traversal guard: must stay under repo root and start with a whitelisted entry.
    if (!file.startsWith(ROOT + path.sep) || !ENTRIES.includes(path.relative(ROOT, file).split(path.sep)[0])) return notFound(res);
    if (!fs.statSync(file).isFile()) return notFound(res);
    res.setHeader("Content-Type", MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream");
    const stream = fs.createReadStream(file);
    stream.on("error", () => {
      // File vanished after stat. Headers may already be sent: then just cut the response.
      if (res.headersSent) return res.destroy();
      res.removeHeader("Content-Type");
      res.statusCode = 404;
      res.end();
    });
    stream.pipe(res);
  } catch {
    notFound(res); // missing file, bad escape, NUL byte
  }
}

export default function legacyPlugin() {
  let outDir;
  return {
    name: "nlp-legacy-site",
    configResolved(cfg) {
      outDir = path.resolve(cfg.root, cfg.build.outDir);
    },
    closeBundle() {
      if (this.meta?.watchMode) return;
      for (const e of ENTRIES) fs.cpSync(path.join(ROOT, e), path.join(outDir, "legacy", e), { recursive: true });
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
