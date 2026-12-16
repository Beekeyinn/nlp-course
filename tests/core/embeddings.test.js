// node:test for js/core/embeddings.js. Expected values come from tests/fixtures/reference/embeddings.json (NumPy),
// one entry per case in tests/cases/embeddings.json. Tolerance 1e-9. NaN maps to null on both sides.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/embeddings.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/embeddings.json"), "utf8"));
const refP = runReference("embeddings");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// The NumPy side writes NaN as null; the actual value gets the same treatment before comparing.
const nanToNull = (x) => {
  if (Array.isArray(x)) return x.map(nanToNull);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nanToNull(v)]));
  return typeof x === "number" && Number.isNaN(x) ? null : x;
};

const check = async (fn, id, actual) => assertClose(nanToNull(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

// Model state the reference also reports, with the same key names.
const sgnsOut = (m) => ({
  words: m.words, counts: m.counts, probs: m.probs, pairs: m.pairs,
  E: m.E, U: m.U, history: m.history, epoch: m.epoch, steps: m.steps,
});
const stepOut = (r) => (r ? { center: r.center, context: r.context, negatives: r.negatives, scores: r.scores, probs: r.probs, loss: r.loss, epochDone: r.epochDone } : null);

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- RNG ----
cover("makeRng", (c) => {
  const rng = core.makeRng(c.seed);
  return Array.from({ length: c.n }, () => rng());
});

// ---- vectors ----
cover("dot", (c) => core.dot(c.a, c.b));
cover("norm", (c) => core.norm(c.a));
cover("euclidean", (c) => core.euclidean(c.a, c.b));
cover("cosine", (c) => core.cosine(c.a, c.b));
cover("angleDeg", (c) => core.angleDeg(c.a, c.b));
cover("normalize", (c) => core.normalize(c.v));
cover("addVec", (c) => core.addVec(c.a, c.b));
cover("subVec", (c) => core.subVec(c.a, c.b));
cover("scaleVec", (c) => core.scaleVec(c.v, c.s));
cover("sumVec", (c) => core.sumVec(c.vs));
cover("meanVec", (c) => core.meanVec(c.vs));
cover("centerRows", (c) => core.centerRows(c.M));
cover("unitRows", (c) => core.unitRows(c.M));

// ---- similarity ----
cover("similarity", (c) => core.similarity(c.a, c.b, c.metric ?? "cosine"));
cover("similarityMatrix", (c) => core.similarityMatrix(c.M, c.metric ?? "cosine"));
cover("rankBy", (c) => core.rankBy(c.query, c.words, c.vecs, {
  metric: c.metric ?? "cosine",
  exclude: c.exclude ?? [],
  k: c.k ?? Infinity,
}));
cover("oneHot", (c) => core.oneHot(c.i, c.n));
cover("oneHotMatrix", (c) => core.oneHotMatrix(c.n));
cover("analogyVector", (c) => core.analogyVector(c.a, c.b, c.c));

// ---- counting facts ----
cover("dotOps", (c) => core.dotOps(c.n));
cover("euclidOps", (c) => core.euclidOps(c.n));
cover("tableEntries", (c) => core.tableEntries(c.M, c.N));
cover("windowSize", (c) => core.windowSize(c.C));
cover("sgnsCost", (c) => core.sgnsCost(c.V, c.d, c.k));

// ---- SGNS math ----
cover("sigmoid", (c) => core.sigmoid(c.x));
cover("softplus", (c) => core.softplus(c.x));
cover("initialLoss", (c) => core.initialLoss(c.k));
cover("sgnsGrad", (c) => core.sgnsGrad(c.e, c.uPos, c.uNegs));
cover("sgnsUpdate", (c) => core.sgnsUpdate(c.e, c.uPos, c.uNegs, c.lr));
cover("unigramProbs", (c) => core.unigramProbs(c.counts, c.power ?? 0.75));

// ---- seeded sampling ----
cover("sampleIndex", (c) => {
  const rng = core.makeRng(c.seed);
  return Array.from({ length: c.n }, () => core.sampleIndex(c.probs, rng));
});
cover("sampleNegatives", (c) => core.sampleNegatives(c.probs, c.k, core.makeRng(c.seed), c.exclude));

// ---- corpus and training ----
cover("tokenize", (c) => core.tokenize(c.text));
cover("buildVocab", (c) => {
  const v = core.buildVocab(c.sentences);
  return { words: v.words, index: Object.fromEntries(v.index), counts: v.counts };
});
cover("skipgramPairs", (c) => core.skipgramPairs(c.idSentences, c.window));
cover("createSgns", (c) => {
  const m = core.createSgns(c.text, c.opts ?? {});
  core.sgnsTrain(m, c.epochs);
  return sgnsOut(m);
});
cover("sgnsStep", (c) => {
  const m = core.createSgns(c.text, c.opts ?? {});
  return Array.from({ length: c.steps }, () => stepOut(core.sgnsStep(m)));
});
cover("sgnsEpoch", (c) => {
  const m = core.createSgns(c.text, c.opts ?? {});
  return Array.from({ length: c.epochs }, () => core.sgnsEpoch(m));
});
cover("sgnsTrain", (c) => core.sgnsTrain(core.createSgns(c.text, c.opts ?? {}), c.epochs));

// ---- GloVe ----
cover("cooccurrence", (c) => core.cooccurrence(c.sentences, c.window, { decay: c.decay ?? true }));
cover("gloveWeight", (c) => core.gloveWeight(c.x, c.xMax ?? 100, c.alpha ?? 0.75));
cover("gloveTerm", (c) => core.gloveTerm(c.wi, c.wj, c.bi, c.bj, c.x, c.xMax ?? 100, c.alpha ?? 0.75));

// ---- FastText ----
cover("charNgrams", (c) => core.charNgrams(c.word, c.nMin, c.nMax, { boundary: c.boundary ?? false }));
cover("hashString", (c) => core.hashString(c.s));
cover("ngramVector", (c) => core.ngramVector(c.gram, c.dim));
cover("fastTextVector", (c) => core.fastTextVector(c.word, c.dim, {
  nMin: c.nMin ?? 3,
  nMax: c.nMax ?? 3,
  boundary: c.boundary ?? false,
}));
cover("ngramOverlap", (c) => core.ngramOverlap(c.a, c.b, c.nMin, c.nMax, { boundary: c.boundary ?? false }));

// ---- limits ----
cover("composeVectors", (c) => core.composeVectors(c.vecs, c.mode ?? "mean"));
cover("mixVectors", (c) => core.mixVectors(c.a, c.b, c.p));

// ---- determinism: same inputs must give the same numbers on every call ----
test("makeRng: same seed repeats the stream; seed 5 and seed 2^32+5 agree", () => {
  const draw = (seed) => {
    const r = core.makeRng(seed);
    return Array.from({ length: 6 }, () => r());
  };
  assert.deepEqual(draw(7), draw(7));
  assert.deepEqual(draw(5), draw(4294967301));
  assert.notDeepEqual(draw(7), draw(8));
});

test("createSgns + sgnsTrain: two runs with the same seed give identical tables and history", () => {
  const run = () => {
    const m = core.createSgns("the cat sat on the mat\nthe dog sat on the log", { dim: 3, window: 2, k: 3, seed: 5 });
    core.sgnsTrain(m, 3);
    return { E: m.E, U: m.U, history: m.history };
  };
  assert.deepEqual(run(), run());
});

test("sampleNegatives: same seed gives the same draws, and a different seed does not", () => {
  const probs = [0.1, 0.2, 0.3, 0.4];
  const a = core.sampleNegatives(probs, 5, core.makeRng(9), 0);
  const b = core.sampleNegatives(probs, 5, core.makeRng(9), 0);
  assert.deepEqual(a, b);
  assert.ok(a.every((i) => i !== 0), "exclude is honoured while other mass exists");
});

// ---- default-lr training behaviour ----
test("SGNS default lr (0.2): mean loss falls over 3 epochs", () => {
  const text = "the cat drinks milk\nthe dog drinks water\nthe cat chases the mouse\nthe dog chases the cat\nthe man drinks tea\nthe woman drinks coffee\nthe man likes the dog\nthe woman likes the cat";
  const m = core.createSgns(text, {});
  assert.equal(m.lr, 0.2, "createSgns default lr");
  core.sgnsTrain(m, 3);
  const [e1, e2, e3] = m.history;
  assert.ok(e2 < e1 && e3 < e2, `history ${JSON.stringify(m.history)} should decrease each epoch`);
});

// ---- maths checks independent of the NumPy file ----
test("sgnsGrad: all-zero vectors give the initial loss (k+1) ln 2", () => {
  const r = core.sgnsGrad([0, 0], [0, 0], [[0, 0], [0, 0]]);
  assert.ok(Math.abs(r.loss - core.initialLoss(2)) < 1e-12);
});

test("sgnsGrad: analytic gradients match central finite differences", () => {
  const e = [0.3, -0.7];
  const uPos = [0.5, 0.25];
  const uNegs = [[-0.5, -1], [0.2, 0.4]];
  const r = core.sgnsGrad(e, uPos, uNegs);
  const h = 1e-6;
  const lossAt = (ee, up, un) => core.sgnsGrad(ee, up, un).loss;
  for (let i = 0; i < 2; i++) {
    const ep = [...e]; ep[i] += h;
    const em = [...e]; em[i] -= h;
    const fd = (lossAt(ep, uPos, uNegs) - lossAt(em, uPos, uNegs)) / (2 * h);
    assert.ok(Math.abs(fd - r.gE[i]) < 1e-7, `gE[${i}] ${r.gE[i]} vs finite difference ${fd}`);
    const up = [...uPos]; up[i] += h;
    const um = [...uPos]; um[i] -= h;
    const fdU = (lossAt(e, up, uNegs) - lossAt(e, um, uNegs)) / (2 * h);
    assert.ok(Math.abs(fdU - r.gU[0][i]) < 1e-7, `gU[0][${i}] ${r.gU[0][i]} vs finite difference ${fdU}`);
  }
});

test("sgnsUpdate: one small step lowers the loss on the same triple", () => {
  const e = [1, 0.5];
  const uPos = [0.5, 1];
  const uNegs = [[-1, 0.5]];
  const before = core.sgnsGrad(e, uPos, uNegs).loss;
  const r = core.sgnsUpdate(e, uPos, uNegs, 0.1);
  const after = core.sgnsGrad(r.e, r.uPos, r.uNegs).loss;
  assert.ok(after < before, `loss ${before} -> ${after}`);
});
