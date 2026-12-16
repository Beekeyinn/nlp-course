// 2.4.1 binding (takes the loaded text subject): raw numbers at top level, 4-dp strings under values.f, thousands strings under values.c.
// Strings among raw values are names only (words, names); tests skip them. Numbers come from js/core/embeddings.js, never the old Facts helpers.
import { buildVocab, cosine, dot, euclidean, norm, oneHot, oneHotMatrix, subVec, tableEntries, tokenize } from "../../../js/core/embeddings.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const sum = (xs) => xs.reduce((t, x) => t + x, 0);

// Compute-question input: not the worked man and woman, so the answer cannot be recalled.
const ALT = { a1: 2, a2: 5, b1: 6, b2: 8 };

export function bind(subject) {
  const { onehotText, features, table } = subject.data;
  const { names, man, woman } = features;
  const toks = tokenize(onehotText)[0];
  const words = buildVocab([toks]).words;
  const V = words.length;
  const e0 = oneHot(0, V);
  const e1 = oneHot(1, V);

  const diff = subVec(man, woman);
  const sq = diff.map((x) => x * x);

  const altA = [ALT.a1, ALT.a2];
  const altB = [ALT.b1, ALT.b2];
  const altAbs = subVec(altA, altB).map(Math.abs);
  const alt = {
    abs: altAbs,
    sqSum: sum(altAbs.map((x) => x * x)),
    dist: euclidean(altA, altB),
    manhattan: sum(altAbs), // mistake: gaps added without squaring
    cos: cosine(altA, altB), // mistake: angle read as distance
  };

  const raw = {
    tokens: toks.length,
    vocabSize: V,
    words,
    oneHots: oneHotMatrix(V),
    oneHotDot: dot(e0, e1),
    oneHotNorm: norm(e0),
    oneHotCos: cosine(e0, e1),
    oneHotDist: euclidean(e0, e1),
    names,
    man,
    woman,
    diff,
    sq,
    sqSum: sum(sq),
    dist: euclidean(man, woman),
    prod: man.map((x, i) => x * woman[i]),
    dotMW: dot(man, woman),
    normMan: norm(man),
    normWoman: norm(woman),
    cos: cosine(man, woman),
    alt,
    // Exam checker key: [tokens, V].
    tokensVocab: [toks.length, V],
  };

  const entries = tableEntries(table.M, table.N);
  // Counts of 10000 or more print with thousands separators.
  const c = {
    M: table.M.toLocaleString("en-US"),
    N: table.N.toLocaleString("en-US"),
    entries: entries.toLocaleString("en-US"),
    oneHotEntries: tableEntries(table.M, table.M).toLocaleString("en-US"), // mistake: one-hot row for every word
    mPlusN: (table.M + table.N).toLocaleString("en-US"), // mistake: sizes added
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [alt.cos, alt.dist, alt.manhattan, alt.sqSum].sort((a, b) => a - b);

  // Display strings for the exam: the text and its distinct words.
  const s = { text: onehotText, words: words.join(", ") };

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c, s }, compute: { input: { ...ALT }, labels: { a1: "first vector entry 1", a2: "first vector entry 2", b1: "second vector entry 1", b2: "second vector entry 2" }, options } };
}
