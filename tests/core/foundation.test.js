// node:test for js/core/foundation.js: NLL, preference model, KL objective, scaling budget, MoE routing, SGD step, head params, mask recipe, span corruption, masked NLL, LoRA forward (Unit 5 values).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  headParams,
  klObjective,
  loraForward,
  maskRecipe,
  maskedNll,
  moeRoute,
  nll,
  preferenceLoss,
  preferenceProb,
  scalingBudget,
  sgdStep,
  spanCorrupt,
} from "../../js/core/foundation.js";
import { matrixRank } from "../../js/core/lm.js";

const near = (actual, expected, tol = 1e-3) => assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);
const relNear = (actual, expected, tol = 1e-6) => assert.ok(Math.abs(actual - expected) <= tol * Math.abs(expected), `expected ${expected}, got ${actual}`);

test("nll(0.62) = -ln 0.62 = 0.4780", () => {
  near(nll(0.62), 0.4780);
});

test("preferenceProb(2, 0.5) = sigmoid(1.5) = 0.8176", () => {
  near(preferenceProb(2, 0.5), 0.8176);
});

test("preferenceLoss(2, 0.5) = -ln 0.8176 = 0.2014", () => {
  near(preferenceLoss(2, 0.5), 0.2014);
});

test("klObjective with reward 2.0, beta 0.1, kl 3 = 1.7 (inputs from u5-3-2 data and checks)", () => {
  near(klObjective({ reward: 2.0, beta: 0.1, kl: 3 }), 1.7);
});

test("scalingBudget(7e9) gives D = 1.4e11 tokens and C = 5.88e21 FLOPs", () => {
  const b = scalingBudget(7e9);
  relNear(b.D, 1.4e11);
  relNear(b.C, 5.88e21);
});

test("moeRoute with 8 experts and top 2 gives a 0.25 share (inputs from u5-3-3 figure router scores)", () => {
  const router = [0.1, 1.2, -0.4, 0.3, 1.9, -1.0, 0.7, 0.2];
  const r = moeRoute(router, 2);
  assert.equal(r.share, 0.25);
  assert.deepEqual(r.chosen, [4, 1]);
});

test("sgdStep(0.5, 0.8, 0.01) = 0.5 - 0.008 = 0.492", () => {
  near(sgdStep(0.5, 0.8, 0.01), 0.492, 1e-12);
});

test("sgdStep([1, 2], [0.5, -1], 0.1) = [1 - 0.05, 2 + 0.1] = [0.95, 2.1]", () => {
  const out = sgdStep([1, 2], [0.5, -1], 0.1);
  near(out[0], 0.95, 1e-12);
  near(out[1], 2.1, 1e-12);
});

test("headParams(768, 3) = 768 * 3 + 3 = 2307", () => {
  assert.equal(headParams(768, 3), 2307);
});

test("headParams(1024, 5) = 1024 * 5 + 5 = 5125", () => {
  assert.equal(headParams(1024, 5), 5125);
});

test("maskRecipe(1000): chosen 150, mask 120, random 15, keep 15; parts add to chosen", () => {
  const r = maskRecipe(1000);
  near(r.chosen, 150, 1e-9);
  near(r.mask, 120, 1e-9);
  near(r.random, 15, 1e-9);
  near(r.keep, 15, 1e-9);
  near(r.mask + r.random + r.keep, r.chosen, 1e-9);
});

test("maskRecipe(200): chosen 30, mask 24, random 3, keep 3", () => {
  const r = maskRecipe(200);
  near(r.chosen, 30, 1e-9);
  near(r.mask, 24, 1e-9);
  near(r.random, 3, 1e-9);
  near(r.keep, 3, 1e-9);
});

const party = "Thank you for inviting me to your party last week .".split(" ");

test("spanCorrupt on the T5 paper sentence with spans [2,4) and [8,9)", () => {
  const { input, target } = spanCorrupt(party, [[2, 4], [8, 9]]);
  assert.equal(input.join(" "), "Thank you <X> me to your party <Y> week .");
  assert.equal(target.join(" "), "<X> for inviting <Y> last <Z>");
});

test("spanCorrupt with no spans keeps the input and targets one sentinel", () => {
  const { input, target } = spanCorrupt(party, []);
  assert.deepEqual(input, party);
  assert.deepEqual(target, ["<X>"]);
});

test("maskedNll([0.5, 0.25, 0.125], [1, 1, 1]): sum = (1 + 2 + 3) ln 2 = 6 ln 2 = 4.1589, mean = 2 ln 2 = 1.3863", () => {
  const r = maskedNll([0.5, 0.25, 0.125], [1, 1, 1]);
  near(r.sum, 4.1589, 1e-4);
  near(r.mean, 1.3863, 1e-4);
  assert.equal(r.count, 3);
});

test("maskedNll with no mask counts every token", () => {
  const r = maskedNll([0.5, 0.25, 0.125]);
  assert.equal(r.count, 3);
  near(r.mean, 1.3863, 1e-4);
});

test("maskedNll with mask [0, 1, 1]: sum = (2 + 3) ln 2, mean = 2.5 ln 2 = 1.7329", () => {
  const r = maskedNll([0.5, 0.25, 0.125], [0, 1, 1]);
  near(r.sum, 3.4657, 1e-4);
  near(r.mean, 1.7329, 1e-4);
  assert.equal(r.count, 2);
});

test("maskedNll with count 0 gives sum 0 and a NaN mean", () => {
  const r = maskedNll([0.5, 0.25], [0, 0]);
  assert.equal(r.count, 0);
  assert.equal(r.sum, 0);
  assert.ok(Number.isNaN(r.mean));
});

test("loraForward with B all zeros: update is zero and h equals base", () => {
  const W0 = [[1, 2], [3, 4]];
  const r = loraForward([[1], [1]], W0, [[0], [0]], [[5, 6]], 2, 1);
  assert.deepEqual(r.base, [[3], [7]]);
  assert.deepEqual(r.update, [[0], [0]]);
  assert.deepEqual(r.h, r.base);
});

// W0 = I, x = [1,2,3], B = [1,2,3]^T, A = [1,0,-1]; delta = B A, delta x = B (A x) = B (1 - 3) = [-2,-4,-6]; h = x + update = [-1,-2,-3].
const lora = () => loraForward([[1], [2], [3]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1], [2], [3]], [[1, 0, -1]], 1, 1);

test("loraForward hand check: update [-2,-4,-6], h [-1,-2,-3]", () => {
  const r = lora();
  assert.deepEqual(r.delta, [[1, 0, -1], [2, 0, -2], [3, 0, -3]]);
  assert.deepEqual(r.base, [[1], [2], [3]]);
  assert.deepEqual(r.update, [[-2], [-4], [-6]]);
  assert.deepEqual(r.h, [[-1], [-2], [-3]]);
  assert.deepEqual(r.merged, [[2, 0, -1], [2, 1, -2], [3, 0, -2]]);
});

test("loraForward: merged weights give the same h to 1e-12", () => {
  const r = lora();
  r.hMerged.forEach((row, i) => near(row[0], r.h[i][0], 1e-12));
});

test("loraForward: delta has rank <= r", () => {
  assert.ok(matrixRank(lora().delta) <= 1);
});

test("loraForward alpha 3, r 1: delta scales by 3, update = 3 [-2,-4,-6] = [-6,-12,-18], h = x + update = [-5,-10,-15]", () => {
  const r = loraForward([[1], [2], [3]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1], [2], [3]], [[1, 0, -1]], 3, 1);
  assert.deepEqual(r.update, [[-6], [-12], [-18]]);
  assert.deepEqual(r.h, [[-5], [-10], [-15]]);
});

test("loraForward alpha 1, r 2: delta scales by 1/2, update = [-1,-2,-3], h = [1,2,3] + update = [0,0,0]", () => {
  const r = loraForward([[1], [2], [3]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1], [2], [3]], [[1, 0, -1]], 1, 2);
  assert.deepEqual(r.update, [[-1], [-2], [-3]]);
  assert.deepEqual(r.h, [[0], [0], [0]]);
});

test("maskRecipe(10) stays unrounded: chosen 1.5, mask 1.2, random 0.15, keep 0.15", () => {
  const r = maskRecipe(10);
  near(r.chosen, 1.5, 1e-9);
  near(r.mask, 1.2, 1e-9);
  near(r.random, 0.15, 1e-9);
  near(r.keep, 0.15, 1e-9);
});

test("maskRecipe(100, 0.2, [0.5, 0.3, 0.2]): chosen 20, mask 10, random 6, keep 4", () => {
  const r = maskRecipe(100, 0.2, [0.5, 0.3, 0.2]);
  near(r.chosen, 20, 1e-9);
  near(r.mask, 10, 1e-9);
  near(r.random, 6, 1e-9);
  near(r.keep, 4, 1e-9);
});

test("spanCorrupt throws RangeError when spans fill the sentinels (3 spans, 3 default sentinels)", () => {
  assert.throws(() => spanCorrupt(party, [[0, 1], [2, 3], [4, 5]]), RangeError);
});

test("spanCorrupt throws RangeError for one span with one sentinel", () => {
  assert.throws(() => spanCorrupt(party, [[2, 4]], ["<X>"]), RangeError);
});

test("spanCorrupt with two spans and three sentinels still works", () => {
  const { target } = spanCorrupt(party, [[0, 1], [2, 3]], ["<X>", "<Y>", "<Z>"]);
  assert.equal(target.join(" "), "<X> Thank <Y> for <Z>");
});
