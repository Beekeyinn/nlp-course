// node:test for js/core/prompting.js (Unit 6, 6.1 temperature and self-consistency arithmetic). Expected values are hand-written; each test shows its arithmetic.
// Golden rows are printed to 4 decimals, so they are checked at tolerance 5e-5.
import assert from "node:assert/strict";
import { test } from "node:test";
import { softmax } from "../../js/core/attention.js";
import { majorityVoteProb, softmaxT } from "../../js/core/prompting.js";

const DP4 = 5e-5;
const near = (actual, expected, tol = 1e-12) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not ${expected} (tol ${tol})`);
const arrNear = (actual, expected, tol = 1e-12) => {
  assert.equal(actual.length, expected.length);
  expected.forEach((e, i) => near(actual[i], e, tol));
};

test("softmaxT golden on [2, 1, 0.1] at T = 1 and T = 0.5", () => {
  arrNear(softmaxT([2, 1, 0.1], 1), [0.6590, 0.2424, 0.0986], DP4);
  arrNear(softmaxT([2, 1, 0.1], 0.5), [0.8638, 0.1169, 0.0193], DP4);
});

test("softmaxT at T = 1 is plain softmax, and T defaults to 1", () => {
  const z = [2, 1, 0.1];
  arrNear(softmaxT(z, 1), softmax(z));
  arrNear(softmaxT(z), softmax(z));
});

test("softmaxT divides the logits by T before the softmax (T = 0.5 doubles them)", () => {
  arrNear(softmaxT([2, 1, 0.1], 0.5), softmax([4, 2, 0.2]));
});

test("softmaxT gives a NaN row for T <= 0 or non-finite T, and never throws", () => {
  for (const T of [0, -2, NaN, Infinity]) {
    const row = softmaxT([1, 2], T);
    assert.equal(row.length, 2, `T = ${T}`);
    assert.ok(row.every(Number.isNaN), `T = ${T}`);
  }
});

test("softmaxT rows sum to 1 for every valid T", () => {
  for (const T of [0.1, 0.5, 1, 3, 20]) {
    const total = softmaxT([2, 1, 0.1, -4], T).reduce((a, b) => a + b, 0);
    near(total, 1, 1e-12);
  }
});

test("majorityVoteProb hand case: p = 0.7, n = 3 is 3(0.49)(0.3) + 0.343 = 0.784", () => {
  near(majorityVoteProb(0.7, 3), 3 * 0.49 * 0.3 + 0.343, 1e-12);
  near(majorityVoteProb(0.7, 3), 0.784, 1e-12);
});

test("majorityVoteProb golden: p = 0.6, n = 5 is 0.6826", () => {
  // 10(0.6^3)(0.4^2) + 5(0.6^4)(0.4) + 0.6^5 = 0.3456 + 0.2592 + 0.07776
  near(majorityVoteProb(0.6, 5), 0.6826, DP4);
  near(majorityVoteProb(0.6, 5), 0.3456 + 0.2592 + 0.07776, 1e-12);
});

test("majorityVoteProb with one voter is just p", () => {
  for (const p of [0, 0.3, 0.7, 1]) near(majorityVoteProb(p, 1), p, 1e-12);
});

test("majorityVoteProb at p = 0 gives 0 and at p = 1 gives 1 for an odd n", () => {
  near(majorityVoteProb(0, 3), 0, 1e-12);
  near(majorityVoteProb(1, 3), 1, 1e-12);
});

test("majorityVoteProb is 0.5 at p = 0.5 for an odd n (symmetry)", () => {
  near(majorityVoteProb(0.5, 3), 0.5, 1e-12);
  near(majorityVoteProb(0.5, 5), 0.5, 1e-12);
});

test("majorityVoteProb amplifies when p > 0.5 (3 votes at 0.7 beat one vote)", () => {
  assert.ok(majorityVoteProb(0.7, 3) > 0.7);
});

test("majorityVoteProb with odd n is non-decreasing in p", () => {
  let prev = -Infinity;
  for (let i = 0; i <= 20; i++) {
    const v = majorityVoteProb(i / 20, 5);
    assert.ok(v >= prev - 1e-12, `p = ${i / 20}`);
    prev = v;
  }
});

test("majorityVoteProb even n: a tie earns 0.5 credit by default, so two voters give exactly p", () => {
  // n = 2: p^2 + 0.5 x 2p(1-p) = p
  for (const p of [0.3, 0.5, 0.6]) near(majorityVoteProb(p, 2), p, 1e-12);
});

test("majorityVoteProb even n: tie credit changes the answer (p = 0.6, n = 4)", () => {
  // P(3 or 4 right) = 4(0.6^3)(0.4) + 0.6^4 = 0.4752; P(2 right) = 6(0.36)(0.16) = 0.3456
  near(majorityVoteProb(0.6, 4), 0.4752 + 0.5 * 0.3456, 1e-12);
  near(majorityVoteProb(0.6, 4, { tie: 0 }), 0.4752, 1e-12);
  near(majorityVoteProb(0.6, 4, { tie: 1 }), 0.4752 + 0.3456, 1e-12);
});

test("majorityVoteProb gives NaN for p outside [0, 1], a bad n, or a tie outside [0, 1]", () => {
  for (const p of [-0.1, 1.1, NaN]) assert.ok(Number.isNaN(majorityVoteProb(p, 3)), `p = ${p}`);
  for (const n of [0, -1, 1.5, NaN]) assert.ok(Number.isNaN(majorityVoteProb(0.6, n)), `n = ${n}`);
  for (const tie of [-0.1, 1.1]) assert.ok(Number.isNaN(majorityVoteProb(0.6, 4, { tie })), `tie = ${tie}`);
});
