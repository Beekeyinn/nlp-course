// N-gram language model core. Pure, no DOM. Imports only tokenize from ./tfidf.js.
// Exports below, one block each. Every block: signature -> meaning.

// BOS = "<s>", EOS = "</s>". Sentence boundary tokens.

// sentenceTokens(text, {boundary=true}) -> string[]. tokenize(text), wrapped in BOS ... EOS when boundary.

// ngrams(tokens, n) -> string[][]. Sliding windows; count = L - n + 1 (0 if L < n).

// countNgrams(sentences, n) -> Map<string, number>. sentences = token lists. Key = tokens joined by one space.

// buildModel(sentences) -> {vocab, V, N, unigram, bigram, context, sentences}; the first three are Maps.
// vocab = distinct tokens except BOS, EOS last. V = vocab.length. N = tokens except BOS.

// context.get(a) = sum of bigram counts starting at a: the MLE denominator C(a). Bigram key "a b".

// unigramProb(model, w, k=0) -> number. (C(w) + k) / (N + k V). k=0 MLE, k=1 Laplace.

// bigramProb(model, prev, next, k=0) -> number. (C(prev,next) + k) / (C(prev) + k V). 0/0 gives NaN (unseen context, k=0).

// bigramRow(model, prev, k=0) -> number[V]. P(w | prev) for every w in model.vocab order. Sums to 1 when defined.

// bigramMatrix(model, prevs, k=0) -> number[][]. One bigramRow per prev in prevs.

// unseenMass(model, prev, k) -> number. Sum of bigramRow entries whose raw bigram count is 0: probability given to never-seen successors.

// addK(counts, k=1) -> number[]. (c + k) / (sum(counts) + k * counts.length). Ex 5 unigram Laplace.

// sentenceProb(model, tokens, k=0) -> {factors:[{prev,next,p}], prob, logProb}. tokens include BOS/EOS if wanted.
// prob = product of factors; a 0 factor wins over NaN. logProb = natural log, -Infinity when prob 0.

// unknownTokens(model, tokens) -> string[]. Distinct tokens (not BOS) missing from model.vocab.

// perplexity(probs) -> number. PP = exp(-(1/N) sum ln p) = (prod p)^(-1/N). Any 0 gives Infinity; empty gives NaN.

// crossEntropy(probs, base=2) -> number. -(1/N) sum log_base p. perplexity = base ** crossEntropy(probs, base).

// sentencePerplexity(model, tokens, k=0) -> {N, factors, prob, logProb, crossEntropyNats, crossEntropyBits, perplexity}. N = factors.length.

// perplexityCurve(model, tokens, ks) -> number[]. Sentence perplexity for each k in ks.

// entropy(probs, base=2) -> number. -sum p log_base p, with 0 log 0 = 0.

// effectiveBranching(probs) -> number. 2 ** entropy(probs, 2): size of the fair die as unsure as this distribution.

// loadedDie(sides, pFirst) -> number[]. Face 1 has pFirst, other faces share the rest equally.

// possibleNgrams(V, n) -> number. V ** n: how many n-grams a vocabulary could form.

import { tokenize } from "./tfidf.js";

export const BOS = "<s>";
export const EOS = "</s>";

const sum = (v) => v.reduce((a, b) => a + b, 0);

export function sentenceTokens(text, { boundary = true } = {}) {
  const words = tokenize(text);
  return boundary ? [BOS, ...words, EOS] : words;
}

export const ngrams = (tokens, n) => Array.from({ length: Math.max(0, tokens.length - n + 1) }, (_, i) => tokens.slice(i, i + n));

export function countNgrams(sentences, n) {
  const m = new Map();
  for (const s of sentences) for (const g of ngrams(s, n)) m.set(g.join(" "), (m.get(g.join(" ")) ?? 0) + 1);
  return m;
}

export function buildModel(sentences) {
  const unigram = new Map();
  for (const s of sentences) for (const t of s) if (t !== BOS) unigram.set(t, (unigram.get(t) ?? 0) + 1);
  const bigram = countNgrams(sentences, 2);
  const context = new Map();
  for (const [key, c] of bigram) {
    const first = key.split(" ")[0];
    context.set(first, (context.get(first) ?? 0) + c);
  }
  const vocab = [...unigram.keys()].filter((t) => t !== EOS);
  if (unigram.has(EOS)) vocab.push(EOS);
  return { vocab, V: vocab.length, N: sum([...unigram.values()]), unigram, bigram, context, sentences };
}

export const unigramProb = (model, w, k = 0) => ((model.unigram.get(w) ?? 0) + k) / (model.N + k * model.V);

export const bigramProb = (model, prev, next, k = 0) =>
  ((model.bigram.get(`${prev} ${next}`) ?? 0) + k) / ((model.context.get(prev) ?? 0) + k * model.V);

export const bigramRow = (model, prev, k = 0) => model.vocab.map((w) => bigramProb(model, prev, w, k));

export const bigramMatrix = (model, prevs, k = 0) => prevs.map((p) => bigramRow(model, p, k));

export function unseenMass(model, prev, k) {
  const row = bigramRow(model, prev, k);
  return sum(row.filter((_, j) => !model.bigram.has(`${prev} ${model.vocab[j]}`)));
}

export const addK = (counts, k = 1) => counts.map((c) => (c + k) / (sum(counts) + k * counts.length));

export function sentenceProb(model, tokens, k = 0) {
  const factors = tokens.slice(1).map((next, i) => ({ prev: tokens[i], next, p: bigramProb(model, tokens[i], next, k) }));
  const ps = factors.map((f) => f.p);
  const prob = ps.includes(0) ? 0 : ps.some(Number.isNaN) ? NaN : ps.reduce((a, b) => a * b, 1);
  const logProb = ps.includes(0) ? -Infinity : ps.some(Number.isNaN) ? NaN : sum(ps.map(Math.log));
  return { factors, prob, logProb };
}

export const unknownTokens = (model, tokens) => [...new Set(tokens.filter((t) => t !== BOS && !model.vocab.includes(t)))];

export function perplexity(probs) {
  if (!probs.length) return NaN;
  if (probs.includes(0)) return Infinity;
  return Math.exp(-sum(probs.map(Math.log)) / probs.length);
}

export const crossEntropy = (probs, base = 2) => -sum(probs.map((p) => Math.log(p) / Math.log(base))) / probs.length;

export function sentencePerplexity(model, tokens, k = 0) {
  const { factors, prob, logProb } = sentenceProb(model, tokens, k);
  const N = factors.length;
  const nats = -logProb / N;
  return { N, factors, prob, logProb, crossEntropyNats: nats, crossEntropyBits: nats / Math.LN2, perplexity: Math.exp(nats) };
}

export const perplexityCurve = (model, tokens, ks) => ks.map((k) => sentencePerplexity(model, tokens, k).perplexity);

export const entropy = (probs, base = 2) => -sum(probs.filter((p) => p > 0).map((p) => (p * Math.log(p)) / Math.log(base)));

export const effectiveBranching = (probs) => 2 ** entropy(probs, 2);

export const loadedDie = (sides, pFirst) => Array.from({ length: sides }, (_, i) => (i === 0 ? pFirst : (1 - pFirst) / (sides - 1)));

export const possibleNgrams = (V, n) => V ** n;
