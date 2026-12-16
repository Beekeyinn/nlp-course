// 2.2.1 bind: raw numbers, values.f 4-dp, values.c thousands, values.s strings (only strings), compute. Core tokenizer lowercases.
// No bigramProb/perplexity here: NaN/Infinity hazards of unseen histories never reach values.
import { ngrams, possibleNgrams, sentenceTokens } from "../../../js/core/ngram.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const words = (text) => sentenceTokens(text, { boundary: false });
const count = (tokens, n) => ngrams(tokens, n).length;
const list = (tokens, n) => ngrams(tokens, n).map((g) => g.join(" ")).join(", ");
const big = (n) => n.toLocaleString("en-US");

// Compute-question input: another sentence length and a 4-gram, not the worked 4-word sentence, so the answer cannot be recalled.
const ALT = { words: 9, n: 4 };

export function bind(subject) {
  const { sentences, vocabSizes } = subject.data;
  const text = (id) => sentences.find((s) => s.id === id).text;
  const studying = words(text("studying"));
  const natural = words(text("natural"));
  const mat = words(text("mat"));
  const marked = sentenceTokens(text("studying"), { boundary: true });
  const naturalMarked = sentenceTokens(text("natural"), { boundary: true });
  const [vocab, vocabBig] = vocabSizes;

  // The exam asks for 1-, 2-, 3-grams of the second sentence, and all four for the first.
  const studyingCounts = [1, 2, 3, 4].map((n) => count(studying, n));
  const naturalCounts = [1, 2, 3, 4].map((n) => count(natural, n));

  // Compute question: a sentence of ALT.words words, no markers, ALT.n-grams. Distractors are real slips.
  const altTokens = Array(ALT.words).fill("w");
  const alt = {
    right: count(altTokens, ALT.n), // L - n + 1
    rest: ALT.n - 1, // last words that cannot start a window
    lowByOne: ALT.words - ALT.n, // mistake: L - n
    markers: count(["<s>", ...altTokens, "</s>"], ALT.n), // mistake: counts the start and end markers
    wordCount: ALT.words, // mistake: one n-gram per word
  };

  const raw = {
    studyingLength: studying.length,
    studyingCounts,
    naturalLength: natural.length,
    naturalCounts,
    naturalMarkedBigrams: count(naturalMarked, 2),
    naturalMarkedTrigrams: count(naturalMarked, 3),
    matLength: mat.length,
    matBigramCount: count(mat, 2),
    matRepeats: count(mat, 2) - new Set(ngrams(mat, 2).map((g) => g.join(" "))).size,
    markedLength: marked.length,
    markedBigrams: count(marked, 2),
    vocab,
    vocabBig,
    possible2: possibleNgrams(vocab, 2),
    possible3: possibleNgrams(vocab, 3),
    bigPossible2: possibleNgrams(vocabBig, 2),
    doubled: 2 * possibleNgrams(vocab, 2), // mistake: doubling V only doubles the bigram count
    // Exam checker keys: one flat answer per part, in the order the part asks.
    examCounts: [studyingCounts, naturalCounts.slice(0, 3)],
    examPossible: [possibleNgrams(vocab, 2), possibleNgrams(vocab, 3)],
    alt,
  };

  // Counts of 10000 or more print with thousands separators; the vocabulary sizes print the same way for a matching pair.
  const c = {
    vocab: big(vocab),
    vocabBig: big(vocabBig),
    possible2: big(raw.possible2),
    possible3: big(raw.possible3),
    bigPossible2: big(raw.bigPossible2),
    doubled: big(raw.doubled),
  };

  const s = {
    studying: text("studying"),
    natural: text("natural"),
    mat: text("mat"),
    studyingWords: studying.join(", "),
    studyingBigrams: list(studying, 2),
    matBigrams: list(mat, 2),
    w0: studying[0],
    w1: studying[1],
    w2: studying[2],
    w3: studying[3],
  };

  // Ascending, so the correct value (L - n + 1) sits at index 1 (text answer: 1) for this input.
  const options = [alt.lowByOne, alt.right, alt.markers, alt.wordCount].sort((a, b) => a - b);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c, s }, compute: { input: { ...ALT }, labels: { words: "number of words", n: "n-gram size" }, options } };
}
