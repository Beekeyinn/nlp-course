// Byte-pair encoding (BPE), module 6. Pure, DOM-free. Standard Sennrich-style training; not covered in slides.
// Word entry = { word, count, symbols }; symbols = string[]. Merged symbol = left + right concatenated.

// EXPORTS. END = "</w>"; end-of-word marker appended as its own last symbol when endMarker is true.
// parseCorpus(text) -> [{ word, count }]; whitespace split, case kept, first-appearance order. "w*N" means N copies; N <= 0 skips the word.

// splitWord(word, { unit = "char", endMarker = true, segmenter = null }) -> string[].
// unit "char" = code points, "grapheme" = graphemeClusters(word, segmenter), "byte" = UTF-8 bytes as 2-digit lower-case hex.

// initWords(corpus, opts) -> [{ word, count, symbols }]; opts as splitWord.
// pairCounts(words) -> [{ pair: [a, b], count }]; adjacent symbol pairs weighted by word count, sorted count descending.

// Tie rule: equal counts keep first-occurrence order (words in input order, left to right). Stable sort guarantees it.
// mergeSymbols(symbols, [a, b]) -> string[]; replaces each adjacent a,b with a+b, scanning left to right, non-overlapping ("aaa" + (a,a) -> ["aa","a"]).

// bpeTrain(words, numMerges, { minCount = 1 }) -> { merges, trace, base, words, vocab, vocabSize }.
// merges = [{ step, pair, symbol, count }], step from 1; stops early when no pairs remain or the best count < minCount.

// trace[i] = { step, counts, best, words }: pair table BEFORE merge i+1, the chosen pair, corpus AFTER it. words = final corpus.
// base = initial symbols in first-seen order; vocab = unique base then merge symbols; vocabSize = vocab.length.

// bpeEncode(word, merges, opts) -> string[]; splitWord then apply merges in learned order. Unseen characters stay single symbols.
// bpeTokens(tokens, merges, opts) -> string[][]; bpeEncode per token. tokenCount(tokens, merges, opts) -> number; total symbols over all tokens.

import { graphemeClusters, utf8Bytes } from "./unicode.js";

export const END = "</w>";

export function parseCorpus(text) {
  const map = new Map();
  for (const raw of String(text).split(/\s+/)) {
    if (!raw) continue;
    const m = /^(.+)\*(-?\d+)$/u.exec(raw);
    const word = m ? m[1] : raw;
    const count = m ? Number(m[2]) : 1;
    if (count <= 0) continue;
    map.set(word, (map.get(word) ?? 0) + count);
  }
  return [...map].map(([word, count]) => ({ word, count }));
}

export function splitWord(word, { unit = "char", endMarker = true, segmenter = null } = {}) {
  const base =
    unit === "byte"
      ? utf8Bytes(word).map((b) => b.toString(16).padStart(2, "0"))
      : unit === "grapheme"
        ? graphemeClusters(word, segmenter)
        : Array.from(String(word));
  return endMarker ? [...base, END] : base;
}

export const initWords = (corpus, opts = {}) => corpus.map(({ word, count }) => ({ word, count, symbols: splitWord(word, opts) }));

export function pairCounts(words) {
  const map = new Map();
  for (const { symbols, count } of words) {
    for (let i = 0; i + 1 < symbols.length; i++) {
      const key = `${symbols[i]}\u0000${symbols[i + 1]}`;
      const e = map.get(key);
      if (e) e.count += count;
      else map.set(key, { pair: [symbols[i], symbols[i + 1]], count });
    }
  }
  return [...map.values()].sort((x, y) => y.count - x.count);
}

export function mergeSymbols(symbols, [a, b]) {
  const out = [];
  for (let i = 0; i < symbols.length; i++) {
    if (i + 1 < symbols.length && symbols[i] === a && symbols[i + 1] === b) {
      out.push(a + b);
      i++;
    } else out.push(symbols[i]);
  }
  return out;
}

export function bpeTrain(words0, numMerges, { minCount = 1 } = {}) {
  let words = words0.map((w) => ({ ...w, symbols: w.symbols.slice() }));
  const base = [];
  const seen = new Set();
  for (const w of words) {
    for (const s of w.symbols) {
      if (!seen.has(s)) {
        seen.add(s);
        base.push(s);
      }
    }
  }
  const merges = [];
  const trace = [];
  for (let step = 1; step <= numMerges; step++) {
    const counts = pairCounts(words);
    if (!counts.length || counts[0].count < minCount) break;
    const best = counts[0];
    words = words.map((w) => ({ ...w, symbols: mergeSymbols(w.symbols, best.pair) }));
    merges.push({ step, pair: best.pair, symbol: best.pair[0] + best.pair[1], count: best.count });
    trace.push({ step, counts, best, words });
  }
  const vocab = [...new Set([...base, ...merges.map((m) => m.symbol)])];
  return { merges, trace, base, words, vocab, vocabSize: vocab.length };
}

export const bpeEncode = (word, merges, opts = {}) => merges.reduce((syms, m) => mergeSymbols(syms, m.pair), splitWord(word, opts));

export const bpeTokens = (tokens, merges, opts = {}) => tokens.map((t) => bpeEncode(t, merges, opts));

export const tokenCount = (tokens, merges, opts = {}) => bpeTokens(tokens, merges, opts).reduce((n, s) => n + s.length, 0);
