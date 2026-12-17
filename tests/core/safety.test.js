// Tests safety.js. Values hand-computed, math inline.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as safety from "../../js/core/safety.js";
import * as barrel from "../../js/units/u9/compute.js";
import { co2Kg, mean, sampleStd, trainingEnergyKwh } from "../../js/core/ethics.js";

const { activeFraction, chain, deadline, effectSize, faithfulness, groupSizes, hallucinationRate, kAnonymity, laplaceDensity, laplaceScale, patchCount, pooledRate, rate, stepSuccess, successCurve } = safety;

const close = (actual, expected, tol = 5e-5) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} vs ${expected}`);
const closeAll = (actual, expected, tol) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((a, i) => close(a, expected[i], tol));
};

test("effectSize: worked example X [0.3, 0.1], Y [-0.2, 0]", () => {
  // means 0.2 and -0.1, diff 0.3; all scores mean 0.05, squares 0.0625+0.0025+0.0625+0.0025 = 0.13, /3 = 0.04333, std 0.2082
  close(sampleStd([0.3, 0.1, -0.2, 0]), 0.2082);
  close(effectSize([0.3, 0.1], [-0.2, 0]), 0.3 / Math.sqrt(0.13 / 3));
  close(effectSize([0.3, 0.1], [-0.2, 0]), 1.4412);
});

test("effectSize: check key and distractors for X [0.4, 0.2], Y [0, -0.2]", () => {
  // means 0.3 and -0.1, diff 0.4; all mean 0.1, squares 0.09+0.01+0.01+0.09 = 0.2
  const sX = [0.4, 0.2];
  const sY = [0, -0.2];
  close(sampleStd([...sX, ...sY]), 0.2582); // sqrt(0.2 / 3)
  close(effectSize(sX, sY), 1.5492); // 0.4 / 0.2582
  close(0.4 / (sampleStd([...sX, ...sY]) * Math.sqrt(3 / 4)), 1.7889); // population std = sample std x sqrt((n-1)/n) = 0.2236
  close(mean(sX) - mean(sY), 0.4); // mean difference not divided
});

test("effectSize: all-equal scores give a non-finite value", () => {
  assert.equal(Number.isFinite(effectSize([0.5, 0.5], [0.5, 0.5])), false);
});

test("kAnonymity is the smallest group", () => {
  assert.equal(kAnonymity([3, 2, 1]), 1);
  assert.equal(kAnonymity([3, 3]), 3);
  assert.equal(kAnonymity([5, 4, 2]), 2);
  assert.equal(Number.isFinite(kAnonymity([])), false); // Math.min() of nothing is Infinity
});

test("groupSizes: six records, four generalisation states", () => {
  // R1-R3 (30-39, 44600), R4-R5 (40-49, 44600), R6 (50-59, 44700)
  const rec = (age, post) => [age, post];
  const none = [rec("30-39", "44600"), rec("30-39", "44600"), rec("30-39", "44600"), rec("40-49", "44600"), rec("40-49", "44600"), rec("50-59", "44700")];
  const widen = (a) => (a === "40-49" || a === "50-59" ? "40-59" : a);
  const ageOnly = none.map(([a, p]) => rec(widen(a), p)); // R4,R5 (40-59,44600) and R6 (40-59,44700): 3, 2, 1
  const postOnly = none.map(([a]) => rec(a, "44xxx")); // age still splits 30-39, 40-49, 50-59: 3, 2, 1
  const both = none.map(([a]) => rec(widen(a), "44xxx")); // 30-39 x3 and 40-59 x3
  assert.deepEqual(groupSizes(none), [3, 2, 1]);
  assert.deepEqual(groupSizes(ageOnly), [3, 2, 1]);
  assert.deepEqual(groupSizes(postOnly), [3, 2, 1]);
  assert.deepEqual(groupSizes(both), [3, 3]);
  assert.equal(kAnonymity(groupSizes(none)), 1);
  assert.equal(kAnonymity(groupSizes(both)), 3);
});

test("groupSizes: first-seen order, all columns compared, edge cases", () => {
  assert.deepEqual(groupSizes([["b", "x"], ["a", "x"], ["b", "x"], ["b", "y"]]), [2, 1, 1]);
  assert.deepEqual(groupSizes([]), []);
  assert.throws(() => groupSizes([["a", "b"], ["a"]]), /groupSizes/);
});

test("laplaceScale and laplaceDensity", () => {
  assert.equal(laplaceScale(1, 0.5), 2); // 1 / 0.5
  assert.equal(laplaceScale(1, 1), 1);
  assert.equal(laplaceScale(1, 0.25), 4);
  assert.equal(Number.isFinite(laplaceScale(1, 0)), false);
  // b 2: exp(-x/2) / 4 at x 0, 1, 2, 3
  closeAll([0, 1, 2, 3].map((x) => laplaceDensity(x, 2)), [0.25, 0.1516, 0.092, 0.0558]);
  close(laplaceDensity(0, 1), 0.5); // 1 / (2 * 1)
  close(laplaceDensity(-1, 2), laplaceDensity(1, 2)); // symmetric
});

test("faithfulness and hallucinationRate: 4 of 5 claims", () => {
  close(faithfulness(4, 5), 0.8);
  close(hallucinationRate(0.8), 0.2); // 1 - 0.8
  close(rate(84, 100), 0.84);
});

test("chain: stage reliabilities multiply", () => {
  close(chain(0.9, 0.95), 0.855);
  close(chain(0.85, 0.9), 0.765);
  close(chain(0.8, 0.9), 0.72);
  assert.equal(chain(), 1);
});

test("9.2.1 compute: 0.85 x 0.9 key and distractors", () => {
  close(chain(0.85, 0.9), 0.765); // key
  close(mean([0.85, 0.9]), 0.875); // averaged the stages
  close(1 - chain(0.85, 0.9), 0.235); // failure rate
});

test("stepSuccess and successCurve", () => {
  closeAll([5, 10, 20].map((n) => stepSuccess(0.95, n)), [0.7738, 0.5987, 0.3585]);
  closeAll([5, 10, 20].map((n) => stepSuccess(0.99, n)), [0.951, 0.9044, 0.8179]);
  closeAll([4, 5].map((n) => stepSuccess(0.9, n)), [0.6561, 0.5905]);
  const curve = successCurve(0.95, 20);
  assert.equal(curve.length, 20);
  close(curve[0], 0.95); // p^1
  close(curve[4], 0.7738); // p^5
  close(curve[9], 0.5987); // p^10
  close(curve[19], 0.3585); // p^20
  curve.forEach((v, i) => assert.equal(v, stepSuccess(0.95, i + 1)));
  assert.deepEqual(successCurve(0.5, 3), [0.5, 0.25, 0.125]);
  assert.deepEqual(successCurve(0.9, 1), [0.9]);
  assert.throws(() => successCurve(0.9, 0), /successCurve/);
  assert.throws(() => successCurve(0.9, 2.5), /successCurve/);
  assert.throws(() => successCurve(0.9, -3), /successCurve/);
  assert.throws(() => successCurve(0.9, NaN), /successCurve/);
});

test("9.3.2 compute: p 0.9, n 4 key and distractors", () => {
  close(stepSuccess(0.9, 4), 0.6561); // 0.9^4
  close(stepSuccess(0.9, 1), 0.9); // one step
  close(1 - stepSuccess(0.9, 4), 0.3439); // some step fails
});

test("patchCount and activeFraction", () => {
  assert.equal(patchCount(224, 224, 16), 196); // 14 x 14
  assert.equal(3 * patchCount(224, 224, 16), 588);
  assert.equal(patchCount(160, 224, 16), 140); // 10 x 14, key of 9.3.1 compute
  assert.equal(patchCount(160, 160, 16), 100); // height used twice
  assert.equal(activeFraction(2, 8), 0.25);
  assert.equal(activeFraction(2, 16), 0.125);
});

test("deadline and rate", () => {
  assert.equal(deadline(5, 10), 15);
  assert.equal(Number.isNaN(rate(0, 0)), true);
  assert.equal(rate(0, 5), 0);
});

test("pooledRate: routine and sensitive tasks", () => {
  // 82 + 2 = 84 helpful of 95 + 5 = 100
  const a = pooledRate([{ k: 82, n: 95 }, { k: 2, n: 5 }]);
  close(a.overall, 0.84);
  closeAll(a.byGroup, [0.8632, 0.4]); // 82/95 and 2/5
  close(a.meanOfRates, mean([rate(82, 95), rate(2, 5)]));
  // 45 + 3 = 48 of 50 + 10 = 60 is 0.8; mean of 0.9 and 0.3 is 0.6
  const b = pooledRate([{ k: 45, n: 50 }, { k: 3, n: 10 }]);
  close(b.overall, 0.8);
  closeAll(b.byGroup, [0.9, 0.3]);
  close(b.meanOfRates, 0.6);
  close(rate(3, 10), 0.3); // sensitive only distractor
  close(rate(45, 50), 0.9); // routine only distractor
});

test("pooledRate: empty totals give NaN", () => {
  const z = pooledRate([{ k: 0, n: 0 }, { k: 3, n: 0 }]);
  assert.equal(Number.isNaN(z.overall), true);
  assert.equal(Number.isNaN(z.byGroup[0]), true);
  assert.equal(Number.isNaN(z.byGroup[1]), true);
  assert.equal(Number.isNaN(z.meanOfRates), true);
  const half = pooledRate([{ k: 1, n: 2 }, { k: 0, n: 0 }]);
  close(half.overall, 0.5);
  assert.equal(Number.isNaN(half.byGroup[1]), true);
  assert.equal(Number.isNaN(half.meanOfRates), true); // one NaN group poisons the mean
  assert.equal(Number.isNaN(pooledRate([]).overall), true);
});

test("9.1.1 and 9.1.3 and 9.2.2 compute keys", () => {
  assert.equal(laplaceScale(1, 0.25), 4); // 9.1.3 key
  // 9.2.2: 4 GPUs x 0.3 kW x 50 h x 1.5 = 90 kWh, x 450 g / 1000 = 40.5 kg
  const kwh = trainingEnergyKwh({ gpus: 4, watts: 300, hours: 50, pue: 1.5 });
  close(kwh, 90); // stopped at kWh
  close(co2Kg(kwh, 450), 40.5); // key
  close(co2Kg(trainingEnergyKwh({ gpus: 4, watts: 300, hours: 50, pue: 1 }), 450), 27); // PUE dropped
  close(co2Kg(4 * 300 * 50 * 1.5, 450), 40500); // watts not divided
});

test("9.3.3 compute: 45/50 and 3/10 overall helpful rate", () => {
  close(pooledRate([{ k: 45, n: 50 }, { k: 3, n: 10 }]).overall, 0.8); // 48/60
  close(rate(48, 60), 0.8);
});

test("js/units/u9/compute.js re-exports the same function objects", () => {
  const names = ["activeFraction", "chain", "deadline", "effectSize", "faithfulness", "hallucinationRate", "kAnonymity", "laplaceDensity", "laplaceScale", "patchCount", "rate", "stepSuccess"];
  assert.deepEqual(Object.keys(barrel).sort(), [...names].sort());
  for (const name of names) assert.equal(barrel[name], safety[name], name);
});
