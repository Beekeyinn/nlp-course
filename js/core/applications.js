// Unit 7 maths, pure. From js/units/u7/compute.js; answerTokens, frequencyScores, clippedPairs changed; legalSpans, sideCounts added.
// sideCounts: point [lang, positive, x, y] is right when (w.xy + b > 0) === positive; score 0 counts negative.

import { bleu, evalTokens, rougeN } from "./evaluation.js";
import { ngrams } from "./ngram.js";

export const sum = (x) => x.reduce((a, b) => a + b, 0);
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

export function linearScore(weights, bias = 0) {
  const z = sum(weights) + bias;
  return { z, p: sigmoid(z) };
}

export function majorityBaseline({ positive, negative }) {
  const n = positive + negative;
  return { n, accuracy: positive / n, negativeRecall: negative ? 0 / negative : NaN };
}

export function bestSpan(starts, ends) {
  let best = { i: -1, j: -1, score: -Infinity };
  for (let i = 0; i < starts.length; i++) for (let j = i; j < ends.length; j++) if (starts[i] + ends[j] > best.score) best = { i, j, score: starts[i] + ends[j] };
  return best;
}

export function legalSpans(starts, ends) {
  if (starts.length !== ends.length) throw new Error(`legalSpans: ${starts.length} starts but ${ends.length} ends`);
  const out = [];
  for (let i = 0; i < starts.length; i++) for (let j = i; j < ends.length; j++) out.push({ i, j, score: starts[i] + ends[j] });
  return out;
}

export const answerTokens = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ").split(/\s+/).filter(Boolean);

export function tokenF1(pred, gold) {
  const p = answerTokens(pred);
  const g = answerTokens(gold);
  const pool = new Map();
  g.forEach((t) => pool.set(t, (pool.get(t) ?? 0) + 1));
  let common = 0;
  for (const t of p) if ((pool.get(t) ?? 0) > 0) (common++, pool.set(t, pool.get(t) - 1));
  const precision = p.length ? common / p.length : 0;
  const recall = g.length ? common / g.length : 0;
  return { common, predLen: p.length, goldLen: g.length, precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0, em: p.join(" ") === g.join(" ") ? 1 : 0 };
}

// Clipped pairs [i, j]: candidate n-gram i meets the first unused equal reference n-gram j. Pair count equals clipTable(...).clipped.
export function clippedPairs(cand, ref, n) {
  const refGrams = ngrams(ref, n).map((g) => g.join(" "));
  const used = new Set();
  const out = [];
  ngrams(cand, n).forEach((g, i) => {
    const key = g.join(" ");
    const j = refGrams.findIndex((r, k) => r === key && !used.has(k));
    if (j >= 0) {
      used.add(j);
      out.push([i, j]);
    }
  });
  return out;
}

export const bleuOf = (candidate, reference, opts) => bleu(evalTokens(candidate), [evalTokens(reference)], opts);
export const rougeOf = (candidate, reference, n = 1) => rougeN(evalTokens(candidate), evalTokens(reference), n);

export function frequencyScores(sentences, stopWords) {
  const stop = new Set(stopWords);
  const content = sentences.map((s) => (s.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).filter((w) => !stop.has(w)));
  const counts = new Map();
  content.flat().forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
  const scores = content.map((ws) => (ws.length ? sum(ws.map((w) => counts.get(w))) / ws.length : 0));
  return { content, counts, scores, best: scores.indexOf(Math.max(...scores)) };
}

export const slotAccuracy = (correctPerTurn, slots) => sum(correctPerTurn) / (correctPerTurn.length * slots);
export const jointGoalAccuracy = (correctPerTurn, slots) => correctPerTurn.filter((c) => c === slots).length / correctPerTurn.length;

export function languageShares(sizes, alpha) {
  const total = sum(sizes);
  const w = sizes.map((n) => (n / total) ** alpha);
  const t = sum(w);
  return w.map((x) => x / t);
}

export const transferGap = (src, tgt) => src - tgt;
export const retention = (src, tgt) => tgt / src;

export function sideCounts(points, w, b) {
  const byLang = {};
  let right = 0;
  for (const [lang, positive, x, y] of points) {
    const ok = (w[0] * x + w[1] * y + b > 0) === positive;
    const row = (byLang[lang] ??= { right: 0, total: 0 });
    row.total++;
    if (ok) (row.right++, right++);
  }
  return { right, total: points.length, byLang };
}

export const vocabSizes = (stems, suffixes) => ({ word: stems * (1 + suffixes), subword: stems + suffixes });
