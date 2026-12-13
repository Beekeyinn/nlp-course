// Unit 7 arithmetic: the plain formulas the u7 text files print. Pure, DOM-free, Node imports it. Reuses js/core for BLEU, ROUGE, units.
import { bleu, evalTokens, rougeN } from "../../core/evaluation.js";

export const sum = (x) => x.reduce((a, b) => a + b, 0);
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** Linear sentiment score of the words present: z = sum of weights + bias, p = sigmoid(z). */
export function linearScore(weights, bias = 0) {
  const z = sum(weights) + bias;
  return { z, p: sigmoid(z) };
}

/** Model that always says "positive": accuracy and the recall of the negative class (it finds 0 of them). */
export function majorityBaseline({ positive, negative }) {
  const n = positive + negative;
  return { n, accuracy: positive / n, negativeRecall: negative ? 0 / negative : NaN };
}

/** Best legal span: start index i <= end index j, score = start[i] + end[j]. Ties: first found (lower i, then lower j). */
export function bestSpan(starts, ends) {
  let best = { i: -1, j: -1, score: -Infinity };
  for (let i = 0; i < starts.length; i++) for (let j = i; j < ends.length; j++) if (starts[i] + ends[j] > best.score) best = { i, j, score: starts[i] + ends[j] };
  return best;
}

/** Words of an answer after SQuAD-style normalising: lower case, punctuation removed. */
export const answerTokens = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);

/** Exact match and token F1 of a predicted answer against one gold answer (shared words counted as a multiset). */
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

/** BLEU of one candidate against one reference string, js/core/evaluation.js underneath. */
export const bleuOf = (candidate, reference, opts) => bleu(evalTokens(candidate), [evalTokens(reference)], opts);

/** ROUGE-n of strings. */
export const rougeOf = (candidate, reference, n = 1) => rougeN(evalTokens(candidate), evalTokens(reference), n);

/** Luhn-style scoring: content-word counts over the whole text, a sentence scores the mean count of its content words. */
export function frequencyScores(sentences, stopWords) {
  const stop = new Set(stopWords);
  const content = sentences.map((s) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !stop.has(w)));
  const counts = new Map();
  content.flat().forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
  const scores = content.map((ws) => (ws.length ? sum(ws.map((w) => counts.get(w))) / ws.length : 0));
  return { content, counts, scores, best: scores.indexOf(Math.max(...scores)) };
}

/** Fraction of all slots right (slot accuracy) and of turns with every slot right (joint goal accuracy). */
export const slotAccuracy = (correctPerTurn, slots) => sum(correctPerTurn) / (correctPerTurn.length * slots);
export const jointGoalAccuracy = (correctPerTurn, slots) => correctPerTurn.filter((c) => c === slots).length / correctPerTurn.length;

/** Language sampling shares q_l = p_l^alpha / sum p_k^alpha, p = size / total. */
export function languageShares(sizes, alpha) {
  const total = sum(sizes);
  const w = sizes.map((n) => (n / total) ** alpha);
  const t = sum(w);
  return w.map((x) => x / t);
}

/** Accuracy lost against the source language, and the share of the source score kept. */
export const transferGap = (src, tgt) => src - tgt;
export const retention = (src, tgt) => tgt / src;

/** Vocabulary entries for s stems each seen bare and with k suffixes: whole words against stems plus suffix pieces. */
export const vocabSizes = (stems, suffixes) => ({ word: stems * (1 + suffixes), subword: stems + suffixes });
