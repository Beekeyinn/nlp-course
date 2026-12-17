// node:test for js/core/interpretability.js (Unit 8 maths moved from js/units/u8/calc.js). Every expected value is worked by hand in the test.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as core from "../../js/core/interpretability.js";
import * as calc from "../../js/units/u8/calc.js";

const near = (actual, expected, tol = 1e-12) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not ${expected} (tol ${tol})`);
const DP4 = 5e-5;

const MATHS = ["sigmoid", "deletion", "mixRows", "logit", "limeWeight", "subsetCount", "dropStats", "overallAccuracy", "pairGame", "shares"];

test("core exports exactly the ten maths names", () => {
  assert.deepEqual(Object.keys(core).sort(), [...MATHS].sort());
});

test("sigmoid: 0 -> 1/2, 0.7 -> 1/(1+e^-0.7) = 0.6682", () => {
  assert.equal(core.sigmoid(0), 0.5);
  near(core.sigmoid(0.7), 0.6682, DP4);
});

test("deletion golden: 0.92, 0.40, 0.85 -> comprehensiveness 0.92-0.40 = 0.52, sufficiency 0.92-0.85 = 0.07", () => {
  const d = core.deletion({ full: 0.92, withoutTop: 0.4, onlyTop: 0.85 });
  near(d.comprehensiveness, 0.52, 1e-9);
  near(d.sufficiency, 0.07, 1e-9);
});

test("deletion compute key: 0.88, 0.30, 0.80 -> comprehensiveness 0.88-0.30 = 0.5800, sufficiency 0.0800", () => {
  const d = core.deletion({ full: 0.88, withoutTop: 0.3, onlyTop: 0.8 });
  near(d.comprehensiveness, 0.58, 1e-9);
  near(d.sufficiency, 0.08, 1e-9);
});

test("deletion new 8.2.1 exam problem: P 0.95; X 0.35 and 0.90 -> 0.60 and 0.05; Y 0.88 and 0.40 -> 0.07 and 0.55", () => {
  const x = core.deletion({ full: 0.95, withoutTop: 0.35, onlyTop: 0.9 });
  near(x.comprehensiveness, 0.6, 1e-9);
  near(x.sufficiency, 0.05, 1e-9);
  const y = core.deletion({ full: 0.95, withoutTop: 0.88, onlyTop: 0.4 });
  near(y.comprehensiveness, 0.07, 1e-9);
  near(y.sufficiency, 0.55, 1e-9);
});

test("mixRows golden: A [2,0], B [0,2], D [1,1]", () => {
  const rows = [[2, 0], [0, 2], [1, 1]];
  // 0.5*2 + 0.5*0 = 1 ; 0.5*0 + 0.5*2 = 1
  assert.deepEqual(core.mixRows([0.5, 0.5, 0], rows), [1, 1]);
  // all weight on D
  assert.deepEqual(core.mixRows([0, 0, 1], rows), [1, 1]);
  // 0.25*2 + 0.25*0 + 0.5*1 = 1 ; 0.25*0 + 0.25*2 + 0.5*1 = 1
  assert.deepEqual(core.mixRows([0.25, 0.25, 0.5], rows), [1, 1]);
});

test("logit golden: weights [2.0, -1.5, 0], bias 0.2 -> z 0.7, p 0.6682; drop word 0 -> z -1.3, p 0.2142, occlusion 0.4540", () => {
  const m = { weights: [2.0, -1.5, 0], bias: 0.2 };
  near(core.logit(m), 0.7, 1e-12);
  near(core.sigmoid(core.logit(m)), 0.6682, DP4);
  const z = core.logit(m, [false, true, true]);
  near(z, -1.3, 1e-12);
  near(core.sigmoid(z), 0.2142, DP4);
  near(core.sigmoid(core.logit(m)) - core.sigmoid(z), 0.454, DP4);
});

test("logit: all words dropped leaves only the bias", () => {
  assert.equal(core.logit({ weights: [1, 2], bias: 0.5 }, [false, false]), 0.5);
});

test("limeWeight golden: sigma 0.5; d 0.25 -> e^-0.25, d 0.5 -> e^-1, d 1 -> e^-4", () => {
  near(core.limeWeight(0.25, 0.5), 0.7788, DP4);
  near(core.limeWeight(0.5, 0.5), 0.3679, DP4);
  near(core.limeWeight(1, 0.5), 0.0183, DP4);
  assert.equal(core.limeWeight(0, 0.5), 1);
});

test("subsetCount: 2^20 = 1,048,576 and 2^0 = 1", () => {
  assert.equal(core.subsetCount(20), 1048576);
  assert.equal(core.subsetCount(0), 1);
});

test("dropStats golden: clean 0.92, perturbed 0.78 -> absolute 0.14, relative 0.14/0.92 = 0.1522", () => {
  const d = core.dropStats({ clean: 0.92, perturbed: 0.78 });
  near(d.absolute, 0.14, 1e-12);
  near(d.relative, 0.1522, DP4);
});

test("dropStats: clean 0 gives a non-finite relative drop", () => {
  const d = core.dropStats({ clean: 0, perturbed: 0.5 });
  assert.equal(Number.isFinite(d.relative), false);
});

test("overallAccuracy golden: 900 at 0.95 and 100 at 0.50 -> (855 + 50) / 1000 = 0.905", () => {
  near(core.overallAccuracy([{ cases: 900, accuracy: 0.95 }, { cases: 100, accuracy: 0.5 }]), 0.905, 1e-12);
});

test("overallAccuracy compute key: 800 at 0.96 and 200 at 0.60 -> (768 + 120) / 1000 = 0.8880", () => {
  near(core.overallAccuracy([{ cases: 800, accuracy: 0.96 }, { cases: 200, accuracy: 0.6 }]), 0.888, 1e-12);
});

test("overallAccuracy: zero cases is not finite", () => {
  assert.equal(Number.isFinite(core.overallAccuracy([{ cases: 0, accuracy: 0.9 }, { cases: 0, accuracy: 0.5 }])), false);
});

test("pairGame: empty set -> baseline, one word -> its solo value, both -> both", () => {
  const v = core.pairGame({ words: ["a", "b"], baseline: 0.3, solo: [0.6, 0.5], both: 0.9 });
  assert.equal(v([]), 0.3);
  assert.equal(v(["a"]), 0.6);
  assert.equal(v(["b"]), 0.5);
  assert.equal(v(["a", "b"]), 0.9);
  assert.equal(v(["b", "a"]), 0.9);
});

test("pairGame: an unknown single word has no solo value and returns undefined", () => {
  const v = core.pairGame({ words: ["a", "b"], baseline: 0.3, solo: [0.6, 0.5], both: 0.9 });
  assert.equal(v(["z"]), undefined);
});

test("pairGame golden: not/bad game 0.50, 0.40, 0.15, 0.70 (v of the pair minus v of one word is the occlusion)", () => {
  const v = core.pairGame({ words: ["not", "bad"], baseline: 0.5, solo: [0.4, 0.15], both: 0.7 });
  // occlusion not = 0.70 - 0.15 = 0.55 ; bad = 0.70 - 0.40 = 0.30
  near(v(["not", "bad"]) - v(["bad"]), 0.55, 1e-12);
  near(v(["not", "bad"]) - v(["not"]), 0.3, 1e-12);
  // Shapley by hand: not = ((0.40 - 0.50) + (0.70 - 0.15)) / 2 = 0.225
  near(((v(["not"]) - v([])) + (v(["not", "bad"]) - v(["bad"]))) / 2, 0.225, 1e-12);
});

test("shares: [1, 3] -> [0.25, 0.75]; sums to 1", () => {
  assert.deepEqual(core.shares([1, 3]), [0.25, 0.75]);
  near(core.shares([2, 3, 5]).reduce((a, b) => a + b, 0), 1, 1e-12);
});

test("shares: an all-zero list is [0, 0] and not NaN", () => {
  assert.deepEqual(core.shares([0, 0]), [0, 0]);
});

test("calc.js re-exports the same function objects as core", () => {
  for (const name of MATHS) assert.equal(calc[name], core[name], name);
});

test("calc.js keeps its own pct formatter", () => {
  assert.equal(calc.pct(0.5), "50%");
  assert.equal(calc.pct(0.1234, 1), "12.3%");
  assert.equal(core.pct, undefined);
});
