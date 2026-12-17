// 2.3.1 bind(subject): raw numbers top level, 4-dp strings in values.f. Numbers from js/core/tfidf.js, docs from subject.data.
// values.s.* = display STRINGS (doc, word lists, typed forms): tests skip strings.
import { roundTo } from "../../../js/core/attention.js";
import { WORD } from "../../../js/core/text.js";
import { countMatrix, documentFrequency, termFrequency, tokenize, vocabulary } from "../../../js/core/tfidf.js";
import { fmtTree } from "./fmt-tree.js";

// Trap: f prints whole numbers at 4 dp too (9 -> "9.0000"). Counts go through the raw keys in text; f is for fractions only.
const sum = (xs) => xs.reduce((t, x) => t + x, 0);

// Word the Check asks about in the worked document (it occurs twice there).
const ASK = "like";

// Author constant, not in subject.data: the sentence the full-stop pitfall in the theory is about.
const STOP_DOC = "the cat sat on the mat.";

// Compute-question input: not the worked document, so the answer cannot be recalled.
const ALT = { doc: "to be or not to be", word: "to" };

// Bag of one text. Slots = distinct words, first-appearance order. surface[i] = word as typed; shown[j] = typed form of slot j.
// Shared with the Intuition figure so figure and worked numbers cannot drift.
export function bagOf(text) {
  const tokens = tokenize(text);
  const typed = String(text ?? "").match(WORD) ?? [];
  // Lower-casing can change the match count for rare scripts; then keep the lower-cased forms.
  const surface = typed.length === tokens.length ? typed : tokens;
  const vocab = vocabulary([tokens]);
  const shown = vocab.map((w) => surface[tokens.indexOf(w)]);
  const counts = countMatrix([tokens], vocab)[0] ?? [];
  const tf = tokens.length ? termFrequency([counts])[0] : counts;
  return { tokens, surface, vocab, shown, counts, tf };
}

export function bind(subject) {
  const D = subject.data;
  const main = bagOf(D.docs[0]);
  const N = main.tokens.length;
  const askAt = main.vocab.indexOf(ASK);
  const mostAt = main.counts.indexOf(Math.max(...main.counts));
  const leastAt = main.counts.indexOf(Math.min(...main.counts));

  const cat = bagOf(D.catDoc[0]);
  const catAt = cat.vocab.indexOf("cat");

  // Same sentence with and without the full stop counted as a token (core option punct).
  const stopWords = tokenize(STOP_DOC);
  const stopTokens = tokenize(STOP_DOC, { punct: true });
  const stopThe = stopWords.filter((t) => t === "the").length;

  const [orderA, orderB] = D.orderDocs.map((d) => tokenize(d));
  const orderVocab = vocabulary([orderA, orderB]);
  const [orderCountsA, orderCountsB] = countMatrix([orderA, orderB], orderVocab);

  const slide = D.slideDocs.map((d) => tokenize(d));
  const slideVocab = vocabulary(slide);
  const slideDf = documentFrequency(countMatrix(slide, slideVocab));

  const alt = bagOf(ALT.doc);
  const altAt = alt.vocab.indexOf(ALT.word);
  const altWords = alt.tokens.length;
  const altCount = alt.counts[altAt];

  const raw = {
    words: N,
    vocabSize: main.vocab.length,
    counts: main.counts,
    tf: main.tf,
    countSum: sum(main.counts),
    tfSum: sum(main.tf),
    // Sum of the four-decimal values a student prints: can fall short of tfSum in the last digit.
    tfSumHand: sum(main.tf.map((x) => roundTo(x, 4))),
    mostCount: main.counts[mostAt],
    leastCount: main.counts[leastAt],
    tfMost: main.tf[mostAt],
    tfLeast: main.tf[leastAt],
    // Check distractors for the asked word: count only, count / distinct words, one / words.
    askCount: main.counts[askAt],
    tfAsk: main.tf[askAt],
    askOverVocab: main.counts[askAt] / main.vocab.length,
    askPresence: 1 / N,
    catWords: cat.tokens.length,
    catVocab: cat.vocab.length,
    catCount: cat.counts[catAt],
    catTf: cat.tf[catAt],
    catWrong: cat.counts[catAt] / cat.vocab.length,
    stopWords: stopWords.length,
    stopTokens: stopTokens.length,
    stopCount: stopThe,
    tfStopPlain: stopThe / stopWords.length,
    tfStopFull: stopThe / stopTokens.length,
    orderVocabSize: orderVocab.length,
    orderCountsA,
    orderCountsB,
    slideN: slide.length,
    slideDfAi: slideDf[slideVocab.indexOf("ai")],
    slideDfChanging: slideDf[slideVocab.indexOf("changing")],
    // Compute-question explanations.
    alt: {
      words: altWords,
      vocab: alt.vocab.length,
      count: altCount,
      tf: alt.tf[altAt],
      overVocab: altCount / alt.vocab.length,
      share: 1 / alt.vocab.length,
    },
  };

  const s = {
    doc: D.docs[0],
    words: main.surface.join(", "),
    vocab: main.shown.join(", "),
    shown: main.shown,
    list: main.surface, // the words in order, for the See-it table
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [raw.alt.tf, raw.alt.overVocab, raw.alt.share, raw.alt.count].sort((a, b) => a - b);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s }, compute: { input: { ...ALT }, labels: { doc: "document", word: "word" }, options } };
}
