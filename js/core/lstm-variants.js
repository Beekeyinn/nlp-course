// LSTM variants and layer counts (3.3.2, 3.3.3). Pure, imports lstm.js only.
// Peephole: gate also reads the cell state. Coupled: input gate is 1 - forget gate.
import { lstmParams, sigmoid } from "./lstm.js";

/** Peephole gate: sigmoid(pre + peep * c); pre = W [h, x] + b already summed. */
export const peepholeGate = (pre, peep, c) => sigmoid(pre + peep * c);

/** Coupled update: i = 1 - f, then the usual cell and hidden state. */
export function coupledCell({ f, cPrev, cand, o }) {
  const i = 1 - f;
  const keep = f * cPrev;
  const write = i * cand;
  const c = keep + write;
  const tanhC = Math.tanh(c);
  return { i, keep, write, c, tanhC, h: o * tanhC };
}

/** Stack params. Later layers read the one below: nh, or 2 nh when bidirectional. */
export function stackedLstmParams({ nx, nh, layers = 1, bidirectional = false, biases = 1 }) {
  const dirs = bidirectional ? 2 : 1;
  const perLayer = Array.from({ length: layers }, (_, l) => dirs * lstmParams(nh, l === 0 ? nx : nh * dirs, biases));
  return { perLayer, total: perLayer.reduce((a, b) => a + b, 0), outSize: nh * dirs };
}

/** Self-attention projections W_Q, W_K, W_V, W_O of width d, no biases. */
export const attentionParams = (d) => 4 * d * d;
