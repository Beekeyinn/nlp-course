// 2.2.2 bind. Raw numbers top level, values.f 4-dp strings, values.s word-list strings (only strings among raw values).
// Numbers from js/core/ngram.js only; sentenceTokens lower-cases, values.s keeps original casing.
import { BOS, EOS, bigramProb, bigramRow, buildModel, countNgrams, sentenceProb, sentenceTokens } from "../../../js/core/ngram.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers to 4-dp strings, same shape: fill() prints numbers raw.
const sum = (v) => v.reduce((a, b) => a + b, 0);
const model = (sentences, boundary = false) => buildModel(sentences.map((s) => sentenceTokens(s, { boundary })));

// Compute input: not worked example, answer cannot be recalled.
const ALT = { corpus: ["the cat sat", "the cat ran", "the dog sat", "a cat sat"], history: "cat", next: "sat" };

// Word orders: typed worked example, then exam ask.
const LIKE_NEXT = ["nlp", "python", "coffee"];
const LIKE_ASKED = ["coffee", "python", "nlp"];
// Pair order of typed exam answer for every-pair counts.
const EXAM_PAIRS = ["<s> i", "i like", "i love", "like nlp", "like ai", "love nlp", "nlp </s>", "ai </s>"];

export function bind(subject) {
  const corpora = Object.fromEntries(subject.data.corpora.map((c) => [c.id, c]));
  const { ex11, exam, trigram } = corpora;

  // Original casing per token, first seen wins.
  const casing = new Map();
  for (const c of subject.data.corpora) for (const s of c.sentences) for (const w of s.split(/\s+/)) if (!casing.has(w.toLowerCase())) casing.set(w.toLowerCase(), w);
  const shown = (t) => (t === BOS || t === EOS ? t : (casing.get(t) ?? t));

  const m1 = model(ex11.sentences, ex11.boundary);
  const mE = model(exam.sentences, exam.boundary);
  const mT = model(trigram.sentences, trigram.boundary);

  // Rows = histories. ctx 0 = no defined row: probs zeros here, figures check ctx first (bigramRow would be NaN).
  const table = (m, hists) => ({
    ctx: hists.map((h) => m.context.get(h) ?? 0),
    counts: hists.map((h) => m.vocab.map((w) => m.bigram.get(`${h} ${w}`) ?? 0)),
    probs: hists.map((h) => (m.context.get(h) ? bigramRow(m, h) : m.vocab.map(() => 0))),
  });
  const t1 = table(m1, m1.vocab);
  const exHists = [BOS, ...mE.vocab.filter((w) => w !== EOS)];
  const tE = table(mE, exHists);

  // Worked example 1: row after like.
  const likeCounts = LIKE_NEXT.map((w) => m1.bigram.get(`like ${w}`));
  const likeProbs = LIKE_NEXT.map((w) => bigramProb(m1, "like", w));
  const iRow = ["like", "love"].map((w) => bigramProb(m1, "i", w));

  // Worked example 2: score sentences on marker corpus.
  const score = (text) => {
    const { factors, prob } = sentenceProb(mE, sentenceTokens(text, { boundary: exam.boundary }));
    return {
      pair: factors.map((f) => mE.bigram.get(`${f.prev} ${f.next}`) ?? 0),
      hist: factors.map((f) => mE.context.get(f.prev)),
      p: factors.map((f) => f.p),
      prob,
    };
  };
  const test = score(exam.test);
  const zero = score(exam.zeroTest);

  const pairs = [...mE.bigram].map(([key, c]) => {
    const [a, b] = key.split(" ");
    return { name: `${shown(a)} ${shown(b)}`, c, h: mE.context.get(a), p: bigramProb(mE, a, b) };
  });

  // Trigram exam part.
  const iLove = mT.bigram.get("i love");
  const pAIBi = bigramProb(mT, "love", "ai");
  const pAITri = countNgrams(mT.sentences, 3).get("i love ai") / iLove;

  // Compute: right plus mistakes: divide by all words, other follower, divide by sentences.
  const mA = model(ALT.corpus);
  const alt = {
    pair: mA.bigram.get(`${ALT.history} ${ALT.next}`),
    hist: mA.context.get(ALT.history),
    words: mA.N,
    sentences: ALT.corpus.length,
  };
  alt.right = bigramProb(mA, ALT.history, ALT.next);
  alt.byWords = alt.pair / alt.words;
  alt.bySentences = alt.pair / alt.sentences;
  alt.other = bigramProb(mA, ALT.history, "ran");

  const raw = {
    sentenceCount: ex11.sentences.length,
    wordTotal: m1.N,
    vocabSize: m1.V,
    likeTotal: m1.context.get("like"),
    likeCounts,
    likeProbs,
    likeSum: sum(likeProbs),
    likeAsked: LIKE_ASKED.map((w) => bigramProb(m1, "like", w)), // exam order
    iRow, // P(like | I), P(love | I)
    iLike: m1.bigram.get("i like"),
    coffeeTotal: m1.unigram.get("coffee"),
    reverseProb: bigramProb(m1, "like", "i"), // P(I | like) = 0
    iTotal: m1.context.get("i"),
    coffeeOverWords: likeCounts[2] / m1.N, // mistake: divide by all words
    likeFollowers: m1.vocab.filter((w) => m1.bigram.has(`like ${w}`)).length,
    iFollowers: m1.vocab.filter((w) => m1.bigram.has(`i ${w}`)).length,
    startIdx: m1.vocab.indexOf("like"),
    tableCtx: t1.ctx,
    tableCounts: t1.counts,
    tableProbs: t1.probs,
    exSentences: exam.sentences.length,
    exTokens: sum(mE.sentences.map((s) => s.length)),
    exPairKinds: pairs.length,
    exPairTotal: sum(pairs.map((x) => x.c)),
    exHistKinds: exHists.length,
    exCtx: tE.ctx,
    exCounts: tE.counts,
    exProbs: tE.probs,
    exRowSums: tE.probs.map(sum),
    exPairC: pairs.map((x) => x.c),
    exPairH: pairs.map((x) => x.h),
    exPairP: pairs.map((x) => x.p),
    exMark: [exHists.indexOf("i"), mE.vocab.indexOf("like")], // row, col of I like
    iRowExam: ["like", "love"].map((w) => bigramProb(mE, "i", w)),
    examCounts: EXAM_PAIRS.map((k) => mE.bigram.get(k)),
    sentPair: test.pair,
    sentHist: test.hist,
    sentP: test.p,
    sentProb: test.prob,
    zeroPair: zero.pair,
    zeroHist: zero.hist,
    zeroP: zero.p,
    zeroProb: zero.prob,
    iLove,
    pAIBi,
    pAITri,
    trigramAnswer: [iLove, pAIBi, pAITri],
    alt,
  };

  // Printed 4-dp shares multiplied, rounded half up to 4 dp: the hand product can differ from the exact one in the last digit.
  const r4 = (x) => Math.round(x * 1e4) / 1e4;
  const sentHand = r4(test.p.map(r4).reduce((a, b) => a * b, 1) + 1e-9);

  const s = {
    ex11: [...ex11.sentences],
    exTest: exam.test,
    exZero: exam.zeroTest,
    sentHand: sentHand.toFixed(4),
    vocab: m1.vocab.map(shown),
    exVocab: mE.vocab.map(shown),
    exHist: exHists.map(shown),
    exCorpus: exam.sentences,
    exTokenised: mE.sentences.map((t) => t.map(shown).join(" ")),
    exPairs: pairs.map((x) => x.name),
  };

  // Ascending. Right value index 3.
  const options = [alt.byWords, alt.other, alt.bySentences, alt.right].sort((a, b) => a - b);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s }, compute: { input: { corpus: [...ALT.corpus], history: ALT.history, next: ALT.next }, labels: { corpus: "corpus", history: "history word", next: "next word" }, options } };
}
