// node:test for js/core/attention.js. Expected values come from tests/fixtures/reference/attention.json (NumPy),
// one entry per case in tests/cases/attention.json. Tolerance 1e-9.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/attention.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/attention.json"), "utf8"));
const refP = runReference("attention");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// JSON cannot hold -Infinity: "-Infinity" strings decode to it; {causal: n} builds core.causalMask(n).
const dec = (x) => (Array.isArray(x) ? x.map(dec) : x === "-Infinity" ? -Infinity : x);
const maskOf = (spec) => (spec && !Array.isArray(spec) && "causal" in spec ? core.causalMask(spec.causal) : dec(spec ?? null));
// The NumPy side writes -Infinity as null, so the actual value gets the same treatment before comparing.
const nullInf = (x) => {
  if (Array.isArray(x)) return x.map(nullInf);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nullInf(v)]));
  return x === -Infinity ? null : x;
};

const check = async (fn, id, actual) => assertClose(nullInf(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- attention ----
cover("attention", (c) => core.attention(c.Q, c.K, c.V, {
  mask: maskOf(c.mask),
  roundDigits: c.roundDigits ?? null,
  scale: c.scale ?? true,
  temperature: c.temperature ?? 1,
}));
cover("scoresToWeights", (c) => core.scoresToWeights(c.S, c.dk, {
  mask: maskOf(c.mask),
  scale: c.scale ?? true,
  temperature: c.temperature ?? 1,
}));
cover("causalMask", (c) => core.causalMask(c.n, c.m, c.fill));
cover("visibilityGrid", (c) => core.visibilityGrid(c.n, c.kind));
cover("visiblePairs", (c) => core.visiblePairs(c.n, c.kind));

// ---- softmax family ----
cover("softmax", (c) => core.softmax(dec(c.z)));
cover("softmaxParts", (c) => core.softmaxParts(dec(c.z)));
cover("softmaxJacobian", (c) => core.softmaxJacobian(c.a));
cover("softmaxGradNorm", (c) => core.softmaxGradNorm(c.a));
cover("softmaxGapCurve", (c) => core.softmaxGapCurve(c.maxGap, c.n));

// ---- positional encoding ----
cover("positionalEncoding", (c) => core.positionalEncoding(c.pos, c.dModel, c.base));
cover("positionalEncodingMatrix", (c) => core.positionalEncodingMatrix(c.n, c.dModel, c.base));
cover("peOmega", (c) => core.peOmega(c.i, c.dModel, c.base));
cover("peWavelength", (c) => core.peWavelength(c.i, c.dModel, c.base));
cover("peRotation", (c) => core.peRotation(c.omega, c.k));
cover("peRotate", (c) => core.peRotate(c.pair, c.omega, c.k));
// Input PE comes from core.positionalEncoding; its own cases pin that function down.
cover("peShift", (c) => core.peShift(core.positionalEncoding(c.pos, c.dModel, c.base), c.k, c.base));
cover("peCurve", (c) => core.peCurve(c.i, c.dModel, c.base, c.n));
cover("learnedPeParams", (c) => core.learnedPeParams(c.maxLen, c.dModel));

// ---- multi-head ----
cover("multiHeadScalar", (c) => core.multiHeadScalar(c.x, c.heads));
cover("multiHeadScalarSeq", (c) => core.multiHeadScalarSeq(c.xs, c.qi, c.heads));
cover("multiHead", (c) => core.multiHead(c.Xq, c.heads, { Wo: c.Wo ?? null, Xkv: c.Xkv, mask: maskOf(c.mask) }));

// ---- transformer pieces ----
cover("layerNorm", (c) => core.layerNorm(c.row, c.eps));
cover("layerNormRows", (c) => core.layerNormRows(c.M, c.eps));
cover("relu", (c) => core.relu(c.M));
cover("ffn", (c) => core.ffn(c.X, c.W1, c.b1, c.W2, c.b2));
cover("encoderLayer", (c) => {
  const r = core.encoderLayer(c.X, { heads: c.heads, Wo: c.Wo, W1: c.W1, b1: c.b1, W2: c.W2, b2: c.b2 });
  return { output: r.output, an1: r.an1, ffn_output: r.ffn.output, mh_output: r.mh.output };
});
cover("decoderLayer", (c) => {
  const r = core.decoderLayer(c.Y, c.H, { self: c.self, cross: c.cross, W1: c.W1, b1: c.b1, W2: c.W2, b2: c.b2 });
  return { output: r.output, an1: r.an1, an2: r.an2, msa_output: r.msa.output, cross_output: r.cross.output, ffn_output: r.ffn.output };
});

// ---- vector and matrix helpers ----
cover("dot", (c) => core.dot(c.a, c.b));
cover("transpose", (c) => core.transpose(c.M));
cover("matmul", (c) => core.matmul(c.A, c.B));
cover("add", (c) => core.add(c.A, c.B));
cover("mean", (c) => core.mean(c.v));
cover("variance", (c) => core.variance(c.v));
cover("rowSums", (c) => core.rowSums(c.M));
cover("roundTo", (c) => core.roundTo(c.x, c.d));
cover("sinDeg", (c) => core.sinDeg(c.deg));

// ---- seeded sampling and cost models ----
cover("makeRng", (c) => {
  const rng = core.makeRng(c.seed);
  return Array.from({ length: c.n }, () => rng());
});
cover("gaussian", (c) => {
  const rng = core.makeRng(c.seed);
  return Array.from({ length: c.n }, () => core.gaussian(rng));
});
cover("saturationDemo", (c) => core.saturationDemo(c.dk, c.opts));
cover("histogram", (c) => core.histogram(c.vals, c.lo, c.hi, c.bins));
cover("kvCache", (c) => core.kvCache(c.t, c.dk));
cover("attentionCost", (c) => core.attentionCost(c.n, { dModel: c.dModel, heads: c.heads, layers: c.layers, bytes: c.bytes }));

// ---- determinism: same inputs must give the same numbers on every call ----
test("saturationDemo and makeRng are deterministic: two calls match", () => {
  assert.deepEqual(core.saturationDemo(4), core.saturationDemo(4));
  assert.deepEqual(core.saturationDemo(16, { seed: 3, trials: 40, keys: 5 }), core.saturationDemo(16, { seed: 3, trials: 40, keys: 5 }));
  const a = core.makeRng(42);
  const b = core.makeRng(42);
  assert.deepEqual(Array.from({ length: 8 }, () => a()), Array.from({ length: 8 }, () => b()));
});
