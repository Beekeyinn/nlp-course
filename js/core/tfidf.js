// TF-IDF core. Pure, no DOM, no imports. Lecturer form is default (D7); sklearn form is a variant.
// Exports below, one block each. Every block: signature -> meaning.

// logBase(x, base=10) -> number. log of x in base (10, 2, Math.E, any >0).

// tokenize(text, {minLen=1, punct=false}) -> string[]. Lowercase words: letters, marks, digits, inner apostrophe.
// minLen = min chars of a word token. punct=true also emits . , ! ? ; : as tokens.

// vocabulary(tokenLists, {sort=false}) -> string[]. Distinct tokens: first-appearance order, or code-unit sorted.

// countMatrix(tokenLists, vocab) -> number[D][V]. counts[d][j] = occurrences of vocab[j] in doc d.

// termFrequency(counts, mode="ratio") -> number[D][V]. ratio: count / row total (0 if empty row). count: raw copy.

// documentFrequency(counts) -> number[V]. df[j] = docs with count > 0.

// idf(df, N, {smooth=false, base=10}) -> number[V]. Lecturer: log_base(N/df). smooth: ln((1+N)/(1+df)) + 1, base ignored.

// l2Normalize(rows) -> rows. Unit Euclidean length per row; all-zero row stays zero.

// VARIANTS = { lecturer: {tf:"ratio", smooth:false, norm:false, minLen:1}, sklearn: {tf:"count", smooth:true, norm:true, minLen:2} }.

// tfidf(docs, {variant="lecturer", base=10, sort=false, punct=false}) -> {variant, base, N, V, tokens, vocab, lengths, counts, tf, df, idf, tfidf}.
// docs = raw texts. lengths[d] = tokens in doc d (tf denominator). tfidf = tf*idf, then L2 per row if variant.norm.
// sklearn: sorted vocab (like CountVectorizer), drops 1-letter words, tf = raw count.

// cosine(a, b) -> number. dot/(|a||b|). NaN if either is all zero.

// cosineMatrix(rows) -> number[D][D]. Pairwise cosine; diagonal 1, or NaN for a zero row.

// vectorizeQuery(model, text, {punct=false}) -> {tokens, unknown, tf, vector}. Query as a tiny doc over model.vocab.
// tf length counts ALL query tokens, unknown included. unknown = distinct words not in vocab.

// rankDocuments(model, text, opts) -> {tokens, unknown, vector, scores, order}. scores[d] = cosine(query, doc d).
// order = doc indices best first; NaN last; ties by index.

// cooccurrence(sentences, vocab, window=1) -> number[V][V]. sentences = token lists. Symmetric. Windows never cross a sentence.

import { WORD, words } from "./text.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);
const dotp = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const WORD_OR_PUNCT = new RegExp(`${WORD.source}|[.,!?;:]`, "gu");

export function logBase(x, base = 10) {
  if (base === 10) return Math.log10(x);
  if (base === 2) return Math.log2(x);
  if (base === Math.E) return Math.log(x);
  return Math.log(x) / Math.log(base);
}

export function tokenize(text, { minLen = 1, punct = false } = {}) {
  const found = punct ? String(text).toLowerCase().match(WORD_OR_PUNCT) ?? [] : words(text);
  return found.filter((t) => /^[.,!?;:]$/.test(t) || [...t].length >= minLen);
}

export function vocabulary(tokenLists, { sort = false } = {}) {
  const seen = [...new Set(tokenLists.flat())];
  return sort ? seen.sort() : seen;
}

export function countMatrix(tokenLists, vocab) {
  const at = new Map(vocab.map((w, j) => [w, j]));
  return tokenLists.map((toks) => {
    const row = vocab.map(() => 0);
    for (const t of toks) if (at.has(t)) row[at.get(t)] += 1;
    return row;
  });
}

export function termFrequency(counts, mode = "ratio") {
  return counts.map((row) => {
    const total = sum(row);
    return row.map((c) => (mode === "ratio" ? (total ? c / total : 0) : c));
  });
}

export const documentFrequency = (counts) => (counts[0] ?? []).map((_, j) => counts.filter((row) => row[j] > 0).length);

export const idf = (df, N, { smooth = false, base = 10 } = {}) =>
  df.map((d) => (smooth ? Math.log((1 + N) / (1 + d)) + 1 : logBase(N / d, base)));

export const l2Normalize = (rows) =>
  rows.map((r) => {
    const n = Math.sqrt(dotp(r, r));
    return n ? r.map((x) => x / n) : r.slice();
  });

export const VARIANTS = {
  lecturer: { tf: "ratio", smooth: false, norm: false, minLen: 1 },
  sklearn: { tf: "count", smooth: true, norm: true, minLen: 2 },
};

export function tfidf(docs, { variant = "lecturer", base = 10, sort = false, punct = false } = {}) {
  const v = VARIANTS[variant];
  const tokens = docs.map((d) => tokenize(d, { minLen: v.minLen, punct }));
  const vocab = vocabulary(tokens, { sort: sort || variant === "sklearn" });
  const counts = countMatrix(tokens, vocab);
  const tf = termFrequency(counts, v.tf);
  const df = documentFrequency(counts);
  const N = docs.length;
  const idfv = idf(df, N, { smooth: v.smooth, base });
  const raw = tf.map((row) => row.map((x, j) => x * idfv[j]));
  return {
    variant,
    base,
    N,
    V: vocab.length,
    tokens,
    vocab,
    lengths: tokens.map((t) => t.length),
    counts,
    tf,
    df,
    idf: idfv,
    tfidf: v.norm ? l2Normalize(raw) : raw,
  };
}

export function cosine(a, b) {
  const d = Math.sqrt(dotp(a, a)) * Math.sqrt(dotp(b, b));
  return d ? dotp(a, b) / d : NaN;
}

export const cosineMatrix = (rows) => rows.map((a) => rows.map((b) => cosine(a, b)));

export function vectorizeQuery(model, text, { punct = false } = {}) {
  const v = VARIANTS[model.variant];
  const tokens = tokenize(text, { minLen: v.minLen, punct });
  const [counts] = countMatrix([tokens], model.vocab);
  const known = new Set(model.vocab);
  const unknown = [...new Set(tokens.filter((t) => !known.has(t)))];
  const total = tokens.length;
  const tf = counts.map((c) => (v.tf === "ratio" ? (total ? c / total : 0) : c));
  const raw = tf.map((x, j) => x * model.idf[j]);
  return { tokens, unknown, tf, vector: v.norm ? l2Normalize([raw])[0] : raw };
}

export function rankDocuments(model, text, opts) {
  const q = vectorizeQuery(model, text, opts);
  const scores = model.tfidf.map((row) => cosine(q.vector, row));
  const key = (s) => (Number.isNaN(s) ? -Infinity : s);
  const order = scores.map((_, i) => i).sort((i, j) => key(scores[j]) - key(scores[i]) || i - j);
  return { tokens: q.tokens, unknown: q.unknown, vector: q.vector, scores, order };
}

export function cooccurrence(sentences, vocab, window = 1) {
  const at = new Map(vocab.map((w, j) => [w, j]));
  const M = vocab.map(() => vocab.map(() => 0));
  for (const s of sentences) {
    s.forEach((w, i) => {
      if (!at.has(w)) return;
      for (let j = Math.max(0, i - window); j <= Math.min(s.length - 1, i + window); j++) {
        if (j !== i && at.has(s[j])) M[at.get(w)][at.get(s[j])] += 1;
      }
    });
  }
  return M;
}
