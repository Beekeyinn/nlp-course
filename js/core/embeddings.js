// Embeddings core. Pure, no DOM, no imports. Vector = number[]; matrix = number[][], one row per word.
//
// EXPORTS (signature: meaning)
// -- RNG (reproducible in NumPy; tests mirror this exactly) --
// makeRng(seed) -> () => float in [0,1): mulberry32. a = seed>>>0; per call: a = (a + 0x6d2b79f5)>>>0; t = a;
//   t = imul(t ^ (t>>>15), t|1); t ^= t + imul(t ^ (t>>>7), t|61); return ((t ^ (t>>>14))>>>0) / 2^32.
// -- vectors --
// dot(a,b); norm(a) = sqrt(a.a); euclidean(a,b); cosine(a,b) = a.b/(|a||b|), NaN if either norm is 0;
// angleDeg(a,b) = acos(clamp(cosine)) in degrees, NaN if cosine NaN; normalize(v) = v/|v| (zero vector -> zeros);
// addVec, subVec, scaleVec(v,s), meanVec(vs), sumVec(vs); centerRows(M) -> { mean, centered } (column mean removed);
// unitRows(M) -> rows divided by their norm.
// -- similarity --
// similarity(a,b,metric) metric: "cosine" | "dot" | "euclidean" -> number.
// similarityMatrix(M, metric) -> n x n matrix of similarity(M[i], M[j]).
// rankBy(query, words, vecs, { metric="cosine", exclude=[], k=Infinity }) -> [{ word, index, score }]. exclude = words skipped.
//   cosine/dot sort descending (bigger = closer); euclidean ascending (smaller = closer). Ties keep original order.
// oneHot(i, n) -> length-n 0/1 vector; oneHotMatrix(n) -> identity n x n.
// analogyVector(a, b, c) = b - a + c ("a is to b as c is to ?": man, king, woman -> king - man + woman).
// -- counting facts (PB-embeddings-08/09) --
// dotOps(n) = 2n-1; euclidOps(n) = 3n-1; tableEntries(M, N) = M*N; windowSize(C) = 2C+1;
// sgnsCost(V, d, k) -> { fullSoftmax: V*d, sgns: (k+1)*d } multiplications per training pair.
// -- SGNS math (standard form; slides give only the recipe) --
// sigmoid(x) stable; softplus(x) = ln(1+e^x) stable.
// sgnsGrad(e, uPos, uNegs) -> { scores, probs, labels, loss, gE, gU }. scores[t] = e.u_t over targets [uPos, ...uNegs];
//   labels [1,0,..,0]; probs = sigmoid(scores); loss J = -ln s(e.uPos) - sum ln s(-e.un); g_t = probs_t - label_t;
//   gE = sum g_t u_t; gU[t] = g_t e. All gradients use the vectors BEFORE the update.
// sgnsUpdate(e, uPos, uNegs, lr) -> { e, uPos, uNegs, ...sgnsGrad fields }: one SGD step, e' = e - lr gE, u_t' = u_t - lr gU[t].
// initialLoss(k) = (k+1) ln 2 (all scores 0).
// unigramProbs(counts, power=0.75) -> counts^power normalised to sum 1.
// sampleIndex(probs, rng) -> index: u = rng(); first i with cumulative sum > u (last index if rounding leaves none).
// sampleNegatives(probs, k, rng, exclude) -> k indices, each redrawn while equal to exclude (at most 1000 redraws, then accepted).
// -- corpus + training --
// tokenize(text) -> string[][]: lines, lowercased, words per text.js (letters/marks/digits, inner apostrophe kept); empty lines dropped.
// buildVocab(sentences) -> { words, index: Map(word -> i), counts }; words in order of first appearance.
// skipgramPairs(idSentences, window) -> [[center, context]]: sentence order, position order, offsets -window..-1 then +1..+window.
// createSgns(text, { dim=2, window=2, k=3, lr=0.2, seed=1, initScale=0.5, shuffle=true }) -> model
//   model: { words, counts, probs, sentences, pairs, E, U, dim, window, k, lr, seed, shuffle, rng, order, cursor, epoch, steps, lossSum, history }
//   init: rng = makeRng(seed); E[i][j] = (rng()*2-1)*initScale for all words then dims, then U the same way.
//   history[e] = mean pair loss of epoch e; epoch = finished epochs; cursor = pairs done in the running epoch.
// sgnsStep(model) -> null if no pairs, else { center, context, negatives, scores, probs, loss, epochDone }.
//   At cursor 0 and shuffle: Fisher-Yates on order (i = n-1..1, j = floor(rng()*(i+1)), swap). Then sampleNegatives(probs,k,rng,context),
//   then sgnsUpdate on E[center], U[context], U[negatives] (duplicate negatives each apply their own gradient).
// sgnsEpoch(model) -> runs steps until the running epoch finishes; returns the epoch mean loss (NaN if no pairs).
// sgnsTrain(model, epochs) -> runs epochs; returns model.history.
// -- GloVe (not in slides; standard form) --
// cooccurrence(sentences, window, { decay=true }) -> { words, X }. Pair at distance d adds 1/d (decay) or 1 to X[a][b] and X[b][a];
//   a repeated word adds twice to X[a][a]. Slide example: PB-embeddings-11.
// gloveWeight(x, xMax=100, alpha=0.75) = 0 if x<=0; (x/xMax)^alpha if x<xMax; else 1.
// gloveTerm(wi, wj, bi, bj, x, xMax=100, alpha=0.75) = f(x) (wi.wj + bi + bj - ln x)^2; 0 if x<=0.
// -- FastText (subwords) --
// charNgrams(word, nMin, nMax, { boundary=false }) -> string[]: over Unicode code points (not bytes, not graphemes);
//   boundary wraps "<" and ">"; order: start index ascending, then n ascending; n-grams longer than the string are skipped.
// hashString(s) -> uint32 FNV-1a over the UTF-8 bytes (offset 2166136261, prime 16777619, 32-bit wrap).
// ngramVector(gram, dim) -> dim numbers (rng()*2-1) from makeRng(hashString(gram)). Stand-in for learned vectors.
// fastTextVector(word, dim, { nMin=3, nMax=3, boundary=false }) -> sum of ngramVector over charNgrams (duplicates kept); zeros if none.
// ngramOverlap(a, b, nMin, nMax, { boundary }) -> { shared, union, jaccard } on unique n-gram sets (jaccard NaN if union empty).
// -- limits of distributional semantics --
// composeVectors(vecs, mode="mean") -> mean or sum of word vectors (phrase vector by composition).
// mixVectors(a, b, p) = p*a + (1-p)*b (one static vector for a word with two senses used p : 1-p of the time).

import { words } from "./text.js";

// ---- RNG ----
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

// ---- vectors ----
export const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
export const norm = (a) => Math.sqrt(dot(a, a));
export const euclidean = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0));
export function cosine(a, b) {
  const d = norm(a) * norm(b);
  return d === 0 ? NaN : dot(a, b) / d;
}
export function angleDeg(a, b) {
  const c = cosine(a, b);
  return Number.isNaN(c) ? NaN : (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}
export function normalize(v) {
  const n = norm(v);
  return n === 0 ? v.map(() => 0) : v.map((x) => x / n);
}
export const addVec = (a, b) => a.map((x, i) => x + b[i]);
export const subVec = (a, b) => a.map((x, i) => x - b[i]);
export const scaleVec = (v, s) => v.map((x) => x * s);
export const sumVec = (vs) => vs.reduce((t, v) => addVec(t, v), vs[0].map(() => 0));
export const meanVec = (vs) => scaleVec(sumVec(vs), 1 / vs.length);
export function centerRows(M) {
  const mean = meanVec(M);
  return { mean, centered: M.map((r) => subVec(r, mean)) };
}
export const unitRows = (M) => M.map(normalize);

// ---- similarity ----
export function similarity(a, b, metric = "cosine") {
  if (metric === "dot") return dot(a, b);
  if (metric === "euclidean") return euclidean(a, b);
  return cosine(a, b);
}
export const similarityMatrix = (M, metric = "cosine") => M.map((a) => M.map((b) => similarity(a, b, metric)));

export function rankBy(query, words, vecs, { metric = "cosine", exclude = [], k = Infinity } = {}) {
  const rows = words
    .map((word, index) => ({ word, index, score: similarity(query, vecs[index], metric) }))
    .filter((r) => !exclude.includes(r.word));
  const sign = metric === "euclidean" ? 1 : -1;
  // NaN (zero vector) sinks to the end; index tie-break keeps the sort stable on every engine
  const key = (r) => (Number.isNaN(r.score) ? Infinity : sign * r.score);
  rows.sort((p, q) => key(p) - key(q) || p.index - q.index);
  return rows.slice(0, k);
}

export const oneHot = (i, n) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0));
export const oneHotMatrix = (n) => Array.from({ length: n }, (_, i) => oneHot(i, n));
export const analogyVector = (a, b, c) => addVec(subVec(b, a), c);

// ---- counting facts ----
export const dotOps = (n) => 2 * n - 1;
export const euclidOps = (n) => 3 * n - 1;
export const tableEntries = (M, N) => M * N;
export const windowSize = (C) => 2 * C + 1;
export const sgnsCost = (V, d, k) => ({ fullSoftmax: V * d, sgns: (k + 1) * d });

// ---- SGNS math ----
export const sigmoid = (x) => (x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x)));
export const softplus = (x) => (x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x)));
export const initialLoss = (k) => (k + 1) * Math.LN2;

export function sgnsGrad(e, uPos, uNegs) {
  const targets = [uPos, ...uNegs];
  const labels = targets.map((_, t) => (t === 0 ? 1 : 0));
  const scores = targets.map((u) => dot(e, u));
  const probs = scores.map(sigmoid);
  // -ln s(x) = softplus(-x); -ln(1-s(x)) = softplus(x)
  const loss = scores.reduce((t, x, i) => t + softplus(labels[i] === 1 ? -x : x), 0);
  const g = probs.map((p, i) => p - labels[i]);
  const gE = targets.reduce((acc, u, t) => addVec(acc, scaleVec(u, g[t])), e.map(() => 0));
  const gU = g.map((gt) => scaleVec(e, gt));
  return { scores, probs, labels, loss, gE, gU };
}

export function sgnsUpdate(e, uPos, uNegs, lr) {
  const r = sgnsGrad(e, uPos, uNegs);
  const targets = [uPos, ...uNegs].map((u, t) => subVec(u, scaleVec(r.gU[t], lr)));
  return { ...r, e: subVec(e, scaleVec(r.gE, lr)), uPos: targets[0], uNegs: targets.slice(1) };
}

export const unigramProbs = (counts, power = 0.75) => {
  const w = counts.map((c) => c ** power);
  const t = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / t);
};

export function sampleIndex(probs, rng) {
  const u = rng();
  let c = 0;
  for (let i = 0; i < probs.length; i++) {
    c += probs[i];
    if (c > u) return i;
  }
  return probs.length - 1;
}

export function sampleNegatives(probs, k, rng, exclude) {
  const out = [];
  for (let n = 0; n < k; n++) {
    let i = sampleIndex(probs, rng);
    for (let tries = 0; i === exclude && tries < 1000; tries++) i = sampleIndex(probs, rng);
    out.push(i);
  }
  return out;
}

// ---- corpus + training ----
export const tokenize = (text) =>
  text
    .split("\n")
    .map(words)
    .filter((s) => s.length);

export function buildVocab(sentences) {
  const index = new Map();
  const words = [];
  const counts = [];
  for (const s of sentences)
    for (const w of s) {
      if (!index.has(w)) {
        index.set(w, words.length);
        words.push(w);
        counts.push(0);
      }
      counts[index.get(w)]++;
    }
  return { words, index, counts };
}

export function skipgramPairs(idSentences, window) {
  const pairs = [];
  for (const s of idSentences)
    for (let t = 0; t < s.length; t++)
      for (let o = -window; o <= window; o++) {
        const j = t + o;
        if (o !== 0 && j >= 0 && j < s.length) pairs.push([s[t], s[j]]);
      }
  return pairs;
}

export function createSgns(text, { dim = 2, window = 2, k = 3, lr = 0.2, seed = 1, initScale = 0.5, shuffle = true } = {}) {
  const sentences = tokenize(text);
  const { words, index, counts } = buildVocab(sentences);
  const ids = sentences.map((s) => s.map((w) => index.get(w)));
  const pairs = skipgramPairs(ids, window);
  const rng = makeRng(seed);
  const table = () => words.map(() => Array.from({ length: dim }, () => (rng() * 2 - 1) * initScale));
  const E = table();
  const U = table();
  return {
    words, counts, probs: words.length ? unigramProbs(counts) : [], sentences, pairs, E, U,
    dim, window, k, lr, seed, shuffle, rng,
    order: pairs.map((_, i) => i), cursor: 0, epoch: 0, steps: 0, lossSum: 0, history: [],
  };
}

export function sgnsStep(m) {
  const n = m.pairs.length;
  if (!n) return null;
  if (m.cursor === 0 && m.shuffle)
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(m.rng() * (i + 1));
      [m.order[i], m.order[j]] = [m.order[j], m.order[i]];
    }
  const [center, context] = m.pairs[m.order[m.cursor]];
  const negatives = sampleNegatives(m.probs, m.k, m.rng, context);
  const r = sgnsUpdate(m.E[center], m.U[context], negatives.map((i) => m.U[i]), m.lr);
  // gradients came from pre-update vectors; subtract each so repeated negatives accumulate
  m.E[center] = r.e;
  m.U[context] = subVec(m.U[context], scaleVec(r.gU[0], m.lr));
  negatives.forEach((i, t) => {
    m.U[i] = subVec(m.U[i], scaleVec(r.gU[t + 1], m.lr));
  });
  m.lossSum += r.loss;
  m.cursor++;
  m.steps++;
  const epochDone = m.cursor === n;
  if (epochDone) {
    m.history.push(m.lossSum / n);
    m.epoch++;
    m.cursor = 0;
    m.lossSum = 0;
  }
  return { center, context, negatives, scores: r.scores, probs: r.probs, loss: r.loss, epochDone };
}

export function sgnsEpoch(m) {
  if (!m.pairs.length) return NaN;
  do sgnsStep(m);
  while (m.cursor !== 0);
  return m.history[m.history.length - 1];
}

export function sgnsTrain(m, epochs) {
  for (let e = 0; e < epochs; e++) sgnsEpoch(m);
  return m.history;
}

// ---- GloVe ----
export function cooccurrence(sentences, window, { decay = true } = {}) {
  const { words, index } = buildVocab(sentences);
  const X = words.map(() => words.map(() => 0));
  for (const s of sentences)
    for (let i = 0; i < s.length; i++)
      for (let j = i + 1; j < s.length && j - i <= window; j++) {
        const w = decay ? 1 / (j - i) : 1;
        X[index.get(s[i])][index.get(s[j])] += w;
        X[index.get(s[j])][index.get(s[i])] += w;
      }
  return { words, X };
}

export const gloveWeight = (x, xMax = 100, alpha = 0.75) => (x <= 0 ? 0 : x < xMax ? (x / xMax) ** alpha : 1);
export const gloveTerm = (wi, wj, bi, bj, x, xMax = 100, alpha = 0.75) =>
  x <= 0 ? 0 : gloveWeight(x, xMax, alpha) * (dot(wi, wj) + bi + bj - Math.log(x)) ** 2;

// ---- FastText ----
export function charNgrams(word, nMin, nMax, { boundary = false } = {}) {
  const chars = Array.from(boundary ? `<${word}>` : word);
  const out = [];
  for (let i = 0; i < chars.length; i++)
    for (let n = nMin; n <= nMax; n++) if (n >= 1 && i + n <= chars.length) out.push(chars.slice(i, i + n).join(""));
  return out;
}

export function hashString(s) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h >>> 0;
}

export function ngramVector(gram, dim) {
  const rng = makeRng(hashString(gram));
  return Array.from({ length: dim }, () => rng() * 2 - 1);
}

export function fastTextVector(word, dim, { nMin = 3, nMax = 3, boundary = false } = {}) {
  const grams = charNgrams(word, nMin, nMax, { boundary });
  return grams.length ? sumVec(grams.map((g) => ngramVector(g, dim))) : Array(dim).fill(0);
}

export function ngramOverlap(a, b, nMin, nMax, { boundary = false } = {}) {
  const A = new Set(charNgrams(a, nMin, nMax, { boundary }));
  const B = new Set(charNgrams(b, nMin, nMax, { boundary }));
  const shared = [...A].filter((g) => B.has(g));
  const union = new Set([...A, ...B]);
  return { shared, union: union.size, jaccard: union.size ? shared.length / union.size : NaN };
}

// ---- limits ----
export const composeVectors = (vecs, mode = "mean") => (mode === "sum" ? sumVec(vecs) : meanVec(vecs));
export const mixVectors = (a, b, p) => addVec(scaleVec(a, p), scaleVec(b, 1 - p));
