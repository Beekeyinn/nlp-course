// node:test for js/core/evaluation.js. Expected values come from tests/fixtures/reference/evaluation.json (NumPy), one entry per
// case in tests/cases/evaluation.json. Tolerance 1e-9. Golden checks at the end use the lecturer's and problem bank's printed values.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/evaluation.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/evaluation.json"), "utf8"));
const refP = runReference("evaluation");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// The reference writes NaN and +-Infinity as strings; the actual side gets the same encoding before comparing.
const enc = (x) => {
  if (Array.isArray(x)) return x.map(enc);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enc(v)]));
  if (typeof x === "number") return Number.isNaN(x) ? "NaN" : x === Infinity ? "Infinity" : x === -Infinity ? "-Infinity" : x;
  return x;
};

const check = async (fn, id, actual) => assertClose(enc(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

// The lecturer's slides and problem bank print values to 3-4 decimals; compare to the printed value within half a unit.
const printed = (actual, want, tol = 5e-4, label = "value") =>
  assert.ok(Math.abs(actual - want) <= tol, `${label}: got ${actual}, printed ${want} (tol ${tol})`);

const bleuOf = (cand, refs, maxN = 4, smooth = "none") => core.bleu(cand, refs, { maxN, smooth });
const ev = (text) => core.evalTokens(text);

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- tokens ----
cover("evalTokens", (c) => core.evalTokens(c.text));

// ---- F-measure and precision/recall ----
cover("fBeta", (c) => core.fBeta(c.p, c.r, c.beta));
cover("prf", (c) => core.prf(c.tp, c.fp, c.fn, c.beta ?? 1));
cover("confusionStats", (c) => core.confusionStats(c.M, c.beta ?? 1));
cover("arithmeticMean", (c) => core.arithmeticMean(c.values));
cover("geometricMean", (c) => core.geometricMean(c.values));

// ---- clipped counts and precision ----
cover("clipTable", (c) => core.clipTable(c.cand, c.refs, c.n));
cover("modifiedPrecision", (c) => core.modifiedPrecision(c.cand, c.refs, c.n));
cover("naivePrecision", (c) => core.naivePrecision(c.cand, c.refs, c.n));

// ---- length handling and BLEU ----
cover("closestRefLength", (c) => core.closestRefLength(c.c, c.refLens));
cover("brevityPenalty", (c) => core.brevityPenalty(c.c, c.r));
cover("bleu", (c) => core.bleu(c.cand, c.refs, { maxN: c.maxN ?? 4, smooth: c.smooth ?? "none" }));

// ---- ROUGE ----
cover("rougeN", (c) => core.rougeN(c.cand, c.ref, c.n));
cover("lcsTable", (c) => core.lcsTable(c.x, c.y));
cover("lcsSteps", (c) => core.lcsSteps(c.x, c.y));
cover("rougeL", (c) => core.rougeL(c.cand, c.ref, c.beta ?? 1));

// ---- lecturer BLEU examples (notes/problem-bank.md, evaluation section) ----
// Tokens go through evalTokens, so the case-blind lowercase rule is exercised too.
test("PB-evaluation-01 pptx: P1 = 4/5 = 0.8, P2 = 2/4 = 0.5", () => {
  const b = bleuOf(ev("I love Nepal very much"), [ev("I love India very much")], 2);
  assertClose(b.orders[0].p, 0.8, TOL, "P1");
  assertClose(b.orders[1].p, 0.5, TOL, "P2");
});

test("PB-evaluation-01 docx: P1 = 3/5, P2 = 2/4, P3 = 1/3, P4 = 0/2 = 0", () => {
  const b = bleuOf(ev("I love Nepal a lot"), [ev("I love Nepal very much")], 4);
  assertClose(b.orders.map((o) => o.p), [3 / 5, 2 / 4, 1 / 3, 0], TOL, "P1..P4");
  assert.equal(b.logMean, -Infinity);
  assert.equal(b.bleu, 0);
});

test("PB-evaluation-03 (a): sqrt(0.8 x 0.5) = 0.632 (printed)", () => {
  const b = bleuOf(ev("I love Nepal very much"), [ev("I love India very much")], 2);
  printed(b.geoMean, 0.632, 5e-4, "geometric mean");
  assertClose(b.geoMean, Math.sqrt(0.8 * 0.5), TOL, "geoMean");
});

test("PB-evaluation-03 (b): P2 = 2/3, BP = 0.779, BLEU-2 = 0.636 (printed)", () => {
  const b = bleuOf(ev("I love beautiful Nepal"), [ev("I really love beautiful Nepal")], 2);
  assertClose(b.orders[1].p, 2 / 3, TOL, "P2");
  printed(b.bp, 0.779, 5e-4, "BP");
  printed(b.geoMean, 0.8165, 5e-5, "G");
  printed(b.bleu, 0.636, 5e-4, "BLEU-2");
});

test("PB-evaluation-04: BP = 1, 0.717, 0.368, 0.050 for r = 4 and c = 4, 3, 2, 1", () => {
  const want = [1, 0.717, 0.368, 0.05];
  [4, 3, 2, 1].forEach((c, i) => printed(core.brevityPenalty(c, 4), want[i], 5e-4, `BP c=${c}`));
});

test("PB-evaluation-05: n-gram counts 5, 4, 3, 2 for n = 1..4, and BLEU-4 is 0 when P4 = 0", () => {
  const cand = ev("I love Nepal very much");
  const counts = [1, 2, 3, 4].map((n) => core.clipTable(cand, [cand], n).total);
  assert.deepEqual(counts, [5, 4, 3, 2]);
  assert.equal(bleuOf(cand, [ev("I love India")], 4).bleu, 0);
});

test("PB-evaluation-02: 'the the the the the the' vs 'the cat is on the mat': naive 6/6 = 1, clipped 2, P1 = 1/3", () => {
  const cand = Array(6).fill("the");
  const ref = ["the", "cat", "is", "on", "the", "mat"];
  assertClose(core.naivePrecision(cand, [ref], 1), 1, TOL, "naive");
  assertClose(core.clipTable(cand, [ref], 1).clipped, 2, TOL, "clipped");
  assertClose(core.modifiedPrecision(cand, [ref], 1), 1 / 3, TOL, "modified");
});

test("clipping case: 7 x 'the' vs 'the cat is on the mat' gives p1 = 2/7", () => {
  const cand = Array(7).fill("the");
  assertClose(core.modifiedPrecision(cand, [["the", "cat", "is", "on", "the", "mat"]], 1), 2 / 7, TOL, "p1");
});

test("VAR-evaluation-1: BLEU-2 for 'the cat sat on mat' (r = 6) = 0.7090", () => {
  const b = bleuOf(ev("the cat sat on mat"), [ev("the cat sat on the mat")], 2);
  assertClose(b.orders[0].p, 1, TOL, "P1");
  assertClose(b.orders[1].p, 0.75, TOL, "P2");
  printed(b.bleu, 0.709, 5e-4, "BLEU-2");
});

test("VAR-evaluation-2: modified unigram precision 'the the the cat' = 3/4", () => {
  assertClose(core.modifiedPrecision(ev("the the the cat"), [ev("the cat sat on the mat")], 1), 0.75, TOL, "P1");
});

test("VAR-evaluation-4: TP = 6, FP = 2, FN = 4 gives P = 0.75, R = 0.6, F1 = 0.6667", () => {
  const s = core.prf(6, 2, 4);
  assertClose([s.precision, s.recall, s.f], [0.75, 0.6, 2 * 0.75 * 0.6 / (0.75 + 0.6)], TOL, "prf");
});

// ---- behaviour the reference cases do not spell out ----
test("tokens: evalTokens lowercases, so case alone never changes a BLEU score", () => {
  const a = bleuOf(ev("I love Nepal very much"), [ev("I love India very much")], 4);
  const b = bleuOf(ev("i LOVE nepal VERY much"), [ev("i love INDIA very much")], 4);
  assertClose(b.bleu, a.bleu, TOL, "bleu");
});

test("zero-precision rule: any unsmoothed p_n = 0 gives logMean -Infinity and BLEU 0", () => {
  for (const [cand, ref] of [[["x", "y"], ["a", "b", "c"]], [["a", "b", "c", "d"], ["a", "b", "c", "e"]]]) {
    const b = bleuOf(cand, [ref], 4);
    if (b.orders.some((o) => o.p === 0)) {
      assert.equal(b.logMean, -Infinity);
      assert.equal(b.bleu, 0);
    }
  }
});

test("add1 smoothing: unigram precision is not smoothed; n >= 2 uses (clipped+1)/(total+1)", () => {
  const b = bleuOf(ev("i love nepal a lot"), [ev("i love nepal very much")], 4, "add1");
  assertClose(b.orders[0].pUsed, 0.6, TOL, "p1 untouched");
  assertClose(b.orders.slice(1).map((o) => o.pUsed), [3 / 5, 2 / 4, 1 / 3], TOL, "n>=2 smoothed");
  const z = bleuOf(["x", "y"], [["a", "b", "c"]], 2, "add1");
  assert.equal(z.bleu, 0, "p1 = 0 still zeroes BLEU under add1");
});

test("brevity penalty: 1 at c >= r, strictly decreasing below r, exp(1 - r/c) in between", () => {
  const vals = [1, 2, 3, 4].map((c) => core.brevityPenalty(c, 4));
  assert.equal(core.brevityPenalty(4, 4), 1);
  assert.equal(core.brevityPenalty(9, 4), 1);
  assert.ok(vals[0] < vals[1] && vals[1] < vals[2] && vals[2] < 1, "rises with c below r");
  assert.equal(vals[3], 1, "c = r gives 1");
  assertClose(vals[2], Math.exp(1 - 4 / 3), TOL, "c=3");
});

test("closest reference length feeds BP: candidate 5 with refs [6, 4] is not penalised", () => {
  const b = bleuOf(["a", "b", "c", "d", "e"], [["a", "b", "c", "d", "e", "f"], ["a", "b", "c", "d"]], 1);
  assert.equal(b.r, 4);
  assert.equal(b.bp, 1);
});

test("confusion matrix: single-label micro P = R = F = accuracy", () => {
  const s = core.confusionStats([[5, 1, 0], [2, 3, 1], [0, 2, 6]]);
  assertClose([s.micro.precision, s.micro.recall, s.micro.f], [s.accuracy, s.accuracy, s.accuracy], TOL, "micro");
  assertClose(s.accuracy, 14 / 20, TOL, "accuracy");
});

test("confusion matrix: macro F is the mean of per-class F, not F of the mean P and R", () => {
  const s = core.confusionStats([[5, 1, 0], [2, 3, 1], [0, 2, 6]]);
  const meanF = s.classes.reduce((a, c) => a + c.f, 0) / s.classes.length;
  assertClose(s.macro.f, meanF, TOL, "macro F");
  assert.ok(Math.abs(s.macro.f - core.fBeta(s.macro.precision, s.macro.recall, 1)) > 1e-3, "differs from F of means");
});

test("defaults: fBeta and prf default to beta = 1", () => {
  assert.equal(core.fBeta(0.8, 0.6), core.fBeta(0.8, 0.6, 1));
  assert.equal(core.prf(6, 2, 4).f, core.fBeta(0.75, 0.6, 1));
});

test("arithmeticMean([]) is NaN (documented)", () => {
  assert.ok(Number.isNaN(core.arithmeticMean([])));
});

// ---- LCS traceback: lcsSteps' from-pointers must reproduce lcsTable's path ----
test("lcsSteps from-pointers, walked back from [m, n], reproduce the lcsTable traceback path", () => {
  for (const c of cases.lcsTable) {
    const { path: want, matches } = core.lcsTable(c.x, c.y);
    const steps = core.lcsSteps(c.x, c.y);
    assert.equal(steps.length, c.x.length * c.y.length, `${c.id}: one step per inner cell`);
    const byCell = new Map(steps.map((s) => [`${s.i},${s.j}`, s]));
    let cur = [c.x.length, c.y.length];
    const walked = [cur];
    while (cur[0] > 0 && cur[1] > 0) {
      cur = byCell.get(`${cur[0]},${cur[1]}`).from;
      walked.push(cur);
    }
    assert.deepEqual(walked, want, `${c.id}: traceback path`);
    const diagonalSteps = walked.slice(0, -1).filter((p) => byCell.get(`${p[0]},${p[1]}`).match);
    assert.deepEqual(diagonalSteps, matches.slice().reverse(), `${c.id}: match cells on the path`);
  }
});

test("lcsSteps value equals the table cell it fills", () => {
  for (const c of cases.lcsSteps) {
    const { table } = core.lcsTable(c.x, c.y);
    for (const s of core.lcsSteps(c.x, c.y)) assert.equal(s.value, table[s.i][s.j], `${c.id} (${s.i},${s.j})`);
  }
});
