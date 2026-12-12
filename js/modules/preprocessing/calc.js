// Problem calculators on top of js/core: one place so problems, cards, answers and trainer agree. Pure, Node-safe.
import { bpeEncode, bpeTrain, initWords, lemmatize, nounsVerbs, obsIndex, parseCorpus, parseTagged, porterStem, ruleTokenize, tokenStats, viterbi, whitespaceTokenize } from "../../core/preprocessing.js";

/** "better/a goes/v studies" -> [[word, pos]]; pos defaults to n. */
export const parsePairs = (text) => whitespaceTokenize(text).map((p) => {
  const [w, pos = "n"] = p.split("/");
  return [w, pos];
});

/** Per-word stems and lemmas for a "word/pos" list. */
export function stemLemma(text) {
  return parsePairs(text).map(([w, pos]) => ({ w, pos, s: porterStem(w), l: lemmatize(w, pos) }));
}

/** [distinct stems, distinct lemmas]. */
export function stemLemmaCounts(text) {
  const rows = stemLemma(text);
  return [new Set(rows.map((r) => r.s.stem)).size, new Set(rows.map((r) => r.l.lemma)).size];
}

/** Token stats of a sentence with and without punctuation. */
export function textStats(text) {
  const tokens = ruleTokenize(text);
  return { words: tokenStats(tokens, { dropPunct: true }), all: tokenStats(tokens) };
}

/** [nouns, verbs] counted from a "word/TAG" list, as in Assignment 1. */
export function nounVerbCounts(text) {
  const { nouns, verbs } = nounsVerbs(parseTagged(text));
  return [nouns.length, verbs.length];
}

/** BPE run on a corpus string: first `merges` merges, vocabulary size and the encoding of `word`. */
export function bpeRun({ corpus, merges, word }) {
  const r = bpeTrain(initWords(parseCorpus(corpus)), merges);
  return { ...r, encoded: bpeEncode(word, r.merges), counts: r.merges.map((m) => m.count) };
}

/** Viterbi for a model and word list (words outside the vocabulary get emission 0). */
export function tagRun({ hmm, words }) {
  return viterbi(hmm, obsIndex(hmm, words));
}
