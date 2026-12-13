// node:test for js/core/foundation.js: NLL, preference model, KL objective, scaling budget, MoE routing (Unit 5 values).
import assert from "node:assert/strict";
import { test } from "node:test";
import { klObjective, moeRoute, nll, preferenceLoss, preferenceProb, scalingBudget } from "../../js/core/foundation.js";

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
