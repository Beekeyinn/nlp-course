// 2.1.1 binding: counts only, boundary off. values.s = corpus strings (only strings; tests skip them), values.f = 4-dp strings.
// bigramProb on history with no follower = 0/0 = NaN: followers() returns no rows then; NaN never bound.
import { bigramProb, buildModel, ngrams, sentenceTokens } from "../../../js/core/ngram.js";
import { WORD } from "../../../js/core/text.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const sum = (v) => v.reduce((a, b) => a + b, 0);
const model = (sentences) => buildModel(sentences.map((s) => sentenceTokens(s, { boundary: false })));

// The two words the worked example conditions on; both figures read them.
export const FIRST = "i";
export const SECOND = "love";
// Longest sentence the editable figure accepts.
export const MAX_LEN = 40;

/** Words of one sentence as written (original case); same regex as the core tokenizer. */
export const shownWords = (sentence) => String(sentence ?? "").match(WORD) ?? [];

/** token -> first spelling seen in the sentences ("i" -> "I"). Falls back to the token if the two word lists disagree. */
export function displayMap(sentences) {
  const names = new Map();
  for (const s of sentences) {
    const toks = sentenceTokens(s, { boundary: false });
    const shown = shownWords(s);
    toks.forEach((t, i) => {
      if (!names.has(t)) names.set(t, shown.length === toks.length ? shown[i] : t);
    });
  }
  return names;
}

/**
 * Pairs that start with `history`: {vocab, total, rows:[{word, count, p}]}, rows biggest count first.
 * total = C(history). total 0 gives no rows, so p is never NaN.
 */
export function followers(sentences, history) {
  const m = model(sentences);
  const total = m.context.get(history) ?? 0;
  const rows =
    total === 0
      ? []
      : m.vocab
          .map((word) => ({ word, count: m.bigram.get(`${history} ${word}`) ?? 0 }))
          .filter((r) => r.count > 0)
          .map((r) => ({ ...r, p: bigramProb(m, history, r.word) }))
          .sort((a, b) => b.count - a.count);
  return { vocab: m.vocab, total, rows };
}

// Compute-question input: not the worked corpus, so the answer cannot be recalled.
const ALT = { corpus: ["we eat rice", "we eat rice", "we eat fish", "we cook fish"], history: "eat", next: "rice" };

export function bind(subject) {
  const corpus = subject.data.corpus;
  const m = model(corpus);
  const afterFirst = followers(corpus, FIRST);
  const afterSecond = followers(corpus, SECOND);

  const a = model(ALT.corpus);
  const withPair = a.sentences.filter((t) => ngrams(t, 2).some((g) => g[0] === ALT.history && g[1] === ALT.next)).length;
  const alt = {
    count: a.bigram.get(`${ALT.history} ${ALT.next}`),
    context: a.context.get(ALT.history),
    words: a.N,
    pairs: sum([...a.bigram.values()]),
    sentences: ALT.corpus.length,
    withPair,
  };
  alt.right = bigramProb(a, ALT.history, ALT.next);
  alt.byWords = alt.count / alt.words; // mistake: divide by every word
  alt.byPairs = alt.count / alt.pairs; // mistake: divide by every pair
  alt.bySentences = alt.withPair / alt.sentences; // mistake: count sentences, not pairs

  const raw = {
    sentences: corpus.length,
    N: m.N,
    V: m.V,
    iPairs: afterFirst.total,
    countILove: m.bigram.get(`${FIRST} ${SECOND}`),
    pLoveGivenI: bigramProb(m, FIRST, SECOND),
    lovePairs: afterSecond.total,
    afterLoveCounts: afterSecond.rows.map((r) => r.count),
    afterLove: afterSecond.rows.map((r) => r.p),
    sumAfterLove: sum(afterSecond.rows.map((r) => r.p)),
    pIGivenLove: bigramProb(m, SECOND, FIRST), // never seen: 0 (the history love has followers, so not NaN)
    uniform: 1 / m.V, // distractor: share if every vocabulary word were equally likely
    perWord: 1 / m.N, // distractor: share of one word among all words
    alt,
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [alt.byWords, alt.byPairs, alt.bySentences, alt.right].sort((x, y) => x - y);

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s: { corpus: [...corpus] } },
    compute: { input: { corpus: [...ALT.corpus], history: ALT.history, next: ALT.next }, labels: { corpus: "corpus", history: "history word", next: "next word" }, options },
  };
}
