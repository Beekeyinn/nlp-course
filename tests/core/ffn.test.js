// node:test for js/core/ffn.js. Hand-derived values for the 2-2-1 net (x = [1, 2], label 1), plus a finite-difference check of every gradient.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bceLoss, ffnBackward, ffnForward, ffnStep } from "../../js/core/ffn.js";

const P = { W1: [[0.5, -0.25], [0.1, 0.3]], b1: [0.1, 0], W2: [[1, -1]], b2: [0.2] };
const x = [1, 2];
const near = (a, e, tol = 5e-5) => assert.ok(Math.abs(a - e) <= tol, `expected ${e}, got ${a}`);

test("forward: a1 = [0.1, 0.7], h = tanh(a1), z = -0.3047, y = 0.4244", () => {
  const f = ffnForward(P, x);
  near(f.a1[0], 0.1);
  near(f.a1[1], 0.7);
  near(f.h[0], 0.0997);
  near(f.h[1], 0.6044);
  near(f.z, 0.0997 - 0.6044 + 0.2);
  near(f.y, 0.4244);
});

test("bceLoss: label 1 is -ln y, label 0 is -ln(1 - y)", () => {
  near(bceLoss(0.25, 1), Math.log(4), 1e-12);
  near(bceLoss(0.25, 0), -Math.log(0.75), 1e-12);
});

test("output error d2 = y - t = 0.4244 - 1 = -0.5756; gW2 = d2 h; gb2 = d2", () => {
  const g = ffnBackward(P, x, 1);
  near(g.loss, 0.8571);
  near(g.d2, -0.5756);
  near(g.gW2[0][0], -0.5756 * 0.0997, 1e-4);
  near(g.gW2[0][1], -0.3479);
  near(g.gb2[0], -0.5756);
});

test("hidden error: W2^T d2 = [-0.5756, 0.5756]; slopes [0.9901, 0.6347]; d1 = [-0.5699, 0.3654]", () => {
  const g = ffnBackward(P, x, 1);
  near(g.dh[0], -0.5756);
  near(g.dh[1], 0.5756);
  near(g.slope[0], 0.9901);
  near(g.slope[1], 0.6347);
  near(g.d1[0], -0.5699);
  near(g.d1[1], 0.3654);
});

test("first-layer gradient is d1 x^T: row 1 [-0.5699, -1.1398], row 2 [0.3654, 0.7307]; gb1 = d1", () => {
  const g = ffnBackward(P, x, 1);
  const rows = [[-0.5699, -1.1398], [0.3654, 0.7307]];
  rows.forEach((r, i) => r.forEach((v, j) => near(g.gW1[i][j], v, 1e-4)));
  near(g.gb1[0], -0.5699);
  near(g.gb1[1], 0.3654);
});

test("every analytic gradient matches a central finite difference", () => {
  const g = ffnBackward(P, x, 1);
  const loss = (Q) => bceLoss(ffnForward(Q, x).y, 1);
  const bump = (path, d) => {
    const Q = structuredClone(P);
    const [k, i, j] = path;
    if (j === undefined) Q[k][i] += d;
    else Q[k][i][j] += d;
    return Q;
  };
  const fd = (path) => (loss(bump(path, 1e-6)) - loss(bump(path, -1e-6))) / 2e-6;
  g.gW1.forEach((row, i) => row.forEach((v, j) => near(v, fd(["W1", i, j]), 1e-7)));
  g.gb1.forEach((v, i) => near(v, fd(["b1", i]), 1e-7));
  g.gW2[0].forEach((v, j) => near(v, fd(["W2", 0, j]), 1e-7));
  near(g.gb2[0], fd(["b2", 0]), 1e-7);
});

test("ffnStep with eta 0.5 moves every weight against its gradient and lowers the loss to 0.1567", () => {
  const g = ffnBackward(P, x, 1);
  const Q = ffnStep(P, g, 0.5);
  near(Q.W2[0][0], 1 - 0.5 * -0.0574, 1e-4);
  near(Q.W2[0][1], -0.8261);
  near(Q.b2[0], 0.4878);
  near(Q.W1[0][0], 0.7849);
  near(Q.b1[1], -0.1827);
  near(bceLoss(ffnForward(Q, x).y, 1), 0.1567);
  assert.ok(P.W1[0][0] === 0.5, "input parameters are not changed");
});

test("ffnWindowParams: 64 hidden units over a window of 3, 6 and 12 words of 10 numbers = 1984, 3904, 7744 (64 x 10 x window + 64)", async () => {
  const { ffnWindowParams } = await import("../../js/core/ffn.js");
  assert.equal(ffnWindowParams(64, 10, 3), 64 * 30 + 64);
  assert.equal(ffnWindowParams(64, 10, 3), 1984);
  assert.equal(ffnWindowParams(64, 10, 6), 3904);
  assert.equal(ffnWindowParams(64, 10, 12), 7744);
  assert.equal(ffnWindowParams(64, 10, 3, 0), 1920);
});
