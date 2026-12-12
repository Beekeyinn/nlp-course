// Evaluation metrics core (Unit 8, Unit 7 links). Pure, no DOM. Exports below: signature -> meaning.
// Token lists are string[]. n-gram key = tokens joined by one space.

// Imports tokenize (./tfidf.js) and ngrams (./ngram.js).
// Perplexity is NOT here: use perplexity() and crossEntropy() in ./ngram.js.

// evalTokens(text) -> string[]. Lowercase word tokens (punctuation dropped): the lecturer's BLEU examples are case-blind.

// fBeta(p, r, beta=1) -> number. (1+b^2) p r / (b^2 p + r). b>1 favours recall, b<1 favours precision. 0 when p = r = 0 (0/0 -> 0).

// prf(tp, fp, fn, beta=1) -> {precision, recall, f}. precision = tp/(tp+fp), recall = tp/(tp+fn), f = fBeta. A 0/0 ratio is 0 (sklearn zero_division=0).

// confusionStats(M, beta=1) -> {classes, micro, macro, accuracy, total}.
// M[i][j] = items of true class i predicted as class j (rows true). accuracy = trace / total.

// confusionStats classes[i] = {tp, fp, fn, tn, support, precision, recall, f}, one-vs-rest.
// tp = M[i][i], fn = row sum - tp, fp = column sum - tp.

// confusionStats micro = prf(sum tp, sum fp, sum fn, beta): pooled counts.
// Single-label data: micro P = micro R = micro F = accuracy.

// confusionStats macro = {precision, recall, f}: plain mean over classes.
// F is the mean of per-class F, not F of the mean P and R.

// geometricMean(values) -> number. exp(mean(log v)); 0 if any v <= 0.
// arithmeticMean(values) -> number. Plain mean (NaN for []).

// clipTable(cand, refs, n) -> {n, rows, clipped, total}. refs = token lists (one or many).
// rows = distinct candidate n-grams, first-appearance order: {gram, cand, refs:number[], maxRef, clip}.

// clipTable fields: cand = candidate count, refs = count per reference, maxRef = max of refs, clip = min(cand, maxRef).
// clipped = sum clip. total = sum cand = max(0, len(cand) - n + 1).

// modifiedPrecision(cand, refs, n) -> number. P_n = clipped / total; 0 when the candidate has no n-grams.

// naivePrecision(cand, refs, n) -> number. Unclipped: share of candidate n-gram occurrences whose n-gram appears in any reference. The "the the the" trap.

// closestRefLength(c, refLens) -> number. Reference length nearest to c; ties go to the shorter; 0 for no references (Papineni 2002).

// brevityPenalty(c, r) -> number. 1 if c >= r else exp(1 - r/c). c = 0 gives 0.

// bleu(cand, refs, {maxN=4, smooth="none"}) -> {c, r, refLens, maxN, weight, orders, logMean, geoMean, bp, bleu}.
// c = candidate length, r = closestRefLength, weight = 1/maxN (w_n uniform, lecturer's form).

// bleu orders[k] = {n, clipped, total, p, pUsed, rows}. p = raw P_n, pUsed = value that enters the mean.
// smooth "none" (lecturer): pUsed = p. smooth "add1" (Lin and Och, not in slides): (clipped+1)/(total+1) for n >= 2.

// bleu logMean = sum w log(pUsed), -Infinity if any pUsed = 0. geoMean = exp(logMean). bleu = bp * geoMean.

// rougeN(cand, ref, n) -> {n, match, candTotal, refTotal, recall, precision, f}. Single reference, not in slides.
// match = sum min(cand count, ref count). recall = match/refTotal, precision = match/candTotal, f = F1.

// lcsTable(x, y) -> {table, length, path, matches, lcs}. x = reference tokens (rows, m), y = candidate (columns, n).
// table is (m+1) by (n+1): L[i][j] = L[i-1][j-1] + 1 on a match, else max(L[i-1][j], L[i][j-1]); row 0, column 0 = 0.

// lcsTable path = traceback cells [i, j] from [m, n] to a boundary cell; ties move up (i-1).
// matches = diagonal-match cells in forward order. lcs = those tokens.

// lcsSteps(x, y) -> [{i, j, a, b, match, from, value}]. One per inner cell, row-major (fill order). a = x[i-1], b = y[j-1].
// from = source cell [i', j']: diagonal on a match, else larger of up and left (ties up). value = table[i][j].

// rougeL(cand, ref, beta=1) -> {lcs, m, n, recall, precision, f}. Sentence-level, not in slides.
// recall = lcs/m (m = reference length), precision = lcs/n (n = candidate length), f = fBeta.

import { tokenize } from "./tfidf.js";
import { ngrams } from "./ngram.js";
import { maxOf } from "./num.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);

export const evalTokens = (text) => tokenize(text);

export const fBeta = (p, r, beta = 1) => {
  const d = beta * beta * p + r;
  return d === 0 ? 0 : ((1 + beta * beta) * p * r) / d;
};

export function prf(tp, fp, fn, beta = 1) {
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  return { precision, recall, f: fBeta(precision, recall, beta) };
}

export function confusionStats(M, beta = 1) {
  const total = sum(M.flat());
  const classes = M.map((row, i) => {
    const tp = row[i];
    const fn = sum(row) - tp;
    const fp = sum(M.map((r) => r[i])) - tp;
    return { tp, fp, fn, tn: total - tp - fn - fp, support: sum(row), ...prf(tp, fp, fn, beta) };
  });
  const pooled = (key) => sum(classes.map((c) => c[key]));
  const mean = (key) => sum(classes.map((c) => c[key])) / classes.length;
  return {
    classes,
    micro: prf(pooled("tp"), pooled("fp"), pooled("fn"), beta),
    macro: { precision: mean("precision"), recall: mean("recall"), f: mean("f") },
    accuracy: total === 0 ? 0 : sum(M.map((row, i) => row[i])) / total,
    total,
  };
}

export const arithmeticMean = (values) => sum(values) / values.length;

export const geometricMean = (values) => (values.some((v) => v <= 0) ? 0 : Math.exp(sum(values.map(Math.log)) / values.length));

// n-gram counts as an insertion-ordered Map: gram -> count.
function countMap(tokens, n) {
  const m = new Map();
  for (const g of ngrams(tokens, n)) {
    const k = g.join(" ");
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export function clipTable(cand, refs, n) {
  const refCounts = refs.map((r) => countMap(r, n));
  const rows = [...countMap(cand, n)].map(([gram, count]) => {
    const per = refCounts.map((m) => m.get(gram) ?? 0);
    const maxRef = Math.max(0, maxOf(per));
    return { gram, cand: count, refs: per, maxRef, clip: Math.min(count, maxRef) };
  });
  return { n, rows, clipped: sum(rows.map((r) => r.clip)), total: sum(rows.map((r) => r.cand)) };
}

export function modifiedPrecision(cand, refs, n) {
  const t = clipTable(cand, refs, n);
  return t.total === 0 ? 0 : t.clipped / t.total;
}

export function naivePrecision(cand, refs, n) {
  const t = clipTable(cand, refs, n);
  return t.total === 0 ? 0 : sum(t.rows.filter((r) => r.maxRef > 0).map((r) => r.cand)) / t.total;
}

export const closestRefLength = (c, refLens) =>
  refLens.length === 0
    ? 0
    : refLens.reduce((best, l) => {
        const [dl, db] = [Math.abs(l - c), Math.abs(best - c)];
        return dl < db || (dl === db && l < best) ? l : best;
      });

export const brevityPenalty = (c, r) => (c >= r ? 1 : Math.exp(1 - r / c));

export function bleu(cand, refs, { maxN = 4, smooth = "none" } = {}) {
  const c = cand.length;
  const refLens = refs.map((r) => r.length);
  const r = closestRefLength(c, refLens);
  const orders = Array.from({ length: maxN }, (_, k) => {
    const t = clipTable(cand, refs, k + 1);
    const p = t.total === 0 ? 0 : t.clipped / t.total;
    const pUsed = smooth === "add1" && k > 0 ? (t.clipped + 1) / (t.total + 1) : p;
    return { n: k + 1, clipped: t.clipped, total: t.total, p, pUsed, rows: t.rows };
  });
  const weight = 1 / maxN;
  const logMean = orders.some((o) => o.pUsed === 0) ? -Infinity : sum(orders.map((o) => weight * Math.log(o.pUsed)));
  const geoMean = Math.exp(logMean);
  const bp = brevityPenalty(c, r);
  return { c, r, refLens, maxN, weight, orders, logMean, geoMean, bp, bleu: bp * geoMean };
}

export const rougeN = (cand, ref, n) => {
  const t = clipTable(cand, [ref], n);
  const refTotal = Math.max(0, ref.length - n + 1);
  const recall = refTotal === 0 ? 0 : t.clipped / refTotal;
  const precision = t.total === 0 ? 0 : t.clipped / t.total;
  return { n, match: t.clipped, candTotal: t.total, refTotal, recall, precision, f: fBeta(precision, recall, 1) };
};

export function lcsTable(x, y) {
  const [m, n] = [x.length, y.length];
  const table = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      table[i][j] = x[i - 1] === y[j - 1] ? table[i - 1][j - 1] + 1 : Math.max(table[i - 1][j], table[i][j - 1]);
  const path = [[m, n]];
  const matches = [];
  let [i, j] = [m, n];
  while (i > 0 && j > 0) {
    if (x[i - 1] === y[j - 1]) {
      matches.push([i, j]);
      i--;
      j--;
    } else if (table[i - 1][j] >= table[i][j - 1]) i--;
    else j--;
    path.push([i, j]);
  }
  matches.reverse();
  return { table, length: table[m][n], path, matches, lcs: matches.map(([r]) => x[r - 1]) };
}

export function lcsSteps(x, y) {
  const { table } = lcsTable(x, y);
  const out = [];
  for (let i = 1; i <= x.length; i++)
    for (let j = 1; j <= y.length; j++) {
      const match = x[i - 1] === y[j - 1];
      const from = match ? [i - 1, j - 1] : table[i - 1][j] >= table[i][j - 1] ? [i - 1, j] : [i, j - 1];
      out.push({ i, j, a: x[i - 1], b: y[j - 1], match, from, value: table[i][j] });
    }
  return out;
}

export function rougeL(cand, ref, beta = 1) {
  const { length: lcs } = lcsTable(ref, cand);
  const [m, n] = [ref.length, cand.length];
  const recall = m === 0 ? 0 : lcs / m;
  const precision = n === 0 ? 0 : lcs / n;
  return { lcs, m, n, recall, precision, f: fBeta(precision, recall, beta) };
}
