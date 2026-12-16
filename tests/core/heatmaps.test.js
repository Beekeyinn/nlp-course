// node:test for js/core/heatmaps.js. Expected values come from tests/fixtures/reference/heatmaps.json (NumPy),
// one entry per case in tests/cases/heatmaps.json. Tolerance 1e-9. NaN and +-Infinity compare as null.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/heatmaps.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/heatmaps.json"), "utf8"));
const refP = runReference("heatmaps");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// JSON cannot hold NaN or +-Infinity: those strings decode to the numbers.
const SPECIAL = { NaN, Infinity, "-Infinity": -Infinity };
const numify = (x) => {
  if (Array.isArray(x)) return x.map(numify);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, numify(v)]));
  return typeof x === "string" && Object.hasOwn(SPECIAL, x) ? SPECIAL[x] : x;
};
// The NumPy side writes NaN and +-inf as null, so the actual value gets the same treatment before comparing.
const nullNonFinite = (x) => {
  if (Array.isArray(x)) return x.map(nullNonFinite);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nullNonFinite(v)]));
  return typeof x === "number" && !Number.isFinite(x) ? null : x;
};
// Mask spec: {causal: n} builds the additive causal mask locally (no dependency on attention.js).
const causal = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j <= i ? 0 : -Infinity)));
const maskOf = (spec) => (spec && !Array.isArray(spec) && "causal" in spec ? causal(spec.causal) : spec ?? null);

const check = async (fn, id, actual) => assertClose(nullNonFinite(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(numify(c))));
};

test("every function export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- colour scale ----
cover("dataDomain", (c) => core.dataDomain(c.M));
cover("valueToT", (c) => core.valueToT(c.v, c.domain, { diverging: c.diverging }));
cover("legendStops", (c) => core.legendStops(c.domain, c.n, { diverging: c.diverging }));

// ---- normalisation ----
cover("normalise", (c) => core.normalise(c.M, c.kind, { tau: c.tau }));

// ---- applications: confusion matrix ----
cover("confusionMatrix", (c) => core.confusionMatrix(c.truth, c.pred, c.classes));
cover("rowNormalise", (c) => core.rowNormalise(c.C));
cover("colNormalise", (c) => core.colNormalise(c.C));
cover("confusionStats", (c) => core.confusionStats(c.C));

// ---- correlation and cosine ----
cover("pearson", (c) => core.pearson(c.x, c.y));
cover("correlationMatrix", (c) => core.correlationMatrix(c.X));
cover("cosine", (c) => core.cosine(c.a, c.b));
cover("cosineMatrix", (c) => core.cosineMatrix(c.V));

// ---- counting ----
cover("tokenize", (c) => core.tokenize(c.text));
cover("vocabOrder", (c) => core.vocabOrder(c.tokens));
cover("cooccurrence", (c) => core.cooccurrence(c.tokens, { window: c.window, order: c.order }));
cover("termDocMatrix", (c) => core.termDocMatrix(c.docs, { topN: c.topN }));
cover("readRow", (c) => core.readRow(c.row));
cover("argmaxRows", (c) => core.argmaxRows(c.M));
cover("strongestPair", (c) => core.strongestPair(c.M, { byAbs: c.byAbs }));
cover("selfAttentionMap", (c) => core.selfAttentionMap(c.X, {
  mask: maskOf(c.mask),
  scale: c.scale,
  temperature: c.temperature,
}));

// ---- attention is not explanation ----
cover("nullVector", (c) => core.nullVector(c.A));
cover("equivalentRange", (c) => core.equivalentRange(c.W, c.V));
cover("alternativeWeights", (c) => core.alternativeWeights(c.W, c.V, c.f));
cover("maxAbsDiff", (c) => core.maxAbsDiff(c.A, c.B));
cover("weightDistance", (c) => core.weightDistance(c.W1, c.W2));

// ---- colour vision ----
cover("parseRgb", (c) => core.parseRgb(c.str));
cover("cvdSimulate", (c) => core.cvdSimulate(c.rgb, c.kind));
cover("relativeLuminance", (c) => core.relativeLuminance(c.rgb));
cover("contrastRatio", (c) => core.contrastRatio(c.l1, c.l2));
cover("colourDistance", (c) => core.colourDistance(c.a, c.b));

// ---- exported constants: literal copy of the module header ----
test("NORM_KINDS, VISION_KINDS and CVD_MATRICES match the module header", () => {
  assert.deepEqual(core.NORM_KINDS, ["none", "minmax", "rowsoftmax", "log", "rowshare"]);
  assert.deepEqual(core.VISION_KINDS, ["none", "greyscale", "deuteranopia", "protanopia", "tritanopia"]);
  assert.deepEqual(core.CVD_MATRICES, {
    deuteranopia: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
    protanopia: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
    tritanopia: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
  });
});

// ---- properties that do not need the reference ----
const matMul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((t, x, k) => t + x * B[k][j], 0)));

test("nullVector returns v != 0 with A v = 0, or null for full column rank", () => {
  const A = [[1, 2, 3, 4], [2, 4, 6, 8], [0, 1, 1, 1]];
  const v = core.nullVector(A);
  assert.ok(v && v.some((x) => Math.abs(x) > 1e-9));
  assertClose(matMul(A, v.map((x) => [x])).flat(), [0, 0, 0], TOL, "A v");
  assert.equal(core.nullVector([[1, 0], [0, 1]]), null);
});

test("equivalentRange: dir sums to 0, dir is orthogonal to every value column, both range ends stay feasible", () => {
  const W = [[0.2, 0.5, 0.3], [0, 1, 0]];
  const V = [[1], [2], [3]];
  const { dir, ranges } = core.equivalentRange(W, V);
  assertClose([dir.reduce((a, b) => a + b, 0)], [0], TOL, "sum dir");
  assertClose([dir.reduce((t, x, i) => t + x * V[i][0], 0)], [0], TOL, "dir.V");
  W.forEach((w, i) => {
    for (const t of [ranges[i].tMin, ranges[i].tMax]) {
      for (let j = 0; j < w.length; j++) assert.ok(w[j] + t * dir[j] >= -1e-9, `row ${i} t=${t} col ${j}`);
    }
    assert.ok(ranges[i].tMin <= 0 && ranges[i].tMax >= 0);
  });
});

test("alternativeWeights keeps rows on the simplex and the same W V output for every f in [0, 1]", () => {
  const W = [[0.1, 0.2, 0.3, 0.4]];
  const V = [[1, 0], [0, 1], [1, 1], [2, -1]];
  const WV = matMul(W, V).flat();
  for (const f of [0, 0.25, 0.5, 1]) {
    const { weights } = core.alternativeWeights(W, V, f);
    assertClose([weights[0].reduce((a, b) => a + b, 0)], [1], TOL, `row sum f=${f}`);
    assert.ok(weights[0].every((x) => x >= 0), `non-negative f=${f}`);
    assertClose(matMul(weights, V).flat(), WV, TOL, `W V f=${f}`);
  }
});

test("cosine is symmetric and cosineMatrix has a unit diagonal on non-zero rows", () => {
  const V = [[1, 0], [1, 1], [0, 2]];
  const M = core.cosineMatrix(V);
  M.forEach((r, i) => r.forEach((x, j) => assertClose([x], [M[j][i]], TOL, `sym ${i},${j}`)));
  M.forEach((r, i) => assertClose([r[i]], [1], TOL, `diag ${i}`));
});

// ---- determinism: no function here is random; repeated calls must agree ----
test("heatmap functions are pure: two calls on the same input agree", () => {
  const V = [[1, 0], [1, 1], [0, 2]];
  assert.deepEqual(core.cosineMatrix(V), core.cosineMatrix(V));
  assert.deepEqual(core.tokenize("to be or not to be"), core.tokenize("to be or not to be"));
});
