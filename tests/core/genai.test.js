// node:test for js/core/genai.js (Unit 6, 6.1 decoding and prompt arithmetic). Expected values are hand-written; each test shows its arithmetic.
// Golden rows are printed to 4 decimals, so they are checked at tolerance 5e-5.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as core from "../../js/core/genai.js";

const DP4 = 5e-5;
const near = (actual, expected, tol = 1e-12) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not ${expected} (tol ${tol})`);
const arrNear = (actual, expected, tol = 1e-12) => {
  assert.equal(actual.length, expected.length);
  expected.forEach((e, i) => near(actual[i], e, tol));
};

test("tempSoftmax golden on [2, 1, 0.1] at T = 1 and T = 0.5", () => {
  arrNear(core.tempSoftmax([2, 1, 0.1], 1), [0.6590, 0.2424, 0.0986], DP4);
  arrNear(core.tempSoftmax([2, 1, 0.1], 0.5), [0.8638, 0.1169, 0.0193], DP4);
});

test("tempSoftmax at T = 1 is exp(z) / sum exp(z), and the default T is 1", () => {
  const z = [2, 1, 0.1];
  const e = z.map(Math.exp);
  const sum = e.reduce((a, b) => a + b, 0);
  arrNear(core.tempSoftmax(z), e.map((x) => x / sum));
  arrNear(core.tempSoftmax(z), core.tempSoftmax(z, 1));
});

test("tempSoftmax: a lower T sharpens the top probability and every row sums to 1", () => {
  const z = [2, 1, 0.1];
  assert.ok(core.tempSoftmax(z, 0.5)[0] > core.tempSoftmax(z, 1)[0]);
  for (const T of [0.25, 0.5, 1, 2, 10]) near(core.tempSoftmax(z, T).reduce((a, b) => a + b, 0), 1, 1e-12);
});

test("tempSoftmax gives a NaN row for T <= 0 or non-finite T, never a silent T = 1", () => {
  for (const T of [0, -1, NaN, Infinity]) {
    const row = core.tempSoftmax([2, 1, 0.1], T);
    assert.equal(row.length, 3, `T = ${T}`);
    assert.ok(row.every(Number.isNaN), `T = ${T}`);
  }
});

test("topK hand case: [0.5, 0.3, 0.2] with k = 2 keeps 0 and 1, mass 0.8, renormalised to 0.625 and 0.375", () => {
  const r = core.topK([0.5, 0.3, 0.2], 2);
  assert.deepEqual(r.keep, [0, 1]);
  near(r.mass, 0.8);
  arrNear(r.probs, [0.625, 0.375, 0]);
});

test("topK breaks ties by the lower index first", () => {
  assert.deepEqual(core.topK([0.4, 0.4, 0.2], 1).keep, [0]);
  assert.deepEqual(core.topK([0.2, 0.4, 0.4], 1).keep, [1]);
  assert.deepEqual(core.topK([0.2, 0.4, 0.4], 2).keep, [1, 2]);
});

test("topK with k at or above the vocabulary keeps everything, and a fractional k is floored", () => {
  arrNear(core.topK([0.5, 0.3, 0.2], 3).probs, [0.5, 0.3, 0.2]);
  arrNear(core.topK([0.5, 0.3, 0.2], 9).probs, [0.5, 0.3, 0.2]);
  assert.deepEqual(core.topK([0.5, 0.3, 0.2], 1.9).keep, [0]);
});

test("topK with k < 1 keeps nothing (mass 0)", () => {
  const r = core.topK([0.5, 0.3, 0.2], 0);
  assert.deepEqual(r.keep, []);
  assert.equal(r.mass, 0);
  assert.deepEqual(core.topK([0.5, 0.3, 0.2], -1).keep, []);
});

test.todo("topK with k < 1 returns NaN probs as its header says; the code returns all zeros (defect, see report)");

test("topP golden: [0.5, 0.3, 0.15, 0.05] at p = 0.8 keeps 2 tokens with mass 0.8", () => {
  const r = core.topP([0.5, 0.3, 0.15, 0.05], 0.8);
  assert.deepEqual(r.keep, [0, 1]);
  near(r.mass, 0.8);
  arrNear(r.probs, [0.625, 0.375, 0, 0]);
});

test("topP at p exactly on a cumulative boundary stops there (0.25 x 4 at p = 0.5 keeps 2)", () => {
  assert.deepEqual(core.topP([0.25, 0.25, 0.25, 0.25], 0.5).keep, [0, 1]);
});

test("topP at p <= 0 keeps only the single best token", () => {
  for (const p of [0, -1]) {
    const r = core.topP([0.5, 0.3, 0.15, 0.05], p);
    assert.deepEqual(r.keep, [0], `p = ${p}`);
    arrNear(r.probs, [1, 0, 0, 0]);
  }
});

test("topP at p >= 1 keeps every token, best first", () => {
  for (const p of [1, 2]) assert.deepEqual(core.topP([0.5, 0.3, 0.15, 0.05], p).keep, [0, 1, 2, 3], `p = ${p}`);
});

test("promptTokens golden: 30 + 4 x 25 + 20 = 150, and zero-shot (k = 0) is 30 + 20 = 50", () => {
  assert.equal(core.promptTokens({ instructions: 30, example: 25, query: 20 }, 4), 150);
  assert.equal(core.promptTokens({ instructions: 30, example: 25, query: 20 }, 0), 50);
});

test("promptTokens 6.1.2 worked prompt: 40 + 3 x 30 + 15 = 145", () => {
  assert.equal(core.promptTokens({ instructions: 40, example: 30, query: 15 }, 3), 145);
});

const budget = { window: 1024, instructions: 50, example: 40, query: 30, reserve: 200 };

test("maxExamples golden: window 1024, instructions 50, example 40, query 30, reserve 200 gives 18", () => {
  // (1024 - 50 - 30 - 200) / 40 = 744 / 40 = 18.6, floored to 18
  assert.equal(core.maxExamples(budget), 18);
});

test("maxExamples is the largest k whose prompt plus reserve fits the window", () => {
  const k = core.maxExamples(budget);
  assert.ok(core.promptTokens(budget, k) + budget.reserve <= budget.window);
  assert.ok(core.promptTokens(budget, k + 1) + budget.reserve > budget.window);
});

test("maxExamples gives 0 when nothing fits, and 1 when exactly one example fits", () => {
  assert.equal(core.maxExamples({ ...budget, window: 100 }), 0); // budget is negative
  assert.equal(core.maxExamples({ ...budget, window: 280 }), 0); // budget is exactly 0
  assert.equal(core.maxExamples({ ...budget, window: 320 }), 1); // budget is exactly 40
  assert.equal(core.maxExamples({ ...budget, example: 0 }), 0);
});

test("majorityVote on an empty list: no winner, zero votes, NaN share", () => {
  const r = core.majorityVote([]);
  assert.deepEqual(r.tally, []);
  assert.equal(r.winner, null);
  assert.equal(r.votes, 0);
  assert.ok(Number.isNaN(r.share));
});

test("majorityVote hand case: a, b, a gives winner a with 2 of 3 votes (share 2/3)", () => {
  const r = core.majorityVote(["a", "b", "a"]);
  assert.deepEqual(r.tally, [
    { answer: "a", votes: 2 },
    { answer: "b", votes: 1 },
  ]);
  assert.equal(r.winner, "a");
  assert.equal(r.votes, 2);
  near(r.share, 2 / 3);
});

test("majorityVote breaks a tie in favour of the answer seen first", () => {
  const r = core.majorityVote(["b", "a", "a", "b"]);
  assert.equal(r.winner, "b");
  assert.equal(r.votes, 2);
  near(r.share, 0.5);
  assert.deepEqual(
    r.tally.map((t) => t.answer),
    ["b", "a"],
  );
});

test("labUsable golden: 18 x 7 = 126 total, 126 - 12 = 114 usable", () => {
  assert.deepEqual(core.labUsable({ perBatch: 18, batches: 7, failed: 12 }), { total: 126, usable: 114 });
});

test("tutorPrice hand case: 20 x 2 x 10 = 400 gross, 20 percent off gives 80 saving and 320 pay", () => {
  assert.deepEqual(core.tutorPrice({ rate: 20, hoursPerWeek: 2, weeks: 10, discount: 0.2 }), { hours: 20, gross: 400, saving: 80, pay: 320 });
});
