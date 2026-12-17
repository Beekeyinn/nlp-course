// Slide, lecture, class-material and sample-paper wording must not reach rendered text. Walks every subject and topic check text object.
// Non-rendered author metadata (source fields) is skipped.
import assert from "node:assert/strict";
import { test } from "node:test";
import { refHits } from "../lib/patterns.js";

const SKIP_KEYS = new Set(["source", "sources", "src", "id"]);

function collect(node, path, out) {
  if (typeof node === "string") out.push([path, node]);
  else if (Array.isArray(node)) node.forEach((x, i) => collect(x, `${path}[${i}]`, out));
  else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) if (!SKIP_KEYS.has(k)) collect(v, `${path}.${k}`, out);
  }
}

for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
  test(`no slide or sample-paper wording in unit ${n} text`, async () => {
    const { subjects, checks = [] } = await import(`../../js/units/u${n}/text/index.js`);
    const bad = [];
    for (const [i, s] of [...subjects, ...checks].entries()) {
      const strings = [];
      collect(s, s.id ?? `check${i}`, strings);
      for (const [path, text] of strings) {
        const hits = refHits(text);
        if (hits.length) bad.push(`${path}: ${hits.join(", ")}`);
      }
    }
    assert.deepEqual(bad, []);
  });
}
