// serve-static.mjs: JS content type, 404 on missing, no traversal outside the repo root.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import { request } from "node:http";
import { after, before, test } from "node:test";
import { ROOT } from "../lib/modules.js";

let child;
let port;

const get = (p) =>
  new Promise((resolve, reject) => {
    // Raw request: fetch() would normalise /../ away before it reaches the server.
    const req = request({ host: "127.0.0.1", port, path: p }, (res) => {
      res.resume();
      res.on("end", () => resolve(res));
    });
    req.on("error", reject);
    req.end();
  });

before(async () => {
  port = await new Promise((resolve) => {
    const s = createServer().listen(0, () => {
      const { port: p } = s.address();
      s.close(() => resolve(p));
    });
  });
  child = spawn(process.execPath, ["scripts/serve-static.mjs", String(port)], { cwd: ROOT, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try {
      await get("/");
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw new Error("serve-static did not start");
});

after(() => child?.kill());

test("serves js with text/javascript", async () => {
  const res = await get("/js/curriculum.js");
  assert.equal(res.statusCode, 200);
  assert.match(res.headers["content-type"], /^text\/javascript/);
});

test("404 for a missing path", async () => {
  assert.equal((await get("/nope/missing.js")).statusCode, 404);
});

test("in-root path returns 200 (positive control)", async () => {
  assert.equal((await get("/package.json")).statusCode, 200);
});

// new URL() collapses literal and %2e dot segments, so these only prove normalisation, not the guard.
test("dot-segment paths are normalised in-root and 404", async () => {
  for (const p of ["/../../../../../../etc/hosts", "/%2e%2e/%2e%2e/%2e%2e/etc/hosts", "/js/../../../../../etc/hosts"]) {
    assert.equal((await get(p)).statusCode, 404, p);
  }
});

// %2f survives URL parsing and is decoded afterwards, so only the guard stops this. 12 hops always reach the fs root.
test("encoded-slash traversal outside the root is 403 (the guard)", async () => {
  assert.equal((await get(`/${"..%2f".repeat(12)}etc/hosts`)).statusCode, 403);
});

// It serves the repo root (.git, class_materials): only the loopback interface may reach it.
test("listens on loopback only: a non-loopback address of this machine refuses the connection", async (t) => {
  const lan = Object.values(networkInterfaces()).flat().find((a) => a && a.family === "IPv4" && !a.internal)?.address;
  if (!lan) return t.skip("no non-loopback IPv4 address on this machine");
  await assert.rejects(
    new Promise((resolve, reject) => {
      const req = request({ host: lan, port, path: "/package.json", timeout: 2000 }, resolve);
      req.on("error", reject);
      req.on("timeout", () => req.destroy(new Error("timeout")));
      req.end();
    }),
  );
});
