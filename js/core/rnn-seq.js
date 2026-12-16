// Vanilla RNN trained with a loss at every step, L = sum_t 1/2 |h_t - y_t|^2. Pure, no DOM.
// P = { Whh, Wxh, b } as in lstm.js; xs, ys = arrays of vectors (one per step); h0 = start state.
import { hadamard, matVec, outer, rnnForward, transpose, vecAdd, zeros } from "./lstm.js";

// dh[t] = own error at t plus gradient returning from step t+1; own[0] null.
// Weight gradients sum one term per step.
export function rnnSeqBptt(P, xs, h0, ys) {
  const steps = rnnForward(P, xs, h0);
  const T = steps.length;
  const own = Array(T + 1).fill(null);
  steps.forEach((s, k) => {
    own[k + 1] = s.h.map((v, i) => v - ys[k][i]);
  });
  const losses = own.slice(1).map((d) => 0.5 * d.reduce((t, v) => t + v * v, 0));
  const dh = Array(T + 1).fill(null);
  const da = Array(T + 1).fill(null);
  const terms = [];
  const Wt = transpose(P.Whh);
  const nh = h0.length;
  const nx = xs[0].length;
  let gWhh = Array.from({ length: nh }, () => zeros(nh));
  let gWxh = Array.from({ length: nh }, () => zeros(nx));
  let gb = zeros(nh);
  for (let t = T; t >= 1; t--) {
    const back = t < T ? matVec(Wt, da[t + 1]) : zeros(nh);
    dh[t] = vecAdd(own[t], back);
    da[t] = hadamard(dh[t], steps[t - 1].slope);
    terms[t - 1] = outer(da[t], steps[t - 1].hPrev);
    gWhh = gWhh.map((r, i) => r.map((v, j) => v + terms[t - 1][i][j]));
    gWxh = gWxh.map((r, i) => r.map((v, j) => v + da[t][i] * xs[t - 1][j]));
    gb = vecAdd(gb, da[t]);
  }
  dh[0] = matVec(Wt, da[1]);
  return { steps, losses, loss: losses.reduce((a, b) => a + b, 0), own, dh, da, terms, gWhh, gWxh, gb };
}
