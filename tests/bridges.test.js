// Python bridges: each module's bridges[] NumPy snippet must match its JS expect() at 1e-6.
// torch field: non-empty string only, never executed.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { listModules, moduleFile } from "./lib/modules.js";
import { assertClose, runSnippet } from "./lib/reference.js";

for (const m of listModules({ includeRedirected: true })) {
  if (!m.built) {
    test(`${m.id}: bridges`, { skip: m.skip }, () => {});
    continue;
  }
  const mod = await import(pathToFileURL(moduleFile(m.id)).href);
  const bridges = mod.bridges ?? [];
  if (!bridges.length) {
    test(`${m.id}: bridges`, { skip: "module exports no bridges" }, () => {});
    continue;
  }
  for (const b of bridges) {
    test(`${m.id} / ${b.id}`, async () => {
      assert.ok(typeof b.torch === "string" && b.torch.trim().length > 0, `${m.id}/${b.id}: torch must be a non-empty string`);
      const py = await runSnippet(b.numpy);
      assertClose(b.expect(), py, 1e-6, `${m.id}/${b.id} (JS vs NumPy)`);
    });
  }
}
