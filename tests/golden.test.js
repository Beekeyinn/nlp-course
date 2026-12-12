// Golden values from notes/site-contract.md against js/core/attention.js (tolerance 1e-4).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { ROOT } from "./lib/modules.js";
import { assertClose } from "./lib/reference.js";

const CORE = path.join(ROOT, "js/core/attention.js");
const skip = existsSync(CORE) ? false : "js/core/attention.js not built yet";
const TOL = 1e-4;
const core = () => import(pathToFileURL(CORE).href);

test("Q1 attention, exact: scores, scaled, weights, output", { skip }, async () => {
  const { attention } = await core();
  const r = attention([2, 1], [[1, 0], [0, 1]], [[3, 2], [1, 4]]);
  assertClose(r.scores, [2, 1], TOL, "Q1 scores");
  assertClose(r.scaled, [1.4142, 0.7071], TOL, "Q1 scaled");
  assertClose(r.weights, [0.6698, 0.3302], TOL, "Q1 weights");
  assertClose(r.output, [2.3395, 2.6605], TOL, "Q1 output");
});

test("Q1 attention, roundDigits 4 (exam hand method)", { skip }, async () => {
  const { attention } = await core();
  const r = attention([2, 1], [[1, 0], [0, 1]], [[3, 2], [1, 4]], { roundDigits: 4 });
  assertClose(r.weights, [0.6698, 0.3302], TOL, "Q1r4 weights");
  assertClose(r.output, [2.3396, 2.6604], TOL, "Q1r4 output");
});

test("Q2 positionalEncoding(2, 4)", { skip }, async () => {
  const { positionalEncoding } = await core();
  assertClose(positionalEncoding(2, 4), [0.9093, -0.4161, 0.0200, 0.9998], TOL, "Q2 PE");
});

test("Q3 multiHeadScalar: concat [3, 9], every weight exactly 1", { skip }, async () => {
  const { multiHeadScalar } = await core();
  const r = multiHeadScalar(3, [
    { wq: 2, wk: 1, wv: 1 },
    { wq: 1, wk: 2, wv: 3 },
  ]);
  assertClose(r.concat, [3, 9], TOL, "Q3 concat");
  r.heads.forEach((hd, i) => {
    // flat(): weight/output may be scalar or nested; single score softmax is exactly 1
    assert.deepEqual([hd.weight].flat(Infinity), [1], `Q3 head ${i + 1} weight`);
    assertClose([hd.output].flat(Infinity), [i === 0 ? 3 : 9], TOL, `Q3 head ${i + 1} output`);
  });
});
