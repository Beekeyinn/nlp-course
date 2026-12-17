// 1.2.2 bind: raw integers/int lists top level; values.s.* = STRINGS (pair names, symbol rows, joined lists), tests skip them.
// No values.f: no fractional number here.
import { bpeTrain, bpeEncode, initWords, pairCounts, parseCorpus, splitWord, tokenCount, utf8Bytes, whitespaceTokenize } from "../../../js/core/preprocessing.js";
import { DEFAULT_EN, DEFAULT_NE, EN_TRAIN, TRAIN_TEXT } from "../../../js/shared/preprocessing-data.js";
import { bpeRun } from "../../../js/shared/preprocessing-calc.js";

// Shared with the Intuition figure: it retrains on the same corpus.
export const CORPUS = "low*5 lower*2 newest*6 widest*3";
export const NEW_WORD = "lowest";
const MERGES = 5;

// Compute-question input: not the worked corpus, so the answer cannot be recalled.
const ALT_CORPUS = "hug*10 pug*5 pun*12 bun*4 hugs*5";

// Toy byte-level tokenizer of the Nepali case: bytes as base symbols, no end marker.
const BYTE = { unit: "byte", endMarker: false };
const TOY_MERGES = 30;

const name = (pair) => pair.join("+");
const row = (w) => w.symbols.join(" ");
const symbolsIn = (words) => words.reduce((t, w) => t + w.count * w.symbols.length, 0);
const holds = (w, [a, b]) => w.symbols.some((s, i) => s === a && w.symbols[i + 1] === b);
const bytesOf = (text) => utf8Bytes(text.replace(/\s+/g, "")).length;

export function bind(_subject) {
  const start = initWords(parseCorpus(CORPUS));
  const first = pairCounts(start);
  const tied = first.filter((c) => c.count === first[0].count);
  const run = bpeRun({ corpus: CORPUS, merges: MERGES, word: NEW_WORD });
  const after1 = run.trace[0].words;
  const replay = Array.from({ length: run.merges.length + 1 }, (_, j) => bpeEncode(NEW_WORD, run.merges.slice(0, j)).join(" "));

  // Compute question: weighted pair count on another corpus, three real slips as distractors.
  const altWords = initWords(parseCorpus(ALT_CORPUS));
  const [win, second] = pairCounts(altWords);
  const holding = altWords.filter((w) => holds(w, win.pair));
  const letter = win.pair[0];
  const letterTotal = altWords.reduce((t, w) => t + w.count * w.symbols.filter((s) => s === letter).length, 0);
  const altUnweighted = holding.length;

  // Nepali case: same toy tokenizer, trained on English only and on both.
  const trainOn = (key) => bpeTrain(initWords(parseCorpus(TRAIN_TEXT[key]), BYTE), TOY_MERGES).merges;
  const toy = (text, merges) => tokenCount(whitespaceTokenize(text), merges, BYTE);
  const enMerges = trainOn("en");
  const bothMerges = trainOn("both");
  const neBytes = bytesOf(DEFAULT_NE);

  const values = {
    wordCounts: start.map((w) => w.count),
    distinctWords: start.length,
    wordTokens: start.reduce((t, w) => t + w.count, 0),
    baseSymbols: run.base.length,
    symbolsStart: symbolsIn(start),
    symbolsAfter1: symbolsIn(after1),
    symbolsEnd: symbolsIn(run.words),
    pairTypes: first.length,
    top: first.slice(0, 5).map((c) => c.count),
    tieCount: tied.length,
    tieTop: first[0].count,
    pairTie: first[5].count, // the sixth pair ties the fifth
    mergeCount: run.merges.length,
    mergeCounts: run.counts,
    // One entry per merge: corpus size after it, and the pair types counted before it.
    symbolsByRound: run.trace.map((t) => symbolsIn(t.words)),
    pairTypesByRound: run.trace.map((t) => t.counts.length),
    vocab: run.vocabSize,
    vocab1: run.base.length + 1,
    encodedCount: run.encoded.length,
    xyzSymbols: splitWord("xyz").length,
    // Exam checker keys, in the order the parts ask.
    bpeCounts3: run.counts.slice(0, 3),
    bpeVocabTokens: [run.vocabSize, run.encoded.length],
    // Nepali essay numbers.
    bytesPer: neBytes / Array.from(DEFAULT_NE.replace(/\s+/g, "")).length,
    neBytes,
    enBytes: bytesOf(DEFAULT_EN),
    toyMerges: TOY_MERGES,
    toySentences: EN_TRAIN.length,
    neToy: toy(DEFAULT_NE, enMerges),
    enToy: toy(DEFAULT_EN, enMerges),
    neMixed: toy(DEFAULT_NE, bothMerges),
    alt: { top: win.count, second: second.count, unweighted: altUnweighted, letter: letterTotal, parts: holding.map((w) => w.count) },
    s: {
      corpus: CORPUS,
      newWord: NEW_WORD,
      ne: DEFAULT_NE,
      en: DEFAULT_EN,
      words: start.map((w) => w.word),
      split: start.map(row),
      pair: first.slice(0, 5).map((c) => name(c.pair)),
      pairTie: name(first[5].pair),
      baseList: run.base.join(" "),
      tied: tied.map((c) => name(c.pair)).join(", "),
      merge: run.merges.map((m) => name(m.pair)),
      mergeSymbol: run.merges.map((m) => m.symbol),
      mergeList: run.merges.map((m) => `${name(m.pair)} (${m.count})`).join(", "),
      after1: after1.map(row),
      // Per merge: each word's symbols after it, and the three top pairs counted before it.
      after: run.trace.map((t) => t.words.map(row)),
      roundTop: run.trace.map((t) => t.counts.slice(0, 3).map((c) => `${name(c.pair)} ${c.count}`)),
      replay,
      encoded: run.encoded.join(" "),
      alt: { pair: name(win.pair), secondPair: name(second.pair), words: holding.map((w) => w.word).join(", "), letter },
    },
  };

  // Right value plus three slips, ascending: the text's option order and `why` order follow it.
  const options = [altUnweighted, second.count, win.count, letterTotal].sort((a, b) => a - b);

  return { values, compute: { input: { corpus: ALT_CORPUS }, options, labels: { corpus: "corpus" } } };
}
