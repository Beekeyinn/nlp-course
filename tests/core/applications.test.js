// node:test for js/core/applications.js (Unit 7). Every expected value is written out by hand in the test; the 4 dp goldens match u7-research.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as core from "../../js/core/applications.js";
import { evalTokens, clipTable } from "../../js/core/evaluation.js";
import * as barrel from "../../js/units/u7/compute.js";

const near = (a, b, tol = 5e-5, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} ${a} vs ${b}`);
const nearAll = (a, b, tol = 5e-5) => {
  assert.equal(a.length, b.length);
  a.forEach((x, i) => near(x, b[i], tol, `[${i}]`));
};

// --- linear sentiment score ---
test("linearScore: z = 1.2 + 0.5 - 1.0 = 0.7, p = 1/(1+e^-0.7) = 0.6682", () => {
  const { z, p } = core.linearScore([1.2, 0.5, -1.0], 0);
  near(z, 0.7, 1e-12);
  near(p, 0.6682);
});
test("linearScore: alternative [0.9, -0.4, 0.6] gives z 1.1, p 0.7503; sigma(-z) 0.2497; drop the negative sign gives 0.8699", () => {
  const { z, p } = core.linearScore([0.9, -0.4, 0.6]);
  near(z, 1.1, 1e-12);
  near(p, 0.7503);
  near(core.sigmoid(-z), 0.2497);
  near(core.sigmoid(0.9 + 0.4 + 0.6), 0.8699);
});
test("linearScore: bias adds to z", () => near(core.linearScore([1], -1).z, 0, 1e-12));
test("sigmoid(0) is 0.5; sum([]) is 0", () => {
  assert.equal(core.sigmoid(0), 0.5);
  assert.equal(core.sum([]), 0);
});

// --- majority baseline ---
test("majorityBaseline: 90 positive, 10 negative gives n 100, accuracy 0.9, negative recall 0", () => {
  assert.deepEqual(core.majorityBaseline({ positive: 90, negative: 10 }), { n: 100, accuracy: 0.9, negativeRecall: 0 });
});
test("majorityBaseline: no negatives gives NaN recall", () => {
  const r = core.majorityBaseline({ positive: 5, negative: 0 });
  assert.equal(r.accuracy, 1);
  assert.ok(Number.isNaN(r.negativeRecall));
});

// --- span scoring ---
const starts = [0.1, 0.2, 0, 3.1, 0.4, 0];
const ends = [0, 0.1, 0, 0.5, 2.2, 0.3];
test("bestSpan: best is i 3, j 4, 3.1 + 2.2 = 5.3", () => {
  const b = core.bestSpan(starts, ends);
  assert.equal(b.i, 3);
  assert.equal(b.j, 4);
  near(b.score, 5.3, 1e-12);
});
test("legalSpans: competing spans 3..3 = 3.1 + 0.5 = 3.6 and 4..4 = 0.4 + 2.2 = 2.6 lose to 5.3", () => {
  const g = core.legalSpans(starts, ends);
  const at = (i, j) => g.find((s) => s.i === i && s.j === j).score;
  near(at(3, 3), 3.6, 1e-12);
  near(at(4, 4), 2.6, 1e-12);
});
test("bestSpan: a start after the end is never chosen", () => {
  const b = core.bestSpan([0, 9], [9, 0]);
  assert.ok(b.i <= b.j);
  assert.equal(b.score, 9);
});
test("bestSpan: tie keeps the first found (lower i)", () => {
  const b = core.bestSpan([1, 1], [1, 1]);
  assert.deepEqual([b.i, b.j], [0, 0]);
});
test("legalSpans([1,2],[3,4]): (0,0) 4, (0,1) 5, (1,1) 6, no (1,0), row order", () => {
  const g = core.legalSpans([1, 2], [3, 4]);
  assert.deepEqual(g, [
    { i: 0, j: 0, score: 4 },
    { i: 0, j: 1, score: 5 },
    { i: 1, j: 1, score: 6 },
  ]);
  assert.ok(!g.some((s) => s.i === 1 && s.j === 0));
});
test("legalSpans: maximum equals bestSpan on the 6-token passage; count n(n+1)/2 = 21", () => {
  const g = core.legalSpans(starts, ends);
  assert.equal(g.length, 21);
  const top = g.reduce((m, s) => (s.score > m.score ? s : m));
  assert.deepEqual(top, core.bestSpan(starts, ends));
});
test("legalSpans: throws when the lengths differ", () => {
  assert.throws(() => core.legalSpans([1, 2], [3]));
});

// --- token F1 ---
test("tokenF1: Everest vs Mount Everest gives common 1, P 1, R 0.5, F1 0.6667, EM 0", () => {
  const r = core.tokenF1("Everest", "Mount Everest");
  assert.deepEqual([r.common, r.predLen, r.goldLen, r.precision, r.recall, r.em], [1, 1, 2, 1, 0.5, 0]);
  near(r.f1, 0.6667);
});
test("tokenF1: Bagmati river bank vs Bagmati river gives P 2/3, R 1, F1 = 2*(2/3)*1/(5/3) = 0.8; arithmetic mean 0.8333 differs", () => {
  const r = core.tokenF1("Bagmati river bank", "Bagmati river");
  near(r.precision, 0.6667);
  assert.equal(r.recall, 1);
  near(r.f1, 0.8, 1e-12);
  near((r.precision + r.recall) / 2, 0.8333);
});
test("tokenF1: identical strings after normalising give EM 1, F1 1", () => {
  const r = core.tokenF1("Mount, Everest!", "mount everest");
  assert.equal(r.em, 1);
  assert.equal(r.f1, 1);
});
test("tokenF1: empty prediction gives F1 0, not NaN", () => {
  const r = core.tokenF1("", "x");
  assert.equal(r.f1, 0);
  assert.equal(r.precision, 0);
  assert.equal(r.recall, 0);
});
test("tokenF1: shared words count as a multiset", () => {
  assert.equal(core.tokenF1("a a", "a b").common, 1);
});
test("answerTokens: lower case, punctuation removed", () => assert.deepEqual(core.answerTokens("Mount, EVEREST!"), ["mount", "everest"]));
test("answerTokens: a Devanagari word keeps its vowel signs as one token", () => assert.deepEqual(core.answerTokens("नेपाल"), ["नेपाल"]));

// --- clipped pairs ---
test("clippedPairs: the cat sat on mat vs the cat sat on the mat, unigrams pair 5 and bigrams pair 3 (the cat, cat sat, sat on)", () => {
  const c = ["the", "cat", "sat", "on", "mat"];
  const r = ["the", "cat", "sat", "on", "the", "mat"];
  assert.deepEqual(core.clippedPairs(c, r, 1), [[0, 0], [1, 1], [2, 2], [3, 3], [4, 5]]);
  assert.deepEqual(core.clippedPairs(c, r, 2), [[0, 0], [1, 1], [2, 2]]);
});
test("clippedPairs: a repeated candidate word pairs once per reference copy (clipping)", () => {
  assert.deepEqual(core.clippedPairs(["the", "the", "the"], ["the", "cat", "the"], 1), [[0, 0], [1, 2]]);
});
test("clippedPairs: no overlap, a short side and n larger than the text give no pairs", () => {
  assert.deepEqual(core.clippedPairs(["a"], ["b"], 1), []);
  assert.deepEqual(core.clippedPairs([], ["b"], 1), []);
  assert.deepEqual(core.clippedPairs(["a", "b"], ["a", "b"], 3), []);
});
test("clippedPairs: pair count equals clipTable(...).clipped for n = 1 to 4", () => {
  const cases = [
    ["the cat sat on mat", "the cat sat on the mat"],
    ["I love Nepal a lot", "I love Nepal very much"],
    ["the the the the", "the cat the dog"],
    ["a b a b a b", "b a b a"],
  ];
  for (const [cand, ref] of cases) {
    const [c, r] = [evalTokens(cand), evalTokens(ref)];
    for (let n = 1; n <= 4; n++) assert.equal(core.clippedPairs(c, r, n).length, clipTable(c, [r], n).clipped, `${cand} / ${ref} n=${n}`);
  }
});

// --- BLEU and ROUGE wrappers ---
test("bleuOf maxN 2: I love Nepal a lot vs I love Nepal very much gives P1 3/5, P2 2/4, BP 1, BLEU 0.5477", () => {
  const b = core.bleuOf("I love Nepal a lot", "I love Nepal very much", { maxN: 2 });
  near(b.orders[0].p, 0.6, 1e-12);
  near(b.orders[1].p, 0.5, 1e-12);
  assert.equal(b.bp, 1);
  near(b.bleu, 0.5477);
});
test("bleuOf: BLEU-4 is 0 (no 4-gram match); add-one smoothing gives 0.4949", () => {
  assert.equal(core.bleuOf("I love Nepal a lot", "I love Nepal very much").bleu, 0);
  near(core.bleuOf("I love Nepal a lot", "I love Nepal very much", { smooth: "add1" }).bleu, 0.4949);
});
test("bleuOf maxN 2: alternative the cat sat on mat vs the cat sat on the mat gives 0.7090", () => {
  // P1 5/5 = 1, P2 3/4 = 0.75, c 5, r 6, BP = e^(1 - 6/5) = 0.8187, BLEU = 0.8187 * sqrt(0.75) = 0.7090
  const b = core.bleuOf("the cat sat on mat", "the cat sat on the mat", { maxN: 2 });
  near(b.orders[0].p, 1, 1e-12);
  near(b.orders[1].p, 0.75, 1e-12);
  near(b.bp, 0.8187);
  near(b.bleu, 0.709);
});
test("rougeOf n 1: sentence 1 vs the reference gives match 3, P 3/5 = 0.6, R 3/7 = 0.4286, F 0.5", () => {
  // shared words: nepal, tall, mountains
  const r = core.rougeOf("Nepal has many tall mountains.", "Nepal is a land of tall mountains.", 1);
  assert.equal(r.match, 3);
  near(r.precision, 0.6, 1e-12);
  near(r.recall, 0.4286);
  near(r.f, 0.5, 1e-12);
});

// --- frequency summary ---
const doc = ["Nepal has many tall mountains.", "Many people in Nepal visit the mountains for trekking and climbing.", "Kathmandu is the capital."];
const stop = ["a", "an", "the", "is", "are", "was", "were", "has", "have", "for", "of", "in", "to", "and", "by", "it", "its", "with", "on", "as"];
test("frequencyScores: counts nepal 2, many 2, mountains 2, rest 1; scores 7/4 = 1.75, 10/7 = 1.4286, 2/2 = 1; best 0", () => {
  const f = core.frequencyScores(doc, stop);
  for (const w of ["nepal", "many", "mountains"]) assert.equal(f.counts.get(w), 2);
  for (const w of ["tall", "people", "visit", "trekking", "climbing", "kathmandu", "capital"]) assert.equal(f.counts.get(w), 1);
  nearAll(f.scores, [1.75, 1.4286, 1]);
  assert.equal(f.best, 0);
  assert.deepEqual(f.content[0], ["nepal", "many", "tall", "mountains"]);
});
test("frequencyScores: alternative sentence 1 scores (2 + 1 + 2 + 1) / 4 = 1.5; sum 6; /5 = 1.2", () => {
  // rivers 2, farms 2; feed, nepal 1 ("in" is a stop word)
  const alt = ["Rivers feed farms in Nepal.", "Farms need rivers and rain.", "Rain falls in summer."];
  const f = core.frequencyScores(alt, stop);
  assert.deepEqual(f.content[0], ["rivers", "feed", "farms", "nepal"]);
  near(f.scores[0], 1.5, 1e-12);
  near(f.scores[0] * 4, 6, 1e-12);
});
test("frequencyScores: a Devanagari word is one content word, vowel signs kept", () => {
  const f = core.frequencyScores(["नेपाल सुन्दर", "नेपाल"], []);
  assert.deepEqual(f.content[0], ["नेपाल", "सुन्दर"]);
  assert.equal(f.counts.get("नेपाल"), 2);
});
test("frequencyScores: a sentence of only stop words scores 0, not NaN", () => {
  const f = core.frequencyScores(["the of", "Nepal Nepal"], stop);
  assert.equal(f.scores[0], 0);
  assert.equal(f.scores[1], 2);
  assert.equal(f.best, 1);
});

// --- dialogue ---
test("slotAccuracy [3,3,2,1] of 3 slots = 9/12 = 0.75; jointGoalAccuracy = 2 full turns of 4 = 0.5", () => {
  assert.equal(core.slotAccuracy([3, 3, 2, 1], 3), 0.75);
  assert.equal(core.jointGoalAccuracy([3, 3, 2, 1], 3), 0.5);
});
test("slotAccuracy alternative [3,2,3,3] = 11/12 = 0.9167; JGA 3/4 = 0.75; mean slots 2.75; error 1/12 = 0.0833", () => {
  near(core.slotAccuracy([3, 2, 3, 3], 3), 0.9167);
  assert.equal(core.jointGoalAccuracy([3, 2, 3, 3], 3), 0.75);
  assert.equal(core.sum([3, 2, 3, 3]) / 4, 2.75);
  near(1 - core.slotAccuracy([3, 2, 3, 3], 3), 0.0833);
});
test("jointGoalAccuracy never exceeds slotAccuracy", () => {
  for (const turns of [[3, 3, 3], [0, 1, 2], [3, 0, 3, 1]]) assert.ok(core.jointGoalAccuracy(turns, 3) <= core.slotAccuracy(turns, 3));
});

// --- multilingual sampling ---
test("languageShares [90,9,1]: alpha 1 [0.9, 0.09, 0.01]", () => nearAll(core.languageShares([90, 9, 1], 1), [0.9, 0.09, 0.01], 1e-12));
test("languageShares [90,9,1]: alpha 0.7, 0.5, 0.3", () => {
  nearAll(core.languageShares([90, 9, 1], 0.7), [0.8049, 0.1606, 0.0345]);
  nearAll(core.languageShares([90, 9, 1], 0.5), [0.7034, 0.2224, 0.0741]);
  nearAll(core.languageShares([90, 9, 1], 0.3), [0.568, 0.2847, 0.1473]);
});
test("languageShares: alpha 0 is uniform 1/3; shares always sum to 1", () => {
  nearAll(core.languageShares([90, 9, 1], 0), [1 / 3, 1 / 3, 1 / 3], 1e-12);
  for (const a of [0, 0.3, 0.5, 1]) near(core.sum(core.languageShares([90, 9, 1], a)), 1, 1e-12);
});
test("languageShares [64,36] alpha 0.5: 6/(8+6) = 0.4286; raw 0.36; alpha 0 gives 0.5", () => {
  const q = core.languageShares([64, 36], 0.5);
  near(q[0], 0.5714);
  near(q[1], 0.4286);
  near(core.languageShares([64, 36], 1)[1], 0.36, 1e-12);
  near(core.languageShares([64, 36], 0)[1], 0.5, 1e-12);
});

// --- transfer ---
test("transfer: gaps 0.9-0.82 = 0.08, 0.9-0.7 = 0.2; retention 0.82/0.9 = 0.9111, 0.7/0.9 = 0.7778", () => {
  near(core.transferGap(0.9, 0.82), 0.08, 1e-12);
  near(core.transferGap(0.9, 0.7), 0.2, 1e-12);
  near(core.retention(0.9, 0.82), 0.9111);
  near(core.retention(0.9, 0.7), 0.7778);
});
test("transfer alternative: English 0.85, Nepali 0.68 gives retention 0.8, gap 0.17, inverted 1.25, loss 0.2", () => {
  near(core.retention(0.85, 0.68), 0.8, 1e-12);
  near(core.transferGap(0.85, 0.68), 0.17, 1e-12);
  near(1 / core.retention(0.85, 0.68), 1.25, 1e-12);
  near(1 - core.retention(0.85, 0.68), 0.2, 1e-12);
});
test("retention(0, x) is not finite", () => assert.ok(!Number.isFinite(core.retention(0, 0.5))));

// --- side counts ---
test("sideCounts: w [1,1], b 0; en (1,1) right, ne (-1,0.5) = -0.5 wrong, ne negative (-1,-1) right: 2 of 3, ne 1 of 2", () => {
  const r = core.sideCounts([["en", true, 1, 1], ["ne", true, -1, 0.5], ["ne", false, -1, -1]], [1, 1], 0);
  assert.deepEqual(r, { right: 2, total: 3, byLang: { en: { right: 1, total: 1 }, ne: { right: 1, total: 2 } } });
});
test("sideCounts: a score of exactly 0 is the negative side; bias moves the line", () => {
  assert.equal(core.sideCounts([["en", true, 0, 0]], [1, 1], 0).right, 0);
  assert.equal(core.sideCounts([["en", false, 0, 0]], [1, 1], 0).right, 1);
  assert.equal(core.sideCounts([["en", true, -1, 0]], [1, 1], 2).right, 1); // -1 + 2 = 1 > 0
});
test("sideCounts: no points gives zero totals", () => assert.deepEqual(core.sideCounts([], [1, 1], 0), { right: 0, total: 0, byLang: {} }));

// --- vocabulary ---
test("vocabSizes: 3 stems, 2 suffixes gives word 3 * 3 = 9, subword 3 + 2 = 5", () => assert.deepEqual(core.vocabSizes(3, 2), { word: 9, subword: 5 }));

// --- barrel identity ---
const NAMES = ["sum", "sigmoid", "linearScore", "majorityBaseline", "bestSpan", "answerTokens", "tokenF1", "bleuOf", "rougeOf", "frequencyScores", "slotAccuracy", "jointGoalAccuracy", "languageShares", "transferGap", "retention", "vocabSizes"];
test("compute.js re-exports the same function objects as js/core/applications.js", () => {
  for (const n of NAMES) {
    assert.equal(typeof core[n], "function", n);
    assert.equal(barrel[n], core[n], n);
  }
});
test("compute.js exports only the 16 old names", () => assert.deepEqual(Object.keys(barrel).sort(), [...NAMES].sort()));
