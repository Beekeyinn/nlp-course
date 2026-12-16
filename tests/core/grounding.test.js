// node:test for js/core/grounding.js. Hand-checked values; arithmetic in each test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { abstain, citationScores, claimSupport, hybridScore, rrfFuse } from "../../js/core/grounding.js";

const near = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) < t, `${a} vs ${b}`);

test("rrfFuse: a and b tie at 1/61+1/62; c and d tie at 1/63", () => {
  const out = rrfFuse([["a", "b", "c"], ["b", "a", "d"]], 60);
  near(out[0].score, 1 / 61 + 1 / 62);
  near(out[1].score, 1 / 61 + 1 / 62);
  assert.deepEqual(out.map((r) => r.id), ["a", "b", "c", "d"]); // ties: first-seen wins
  near(out[2].score, 1 / 63);
  near(out[3].score, 1 / 63);
});
test("rrfFuse: default k is 60; empty gives []", () => {
  near(rrfFuse([["x"]])[0].score, 1 / 61);
  assert.deepEqual(rrfFuse([]), []);
});
test("hybridScore: 0.5*[0.8,0.2]+0.5*[0.1,0.9]=[0.45,0.55]", () => {
  const h = hybridScore([0.8, 0.2], [0.1, 0.9], 0.5);
  near(h[0], 0.45); near(h[1], 0.55);
});
test("hybridScore: alpha outside 0..1 or NaN gives NaN", () => {
  assert.ok(hybridScore([1], [1], 1.5).every(Number.isNaN));
  assert.ok(hybridScore([1], [1], -0.1).every(Number.isNaN));
  assert.ok(hybridScore([1], [1], NaN).every(Number.isNaN));
});
test("claimSupport: 3 of 5 -> 0.6", () => {
  assert.deepEqual(claimSupport([true, true, true, false, false]), { supported: 3, total: 5, rate: 0.6 });
});
test("claimSupport: empty -> NaN rate", () => {
  const r = claimSupport([]);
  assert.equal(r.total, 0);
  assert.ok(Number.isNaN(r.rate));
});
test("citationScores: correct 3, P=3/4, R=3/5, F1=2(.75)(.6)/1.35", () => {
  const r = citationScores({ cited: ["c1", "c2", "c3", "c4"], supporting: ["c1", "c2", "c3", "c5", "c6"] });
  assert.equal(r.correct, 3);
  near(r.precision, 0.75); near(r.recall, 0.6); near(r.f1, 0.9 / 1.35);
  near(r.f1, 0.6667, 1e-4);
});
test("citationScores: NaN-safe edges", () => {
  const a = citationScores({ cited: [], supporting: ["c1"] });
  assert.ok(Number.isNaN(a.precision)); assert.equal(a.recall, 0); assert.ok(Number.isNaN(a.f1));
  const b = citationScores({ cited: ["c1"], supporting: [] });
  assert.ok(Number.isNaN(b.recall)); assert.ok(Number.isNaN(b.f1));
  const c = citationScores({ cited: ["x"], supporting: ["y"] });
  assert.equal(c.f1, 0);
});
test("abstain: best 0.42 < 0.5 -> answer false", () => {
  assert.deepEqual(abstain([0.42, 0.31], 0.5), { best: 0.42, bestIndex: 0, answer: false });
});
test("abstain: best >= threshold answers; ties and NaN", () => {
  assert.equal(abstain([0.2, 0.5], 0.5).answer, true);
  assert.equal(abstain([0.2, 0.5], 0.5).bestIndex, 1);
  const e = abstain([], 0.5);
  assert.ok(Number.isNaN(e.best)); assert.equal(e.answer, false);
});
test("hybridScore: alpha 0.3 -> [0.31,0.69]; alpha 0 = sparse; alpha 1 = dense", () => {
  const h = hybridScore([0.8, 0.2], [0.1, 0.9], 0.3); // .3*.8+.7*.1=.31; .3*.2+.7*.9=.69
  near(h[0], 0.31); near(h[1], 0.69);
  assert.deepEqual(hybridScore([0.8, 0.2], [0.1, 0.9], 0), [0.1, 0.9]);
  assert.deepEqual(hybridScore([0.8, 0.2], [0.1, 0.9], 1), [0.8, 0.2]);
});
test("abstain: leading NaN skipped; tie keeps first index", () => {
  assert.deepEqual(abstain([NaN, 0.9], 0.5), { best: 0.9, bestIndex: 1, answer: true });
  assert.equal(abstain([0.7, 0.7], 0.5).bestIndex, 0);
  assert.ok(Number.isNaN(abstain([NaN, NaN], 0.5).best));
});
test("rrfFuse: float-noise ties (k=2, all 1/3+1/4+1/5) keep first-seen order p,z,q", () => {
  const out = rrfFuse([["p", "z", "q"], ["q", "p", "z"], ["z", "q", "p"]], 2);
  assert.deepEqual(out.map((r) => r.id), ["p", "z", "q"]);
});
test("citationScores: duplicate cited ids counted once", () => {
  const r = citationScores({ cited: ["c1", "c1"], supporting: ["c1", "c2"] });
  assert.equal(r.correct, 1); assert.equal(r.precision, 1); assert.equal(r.recall, 0.5);
});
