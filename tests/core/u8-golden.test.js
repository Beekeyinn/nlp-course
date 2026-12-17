// node:test pins: Unit 8 golden values from existing core. Source: u8-research.md sections 2 and 4.
// Inputs hard-coded, not read from unit text.
import assert from "node:assert/strict";
import { test } from "node:test";
import { arithmeticMean, bleu, brevityPenalty, evalTokens, fBeta, lcsTable, naivePrecision, modifiedPrecision, prf, rougeL, rougeN, confusionStats } from "../../js/core/evaluation.js";
import { attention, softmax } from "../../js/core/attention.js";
import { colNormalise, confusionMatrix, rowNormalise, valueToT } from "../../js/core/heatmaps.js";
import { occlusion, shapley } from "../../js/core/shapley.js";
import { fairnessGaps, groupRates, impliedFpr, withinTolerance } from "../../js/core/ethics.js";

const DP4 = 5e-5; // half a unit in the 4th decimal place: a printed 4 dp value matches within this
const close = (a, b, msg, tol = DP4) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const T = (s) => evalTokens(s);

// ---- 8.1.1 precision, recall, F1 ----

test("prf(6, 2, 4): P 0.75, R 0.6, F1 0.6667", () => {
  const r = prf(6, 2, 4);
  close(r.precision, 0.75, "P");
  close(r.recall, 0.6, "R");
  close(r.f, 0.6667, "F1");
});

test("fBeta(1, 0.01) = 0.0198 and the arithmetic mean of 1 and 0.01 = 0.505 (the mean a learner must not confuse with F1)", () => {
  close(fBeta(1, 0.01), 0.0198, "F1 of P 1, R 0.01");
  close(arithmeticMean([1, 0.01]), 0.505, "arithmetic mean");
});

test("confusionStats on [[9,1,0],[3,4,1],[1,3,2]]: accuracy = micro F1 = 0.625, class A P 0.6923 R 0.9, F1 by class, macro F1 0.5757", () => {
  const s = confusionStats([[9, 1, 0], [3, 4, 1], [1, 3, 2]]);
  assert.equal(s.total, 24);
  close(s.accuracy, 0.625, "accuracy");
  close(s.micro.f, 0.625, "micro F1");
  close(s.micro.f, s.accuracy, "micro F1 equals accuracy for single-label data", 1e-12);
  close(s.classes[0].precision, 0.6923, "class A precision");
  close(s.classes[0].recall, 0.9, "class A recall");
  close(s.classes.map((c) => c.f)[0], 0.7826, "F1 A");
  close(s.classes.map((c) => c.f)[1], 0.5, "F1 B");
  close(s.classes.map((c) => c.f)[2], 0.4444, "F1 C");
  close(s.macro.f, 0.5757, "macro F1");
});

// ---- 8.1.2 BLEU ----

test("bleu clip: 'the the the the the the' vs 'the cat is on the mat': naive P1 = 1, clipped P1 = 0.3333, BLEU-1 = 0.3333", () => {
  const cand = T("the the the the the the");
  const refs = [T("the cat is on the mat")];
  assert.equal(naivePrecision(cand, refs, 1), 1);
  close(modifiedPrecision(cand, refs, 1), 0.3333, "clipped P1");
  close(bleu(cand, refs, { maxN: 1 }).bleu, 0.3333, "BLEU-1");
});

test("bleu worked: 'I love Nepal very much' vs 'I love India very much': P1 0.8, P2 0.5, BLEU-2 0.6325", () => {
  const r = bleu(T("I love Nepal very much"), [T("I love India very much")], { maxN: 2 });
  close(r.orders[0].p, 0.8, "P1");
  close(r.orders[1].p, 0.5, "P2");
  close(r.bp, 1, "BP");
  close(r.bleu, 0.6325, "BLEU-2");
});

test("bleu worked2: 'I love beautiful Nepal' vs 'I really love beautiful Nepal': P [1, 0.6667], geo 0.8165, BP 0.7788, BLEU-2 0.6359", () => {
  const r = bleu(T("I love beautiful Nepal"), [T("I really love beautiful Nepal")], { maxN: 2 });
  assert.equal(r.c, 4);
  assert.equal(r.r, 5);
  close(r.orders[0].p, 1, "P1");
  close(r.orders[1].p, 0.6667, "P2");
  close(r.geoMean, 0.8165, "geometric mean");
  close(r.bp, 0.7788, "BP");
  close(r.bleu, 0.6359, "BLEU-2");
});

test("bleu lot: 'I love Nepal a lot' vs 'I love Nepal very much', N 4: P [0.6, 0.5, 0.3333, 0] and BLEU 0; add-one gives pUsed [0.6, 0.6, 0.5, 0.3333] and 0.4949", () => {
  const cand = T("I love Nepal a lot");
  const refs = [T("I love Nepal very much")];
  const plain = bleu(cand, refs, { maxN: 4 });
  close(plain.orders[0].p, 0.6, "P1");
  close(plain.orders[1].p, 0.5, "P2");
  close(plain.orders[2].p, 0.3333, "P3");
  assert.equal(plain.orders[3].p, 0, "P4");
  assert.equal(plain.bleu, 0, "BLEU without smoothing");
  const add1 = bleu(cand, refs, { maxN: 4, smooth: "add1" });
  close(add1.orders[1].pUsed, 0.6, "add-one P2");
  close(add1.orders[2].pUsed, 0.5, "add-one P3");
  close(add1.orders[3].pUsed, 0.3333, "add-one P4");
  close(add1.bleu, 0.4949, "add-one BLEU-4");
});

test("bleu short: 'the cat sat on mat' vs 'the cat sat on the mat', N 2: BP 0.8187, BLEU-2 0.7090", () => {
  const r = bleu(T("the cat sat on mat"), [T("the cat sat on the mat")], { maxN: 2 });
  close(r.bp, 0.8187, "BP");
  close(r.bleu, 0.7090, "BLEU-2");
});

test("bleu multi: 'I love Nepal' vs two references, N 2: closest reference length r 4, BP 0.7165, BLEU-2 0.7165", () => {
  const r = bleu(T("I love Nepal"), [T("I love Nepal very much"), T("I really love Nepal")], { maxN: 2 });
  assert.equal(r.r, 4);
  close(r.bp, 0.7165, "BP");
  close(r.bleu, 0.7165, "BLEU-2");
});

test("brevityPenalty with r 4 at c 4, 3, 2, 1: 1, 0.7165, 0.3679, 0.0498", () => {
  close(brevityPenalty(4, 4), 1, "c 4");
  close(brevityPenalty(3, 4), 0.7165, "c 3");
  close(brevityPenalty(2, 4), 0.3679, "c 2");
  close(brevityPenalty(1, 4), 0.0498, "c 1");
});

test("bleu 8.1.2 compute: 'the cat sat' vs 'the cat sat on the mat', BLEU-2 = e^-1 = 0.3679 (P1 = P2 = 1, c 3, r 6)", () => {
  const r = bleu(T("the cat sat"), [T("the cat sat on the mat")], { maxN: 2 });
  assert.equal(r.c, 3);
  assert.equal(r.r, 6);
  close(r.orders[0].p, 1, "P1");
  close(r.orders[1].p, 1, "P2");
  close(r.bleu, 0.3679, "BLEU-2");
});

test("bleu 8.1.2 new problem: word order 'the capital of Nepal is Kathmandu' vs 'Kathmandu is the capital of Nepal': BLEU-1 1, P2 0.6, BP 1, BLEU-2 0.7746", () => {
  const cand = T("the capital of Nepal is Kathmandu");
  const refs = [T("Kathmandu is the capital of Nepal")];
  close(bleu(cand, refs, { maxN: 1 }).bleu, 1, "BLEU-1");
  const r = bleu(cand, refs, { maxN: 2 });
  close(r.orders[1].p, 0.6, "P2");
  close(r.bp, 1, "BP");
  close(r.bleu, 0.7746, "BLEU-2");
});

// ---- 8.1.3 ROUGE and LCS ----

test("rouge 'was': 'the cat was on the mat' vs 'the cat sat on the mat': ROUGE-1 recall 0.8333, ROUGE-2 recall 0.6, LCS 5", () => {
  const cand = T("the cat was on the mat");
  const ref = T("the cat sat on the mat");
  close(rougeN(cand, ref, 1).recall, 0.8333, "ROUGE-1 recall");
  close(rougeN(cand, ref, 2).recall, 0.6, "ROUGE-2 recall");
  assert.equal(lcsTable(ref, cand).length, 5);
});

test("rouge 'short': 'the cat on the mat' vs 'the cat sat on the mat': ROUGE-1 recall 0.8333, precision 1, ROUGE-L F1 0.9091", () => {
  const cand = T("the cat on the mat");
  const ref = T("the cat sat on the mat");
  close(rougeN(cand, ref, 1).recall, 0.8333, "ROUGE-1 recall");
  close(rougeN(cand, ref, 1).precision, 1, "ROUGE-1 precision");
  close(rougeL(cand, ref).f, 0.9091, "ROUGE-L F1");
});

test("rouge 'swap': 'the mat sat on the cat': ROUGE-1 recall 1, ROUGE-2 recall 0.8, LCS 4, ROUGE-L F1 0.6667", () => {
  const cand = T("the mat sat on the cat");
  const ref = T("the cat sat on the mat");
  close(rougeN(cand, ref, 1).recall, 1, "ROUGE-1 recall");
  close(rougeN(cand, ref, 2).recall, 0.8, "ROUGE-2 recall");
  assert.equal(lcsTable(ref, cand).length, 4);
  close(rougeL(cand, ref).f, 0.6667, "ROUGE-L F1");
});

test("rouge 'police': 'the gunman was shot by police' vs 'police killed the gunman': ROUGE-1 R 0.75, P 0.5, F 0.6; ROUGE-2 R 0.3333; LCS 2, ROUGE-L F 0.4", () => {
  const cand = T("the gunman was shot by police");
  const ref = T("police killed the gunman");
  const r1 = rougeN(cand, ref, 1);
  close(r1.recall, 0.75, "ROUGE-1 recall");
  close(r1.precision, 0.5, "ROUGE-1 precision");
  close(r1.f, 0.6, "ROUGE-1 F1");
  close(rougeN(cand, ref, 2).recall, 0.3333, "ROUGE-2 recall");
  assert.equal(lcsTable(ref, cand).length, 2);
  close(rougeL(cand, ref).f, 0.4, "ROUGE-L F1");
});

test("rouge 8.1.3 compute: 'the cat on mat' vs 'the cat sat on the mat': LCS 4, ROUGE-L R 0.6667, P 1, F1 0.8", () => {
  const cand = T("the cat on mat");
  const ref = T("the cat sat on the mat");
  const l = rougeL(cand, ref);
  assert.equal(l.lcs, 4);
  close(l.recall, 0.6667, "R");
  close(l.precision, 1, "P");
  close(l.f, 0.8, "F1");
});

test("rouge 8.1.3 new problem: 'the valley flooded after heavy rain' vs 'heavy rain flooded the valley': ROUGE-1 R 1, P 0.8333, F 0.9091; ROUGE-2 R 0.5; LCS 2; ROUGE-L F 0.3636", () => {
  const cand = T("the valley flooded after heavy rain");
  const ref = T("heavy rain flooded the valley");
  const r1 = rougeN(cand, ref, 1);
  close(r1.recall, 1, "ROUGE-1 recall");
  close(r1.precision, 0.8333, "ROUGE-1 precision");
  close(r1.f, 0.9091, "ROUGE-1 F1");
  close(rougeN(cand, ref, 2).recall, 0.5, "ROUGE-2 recall");
  assert.equal(lcsTable(ref, cand).length, 2);
  const l = rougeL(cand, ref);
  close(l.recall, 0.4, "ROUGE-L recall");
  close(l.precision, 0.3333, "ROUGE-L precision");
  close(l.f, 0.3636, "ROUGE-L F1");
});

// ---- 8.2.1 and 8.2.2 heatmaps and attention ----

test("valueToT: 3 on [0, 12] gives t 0.25; -0.1 on [-0.2, 0.2] diverging gives t 0.5 on the negative side", () => {
  assert.equal(valueToT(3, [0, 12]).t, 0.25);
  const neg = valueToT(-0.1, [-0.2, 0.2], { diverging: true });
  assert.equal(neg.t, 0.5);
  assert.equal(neg.side, "neg");
});

test("confusion S/N over ten emails: [[3,1],[1,5]]; row-normalised [[0.75,0.25],[0.1667,0.8333]]; column-normalised [[0.75,0.1667],[0.25,0.8333]]", () => {
  // Ten emails: four true S (three read as S, one as N), six true N (one read as S, five as N). Only the counts matter.
  const truth = ["S", "S", "S", "S", "N", "N", "N", "N", "N", "N"];
  const pred = ["S", "S", "S", "N", "S", "N", "N", "N", "N", "N"];
  const C = confusionMatrix(truth, pred, ["S", "N"]);
  assert.deepEqual(C, [[3, 1], [1, 5]]);
  const R = rowNormalise(C);
  close(R[0][0], 0.75, "row S, S");
  close(R[0][1], 0.25, "row S, N");
  close(R[1][0], 0.1667, "row N, S");
  close(R[1][1], 0.8333, "row N, N");
  const K = colNormalise(C);
  close(K[0][0], 0.75, "col S, S");
  close(K[0][1], 0.1667, "col S, N");
  close(K[1][0], 0.25, "col N, S");
  close(K[1][1], 0.8333, "col N, N");
});

test("attention with Q = K = I, V = [[2,0],[0,4]]: weights [[0.6698, 0.3302], [0.3302, 0.6698]], output [[1.3395, 1.3210], [0.6605, 2.6790]]", () => {
  const I = [[1, 0], [0, 1]];
  const r = attention(I, I, [[2, 0], [0, 4]]);
  const W = [[0.6698, 0.3302], [0.3302, 0.6698]];
  const O = [[1.3395, 1.3210], [0.6605, 2.6790]];
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      close(r.weights[i][j], W[i][j], `weight ${i}${j}`);
      close(r.output[i][j], O[i][j], `output ${i}${j}`);
    }
});

test("8.2.2 compute: q = [1, 1], keys [1, 1] and [1, -1], d_k 2: scores [2, 0], scaled [1.4142, 0], weight on key 1 = softmax([sqrt 2, 0])[0] = 0.8044", () => {
  const r = attention([[1, 1]], [[1, 1], [1, -1]], [[1, 0], [0, 1]]);
  assert.deepEqual(r.scores, [[2, 0]]);
  close(r.scaled[0][0], Math.SQRT2, "scaled score", 1e-12);
  close(r.weights[0][0], 0.8044, "weight on key 1");
  close(softmax([Math.SQRT2, 0])[0], 0.8044, "softmax of sqrt 2 and 0");
});

// ---- 8.2.3 Shapley and occlusion ----

// Two-player games, v(members) read from a table keyed by the sorted member names.
const game = (table) => (members) => table[[...members].sort().join("+")];

test("shapley and occlusion on 'not bad' (v none 0.50, not 0.40, bad 0.15, both 0.70): phi 0.225, -0.025 (sum 0.20); occlusion 0.55, 0.30", () => {
  const v = game({ "": 0.5, not: 0.4, bad: 0.15, "bad+not": 0.7 });
  const s = shapley(["not", "bad"], v);
  close(s.none, 0.5, "v(none)");
  close(s.all, 0.7, "v(both)");
  close(s.phi[0], 0.225, "phi not");
  close(s.phi[1], -0.025, "phi bad");
  close(s.sum, 0.2, "sum of phi equals the shift");
  const o = occlusion(["not", "bad"], v);
  close(o[0], 0.55, "occlusion not");
  close(o[1], 0.3, "occlusion bad");
});

test("shapley and occlusion on a, b (v none 0.30, a 0.60, b 0.50, both 0.90): phi 0.35, 0.25; occlusion 0.40, 0.30", () => {
  const v = game({ "": 0.3, a: 0.6, b: 0.5, "a+b": 0.9 });
  const s = shapley(["a", "b"], v);
  close(s.phi[0], 0.35, "phi a");
  close(s.phi[1], 0.25, "phi b");
  const o = occlusion(["a", "b"], v);
  close(o[0], 0.4, "occlusion a");
  close(o[1], 0.3, "occlusion b");
});

test("8.2.3 compute: v none 0.20, a 0.50, b 0.40, both 0.90: Shapley value of a = 0.4000", () => {
  const v = game({ "": 0.2, a: 0.5, b: 0.4, "a+b": 0.9 });
  close(shapley(["a", "b"], v).phi[0], 0.4, "Shapley of a");
});

// ---- 8.3.2 group rates and fairness gaps ----

// The three 8.3.2 tables: exam, variant (DP 0.36) and perfect (DP 0.30). Each group has n = 100.
const EXAM = { A: { tp: 30, fp: 10, fn: 20, tn: 40 }, B: { tp: 12, fp: 4, fn: 18, tn: 66 } };
const VARIANT = { A: { tp: 40, fp: 20, fn: 10, tn: 30 }, B: { tp: 18, fp: 6, fn: 12, tn: 64 } };
const PERFECT = { A: { tp: 50, fp: 0, fn: 0, tn: 50 }, B: { tp: 20, fp: 0, fn: 0, tn: 80 } };

test("exam table: selection 0.40 and 0.16, DP 0.24, EO 0.20, FPR gap 0.1429, PP 0, four-fifths ratio 0.40", () => {
  const ra = groupRates(EXAM.A);
  const rb = groupRates(EXAM.B);
  close(ra.selection, 0.4, "selection A");
  close(rb.selection, 0.16, "selection B");
  close(ra.tpr, 0.6, "TPR A");
  close(rb.tpr, 0.4, "TPR B");
  const g = fairnessGaps(EXAM.A, EXAM.B);
  close(g.demographicParity, 0.24, "DP");
  close(g.equalOpportunity, 0.2, "EO");
  close(g.fprGap, 0.1429, "FPR gap");
  close(g.predictiveParity, 0, "PP");
  close(g.disparateImpact, 0.4, "ratio");
  const w = withinTolerance(g, 0.05);
  assert.equal(w.demographicParity, false);
  assert.equal(w.equalOpportunity, false);
  assert.equal(w.predictiveParity, true);
  assert.equal(w.fourFifths, false);
});

test("variant table: DP 0.36, EO 0.20, PP -0.0833; perfect table: DP 0.30", () => {
  const v = fairnessGaps(VARIANT.A, VARIANT.B);
  close(v.demographicParity, 0.36, "variant DP");
  close(v.equalOpportunity, 0.2, "variant EO");
  close(v.predictiveParity, -0.0833, "variant PP");
  close(fairnessGaps(PERFECT.A, PERFECT.B).demographicParity, 0.3, "perfect DP");
});

test("8.3.2 compute: TPR A 20/30, B 8/20; equal opportunity gap A minus B = 0.2667", () => {
  const A = { tp: 20, fp: 10, fn: 10, tn: 60 };
  const B = { tp: 8, fp: 2, fn: 12, tn: 78 };
  close(groupRates(A).tpr, 0.6667, "TPR A");
  close(groupRates(B).tpr, 0.4, "TPR B");
  close(fairnessGaps(A, B).equalOpportunity, 0.2667, "EO gap");
});

test("8.3.2 new problem: DP 0.10, EO 0.20, PP 0.20, four-fifths ratio 0.6667 (fails the 0.8 rule)", () => {
  const A = { tp: 24, fp: 6, fn: 6, tn: 64 };
  const B = { tp: 12, fp: 8, fn: 8, tn: 72 };
  const g = fairnessGaps(A, B);
  close(g.demographicParity, 0.1, "DP");
  close(g.equalOpportunity, 0.2, "EO");
  close(g.predictiveParity, 0.2, "PP");
  close(g.disparateImpact, 0.6667, "ratio");
  assert.equal(withinTolerance(g, 0.05).fourFifths, false);
});

test("impliedFpr with TPR = PPV = 0.8: base 0.3 gives 0.0857, base 0.6 gives 0.30", () => {
  close(impliedFpr(0.3, 0.8, 0.8), 0.0857, "base 0.3");
  close(impliedFpr(0.6, 0.8, 0.8), 0.3, "base 0.6");
});
