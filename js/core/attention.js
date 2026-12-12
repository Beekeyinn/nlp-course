// Attention core. Pure, no DOM. Imports num.js only. Row = token; softmax over key axis.
// Contract API: attention, positionalEncoding, multiHeadScalar.

import { maxOf } from "./num.js";

// Mask additive: 0 keep, -Infinity block. Q row length = d_k.
// `scaled` = S/(sqrt(d_k)*temperature) + mask.

// roundDigits set: returned `weights` ARE the rounded ones multiplied by V.
// Extra options, contract defaults kept: scale=true, temperature=1.

// Extras to test: softmax, softmaxParts, softmaxJacobian, scoresToWeights, causalMask.
// Also multiHead, multiHeadScalarSeq, peShift, encoderLayer, decoderLayer, saturationDemo.

const isMat = (a) => Array.isArray(a) && Array.isArray(a[0]);
const rowsOf = (a) => (isMat(a) ? a : [a]);

export const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
export const transpose = (M) => M[0].map((_, j) => M.map((r) => r[j]));
export function matmul(A, B) {
  const Bt = transpose(B);
  return A.map((r) => Bt.map((c) => dot(r, c)));
}
export const add = (A, B) => A.map((r, i) => r.map((x, j) => x + B[i][j]));
export const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
export const variance = (v) => {
  const m = mean(v);
  return mean(v.map((x) => (x - m) ** 2));
};
export const rowSums = (M) => M.map((r) => r.reduce((a, b) => a + b, 0));
export const roundTo = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
export const sinDeg = (deg) => Math.sin((deg * Math.PI) / 180);

// ---- softmax ----

/** Stable softmax. -Infinity entries get 0. All -Infinity (fully masked row) gives NaN, like naive code. */
export function softmax(z) {
  const m = maxOf(z);
  if (m === -Infinity) return z.map(() => NaN);
  const e = z.map((x) => Math.exp(x - m));
  const t = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / t);
}

/** { exps, sum, weights } for showing the arithmetic. exps are raw e^z (not max-shifted). */
export function softmaxParts(z) {
  const exps = z.map(Math.exp);
  return { exps, sum: exps.reduce((a, b) => a + b, 0), weights: softmax(z) };
}

/** J[i][j] = a_i (delta_ij - a_j). */
export const softmaxJacobian = (a) => a.map((ai, i) => a.map((aj, j) => ai * ((i === j ? 1 : 0) - aj)));
/** Frobenius norm of the Jacobian: one number for "how much gradient flows". */
export const softmaxGradNorm = (a) => Math.sqrt(softmaxJacobian(a).flat().reduce((t, x) => t + x * x, 0));

/** Points of a1 = softmax([g,0])[0] and a1(1-a1) for gap g in [0, maxGap]. */
export function softmaxGapCurve(maxGap, n = 61) {
  const gaps = Array.from({ length: n }, (_, i) => (maxGap * i) / (n - 1));
  const a = gaps.map((g) => softmax([g, 0])[0]);
  return { a: gaps.map((g, i) => [g, a[i]]), grad: gaps.map((g, i) => [g, a[i] * (1 - a[i])]) };
}

// ---- attention ----

/** Scores -> { scaled, weights }. S vector or matrix; shape kept. mask additive, same shape as S. */
export function scoresToWeights(S, dk, { mask = null, scale = true, temperature = 1 } = {}) {
  const R = rowsOf(S);
  const M = mask ? rowsOf(mask) : null;
  const div = (scale ? Math.sqrt(dk) : 1) * temperature;
  const scaled = R.map((r, i) => r.map((x, j) => x / div + (M ? M[i][j] : 0)));
  const weights = scaled.map(softmax);
  return isMat(S) ? { scaled, weights } : { scaled: scaled[0], weights: weights[0] };
}

/** Scaled dot-product attention. Returns { scores, scaled, weights, output }, shaped like Q (vector Q gives vectors). */
export function attention(Q, K, V, { mask = null, roundDigits = null, scale = true, temperature = 1 } = {}) {
  const single = !isMat(Q);
  const Qm = rowsOf(Q);
  const dk = Qm[0].length;
  const scores = matmul(Qm, transpose(K));
  const sw = scoresToWeights(scores, dk, { mask, scale, temperature });
  const weights = roundDigits == null ? sw.weights : sw.weights.map((r) => r.map((x) => roundTo(x, roundDigits)));
  const output = matmul(weights, V);
  const un = (M) => (single ? M[0] : M);
  return { scores: un(scores), scaled: un(sw.scaled), weights: un(weights), output: un(output) };
}

/** Additive causal mask n x m: 0 where j <= i, `fill` (default -Infinity) above the diagonal. */
export const causalMask = (n, m = n, fill = -Infinity) => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => (j <= i ? 0 : fill)));

/** 1 = pair visible, null = blocked. kind: "full" (encoder) | "causal" (decoder). */
export const visibilityGrid = (n, kind) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (kind === "causal" && j > i ? null : 1)));
export const visiblePairs = (n, kind) => (kind === "causal" ? (n * (n + 1)) / 2 : n * n);

// ---- positional encoding ----

/** Interleaved [sin, cos, sin, cos, ...]. angle_i = pos / base^(2i/dModel); i = floor(k/2). Radians. pos and i start at 0. */
export function positionalEncoding(pos, dModel, base = 10000) {
  return Array.from({ length: dModel }, (_, k) => {
    const a = pos / base ** ((2 * Math.floor(k / 2)) / dModel);
    return k % 2 === 0 ? Math.sin(a) : Math.cos(a);
  });
}
export const positionalEncodingMatrix = (n, dModel, base = 10000) => Array.from({ length: n }, (_, p) => positionalEncoding(p, dModel, base));
/** Angular frequency of pair i. */
export const peOmega = (i, dModel, base = 10000) => 1 / base ** ((2 * i) / dModel);
/** Wavelength in positions: 2*pi / omega. */
export const peWavelength = (i, dModel, base = 10000) => (2 * Math.PI) / peOmega(i, dModel, base);
/** [[cos wk, sin wk], [-sin wk, cos wk]]: maps [sin wp, cos wp] to [sin w(p+k), cos w(p+k)]. */
export const peRotation = (omega, k) => [
  [Math.cos(omega * k), Math.sin(omega * k)],
  [-Math.sin(omega * k), Math.cos(omega * k)],
];
export const peRotate = (pair, omega, k) => matmul([pair], transpose(peRotation(omega, k)))[0];
/** PE(pos+k) built only from PE(pos) by rotating each (sin, cos) pair. Even dModel. */
export function peShift(pe, k, base = 10000) {
  const d = pe.length;
  return pe.flatMap((_, idx) => (idx % 2 ? [] : peRotate([pe[idx], pe[idx + 1]], peOmega(idx / 2, d, base), k)));
}
/** Curves of pair i over positions 0..n-1: { sin, cos } as [pos, value] points, plus omega and wavelength. */
export function peCurve(i, dModel, base = 10000, n = 64) {
  const w = peOmega(i, dModel, base);
  const pts = (f) => Array.from({ length: n }, (_, p) => [p, f(w * p)]);
  return { sin: pts(Math.sin), cos: pts(Math.cos), omega: w, wavelength: peWavelength(i, dModel, base) };
}
export const learnedPeParams = (maxLen, dModel) => maxLen * dModel;

// ---- multi-head ----

/** Exam Q3. x scalar, heads [{wq,wk,wv}]; one token so d_k = 1 and the one score is irrelevant: weight = 1. */
export function multiHeadScalar(x, heads) {
  const out = heads.map(({ wq, wk, wv }) => {
    const q = x * wq;
    const k = x * wk;
    const v = x * wv;
    const score = q * k;
    const weight = softmax([score])[0];
    return { q, k, v, score, weight, output: weight * v };
  });
  return { heads: out, concat: out.map((o) => o.output) };
}

/** Same with several scalar tokens xs; query is token qi, keys/values are all tokens. d_k = 1. */
export function multiHeadScalarSeq(xs, qi, heads) {
  const out = heads.map(({ wq, wk, wv }) => {
    const r = attention([xs[qi] * wq], xs.map((x) => [x * wk]), xs.map((x) => [x * wv]));
    return { q: xs[qi] * wq, k: xs.map((x) => x * wk), v: xs.map((x) => x * wv), scores: r.scores, weights: r.weights, output: r.output[0] };
  });
  return { heads: out, concat: out.map((o) => o.output) };
}

/** Matrix multi-head. Xq: n x d_model; heads [{Wq,Wk,Wv}] each d_model x d_k; Wo (h*d_v x d_model) optional; Xkv: keys/values source (cross-attention). */
export function multiHead(Xq, heads, { Wo = null, Xkv = Xq, mask = null, scale = true, temperature = 1 } = {}) {
  const parts = heads.map(({ Wq, Wk, Wv }) => {
    const Q = matmul(Xq, Wq);
    const K = matmul(Xkv, Wk);
    const V = matmul(Xkv, Wv);
    return { Q, K, V, ...attention(Q, K, V, { mask, scale, temperature }) };
  });
  const concat = Xq.map((_, i) => parts.flatMap((p) => p.output[i]));
  return { heads: parts, concat, output: Wo ? matmul(concat, Wo) : concat };
}

// ---- transformer layer pieces (post-LN, as in the slides' figure) ----

export function layerNorm(row, eps = 1e-5) {
  const m = mean(row);
  const v = variance(row);
  return row.map((x) => (x - m) / Math.sqrt(v + eps));
}
export const layerNormRows = (M, eps) => M.map((r) => layerNorm(r, eps));
export const relu = (M) => M.map((r) => r.map((x) => Math.max(0, x)));
/** FFN(x) = ReLU(x W1 + b1) W2 + b2, rows as tokens. Returns { hidden, output }. */
export function ffn(X, W1, b1, W2, b2) {
  const hidden = relu(matmul(X, W1).map((r) => r.map((x, j) => x + b1[j])));
  return { hidden, output: matmul(hidden, W2).map((r) => r.map((x, j) => x + b2[j])) };
}

/** Encoder layer: self-attention, Add&Norm, FFN, Add&Norm. p = { heads, Wo, W1, b1, W2, b2 }. */
export function encoderLayer(X, { heads, Wo, W1, b1, W2, b2 }) {
  const mh = multiHead(X, heads, { Wo });
  const an1 = layerNormRows(add(X, mh.output));
  const f = ffn(an1, W1, b1, W2, b2);
  return { mh, an1, ffn: f, output: layerNormRows(add(an1, f.output)) };
}

/** Decoder layer: masked self-attention, Add&Norm, cross-attention over encoder memory H, Add&Norm, FFN, Add&Norm. p = { self, cross, W1, b1, W2, b2 }. */
export function decoderLayer(Y, H, { self, cross, W1, b1, W2, b2 }) {
  const msa = multiHead(Y, self.heads, { Wo: self.Wo, mask: causalMask(Y.length) });
  const an1 = layerNormRows(add(Y, msa.output));
  const xa = multiHead(an1, cross.heads, { Wo: cross.Wo, Xkv: H });
  const an2 = layerNormRows(add(an1, xa.output));
  const f = ffn(an2, W1, b1, W2, b2);
  return { msa, an1, cross: xa, an2, ffn: f, output: layerNormRows(add(an2, f.output)) };
}

// ---- sampling demo (seeded: same inputs, same numbers) ----

/** mulberry32. Returns () => [0,1). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Standard normal via Box-Muller. 1 - u keeps log away from 0. */
export const gaussian = (rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

/**
 * Raw vs scaled q.k for unit-variance components. Same draws for both. Returns { dk, raw, scaled }, each
 * { dots, variance, meanMax, meanGrad, firstWeights }: variance of dots, mean largest softmax weight, mean Jacobian norm.
 */
export function saturationDemo(dk, { seed = 1, trials = 150, keys = 8 } = {}) {
  const rng = makeRng(seed);
  const rows = [];
  for (let t = 0; t < trials; t++) {
    const q = Array.from({ length: dk }, () => gaussian(rng));
    rows.push(Array.from({ length: keys }, () => dot(q, Array.from({ length: dk }, () => gaussian(rng)))));
  }
  const stat = (div) => {
    const z = rows.map((r) => r.map((x) => x / div));
    const a = z.map(softmax);
    return { dots: z.flat(), variance: variance(z.flat()), meanMax: mean(a.map(maxOf)), meanGrad: mean(a.map(softmaxGradNorm)), firstWeights: a[0] };
  };
  return { dk, raw: stat(1), scaled: stat(Math.sqrt(dk)) };
}

/** Density histogram of vals over [lo, hi]: [[binCentre, density]]. Values outside are dropped. */
export function histogram(vals, lo, hi, bins) {
  const w = (hi - lo) / bins;
  const c = Array(bins).fill(0);
  for (const v of vals) {
    const b = Math.floor((v - lo) / w);
    if (b >= 0 && b < bins) c[b]++;
  }
  return c.map((n, i) => [lo + (i + 0.5) * w, n / (vals.length * w)]);
}

// ---- cost models (toy scale) ----

/** Step t of generation: dot products with / without a KV cache, and floats cached (K and V). */
export const kvCache = (t, dk) => ({ withCache: t, withoutCache: (t * (t + 1)) / 2, cachedFloats: 2 * t * dk });

/** Per layer: n x n score matrix bytes (all heads), attention FLOPs (QK^T and AV), KV cache bytes (all layers). Ignores batch, GQA, MQA. */
export function attentionCost(n, { dModel, heads, layers, bytes = 2 }) {
  return { scoreMatrixBytes: n * n * heads * bytes, attnFlops: 4 * n * n * dModel, kvCacheBytes: 2 * layers * n * dModel * bytes };
}
