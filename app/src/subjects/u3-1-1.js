// 3.1.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, count strings under values.c.
// Recomputed from subject.data with the core; imports no unit text file.
import { roundTo, softmax, softmaxParts } from "../../../js/core/attention.js";
import { sigmoid } from "../../../js/core/lstm.js";
import { countMatrix, tokenize, vocabulary } from "../../../js/core/tfidf.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const sum = (xs) => xs.reduce((t, x) => t + x, 0);

// Compute-question input: not the worked scores, and not a shift of them (softmax ignores a shift), so the answer cannot be recalled.
const ALT = { score1: 3, score2: 1, score3: 0 };

// See-it toy: two context words, the first 4 of the 100 numbers in each embedding row. Ids and numbers are made up; the hidden vector is derived from them.
const TOY = { words: ["the", "cat"], ids: [3, 1291], rows: [[0.2, -0.5, 0.8, 0.1], [0.6, 0.1, -0.3, 0.4]] };

export function bind(subject) {
  const { softmax: sm, vocab, bag: sentences } = subject.data;
  const logits = sm.logits;
  const parts = softmaxParts(logits);

  const altScores = [ALT.score1, ALT.score2, ALT.score3];
  const altParts = softmaxParts(altScores);
  const altTotal = sum(altScores);
  const altTwoOnly = softmax(altScores.slice(0, 2))[0];

  const alt = {
    total: altTotal,
    exps: altParts.exps,
    expSum: altParts.sum,
    probs: altParts.weights,
    rawShare: altScores[0] / altTotal, // mistake: score over the raw total
    twoOnly: altTwoOnly, // mistake: third class left out
    sigmoid: sigmoid(altScores[0]), // mistake: sigmoid of one score
  };

  // Two sentences with the same words in another order: counts agree, the position of the first word does not.
  const toks = [sentences.a, sentences.b].map((t) => tokenize(t));
  const bagWords = vocabulary(toks);
  const [countsA, countsB] = countMatrix(toks, bagWords);
  const bag = {
    a: sentences.a,
    b: sentences.b,
    words: bagWords,
    countsA,
    countsB,
    same: countsA.every((n, i) => n === countsB[i]),
    focus: bagWords[0],
    posA: toks[0].indexOf(bagWords[0]) + 1,
    posB: toks[1].indexOf(bagWords[0]) + 1,
  };

  const raw = {
    logits,
    classes: logits.length,
    exps: parts.exps,
    expSum: parts.sum,
    handSum: roundTo(sum(parts.exps.map((x) => roundTo(x, 4))), 4), // total of the exponentials as written by hand, each to 4 dp
    probs: parts.weights,
    probSum: sum(parts.weights),
    handProbSum: roundTo(sum(parts.weights.map((x) => roundTo(x, 4))), 4), // the four printed shares added by hand
    // Distractors for the first-class question: raw share, sigmoid of the second score, equal shares.
    rawShare: logits[0] / sum(logits),
    sigmoidOne: sigmoid(logits[1]),
    evenShare: 1 / logits.length,
    size: vocab.size,
    dim: vocab.dim,
    ratio: vocab.size / vocab.dim,
    tableSize: vocab.size * vocab.dim,
    toy: {
      n: TOY.words.length,
      shown: TOY.rows[0].length,
      ids: TOY.ids,
      rows: TOY.rows,
      hidden: TOY.rows[0].map((_, j) => Math.tanh(TOY.rows.reduce((t, r) => t + r[j], 0))), // stand-in hidden layer: tanh of the summed rows
    },
    alt,
  };

  // Counts of 10000 or more print with thousands separators.
  const c = { size: vocab.size.toLocaleString("en-US") };
  const s = { words: TOY.words, context: TOY.words.join(" ") };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    rawShare: alt.rawShare,
    right: alt.probs[0],
    twoOnly: alt.twoOnly,
    sigmoid: alt.sigmoid,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c, s, bag }, compute: { input: { ...ALT }, options, optionKeys, labels: { score1: "first score", score2: "second score", score3: "third score" } } };
}
