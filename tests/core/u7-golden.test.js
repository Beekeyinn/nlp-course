// node:test golden pins for Unit 7 values that come from existing core (evaluation, attention, preprocessing, NFC).
// Expected values are hand-worked in each comment, then checked against the printed research (u7-research.md section 2).
import assert from "node:assert/strict";
import { test } from "node:test";
import { bleu, evalTokens, rougeN } from "../../js/core/evaluation.js";
import { softmax } from "../../js/core/attention.js";
import { bpeTrain, initWords, parseCorpus, textUnits, tokenCount, whitespaceTokenize } from "../../js/core/preprocessing.js";
import { DEFAULT_EN, DEFAULT_NE, TRAIN_TEXT } from "../../js/modules/preprocessing/data.js";

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const DP4 = 5e-5; // half a unit in the 4th decimal place

// 7.1.3 pair: candidate "I love Nepal a lot" (c = 5), reference "I love Nepal very much" (r = 5).
const T = (s) => evalTokens(s);
const CAND = T("I love Nepal a lot");
const REF = T("I love Nepal very much");

test("BLEU-2 on the 7.1.3 pair: P1 3/5, P2 2/4, BP 1, BLEU-2 sqrt(0.3) = 0.5477", () => {
  const r = bleu(CAND, [REF], { maxN: 2 });
  assert.equal(r.c, 5);
  assert.equal(r.r, 5);
  assert.deepEqual(r.orders.map((o) => [o.clipped, o.total]), [[3, 5], [2, 4]]);
  assert.equal(r.bp, 1);
  close(r.bleu, Math.sqrt(0.6 * 0.5), 1e-12, "BLEU-2 exact");
  close(r.bleu, 0.5477, DP4, "BLEU-2 printed");
});

test("BLEU-4 on the 7.1.3 pair is 0: no candidate 4-gram matches, so P4 = 0 and the geometric mean is 0", () => {
  const r = bleu(CAND, [REF], { maxN: 4 });
  assert.deepEqual([r.orders[3].clipped, r.orders[3].total], [0, 2]);
  assert.equal(r.bleu, 0);
});

test("BLEU-4 add-one on the 7.1.3 pair is 0.4949: P1 0.6, P2 3/5, P3 2/4, P4 1/3, geometric mean (0.06)^(1/4)", () => {
  // Add-one is applied for n >= 2 only: P2 (2+1)/(4+1) = 0.6, P3 (1+1)/(3+1) = 0.5, P4 (0+1)/(2+1) = 1/3.
  const r = bleu(CAND, [REF], { maxN: 4, smooth: "add1" });
  close(r.bleu, Math.pow(0.6 * 0.6 * 0.5 * (1 / 3), 1 / 4), 1e-12, "add-one exact");
  close(r.bleu, 0.4949, DP4, "add-one printed");
});

// Alternative pair: candidate "the cat sat on mat" (c = 5), reference "the cat sat on the mat" (r = 6).
test("BLEU-2 alternative: P1 5/5, P2 3/4, BP exp(1 - 6/5) = 0.8187, BLEU-2 0.7090", () => {
  const r = bleu(T("the cat sat on mat"), [T("the cat sat on the mat")], { maxN: 2 });
  assert.equal(r.c, 5);
  assert.equal(r.r, 6);
  assert.deepEqual(r.orders.map((o) => [o.clipped, o.total]), [[5, 5], [3, 4]]);
  close(r.bp, Math.exp(1 - 6 / 5), 1e-12, "BP exact");
  close(r.bp, 0.8187, DP4, "BP printed");
  close(r.bleu, Math.exp(1 - 6 / 5) * Math.sqrt(0.75), 1e-12, "BLEU-2 exact");
  close(r.bleu, 0.7090, DP4, "BLEU-2 printed");
});

// 7.1.4 pair: sentence 1 "Nepal has many tall mountains." against "Nepal is a land of tall mountains.".
test("ROUGE-1 on the 7.1.4 pair: match 3 (nepal, tall, mountains), P 3/5 = 0.6, R 3/7 = 0.4286, F1 0.5", () => {
  const r = rougeN(T("Nepal has many tall mountains."), T("Nepal is a land of tall mountains."), 1);
  assert.equal(r.match, 3);
  assert.equal(r.candTotal, 5);
  assert.equal(r.refTotal, 7);
  close(r.precision, 0.6, 1e-12, "P exact");
  close(r.recall, 3 / 7, 1e-12, "R exact");
  close(r.recall, 0.4286, DP4, "R printed");
  close(r.f, 0.5, 1e-12, "F1 exact");
});

// Cross-attention rows (decoder query row over encoder keys). Hand check, row 1: e^2.5 = 12.1825, sum = 2 x 12.1825 + 2 x 1 = 26.3650.
test("softmax over the 7.1.3 cross-attention rows at 4 dp", () => {
  const rows = [
    [[2.5, 2.5, 0, 0], [0.4621, 0.4621, 0.0379, 0.0379]],
    [[0, 0, 0.5, 3], [0.0421, 0.0421, 0.0695, 0.8463]],
    [[0, 0, 3, 0.5], [0.0421, 0.0421, 0.8463, 0.0695]],
  ];
  for (const [z, want] of rows) {
    const got = softmax(z);
    assert.equal(got.length, want.length);
    got.forEach((x, i) => close(x, want[i], DP4, `softmax(${z.join(",")})[${i}]`));
    close(got.reduce((t, x) => t + x, 0), 1, 1e-12, "row sums to 1");
  }
});

// textUnits: graphemes are the rule-based fallback (no segmenter), i.e. the research "clusters" column.
const UNIT_ROWS = [
  ["नेपाल", { words: 1, codePoints: 5, graphemes: 3, bytes: 15 }],
  ["सुन्दर", { words: 1, codePoints: 6, graphemes: 3, bytes: 18 }],
  ["देश", { words: 1, codePoints: 3, graphemes: 2, bytes: 9 }],
  ["हो", { words: 1, codePoints: 2, graphemes: 1, bytes: 6 }],
  ["नेपालको", { words: 1, codePoints: 7, graphemes: 4, bytes: 21 }],
  ["नेपालमा", { words: 1, codePoints: 7, graphemes: 4, bytes: 21 }],
  ["नेपाल सुन्दर देश हो", { words: 4, codePoints: 19, graphemes: 12, bytes: 51 }],
  ["मेरो देश नेपाल", { words: 3, codePoints: 14, graphemes: 9, bytes: 38 }],
];
for (const [text, want] of UNIT_ROWS) {
  test(`textUnits("${text}") gives ${JSON.stringify(want)}`, () => {
    const got = textUnits(text);
    assert.deepEqual({ words: got.words, codePoints: got.codePoints, graphemes: got.graphemes, bytes: got.bytes }, want);
    assert.equal(got.graphemesRules, want.graphemes);
  });
}

// Toy byte-level BPE (Nepali case): bytes as base symbols, no end marker, whitespace-split sentence.
// Hand check: with 0 merges the count is the non-space bytes: 51 bytes (textUnits) minus 3 spaces = 48.
const BYTE = { unit: "byte", endMarker: false };
const mergesOf = (key, k) => bpeTrain(initWords(parseCorpus(TRAIN_TEXT[key]), BYTE), k).merges;
const toyCount = (text, merges) => tokenCount(whitespaceTokenize(text), merges, BYTE);

test("toy BPE, English-only training, 30 merges: Nepali sentence 48, English sentence 5", () => {
  const merges = mergesOf("en", 30);
  assert.equal(merges.length, 30);
  assert.equal(toyCount(DEFAULT_NE, merges), 48);
  assert.equal(toyCount(DEFAULT_EN, merges), 5);
});

test("toy BPE, both languages, 60 merges: Nepali sentence 4, English sentence 5", () => {
  const merges = mergesOf("both", 60);
  assert.equal(merges.length, 60);
  assert.equal(toyCount(DEFAULT_NE, merges), 4);
  assert.equal(toyCount(DEFAULT_EN, merges), 5);
});

// Merge sweep on the "both" corpus, prefix of the 60 learned merges: [merges, Nepali tokens, English tokens].
test("toy BPE merge sweep, both corpus: 0 to 60 in steps of 10", () => {
  const merges = mergesOf("both", 60);
  const want = [
    [0, 48, 24],
    [10, 22, 22],
    [20, 20, 15],
    [30, 12, 15],
    [40, 12, 5],
    [50, 4, 5],
    [60, 4, 5],
  ];
  for (const [k, ne, en] of want) {
    assert.equal(toyCount(DEFAULT_NE, merges.slice(0, k)), ne, `Nepali at k=${k}`);
    assert.equal(toyCount(DEFAULT_EN, merges.slice(0, k)), en, `English at k=${k}`);
  }
});

// Engine NFC (the deva.js check uses the same call). U+0958 has a canonical decomposition, and NFC does not recompose it.
test("NFC of U+0958 is U+0915 U+093C", () => {
  const nfc = "क़".normalize("NFC");
  assert.deepEqual([...nfc].map((c) => c.codePointAt(0)), [0x0915, 0x093c]);
});
