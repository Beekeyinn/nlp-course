// Training details of the Transformer (4.4.1). Pure maths, no DOM.

// Learning rate with warm-up: dModel^-0.5 * min(step^-0.5, step * warmup^-1.5). step >= 1.
export const warmupLr = (step, dModel, warmup) => dModel ** -0.5 * Math.min(step ** -0.5, step * warmup ** -1.5);

// Label smoothing: 1 - eps on the right word, eps shared equally by the other vocab - 1 words. Sums to 1.
export function smoothLabels(rightIndex, vocab, eps) {
  return Array.from({ length: vocab }, (_, i) => (i === rightIndex ? 1 - eps : eps / (vocab - 1)));
}

// Cross-entropy of a target distribution against model probabilities: -sum q_i ln p_i. A zero target weight adds nothing.
export const crossEntropy = (target, probs) => target.reduce((s, q, i) => (q === 0 ? s : s - q * Math.log(probs[i])), 0);

// Embedding times sqrt(dModel).
export const scaleEmbedding = (vec, dModel) => vec.map((v) => v * Math.sqrt(dModel));

// Numbers saved when the input embedding and the output layer share one vocab x dModel matrix.
export const tiedSaving = (vocab, dModel) => vocab * dModel;

// Dropout with a given 0/1 mask (1 = keep): kept numbers are scaled by 1 / (1 - p), dropped ones are 0.
export const dropout = (x, mask, p) => x.map((v, i) => (mask[i] === 1 ? v / (1 - p) : 0));

const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const norm = (a, eps) => {
  const m = avg(a);
  const v = avg(a.map((x) => (x - m) ** 2));
  return a.map((x) => (x - m) / Math.sqrt(v + eps));
};

// Layer norm: each row (one token) normalised over its own numbers.
export const layerNormRows = (rows, eps = 1e-5) => rows.map((r) => norm(r, eps));

// Batch norm without the learned scale and shift: each column (one feature) normalised over the batch rows.
export function batchNormColumns(rows, eps = 1e-5) {
  const cols = rows[0].map((_, j) => norm(rows.map((r) => r[j]), eps));
  return rows.map((_, i) => cols.map((c) => c[i]));
}
