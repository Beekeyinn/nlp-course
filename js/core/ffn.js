// Two-layer feedforward net: tanh hidden layer, one sigmoid output, cross-entropy loss. Pure, no DOM.
// P = { W1 (nh x nx), b1 (nh), W2 (1 x nh), b2 (1) }; x = input vector; t = target 0 or 1.
import { hadamard, matVec, outer, sigmoid, tanhPrime, vecAdd } from "./lstm.js";

// ffnForward(P, x) -> { a1, h, z, y }: a1 = W1 x + b1, h = tanh(a1), z = W2 h + b2, y = sigmoid(z)
export function ffnForward(P, x) {
  const a1 = vecAdd(matVec(P.W1, x), P.b1);
  const h = a1.map(Math.tanh);
  const z = vecAdd(matVec(P.W2, h), P.b2)[0];
  return { a1, h, z, y: sigmoid(z) };
}

// bceLoss(y, t) -> -(t ln y + (1-t) ln(1-y)); t = 1 gives -ln y
export const bceLoss = (y, t) => -(t * Math.log(y) + (1 - t) * Math.log(1 - y));

// ffnBackward(P, x, t) -> forward values plus loss, d2 (= y - t), gW2, gb2, dh (= W2^T d2), slope (= 1 - h^2), d1 (= dh * slope), gW1, gb1
export function ffnBackward(P, x, t) {
  const f = ffnForward(P, x);
  const d2 = f.y - t; // sigmoid + cross-entropy: dL/dz
  const dh = P.W2[0].map((w) => w * d2);
  const slope = f.h.map(tanhPrime);
  const d1 = hadamard(dh, slope);
  return {
    ...f,
    loss: bceLoss(f.y, t),
    d2,
    gW2: [f.h.map((v) => d2 * v)],
    gb2: [d2],
    dh,
    slope,
    d1,
    gW1: outer(d1, x),
    gb1: d1,
  };
}

// ffnStep(P, g, eta) -> new P after one gradient step: every parameter minus eta times its gradient (g from ffnBackward)
export function ffnStep(P, g, eta) {
  const sub = (A, G) => A.map((row, i) => row.map((v, j) => v - eta * G[i][j]));
  return {
    W1: sub(P.W1, g.gW1),
    b1: P.b1.map((v, i) => v - eta * g.gb1[i]),
    W2: sub(P.W2, g.gW2),
    b2: P.b2.map((v, i) => v - eta * g.gb2[i]),
  };
}

// ffnWindowParams(nh, nx, window, biases): hidden layer reading `window` words of nx numbers each
export const ffnWindowParams = (nh, nx, window, biases = 1) => nh * nx * window + biases * nh;
