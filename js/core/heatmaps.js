/* Heatmap core. Pure, no DOM. Matrices = number[][], row-major, row = one item. Imports attention.js only.
 * API contract, one entry per export (test agent reads this).
 *
// Exports (signature -> semantics)
// -- colour scale --
// dataDomain(M) -> [min, max] of finite entries; empty -> [0, 1]
// valueToT(v, [lo, hi], { diverging=false }) -> { t, side }. Sequential: t=(v-lo)/(hi-lo) clamped, hi==lo -> 0.5, side "pos".
//   Diverging: t=|v|/max(|lo|,|hi|) clamped, side "neg" if v<0 else "pos". Non-finite v -> { t: NaN, side: null }.
// legendStops([lo, hi], n=5, { diverging }) -> [{ value, t, side }] n evenly spaced values; diverging uses [-m, m], m=max(|lo|,|hi|); n<=1 gives one stop at the low end (value lo, or -m)
// -- normalisation --
// NORM_KINDS = ["none","minmax","rowsoftmax","log","rowshare"]
// normalise(M, kind, { tau=1 }) -> number[][]. minmax: whole matrix to [0,1] (constant -> 0). rowsoftmax: softmax(row/tau) per row.
//   log: sign(v)*ln(1+|v|). rowshare: v / row sum (zero row -> zeros). none: copy.
// -- applications --
// confusionMatrix(truth, pred, classes) -> C[a][b] = count(truth=classes[a], pred=classes[b]); unknown labels skipped; length = min.
// rowNormalise(C), colNormalise(C) -> divide by row/column sum (zero sum -> 0)
// confusionStats(C) -> { total, correct, accuracy, recall[], precision[], f1[] } (0 when denominator 0)
// pearson(x, y) -> r in [-1, 1]; NaN if length<2 or a vector is constant
// correlationMatrix(X) -> p x p Pearson of the columns of X (rows = samples); NaN where undefined; diagonal 1 unless constant
// cosine(a, b) -> cosine similarity; NaN if a zero vector. cosineMatrix(V) -> n x n over the rows of V
// tokenize(text) -> lowercase runs of letters, combining marks (e.g. Devanagari vowel signs), digits, inner apostrophes (WORD in text.js)
// vocabOrder(tokens) -> unique tokens, first-appearance order
// cooccurrence(tokens, { window=1, order=vocabOrder(tokens) }) -> { order, M } symmetric counts; pairs within `window` positions; same-word pair adds 2 on the diagonal
// termDocMatrix(docs, { topN=6 }) -> { vocab, M, totals } word x document counts; vocab = topN by total, ties by first appearance
// readRow(row) -> { argmax (0-based), max, sum, remainder: 1 - sum }
// argmaxRows(M) -> index of the largest entry per row (first on ties)
// strongestPair(M, { byAbs=false }) -> { i, j, value } largest entry with i<j (by |value| if byAbs), skips NaN and ±Infinity; null if none
// selfAttentionMap(X, opts) -> attention(X, X, X, opts) from attention.js: { scores, scaled, weights, output }
// -- attention is not explanation --
// nullVector(A) -> v != 0 with A v = 0 (Gauss-Jordan, last free column = 1), or null if A has full column rank
// equivalentRange(W, V) -> { dir, ranges:[{ tMin, tMax }] }. dir: sum 0 and dir^T V = 0. Row w + t*dir stays >= 0 for t in [tMin, tMax], tMin<=0<=tMax. dir null -> zero ranges.
// alternativeWeights(W, V, f=1) -> { weights, dir, shifts }. Shifts every row along dir by f * (larger-magnitude end of its range); f in [0, 1]. Same output W V.
// maxAbsDiff(A, B) -> largest |A-B| entry. weightDistance(W1, W2) -> mean over rows of total variation 0.5*sum|diff|, in [0, 1]
// -- colour vision --
// CVD_MATRICES = { deuteranopia, protanopia, tritanopia } 3x3, applied to sRGB values 0-255 (approximate, same as the SVG filter)
// VISION_KINDS = ["none","greyscale","deuteranopia","protanopia","tritanopia"]
// parseRgb(str) -> [r, g, b] from "rgb(r, g, b)" or null
// cvdSimulate([r, g, b], kind) -> [r, g, b]; "greyscale" uses 0.2126/0.7152/0.0722; unknown kind -> copy
// relativeLuminance([r, g, b]) -> WCAG luminance 0-1. contrastRatio(l1, l2) -> (hi+0.05)/(lo+0.05)
// colourDistance(a, b) -> Euclidean RGB distance scaled to 0-1
 */

import { words } from "./text.js";
import { maxOf, minOf, minMax } from "./num.js";
import { attention, dot, softmax, transpose, mean } from "./attention.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const flat = (v) => maxOf(v) === minOf(v);

// ---- colour scale ----

export function dataDomain(M) {
  const f = M.flat().filter(Number.isFinite);
  if (!f.length) return [0, 1];
  const { min, max } = minMax(f);
  return [min, max];
}

export function valueToT(v, [lo, hi], { diverging = false } = {}) {
  if (!Number.isFinite(v)) return { t: NaN, side: null };
  if (diverging) {
    const m = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
    return { t: clamp(Math.abs(v) / m), side: v < 0 ? "neg" : "pos" };
  }
  return { t: hi === lo ? 0.5 : clamp((v - lo) / (hi - lo)), side: "pos" };
}

export function legendStops([lo, hi], n = 5, { diverging = false } = {}) {
  const m = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
  const [a, b] = diverging ? [-m, m] : [lo, hi];
  return Array.from({ length: n }, (_, i) => {
    const value = n > 1 ? a + ((b - a) * i) / (n - 1) : a; // n<=1: single stop at the low end, no 0/0
    return { value, ...valueToT(value, [a, b], { diverging }) };
  });
}

// ---- normalisation ----

export const NORM_KINDS = ["none", "minmax", "rowsoftmax", "log", "rowshare"];

export function normalise(M, kind, { tau = 1 } = {}) {
  switch (kind) {
    case "minmax": {
      const [lo, hi] = dataDomain(M);
      return M.map((r) => r.map((v) => (hi === lo ? 0 : (v - lo) / (hi - lo))));
    }
    case "rowsoftmax":
      return M.map((r) => softmax(r.map((v) => v / tau)));
    case "log":
      return M.map((r) => r.map((v) => Math.sign(v) * Math.log1p(Math.abs(v))));
    case "rowshare":
      return M.map((r) => {
        const s = sum(r);
        return r.map((v) => (s ? v / s : 0));
      });
    default:
      return M.map((r) => r.slice());
  }
}

// ---- confusion matrix ----

export function confusionMatrix(truth, pred, classes) {
  const C = classes.map(() => classes.map(() => 0));
  const n = Math.min(truth.length, pred.length);
  for (let i = 0; i < n; i++) {
    const a = classes.indexOf(truth[i]);
    const b = classes.indexOf(pred[i]);
    if (a >= 0 && b >= 0) C[a][b]++;
  }
  return C;
}

export const rowNormalise = (C) => normalise(C, "rowshare");
export const colNormalise = (C) => transpose(rowNormalise(transpose(C)));

export function confusionStats(C) {
  const total = sum(C.flat());
  const correct = sum(C.map((r, i) => r[i]));
  const rowS = C.map(sum);
  const colS = transpose(C).map(sum);
  const recall = C.map((r, i) => (rowS[i] ? r[i] / rowS[i] : 0));
  const precision = C.map((r, i) => (colS[i] ? r[i] / colS[i] : 0));
  const f1 = recall.map((r, i) => (r + precision[i] ? (2 * r * precision[i]) / (r + precision[i]) : 0));
  return { total, correct, accuracy: total ? correct / total : 0, recall, precision, f1 };
}

// ---- correlation, cosine ----

export function pearson(x, y) {
  if (x.length < 2 || flat(x) || flat(y)) return NaN;
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  x.forEach((xi, i) => {
    sxy += (xi - mx) * (y[i] - my);
    sxx += (xi - mx) ** 2;
    syy += (y[i] - my) ** 2;
  });
  return clamp(sxy / Math.sqrt(sxx * syy), -1, 1);
}

export function correlationMatrix(X) {
  const cols = transpose(X);
  return cols.map((a, i) => cols.map((b, j) => (i === j ? (flat(a) ? NaN : 1) : pearson(a, b))));
}

export function cosine(a, b) {
  const na = Math.sqrt(dot(a, a));
  const nb = Math.sqrt(dot(b, b));
  return na && nb ? clamp(dot(a, b) / (na * nb), -1, 1) : NaN;
}
export const cosineMatrix = (V) => V.map((a) => V.map((b) => cosine(a, b)));

// ---- counting ----

export const tokenize = (text) => words(text);
export const vocabOrder = (tokens) => [...new Set(tokens)];

export function cooccurrence(tokens, { window = 1, order = vocabOrder(tokens) } = {}) {
  const M = order.map(() => order.map(() => 0));
  tokens.forEach((w, i) => {
    for (let d = 1; d <= window && i + d < tokens.length; d++) {
      const a = order.indexOf(w);
      const b = order.indexOf(tokens[i + d]);
      if (a < 0 || b < 0) continue;
      M[a][b]++;
      M[b][a]++;
    }
  });
  return { order, M };
}

export function termDocMatrix(docs, { topN = 6 } = {}) {
  const toks = docs.map(tokenize);
  const all = vocabOrder(toks.flat());
  const count = (w) => toks.map((t) => t.filter((x) => x === w).length);
  const rows = all.map((w, i) => ({ w, i, c: count(w) }));
  rows.sort((p, q) => sum(q.c) - sum(p.c) || p.i - q.i); // stable: first appearance breaks ties
  const top = rows.slice(0, topN);
  return { vocab: top.map((r) => r.w), M: top.map((r) => r.c), totals: toks.map((t) => t.length) };
}

export function readRow(row) {
  const s = sum(row);
  const argmax = row.indexOf(maxOf(row));
  return { argmax, max: row[argmax], sum: s, remainder: 1 - s };
}
export const argmaxRows = (M) => M.map((r) => r.indexOf(maxOf(r)));

/** Largest off-diagonal entry (by |value| when byAbs) of a square matrix: { i, j, value } with i < j, or null if none finite. */
export function strongestPair(M, { byAbs = false } = {}) {
  let best = null;
  M.forEach((r, i) =>
    r.forEach((v, j) => {
      if (j <= i || !Number.isFinite(v)) return;
      const key = byAbs ? Math.abs(v) : v;
      if (!best || key > best.key) best = { i, j, value: v, key };
    }),
  );
  return best && { i: best.i, j: best.j, value: best.value };
}

export const selfAttentionMap = (X, opts = {}) => attention(X, X, X, opts);

// ---- attention is not explanation ----

const EPS = 1e-12;

export function nullVector(A) {
  const m = A.length;
  const n = A[0].length;
  const R = A.map((r) => r.slice());
  const piv = [];
  let row = 0;
  for (let c = 0; c < n && row < m; c++) {
    let p = row;
    for (let r = row + 1; r < m; r++) if (Math.abs(R[r][c]) > Math.abs(R[p][c])) p = r;
    if (Math.abs(R[p][c]) < EPS) continue;
    [R[row], R[p]] = [R[p], R[row]];
    const d = R[row][c];
    R[row] = R[row].map((x) => x / d);
    for (let r = 0; r < m; r++) {
      const f = R[r][c];
      if (r !== row && f) R[r] = R[r].map((x, j) => x - f * R[row][j]);
    }
    piv.push(c);
    row++;
  }
  const free = Array.from({ length: n }, (_, c) => c).filter((c) => !piv.includes(c));
  if (!free.length) return null;
  const f = free[free.length - 1];
  const v = Array(n).fill(0);
  v[f] = 1;
  piv.forEach((c, i) => {
    v[c] = -R[i][f];
  });
  return v;
}

export function equivalentRange(W, V) {
  const dir = nullVector([...transpose(V), V.map(() => 1)]); // d value-rows + a row of ones (weights sum to 1)
  const ranges = W.map((w) => {
    if (!dir) return { tMin: 0, tMax: 0 };
    let tMin = -Infinity;
    let tMax = Infinity;
    dir.forEach((n, j) => {
      if (Math.abs(n) < EPS) return;
      const lim = -w[j] / n;
      if (n > 0) tMin = Math.max(tMin, lim);
      else tMax = Math.min(tMax, lim);
    });
    return { tMin: Number.isFinite(tMin) ? Math.min(0, tMin) : 0, tMax: Number.isFinite(tMax) ? Math.max(0, tMax) : 0 };
  });
  return { dir, ranges };
}

export function alternativeWeights(W, V, f = 1) {
  const { dir, ranges } = equivalentRange(W, V);
  const shifts = ranges.map(({ tMin, tMax }) => f * (tMax >= -tMin ? tMax : tMin));
  const weights = W.map((w, i) => (dir ? w.map((x, j) => Math.max(0, x + shifts[i] * dir[j])) : w.slice())); // max() removes -1e-17 noise
  return { weights, dir, shifts };
}

export const maxAbsDiff = (A, B) => {
  const bf = B.flat();
  return maxOf(A.flat().map((x, i) => Math.abs(x - bf[i])));
};
export const weightDistance = (W1, W2) => mean(W1.map((w, i) => 0.5 * sum(w.map((x, j) => Math.abs(x - W2[i][j])))));

// ---- colour vision (sRGB-space approximation; matches the SVG feColorMatrix filter in the module) ----

export const CVD_MATRICES = {
  deuteranopia: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
  protanopia: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
  tritanopia: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
};
export const VISION_KINDS = ["none", "greyscale", "deuteranopia", "protanopia", "tritanopia"];

export function parseRgb(str) {
  const m = String(str).match(/[\d.]+/g);
  return m && m.length >= 3 ? m.slice(0, 3).map(Number) : null;
}

export function cvdSimulate(rgb, kind) {
  if (kind === "greyscale") {
    const g = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    return [g, g, g];
  }
  const M = CVD_MATRICES[kind];
  return M ? M.map((r) => clamp(dot(r, rgb), 0, 255)) : rgb.slice();
}

export function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const contrastRatio = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
export const colourDistance = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0)) / (255 * Math.sqrt(3));
