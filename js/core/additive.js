// Sequence-to-sequence attention scores. Pure, no DOM. Imports attention.js only.
// Query = decoder state s, keys = values = encoder states H (one row per source token).

import { dot, softmax } from "./attention.js";

const mv = (W, x) => W.map((row) => dot(row, x));

/** Dot-product alignment scores: e_j = s . h_j. */
export const dotScores = (s, H) => H.map((h) => dot(s, h));

/** Additive (Bahdanau) scores: e_j = v . tanh(Ws s + Wh h_j). Ws, Wh are da x d, v has length da. */
export function additiveScores(s, H, { Ws, Wh, v }) {
  const ps = mv(Ws, s);
  return H.map((h) => {
    const ph = mv(Wh, h);
    return dot(v, ps.map((x, i) => Math.tanh(x + ph[i])));
  });
}

/** Parameters of the additive score: Ws and Wh (da x d each) plus v (da). */
export const additiveParams = (d, da = d) => 2 * da * d + da;

/** Context vector: the weights times the encoder states, added up. */
export const contextVector = (weights, H) => H[0].map((_, k) => weights.reduce((t, w, j) => t + w * H[j][k], 0));

/** { scores, weights, context } for kind "dot", "scaled" (dot / sqrt(d)) or "additive" (params = { Ws, Wh, v }). */
export function seq2seqAttention(s, H, kind = "dot", params = null) {
  let scores;
  if (kind === "additive") scores = additiveScores(s, H, params);
  else if (kind === "dot") scores = dotScores(s, H);
  else if (kind === "scaled") scores = dotScores(s, H).map((e) => e / Math.sqrt(s.length));
  else throw new Error(`unknown score kind: ${kind}`);
  const weights = softmax(scores);
  return { scores, weights, context: contextVector(weights, H) };
}
