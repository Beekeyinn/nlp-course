// node:test for js/core/training.js. Every expected value is worked by hand in the comment above it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { batchNormColumns, crossEntropy, dropout, layerNormRows, scaleEmbedding, smoothLabels, tiedSaving, warmupLr } from "../../js/core/training.js";

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const nearAll = (a, b, tol = 1e-9) => {
  assert.equal(a.length, b.length);
  a.forEach((x, i) => near(x, b[i], tol));
};

// d = 4, warm-up 4: factor 4^-0.5 = 0.5; step 1: min(1, 1/8) = 0.125 -> 0.0625; step 4: min(0.5, 4/8) = 0.5 -> 0.25; step 16: min(0.25, 2) = 0.25 -> 0.125.
test("warmupLr: rises to the warm-up step, then falls as 1/sqrt(step)", () => {
  near(warmupLr(1, 4, 4), 0.0625);
  near(warmupLr(2, 4, 4), 0.125);
  near(warmupLr(4, 4, 4), 0.25);
  near(warmupLr(16, 4, 4), 0.125);
});

// d = 512, warm-up 4000: 512^-0.5 * 4000^-0.5 = 1 / sqrt(2048000) = 6.9877e-4.
test("warmupLr: the peak of the base model is 1 / sqrt(512 * 4000)", () => {
  near(warmupLr(4000, 512, 4000), 1 / Math.sqrt(512 * 4000), 1e-15);
  near(warmupLr(4000, 512, 4000), 6.9877e-4, 1e-8);
});

// V = 4, eps = 0.1: right word 0.9, the other three share 0.1, so 0.1 / 3 each.
test("smoothLabels: [0.9, 1/30, 1/30, 1/30] and the sum is 1", () => {
  const q = smoothLabels(0, 4, 0.1);
  nearAll(q, [0.9, 0.1 / 3, 0.1 / 3, 0.1 / 3]);
  near(q.reduce((s, v) => s + v, 0), 1);
  nearAll(smoothLabels(2, 3, 0), [0, 0, 1]);
});

// Model p = [0.7, 0.1, 0.1, 0.1]. Hard target: -ln 0.7 = 0.356675. Smoothed: 0.9 * 0.356675 + 0.1 * 2.302585 = 0.321007 + 0.230259 = 0.551266.
test("crossEntropy: hard target -ln 0.7; smoothed target 0.9 * (-ln 0.7) + 0.1 * (-ln 0.1)", () => {
  const p = [0.7, 0.1, 0.1, 0.1];
  near(crossEntropy([1, 0, 0, 0], p), -Math.log(0.7));
  near(crossEntropy([1, 0, 0, 0], p), 0.356675, 1e-6);
  near(crossEntropy(smoothLabels(0, 4, 0.1), p), 0.551266, 1e-6);
});

// d = 4: sqrt = 2. [0.5, -0.25, 0.125, 0.25] doubled.
test("scaleEmbedding: times sqrt(dModel) = 2", () => {
  nearAll(scaleEmbedding([0.5, -0.25, 0.125, 0.25], 4), [1, -0.5, 0.25, 0.5]);
});

// 32000 * 512 = 16,384,000.
test("tiedSaving: vocab times width", () => {
  assert.equal(tiedSaving(32000, 512), 16384000);
});

// p = 0.5: kept numbers doubled. [2,4,6,8] with mask [1,0,1,0] -> [4,0,12,0].
test("dropout: kept numbers scaled by 1 / (1 - p), dropped numbers 0", () => {
  nearAll(dropout([2, 4, 6, 8], [1, 0, 1, 0], 0.5), [4, 0, 12, 0]);
});

// Row [1,2,3]: mean 2, variance 2/3, std 0.816497 -> [-1.224745, 0, 1.224745].
// Row [3,4,1]: mean 8/3, gaps [1/3, 4/3, -5/3], variance (1/9 + 16/9 + 25/9) / 3 = 42/27 = 14/9, std 1.247219 -> [0.267261, 1.069045, -1.336306].
test("layerNormRows: each row over its own numbers (eps 0)", () => {
  const out = layerNormRows([[1, 2, 3], [3, 4, 1]], 0);
  nearAll(out[0], [-1.224745, 0, 1.224745], 1e-6);
  nearAll(out[1], [0.267261, 1.069045, -1.336306], 1e-6);
});

// Columns [1,3], [2,4], [3,1]: means 2, 3, 2; each column has variance 1 -> [-1,1], [-1,1], [1,-1].
test("batchNormColumns: each column over the batch (eps 0)", () => {
  const out = batchNormColumns([[1, 2, 3], [3, 4, 1]], 0);
  nearAll(out[0], [-1, -1, 1]);
  nearAll(out[1], [1, 1, -1]);
});

test("batchNormColumns and layerNormRows disagree on the same batch", () => {
  const a = layerNormRows([[1, 2, 3], [3, 4, 1]], 0);
  const b = batchNormColumns([[1, 2, 3], [3, 4, 1]], 0);
  assert.notDeepEqual(a, b);
});
