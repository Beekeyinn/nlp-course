// Uses embeddings.cooccurrence (GloVe, weight 1/d), not tfidf.cooccurrence (2.6.1); embeddings.tokenize.
// Raw strings tests skip: sentences, words, wa, wb. values.s holds display strings.
import { cooccurrence, dot, gloveTerm, gloveWeight, tokenize } from "../../../js/core/embeddings.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Cutoff and exponent of f in the objective: the core gloveWeight defaults, checked once below.
const XMAX = 100;
const ALPHA = 0.75;
if (Math.abs(gloveWeight(XMAX / 2) - 0.5 ** ALPHA) > 1e-12) throw new Error("gloveWeight defaults changed: update XMAX and ALPHA");

// Toy starting vectors (dim 2) and biases for the worked pair, only so the See-it can run the objective once. Not trained.
const TOY = { wi: [0.4, -0.2], wj: [0.3, 0.5], bi: 0.1, bj: -0.2 };

// Compute-question input: not the worked text; far pair (d = 4) and near pair (d = 2) in different sentences.
const ALT = { sentence1: "We drank hot green tea", sentence2: "We drank tea", window: 4, word1: "we", word2: "tea" };

const cell = (r, a, b) => r.X[r.words.indexOf(a)][r.words.indexOf(b)];
// Distance between two words in one sentence; 0 = one of them is missing. Words here appear once per sentence.
const gapIn = (s, a, b) => (s.includes(a) && s.includes(b) ? Math.abs(s.indexOf(a) - s.indexOf(b)) : 0);
// One sentence's share of X[a][b], straight from the core; 0 when the sentence lacks a word.
const shareIn = (s, a, b, window) => (gapIn(s, a, b) ? cell(cooccurrence([s], window), a, b) : 0);

export function bind(subject) {
  const D = subject.data;
  const W = D.window;
  const sents = D.text.map((t) => tokenize(t)[0]);
  const r = cooccurrence(sents, W);

  // The row of the word every data cell shares ("it"), in the order of data.cells.
  const itRow = D.cells.map(([a, b]) => cell(r, a, b));
  const cellParts = D.cells.map(([a, b]) => sents.map((s) => shareIn(s, a, b, W)));

  // Worked cell: the last data cell, whose two distances differ (4 and 3).
  const [wa, wb] = D.cells[D.cells.length - 1];
  const spots = sents.map((s) => ({ a: s.indexOf(wa) + 1, b: s.indexOf(wb) + 1 })); // 1-based place, 0 = absent
  const gap = sents.map((s) => gapIn(s, wa, wb));
  const part = sents.map((s) => shareIn(s, wa, wb, W));
  const xCell = cell(r, wa, wb);

  // One objective term for the worked pair: prediction vs ln X, squared, times f(X). Core gloveTerm gives the total.
  const logX = Math.log(xCell);
  const pred = dot(TOY.wi, TOY.wj) + TOY.bi + TOY.bj;
  const err = pred - logX;
  const glove = {
    ...TOY,
    dot: dot(TOY.wi, TOY.wj),
    pred,
    logX,
    err,
    sq: err ** 2,
    f: gloveWeight(xCell),
    term: gloveTerm(TOY.wi, TOY.wj, TOY.bi, TOY.bj, xCell),
  };

  // Mistakes for the "a and it" question: no decay, closest only, 1/(d+1).
  const [aWord, bWord] = D.cells[1];
  const aGap = sents.map((s) => gapIn(s, aWord, bWord));
  const aParts = cellParts[1];
  const aPlain = cell(cooccurrence(sents, W, { decay: false }), aWord, bWord);
  const aOffset = aGap.reduce((t, g) => t + (g ? 1 / (g + 1) : 0), 0);

  // Compute question: right value + three real mistakes.
  const alt = [ALT.sentence1, ALT.sentence2].map((t) => tokenize(t)[0]);
  const altX = cell(cooccurrence(alt, ALT.window), ALT.word1, ALT.word2);
  const altGap = alt.map((s) => gapIn(s, ALT.word1, ALT.word2));
  const altPart = alt.map((s) => shareIn(s, ALT.word1, ALT.word2, ALT.window));
  const altPlain = cell(cooccurrence(alt, ALT.window, { decay: false }), ALT.word1, ALT.word2);
  const altOffset = altGap.reduce((t, g) => t + 1 / (g + 1), 0);
  const altAverage = altX / alt.length;

  const raw = {
    sentences: sents,
    nSent: sents.length,
    words: r.words,
    window: W,
    X: r.X,
    isIt: itRow[0],
    aIt: itRow[1],
    niceIt: itRow[2],
    eveningIt: itRow[3],
    itRow,
    cellParts,
    wa,
    wb,
    spots,
    gap,
    part,
    xCell,
    xMax: XMAX,
    alpha: ALPHA,
    fCell: gloveWeight(xCell),
    glove,
    // "a and it" question.
    aGap,
    aParts,
    aItPlain: aPlain,
    aItMax: Math.max(...aParts),
    aItOffset: aOffset,
    // Compute-question explanations.
    alt: { gap: altGap, part: altPart, x: altX, noDecay: altPlain, offset: altOffset, average: altAverage },
  };

  // Display strings (documented): joined sentences, the distance and share lists with "none" / 0 for a sentence without the pair.
  const s = {
    sent: sents.map((t) => t.join(" ")),
    gaps: gap.map((g) => (g ? String(g) : "none")).join(", "),
    parts: part.map((x) => fmt(x)).join(", "),
    // Exam: original-case corpus, the asked pairs, and each pair's "1/d + 1/d" sum (sentences without the pair skipped).
    corpus: D.text.join(" / "),
    pairs: D.cells.map(([a, b]) => `(${a}, ${b})`).join(", "),
    sums: D.cells.map(([a, b]) => sents.map((t) => gapIn(t, a, b)).filter(Boolean).map((g) => `1/${g}`).join(" + ")),
  };

  // Ascending so the position gives nothing away.
  const options = [altAverage, altOffset, altX, altPlain].sort((x, y) => x - y);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s }, compute: { input: { ...ALT }, labels: { sentence1: "first sentence", sentence2: "second sentence", window: "window size", word1: "first word", word2: "second word" }, options } };
}
