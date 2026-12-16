// node:test for js/core/decoding.js. Expected values derived by hand from the toy table.
import assert from "node:assert/strict";
import { test } from "node:test";
import { EOS, beamSearch, greedyDecode } from "../../js/core/decoding.js";

const TABLE = {
  "": { I: 0.6, We: 0.4 },
  I: { am: 0.4, was: 0.35, [EOS]: 0.25 },
  We: { are: 0.9, were: 0.06, [EOS]: 0.04 },
};
const close = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("greedy: I (0.6), then am (0.4): probability 0.24", () => {
  const r = greedyDecode(TABLE, 2);
  assert.deepEqual(r.tokens, ["I", "am"]);
  close(r.prob, 0.24);
  close(r.logProb, Math.log(0.24));
  assert.equal(r.steps.length, 2);
});

test("greedy stops at EOS", () => {
  const t = { "": { a: 0.3, [EOS]: 0.7 }, a: { b: 1 } };
  const r = greedyDecode(t, 5);
  assert.deepEqual(r.tokens, [EOS]);
  close(r.prob, 0.7);
});

test("beam width 1 is greedy", () => {
  const b = beamSearch(TABLE, 1, 2);
  assert.deepEqual(b.best.tokens, ["I", "am"]);
  close(b.best.prob, 0.24);
});

test("beam width 2: step 1 keeps I and We; step 2 keeps We are (0.36) and I am (0.24)", () => {
  const b = beamSearch(TABLE, 2, 2);
  assert.deepEqual(b.steps[0].kept.map((h) => h.tokens.join(" ")), ["I", "We"]);
  assert.deepEqual(b.steps[1].kept.map((h) => h.tokens.join(" ")), ["We are", "I am"]);
  close(b.steps[1].kept[0].prob, 0.36);
  close(b.steps[1].kept[1].prob, 0.24);
  assert.deepEqual(b.best.tokens, ["We", "are"]);
  assert.equal(b.steps[1].candidates.length, 6);
});

test("step 2 candidates of the full tree, by hand", () => {
  const probs = beamSearch(TABLE, 2, 2).steps[1].candidates.map((h) => [h.tokens.join(" "), h.prob]);
  const want = [["We are", 0.36], ["I am", 0.24], ["I was", 0.21], ["I <EOS>", 0.15], ["We were", 0.024], ["We <EOS>", 0.016]];
  probs.forEach(([name, p], i) => {
    assert.equal(name, want[i][0]);
    close(p, want[i][1]);
  });
});

test("beam width 3 keeps I was (0.21) as well; a done hypothesis stays in the beam", () => {
  const b = beamSearch(TABLE, 3, 2);
  assert.deepEqual(b.steps[1].kept.map((h) => h.tokens.join(" ")), ["We are", "I am", "I was"]);
  const wide = beamSearch(TABLE, 4, 2).steps[1].kept;
  assert.equal(wide[3].done, true);
  assert.deepEqual(wide[3].tokens, ["I", EOS]);
});

test("length normalisation ranks by log prob per token: the one-token EOS hypothesis can win", () => {
  const t = { "": { a: 0.5, [EOS]: 0.45, c: 0.05 }, a: { b: 0.4, [EOS]: 0.6 } };
  const raw = beamSearch(t, 2, 2);
  assert.deepEqual(raw.best.tokens, [EOS]); // 0.45 > 0.5 * 0.6 = 0.30
  const normed = beamSearch(t, 2, 2, { norm: true });
  assert.deepEqual(normed.best.tokens, ["a", EOS]); // ln 0.30 / 2 = -0.602 beats ln 0.45 / 1 = -0.799
});

test("a missing row throws", () => {
  assert.throws(() => greedyDecode({ "": { a: 1 } }, 2), /no row for prefix "a"/);
});
