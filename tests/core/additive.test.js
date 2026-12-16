// node:test for js/core/additive.js. Expected values are derived by hand below (tanh constants typed from tables), not from the code under test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { additiveParams, additiveScores, contextVector, dotScores, seq2seqAttention } from "../../js/core/additive.js";

const TOL = 1e-9;
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= TOL, `${msg}: ${a} vs ${b}`);
const closeAll = (a, b, msg) => {
  assert.equal(a.length, b.length, msg);
  a.forEach((x, i) => close(x, b[i], `${msg}[${i}]`));
};

// Decoder state [1,0]; three encoder states; Ws = Wh = identity, v = [1,1].
const s = [1, 0];
const H = [[1, 0], [0, 1], [2, 1]];
const I = [[1, 0], [0, 1]];
const add = { Ws: I, Wh: I, v: [1, 1] };
const TANH1 = 0.7615941559557649;
const TANH2 = 0.9640275800758169;
const TANH3 = 0.9950547536867305;

test("dot scores are s . h_j: [1, 0, 2]", () => {
  assert.deepEqual(dotScores(s, H), [1, 0, 2]);
});

test("dot weights are softmax of [1, 0, 2]: e^1, 1, e^2 over their sum", () => {
  const sum = Math.E + 1 + Math.E ** 2;
  const r = seq2seqAttention(s, H, "dot");
  closeAll(r.weights, [Math.E / sum, 1 / sum, Math.E ** 2 / sum], "weights");
  close(r.weights.reduce((t, x) => t + x, 0), 1, "sum");
});

test("context is the weights times the encoder states: [w1 + 2 w3, w2 + w3]", () => {
  const sum = Math.E + 1 + Math.E ** 2;
  const [w1, w2, w3] = [Math.E / sum, 1 / sum, Math.E ** 2 / sum];
  closeAll(seq2seqAttention(s, H, "dot").context, [w1 + 2 * w3, w2 + w3], "context");
  closeAll(contextVector([1, 0, 0], H), [1, 0], "one-hot picks h1");
});

test("scaled dot divides each score by sqrt(2)", () => {
  closeAll(seq2seqAttention(s, H, "scaled").scores, [1 / Math.SQRT2, 0, 2 / Math.SQRT2], "scores");
});

test("additive scores with identity weights: tanh 2, 2 tanh 1, tanh 3 + tanh 1", () => {
  // e_j = tanh(s1 + h_j1) + tanh(s2 + h_j2): h1 gives tanh 2 + tanh 0, h2 gives tanh 1 + tanh 1, h3 gives tanh 3 + tanh 1.
  closeAll(additiveScores(s, H, add), [TANH2, 2 * TANH1, TANH3 + TANH1], "scores");
});

test("additive weights are softmax of those scores", () => {
  const e = [TANH2, 2 * TANH1, TANH3 + TANH1];
  const ex = e.map(Math.exp);
  const sum = ex.reduce((t, x) => t + x, 0);
  closeAll(seq2seqAttention(s, H, "additive", add).weights, ex.map((x) => x / sum), "weights");
});

test("additive scores are bounded by the sum of |v|: tanh squashes them", () => {
  const big = additiveScores([50, 50], [[50, 50]], add);
  close(big[0], 2, "saturates at sum of v");
});

test("additive parameter count is Ws + Wh + v: 2 da d + da", () => {
  assert.equal(additiveParams(2), 10); // 2*2*2 + 2
  assert.equal(additiveParams(64), 8256); // 2*64*64 + 64
  assert.equal(additiveParams(3, 4), 28); // 2*4*3 + 4
});

test("an unknown score kind throws", () => {
  assert.throws(() => seq2seqAttention(s, H, "cosine"), /unknown score kind/);
});
