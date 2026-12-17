// 2.1.2 bind: raw numbers, values.f display strings, values.s sentence strings (only strings), compute data.
// No u2 calc.js: js/core ngram + tfidf only (tfidf.tokenize via sentenceTokens, not embeddings.tokenize).
import { bigramProb, buildModel, sentenceTokens, unigramProb } from "../../../js/core/ngram.js";
import { countMatrix, vocabulary } from "../../../js/core/tfidf.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> display strings, same shape. fill() prints numbers raw; integers stay whole, others get 4 dp.
const sum = (xs) => xs.reduce((t, x) => t + x, 0);

// Copied from theory item 1 ("cat cat dog bird"): not in data.examples.
const CAT_FOUR = "cat cat dog bird";

// Compute-question input: not the worked sentences, so the answer cannot be recalled.
const ALT = { sentence: "the dog ran the dog sat", word: "dog" };
const ALT_PREV = "the"; // history word for the conditional-probability mistake

/** Word counts of one text, no boundary markers. Intuition figure shares it. */
export function tally(text) {
  const tokens = sentenceTokens(text, { boundary: false });
  const vocab = vocabulary([tokens]); // first-appearance order
  const [counts] = countMatrix([tokens], vocab);
  const model = buildModel([tokens]);
  return { tokens, vocab, counts, N: model.N, V: model.V, probs: vocab.map((w) => unigramProb(model, w)), model };
}

// All pair counts of a model: the mistaken denominator "number of word pairs".
const pairsOf = (model) => sum([...model.bigram.values()]);

export function bind(subject) {
  const ex = (id) => subject.data.examples.find((e) => e.id === id);
  const model = (sentences) => buildModel(sentences.map((s) => sentenceTokens(s, { boundary: false })));

  // Three-sentence corpus: the query words come from data.
  const [qWord, qPair] = ex("three-sentences").queries;
  const m3 = model(ex("three-sentences").sentences);
  const three = {
    N: m3.N,
    V: m3.V,
    count: m3.unigram.get(qWord.w),
    p: unigramProb(m3, qWord.w),
    pNext: bigramProb(m3, qPair.prev, qPair.next),
  };

  // Word-frequency exam sentence.
  const ex1Text = ex("ex1").docs[0];
  const t1 = tally(ex1Text);
  const at1 = (w) => t1.counts[t1.vocab.indexOf(w)];
  const ex1 = {
    N: t1.N,
    V: t1.V,
    counts: t1.counts,
    countSum: sum(t1.counts),
    pI: unigramProb(t1.model, "i"),
    pPython: unigramProb(t1.model, "python"),
    pairLikeNlp: t1.model.bigram.get("like nlp"),
    contextLike: t1.model.context.get("like"),
    pNlpGivenLike: bigramProb(t1.model, "like", "nlp"),
  };

  // "I love AI" / "I love NLP": conditional probability and its three usual mistakes.
  const loveSentences = ex("love-corpus").sentences;
  const mLove = model(loveSentences);
  const pairCount = mLove.bigram.get("love ai");
  const love = {
    N: mLove.N,
    V: mLove.V,
    perSentence: sentenceTokens(loveSentences[0], { boundary: false }).length,
    pairCount,
    context: mLove.context.get("love"),
    pAI: bigramProb(mLove, "love", "ai"),
    byNext: pairCount / mLove.unigram.get("ai"), // mistake: divide by the next word, i.e. P(love | AI)
    byTokens: pairCount / mLove.N, // mistake: divide by all tokens
    byVocab: pairCount / mLove.V, // mistake: divide by the vocabulary size
  };

  // cat dog cat cat bird: MLE and its three usual mistakes.
  const cdbText = ex("cat-dog-bird").sentences[0];
  const tc = tally(cdbText);
  const cdbCount = tc.counts[tc.vocab.indexOf("cat")];
  const cdbPairs = pairsOf(tc.model);
  const cdb = {
    N: tc.N,
    V: tc.V,
    count: cdbCount,
    pairs: cdbPairs,
    p: unigramProb(tc.model, "cat"),
    byVocab: 1 / tc.V, // mistake: every vocabulary word equally likely
    byPairs: cdbCount / cdbPairs, // mistake: divide by word pairs
    byVocabCount: cdbCount / tc.V, // mistake: divide by the vocabulary size
  };

  // "cat cat dog bird": the percent chance of meeting cat.
  const tf = tally(CAT_FOUR);
  const catFour = { N: tf.N, count: tf.counts[tf.vocab.indexOf("cat")], p: unigramProb(tf.model, "cat") };
  catFour.percent = catFour.p * 100;

  // Compute question values.
  const ta = tally(ALT.sentence);
  const altCount = ta.counts[ta.vocab.indexOf(ALT.word)];
  const alt = {
    N: ta.N,
    V: ta.V,
    count: altCount,
    pairs: pairsOf(ta.model),
    p: unigramProb(ta.model, ALT.word),
    byPairs: altCount / pairsOf(ta.model), // mistake: divide by word pairs
    byVocab: altCount / ta.V, // mistake: divide by the vocabulary size
    cond: bigramProb(ta.model, ALT_PREV, ALT.word), // mistake: give P(word | previous word)
  };

  const raw = {
    three,
    ex1,
    love,
    cdb,
    catFour,
    alt,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    ex1CountsNV: [...t1.counts, t1.N, t1.V],
    ex1Probs: [ex1.pI, ex1.pPython],
    pAIGivenLove: love.pAI,
    pCatMle: cdb.p,
  };

  // Display text for placeholders: sentence as typed, tokens as written (split on spaces).
  const s = { cdb: cdbText, ex1Text, ex1Tokens: ex1Text.split(/\s+/).join(", "), altPrev: ALT_PREV };

  // Right value plus three common mistakes, ascending so the position gives nothing away (correct = index 0 here).
  const options = [alt.p, alt.byPairs, alt.byVocab, alt.cond].sort((a, b) => a - b);

  return { values: { ...raw, f: fmtTree(raw), s }, compute: { input: { ...ALT }, labels: { sentence: "sentence", word: "word" }, options } };
}
