// vite-legacy-plugin.js: /legacy/* contract. Drives the middleware directly with fake req/res (no HTTP server).
import assert from "node:assert/strict";
import fs from "node:fs";
import { once } from "node:events";
import { Readable, Writable } from "node:stream";
import { mock, test } from "node:test";
import legacyPlugin from "../../vite-legacy-plugin.js";

const HOOKS = ["configureServer", "configurePreviewServer"];

// Minimal ServerResponse stand-in. A Writable, so stream.pipe(res) works unchanged.
class FakeRes extends Writable {
  constructor() {
    super();
    this.statusCode = 200;
    this.headers = {};
    this.headersSent = false;
    this.chunks = [];
  }
  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  }
  getHeader(name) {
    return this.headers[name.toLowerCase()];
  }
  removeHeader(name) {
    delete this.headers[name.toLowerCase()];
  }
  writeHead(code, headers = {}) {
    this.statusCode = code;
    for (const [k, v] of Object.entries(headers)) this.setHeader(k, v);
    this.headersSent = true;
    return this;
  }
  _write(chunk, _enc, cb) {
    this.headersSent = true;
    this.chunks.push(Buffer.from(chunk));
    cb();
  }
  get body() {
    return Buffer.concat(this.chunks).toString("utf8");
  }
}

function mountMiddleware(hook) {
  let captured;
  const server = { middlewares: { use: (fn) => (captured = fn) } };
  legacyPlugin()[hook](server);
  assert.equal(typeof captured, "function", `${hook} registers one middleware`);
  return captured;
}

// Resolves when the response finishes (or closes). Without a response, fails after 2s instead of hanging.
async function run(mw, url, { headersSent = false } = {}) {
  const req = { url, method: "GET", headers: {} };
  const res = new FakeRes();
  res.headersSent = headersSent;
  const calls = { next: 0 };
  const done = new Promise((resolve) => {
    res.once("finish", resolve);
    res.once("close", resolve);
  });
  mw(req, res, () => {
    calls.next += 1;
  });
  if (calls.next === 0) {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error(`no response for ${url}`)), 2000).unref());
    await Promise.race([done, timeout]);
  }
  return { res, calls };
}

const mw = mountMiddleware("configurePreviewServer");

for (const hook of HOOKS) {
  test(`${hook} mounts the middleware and serves a legacy file`, async () => {
    const { res, calls } = await run(mountMiddleware(hook), "/legacy/js/curriculum.js");
    assert.equal(res.statusCode, 200);
    assert.equal(calls.next, 0);
  });
}

test("/legacy redirects to /legacy/ with 301 and keeps the query", async () => {
  const bare = await run(mw, "/legacy");
  assert.equal(bare.res.statusCode, 301);
  assert.equal(bare.res.getHeader("Location"), "/legacy/");
  assert.equal(bare.calls.next, 0);

  const withQuery = await run(mw, "/legacy?v=2");
  assert.equal(withQuery.res.statusCode, 301);
  assert.equal(withQuery.res.getHeader("Location"), "/legacy/?v=2");
});

test("/legacy/ and /legacy/index.html serve the legacy page as text/html", async () => {
  for (const url of ["/legacy/", "/legacy/index.html"]) {
    const { res, calls } = await run(mw, url);
    assert.equal(res.statusCode, 200, url);
    assert.match(res.getHeader("Content-Type"), /^text\/html/, url);
    assert.match(res.body, /<html/i, url);
    assert.equal(calls.next, 0, url);
  }
});

test("/legacy/js/curriculum.js serves text/javascript", async () => {
  const { res, calls } = await run(mw, "/legacy/js/curriculum.js");
  assert.equal(res.statusCode, 200);
  assert.match(res.getHeader("Content-Type"), /^text\/javascript/);
  assert.ok(res.body.length > 0);
  assert.equal(calls.next, 0);
});

test("/legacy/css/base.css serves text/css", async () => {
  const { res, calls } = await run(mw, "/legacy/css/base.css");
  assert.equal(res.statusCode, 200);
  assert.match(res.getHeader("Content-Type"), /^text\/css/);
  assert.equal(calls.next, 0);
});

test("query string does not affect file lookup", async () => {
  const { res } = await run(mw, "/legacy/js/curriculum.js?v=1");
  assert.equal(res.statusCode, 200);
  assert.match(res.getHeader("Content-Type"), /^text\/javascript/);
});

// Each of these must 404 with an empty body, set no file Content-Type, and never fall through to next()
// (Vite's SPA fallback would answer 200 text/html).
const NOT_FOUND = [
  "/legacy/missing.js",
  "/legacy/..%2f..%2fpackage.json",
  "/legacy/../package.json",
  "/legacy/notes/x",
  "/legacy/%2e%2e/package.json",
  "/legacy/%252e%252e/package.json", // double-encoded: decodes once to a non-entry segment
  "/legacy/js/..%5c..%5cpackage.json",
  "/legacy//etc/passwd",
  "/legacy/index.html/../package.json",
  "/legacy/%00",
  "/legacy/%ZZ",
  "/legacy/.git/config",
  "/legacy/package.json",
  "/legacy/class_materials/x",
  "/legacy/vendor/../package.json",
];

for (const url of NOT_FOUND) {
  test(`404, empty body, no next(): ${url}`, async () => {
    const { res, calls } = await run(mw, url);
    assert.equal(res.statusCode, 404);
    assert.equal(res.body, "");
    assert.equal(res.getHeader("Content-Type"), undefined);
    assert.equal(calls.next, 0);
  });
}

test("paths outside /legacy call next() exactly once and leave the response untouched", async () => {
  for (const url of ["/", "/assets/x.js", "/legacyindex.html"]) {
    const { res, calls } = await run(mw, url);
    assert.equal(calls.next, 1, url);
    assert.equal(res.statusCode, 200, url);
    assert.equal(res.writableEnded, false, url);
    assert.deepEqual(res.headers, {}, url);
    assert.equal(res.body, "", url);
  }
});

// Read error after stat succeeded (file vanished in between). Stubs fs.createReadStream on the shared
// node:fs default object, which the plugin calls at request time, so the stub is in effect.
test("read error before headers: 404 with the file Content-Type removed", async () => {
  const failing = () => new Readable({ read() { this.destroy(new Error("ENOENT: vanished between stat and read")); } });
  const m = mock.method(fs, "createReadStream", failing);
  try {
    const { res, calls } = await run(mw, "/legacy/js/curriculum.js");
    assert.equal(res.statusCode, 404);
    assert.equal(res.getHeader("Content-Type"), undefined);
    assert.equal(res.body, "");
    assert.equal(calls.next, 0);
  } finally {
    m.mock.restore();
  }
});

test("read error after headers were sent: response is destroyed, status not rewritten", async () => {
  const failing = () => new Readable({ read() { this.destroy(new Error("EIO mid-stream")); } });
  const m = mock.method(fs, "createReadStream", failing);
  try {
    const { res } = await run(mw, "/legacy/js/curriculum.js", { headersSent: true });
    assert.equal(res.destroyed, true);
    assert.equal(res.statusCode, 200);
  } finally {
    m.mock.restore();
  }
});
