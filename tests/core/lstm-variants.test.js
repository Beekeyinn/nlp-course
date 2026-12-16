// node:test for js/core/lstm-variants.js. Expected values derived by hand.
import assert from "node:assert/strict";
import { test } from "node:test";
import { attentionParams, coupledCell, peepholeGate, stackedLstmParams } from "../../js/core/lstm-variants.js";

const close = (a, b, tol = 5e-5) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("peepholeGate: sigmoid(1.25 + 0.4 * 1) = sigmoid(1.65) = 0.8390", () => {
  // 1 / (1 + e^-1.65): e^-1.65 = 0.19205, so 1 / 1.19205 = 0.83890
  close(peepholeGate(1.25, 0.4, 1), 0.8389);
  close(peepholeGate(1.25, 0, 1), 1 / (1 + Math.exp(-1.25)), 1e-12);
});

test("coupledCell with f = 0.7773, C(t-1) = 1, candidate 0.9051, o = 0.6792", () => {
  const r = coupledCell({ f: 0.7773, cPrev: 1, cand: 0.9051, o: 0.6792 });
  close(r.i, 0.2227, 1e-12);
  close(r.keep, 0.7773, 1e-12);
  close(r.write, 0.2227 * 0.9051, 1e-12);
  close(r.c, 0.7773 + 0.2227 * 0.9051, 1e-12);
  close(r.h, 0.6792 * Math.tanh(r.c), 1e-12);
});

test("coupledCell keeps i + f = 1 whatever f is", () => {
  for (const f of [0, 0.25, 0.5, 1]) assert.equal(coupledCell({ f, cPrev: 2, cand: 1, o: 1 }).i + f, 1);
});

test("stackedLstmParams nx = 4, nh = 3: one layer 96 (4 * (3 * 7 + 3)), second layer 84 (4 * (3 * 6 + 3))", () => {
  assert.deepEqual(stackedLstmParams({ nx: 4, nh: 3 }).perLayer, [96]);
  const two = stackedLstmParams({ nx: 4, nh: 3, layers: 2 });
  assert.deepEqual(two.perLayer, [96, 84]);
  assert.equal(two.total, 180);
  assert.equal(two.outSize, 3);
});

test("bidirectional doubles a layer (192) and the output (6); a second layer reads 6 inputs: 2 * 120", () => {
  const one = stackedLstmParams({ nx: 4, nh: 3, bidirectional: true });
  assert.equal(one.total, 192);
  assert.equal(one.outSize, 6);
  const two = stackedLstmParams({ nx: 4, nh: 3, layers: 2, bidirectional: true });
  assert.deepEqual(two.perLayer, [192, 240]); // 2 * 4 * (3 * 9 + 3) = 240
  assert.equal(two.total, 432);
});

test("attentionParams: four d by d matrices, d = 64 gives 16384", () => {
  assert.equal(attentionParams(64), 16384);
});
