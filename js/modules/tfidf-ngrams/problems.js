// Exam-style problems, reused by the mock exam. Node-safe data + answer fns.
// Item: {id, tag, kind, title, source, marks, type, prompt?, ask, given, edit, parts:[{label, answer(given)}], answer(), modelAnswer?, note?}.

// answer() = all part numbers, flat, for the default given. modelAnswer = marking scheme from trainer-data.js.
import { cooccurrence, cosine, countMatrix, termFrequency, tfidf, tokenize, vocabulary } from "../../core/tfidf.js";
import { addK, bigramProb, buildModel, ngrams, perplexity, sentencePerplexity, sentenceProb, sentenceTokens, unigramProb } from "../../core/ngram.js";
import { EX10_SENTS, EX11_SENTS, EX6_SENTS, EX7_DOCS, EXAM_PP, LECTURER_DOCS } from "./data.js";
import { perplexityAnswer, tfidfAnswer } from "./trainer-data.js";

export const tok = (s, o) => tokenize(s, o);
export const countsOf = (docs, o = {}) => {
  const tokens = docs.map((d) => tok(d, o));
  const vocab = vocabulary(tokens);
  return { tokens, vocab, counts: countMatrix(tokens, vocab) };
};
export const sentModel = (sents, boundary = false) => buildModel(sents.map((s) => sentenceTokens(s, { boundary })));
const cell = (m, word, d) => {
  const j = m.vocab.indexOf(word);
  return j < 0 ? [NaN, NaN, NaN] : [m.tf[d][j], m.idf[j], m.tfidf[d][j]];
};
const zeroPairs = (M) => M.reduce((n, row, i) => n + row.filter((x, j) => j > i && x === 0).length, 0);
const make = (p) => ({ type: "numeric", ...p, answer: () => p.parts.flatMap((q) => [].concat(q.answer(p.given)).flat()) });

export const problems = [
  make({
    id: "exam-tfidf",
    tag: "Exam-style TF-IDF",
    kind: "tfidf",
    title: "Explain TF-IDF and compute it",
    source: "notes/problem-bank.md PB-tfidf-ngrams-07 numbers; sample-exam wording",
    marks: 10,
    prompt: "Explain what TF-IDF measures and why a word that appears in every document gets a weight of zero.",
    ask: "Compute the TF, the IDF (base 10) and the TF-IDF, given three documents:",
    given: { docs: EX7_DOCS.slice() },
    edit: [{ type: "texts", key: "docs", label: "Document" }],
    parts: [
      { label: "NLP in Doc 1: TF, IDF, TF-IDF (3 numbers)", answer: (g) => cell(tfidf(g.docs), "nlp", 0) },
      { label: "AI in Doc 3: TF, IDF, TF-IDF (3 numbers)", answer: (g) => cell(tfidf(g.docs), "ai", 2) },
    ],
    modelAnswer: tfidfAnswer().modelAnswer,
    mistakes: tfidfAnswer().mistakes,
  }),
  make({
    id: "exam-perplexity",
    tag: "Exam-style perplexity",
    kind: "perplexity",
    title: "Explain perplexity and compute it",
    source: "notes/problem-bank.md VAR-tfidf-ngrams-1 and -3; perplexity is not covered in slides",
    marks: 10,
    prompt: "Explain what perplexity measures and why a bigram model needs smoothing. A bigram model is trained on the sentences below, with <s> and </s> added and no smoothing.",
    ask: "Compute the bigram probabilities of the test sentence, its probability and its perplexity, then the add-one smoothed P(AI | love):",
    given: { sents: EXAM_PP.sents.slice(), test: EXAM_PP.test, boundary: true },
    edit: [
      { type: "texts", key: "sents", label: "Training sentence" },
      { type: "text", key: "test", label: "Test sentence" },
      { type: "check", key: "boundary", label: "Add <s> and </s>" },
    ],
    parts: [
      { label: "The bigram probabilities, left to right", answer: (g) => sentenceProb(sentModel(g.sents, g.boundary), sentenceTokens(g.test, { boundary: g.boundary })).factors.map((f) => f.p) },
      {
        label: "P(sentence) and perplexity (2 numbers)",
        answer: (g) => {
          const r = sentencePerplexity(sentModel(g.sents, g.boundary), sentenceTokens(g.test, { boundary: g.boundary }));
          return [r.prob, r.perplexity];
        },
      },
      { label: "Add-one P(AI | love), V counts </s>", answer: (g) => bigramProb(sentModel(g.sents, g.boundary), "love", "ai", 1) },
    ],
    modelAnswer: perplexityAnswer().modelAnswer,
    mistakes: perplexityAnswer().mistakes,
  }),
  make({
    id: "pb-tfidf-ngrams-01",
    tag: "Exercise 1",
    kind: "counts",
    title: "Word frequency counter",
    source: "class_materials/2_exercises.pdf p.1 (Exercise 1)",
    marks: 5,
    ask: "Count how often each word occurs, then give each word's TF = count / total words, for the sentence:",
    given: { docs: ["I like NLP I like Python NLP is fun"] },
    edit: [{ type: "texts", key: "docs", label: "Sentence" }],
    parts: [
      { label: "Word counts, in order of first appearance", answer: (g) => countsOf(g.docs).counts[0] },
      { label: "TF of each word, same order", answer: (g) => termFrequency(countsOf(g.docs).counts)[0] },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-02",
    tag: "Exercise 2",
    kind: "vocab",
    title: "Vocabulary of a corpus",
    source: "class_materials/2_exercises.pdf pp.1-2 (Exercise 2)",
    marks: 5,
    ask: "List the vocabulary of the corpus and give its size V:",
    given: { docs: ["I like NLP", "I like AI", "AI is amazing"] },
    edit: [{ type: "texts", key: "docs", label: "Sentence" }],
    parts: [{ label: "Vocabulary size V", answer: (g) => countsOf(g.docs).vocab.length }],
  }),
  make({
    id: "pb-tfidf-ngrams-03",
    tag: "Exercise 3",
    kind: "cooc",
    title: "Co-occurrence matrix (window 1)",
    source: "class_materials/2_exercises.pdf p.2 (Exercise 3)",
    marks: 5,
    ask: "Build the co-occurrence matrix, window 1, in order of first appearance, for the sentence:",
    given: { text: "the cat sat on the mat", window: 1 },
    edit: [
      { type: "text", key: "text", label: "Sentence" },
      { type: "num", key: "window", label: "Window", min: 1 },
    ],
    note: "Erratum note. A commonly printed answer shows on-mat = 1 and mat-on = 1. The words on and mat are never next to each other, so both are 0: on = [1,0,1,0,0], mat = [1,0,0,0,0].",
    parts: [
      {
        label: "The 5 by 5 matrix, row by row (25 numbers)",
        answer: (g) => {
          const t = tok(g.text);
          return cooccurrence([t], vocabulary([t]), Math.max(1, Math.round(g.window))).flat();
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-04",
    tag: "Exercise 4",
    kind: "cooc",
    title: "Pairs that never occur together",
    source: "class_materials/2_exercises.pdf pp.2-3 (Exercise 4)",
    marks: 5,
    ask: "From the matrix of Exercise 3, count the pairs of different words that never occur together (each pair once):",
    given: { text: "the cat sat on the mat", window: 1 },
    edit: [
      { type: "text", key: "text", label: "Sentence" },
      { type: "num", key: "window", label: "Window", min: 1 },
    ],
    note: "The worked list shows (cat, mat), (sat, the), (cat, on). That is a subset: the full list has 5 pairs.",
    parts: [
      {
        label: "Number of zero pairs",
        answer: (g) => {
          const t = tok(g.text);
          return zeroPairs(cooccurrence([t], vocabulary([t]), Math.max(1, Math.round(g.window))));
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-05",
    tag: "Exercise 5",
    kind: "laplace",
    title: "Laplace smoothing of word probabilities",
    source: "class_materials/2_exercises.pdf pp.3-4 (Exercise 5)",
    marks: 5,
    ask: "Counts: cat, dog, bird. Use P(w) = (Count + 1) / (Total + Vocabulary). Compute the smoothed and the unsmoothed probabilities:",
    given: { counts: [4, 3, 1], words: ["cat", "dog", "bird"] },
    edit: [{ type: "nums", key: "counts", label: "Count of" }],
    note: "Erratum note. A commonly printed answer shows 0.50, 0.40, 0.20 (they add up to 1.1). With total 8 and V = 3 the formula gives 5/11, 4/11, 2/11.",
    parts: [
      { label: "Laplace probabilities (3 numbers)", answer: (g) => addK(g.counts, 1) },
      { label: "Unsmoothed probabilities (3 numbers)", answer: (g) => addK(g.counts, 0) },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-06",
    tag: "Exercise 6",
    kind: "bigram",
    title: "Keyboard prediction after \"I like\"",
    source: "class_materials/2_exercises.pdf p.4 (Exercise 6)",
    marks: 5,
    ask: "Predict the next word after \"like\" with P(w2 | w1) = Count(w1, w2) / Count(w1). Corpus:",
    given: { sents: EX6_SENTS.slice(), boundary: false },
    edit: [{ type: "texts", key: "sents", label: "Sentence" }],
    note: "Erratum note. A commonly printed answer shows P(NLP|like) = 0.4, P(Python|like) = 0.3, P(coffee|like) = 0.2. Each follows \"like\" once out of 3, so each is 1/3.",
    parts: [
      {
        label: "P(NLP|like), P(Python|like), P(coffee|like)",
        answer: (g) => {
          const m = sentModel(g.sents, g.boundary);
          return ["nlp", "python", "coffee"].map((w) => bigramProb(m, "like", w));
        },
      },
      {
        label: "P(like|I), P(love|I)",
        answer: (g) => {
          const m = sentModel(g.sents, g.boundary);
          return ["like", "love"].map((w) => bigramProb(m, "i", w));
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-07",
    tag: "Exercise 7",
    kind: "tfidf",
    title: "TF, DF, IDF, TF-IDF of three documents",
    source: "class_materials/2_exercises.pdf pp.4-5 (Exercise 7)",
    marks: 10,
    ask: "Compute IDF = log10(N / DF) for every word and the TF-IDF of Doc 1, in order of first appearance, for:",
    given: { docs: EX7_DOCS.slice() },
    edit: [{ type: "texts", key: "docs", label: "Document" }],
    parts: [
      { label: "IDF of each word (6 numbers)", answer: (g) => tfidf(g.docs).idf },
      { label: "TF-IDF of Doc 1, each word (6 numbers)", answer: (g) => tfidf(g.docs).tfidf[0] },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-08",
    tag: "Exercise 10",
    kind: "pipeline",
    title: "Mini NLP pipeline",
    source: "class_materials/2_exercises.pdf pp.6-7 (Exercise 10)",
    marks: 10,
    ask: "For the corpus below find the token count and vocabulary size, the add-one unigram probabilities, P(NLP|love) and P(AI|love), and the number of zero pairs in the window-1 co-occurrence matrix:",
    given: { sents: EX10_SENTS.slice(), boundary: false },
    edit: [{ type: "texts", key: "sents", label: "Sentence" }],
    note: "Five words tie for most frequent (I, love, AI, loves, Python: 2 each). A shorter list names only three of them.",
    parts: [
      { label: "Total tokens N and vocabulary size V", answer: (g) => [sentModel(g.sents, g.boundary).N, sentModel(g.sents, g.boundary).V] },
      {
        label: "Add-one unigram probability of each word (V numbers)",
        answer: (g) => {
          const m = sentModel(g.sents, g.boundary);
          return m.vocab.map((w) => unigramProb(m, w, 1));
        },
      },
      {
        label: "P(NLP|love), P(AI|love)",
        answer: (g) => {
          const m = sentModel(g.sents, g.boundary);
          return ["nlp", "ai"].map((w) => bigramProb(m, "love", w));
        },
      },
      {
        label: "Zero pairs above the diagonal of the co-occurrence matrix",
        answer: (g) => {
          const t = g.sents.map((s) => tok(s));
          return zeroPairs(cooccurrence(t, vocabulary(t), 1));
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-09",
    tag: "Exercise 11",
    kind: "bigram",
    title: "Conditional probability of the next word",
    source: "class_materials/2_exercises.pdf pp.7-10 (Exercise 11)",
    marks: 5,
    ask: "Use P(w2 | w1) = Count(w1, w2) / Count(w1), where Count(w1) counts w1 as the first word of a bigram. Corpus:",
    given: { sents: EX11_SENTS.slice(), boundary: false },
    edit: [{ type: "texts", key: "sents", label: "Sentence" }],
    parts: [
      {
        label: "P(coffee|like), P(Python|like), P(NLP|like)",
        answer: (g) => {
          const m = sentModel(g.sents, g.boundary);
          return ["coffee", "python", "nlp"].map((w) => bigramProb(m, "like", w));
        },
      },
      {
        label: "P(like|I), P(love|I)",
        answer: (g) => {
          const m = sentModel(g.sents, g.boundary);
          return ["like", "love"].map((w) => bigramProb(m, "i", w));
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-10",
    tag: "Statistical NLP",
    kind: "basics",
    title: "Unigram, bigram and vector-space basics",
    source: "class_materials/2_Statistical NLP Fundamentals.pdf pp.3-4, 7-10; class_materials/$N_{\\text{gram}}$.docx",
    marks: 5,
    ask: "(a) and (b) give P(cat) by MLE in two corpora. (c) gives Count(\"I love\") and P(AI|love). (d) gives the cosine of the two document vectors:",
    given: { a: "cat cat dog bird", b: "cat cat dog cat bird", c: ["I love AI", "I love NLP"], v: ["cat dog", "cat bird"] },
    edit: [
      { type: "text", key: "a", label: "Corpus (a)" },
      { type: "text", key: "b", label: "Corpus (b)" },
      { type: "texts", key: "c", label: "Corpus (c) sentence" },
      { type: "texts", key: "v", label: "Document (d)" },
    ],
    parts: [
      { label: "(a) and (b): P(cat)", answer: (g) => [unigramProb(sentModel([g.a]), "cat"), unigramProb(sentModel([g.b]), "cat")] },
      {
        label: "(c): Count(I love), P(AI|love)",
        answer: (g) => {
          const m = sentModel(g.c);
          return [m.bigram.get("i love") ?? 0, bigramProb(m, "love", "ai")];
        },
      },
      {
        label: "(d): cosine of the two count vectors",
        answer: (g) => {
          const { counts } = countsOf(g.v);
          return cosine(counts[0], counts[1]);
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-11",
    tag: "TF-IDF and embeddings",
    kind: "tfidf",
    title: "TF of \"the\" and the smoothed IDF variant",
    source: "class_materials/Embeddings_Fundamentals of NLP.pdf pp.23-26",
    marks: 5,
    ask: "(a) TF(\"the\") in each sentence, counting the full stop as a word, as the worked example does. (b) IDF(cat) and IDF(the) in the 5-document corpus, base 10:",
    given: { s: ["The cat sat on the mat.", "The cat sat on the mat and looked around the house."], docs: LECTURER_DOCS.slice() },
    edit: [
      { type: "texts", key: "s", label: "Sentence" },
      { type: "texts", key: "docs", label: "Document" },
    ],
    note: "Convention note. The worked 2/7 and 3/12 only work if \".\" counts as a token. Words alone give 2/6 and 3/11.",
    parts: [
      {
        label: "(a) TF(the), full stop counted (2 numbers)",
        answer: (g) =>
          g.s.map((x) => {
            const t = tok(x, { punct: true });
            return t.filter((w) => w === "the").length / t.length;
          }),
      },
      {
        label: "(b) IDF(cat), IDF(the)",
        answer: (g) => {
          const m = tfidf(g.docs);
          return ["cat", "the"].map((w) => m.idf[m.vocab.indexOf(w)] ?? NaN);
        },
      },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-12",
    tag: "TF-IDF output",
    kind: "sklearn",
    title: "scikit-learn TfidfVectorizer by hand",
    source: "class_materials/Embeddings_Fundamentals of NLP.pdf p.28",
    marks: 10,
    ask: "scikit-learn uses IDF = ln((1 + N) / (1 + DF)) + 1 and then scales each row to length 1. Vocabulary in alphabetical order. Compute for:",
    given: { docs: ["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"] },
    edit: [{ type: "texts", key: "docs", label: "Document" }],
    parts: [
      { label: "IDF of each word, alphabetical (8 numbers)", answer: (g) => tfidf(g.docs, { variant: "sklearn" }).idf },
      { label: "TF-IDF of Doc 1, L2-normalised (8 numbers)", answer: (g) => tfidf(g.docs, { variant: "sklearn" }).tfidf[0] },
    ],
  }),
  make({
    id: "pb-tfidf-ngrams-13",
    tag: "N-grams",
    kind: "ngrams",
    title: "Count the n-grams",
    source: "class_materials/2_Statistical NLP Fundamentals.pdf pp.5-8; class_materials/$N_{\\text{gram}}$.docx",
    marks: 5,
    ask: "A sentence of L words has L - n + 1 n-grams. Count the unigrams, bigrams, trigrams and four-grams of sentence 1, and the first three kinds for sentence 2:",
    given: { a: "I love studying NLP", b: "I love natural language processing" },
    edit: [
      { type: "text", key: "a", label: "Sentence 1" },
      { type: "text", key: "b", label: "Sentence 2" },
    ],
    parts: [
      { label: "Sentence 1: 1-, 2-, 3-, 4-grams", answer: (g) => [1, 2, 3, 4].map((n) => ngrams(tok(g.a), n).length) },
      { label: "Sentence 2: 1-, 2-, 3-grams", answer: (g) => [1, 2, 3].map((n) => ngrams(tok(g.b), n).length) },
    ],
  }),
  make({
    id: "var-tfidf-ngrams-1",
    tag: "Practice 1",
    kind: "bigram",
    title: "Zero probability and Laplace smoothing",
    source: "notes/problem-bank.md VAR-tfidf-ngrams-1 (generated variant)",
    marks: 10,
    ask: "Explain why an unsmoothed bigram model gives 0 to an unseen pair and how Laplace smoothing fixes it. Compute P(like|I), P(love|I), P(AI|I) with and without smoothing, using (Count + 1) / (Total + V):",
    given: { sents: ["I like NLP", "I like AI", "I love NLP"], boundary: false },
    edit: [{ type: "texts", key: "sents", label: "Sentence" }],
    parts: [
      { label: "Without smoothing: like, love, AI after I", answer: (g) => ["like", "love", "ai"].map((w) => bigramProb(sentModel(g.sents, g.boundary), "i", w)) },
      { label: "With Laplace: like, love, AI after I", answer: (g) => ["like", "love", "ai"].map((w) => bigramProb(sentModel(g.sents, g.boundary), "i", w, 1)) },
    ],
  }),
  make({
    id: "var-tfidf-ngrams-2",
    tag: "Practice 2",
    kind: "tfidf",
    title: "What TF-IDF rewards and penalises",
    source: "notes/problem-bank.md VAR-tfidf-ngrams-2 (generated variant)",
    marks: 10,
    ask: "Explain what TF-IDF rewards and what it penalises. With IDF = log10(N / DF), compute TF-IDF of b in D1, of d in D3 and of a in D1:",
    given: { docs: ["a b b", "a c", "a b c d"] },
    edit: [{ type: "texts", key: "docs", label: "Document" }],
    parts: [
      {
        label: "b in D1, d in D3, a in D1",
        answer: (g) => {
          const m = tfidf(g.docs);
          return [cell(m, "b", 0)[2], cell(m, "d", 2)[2], cell(m, "a", 0)[2]];
        },
      },
    ],
  }),
  make({
    id: "var-tfidf-ngrams-3",
    tag: "Practice 3",
    kind: "probs",
    title: "Perplexity from three probabilities",
    source: "notes/problem-bank.md VAR-tfidf-ngrams-3 (generated variant)",
    marks: 10,
    ask: "Describe perplexity. A bigram model gives these probabilities to the three words of a sentence. Compute the perplexity $\\mathrm{PP} = P(w_1 \\dots w_N)^{-1/N}$:",
    given: { probs: [0.5, 0.25, 0.5] },
    edit: [{ type: "nums", key: "probs", label: "Probability of word", min: 0 }],
    parts: [{ label: "Perplexity", answer: (g) => perplexity(g.probs) }],
  }),
];
