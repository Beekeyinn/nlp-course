// Figures of 2.1 (statistical view, counts and probability) and 2.2.1 (n-grams). Every number comes from js/core.
import { BOS, EOS, bigramProb, buildModel, ngrams, possibleNgrams, sentenceTokens, unigramProb } from "../../../core/ngram.js";
import { countMatrix, termFrequency, tokenize, vocabulary } from "../../../core/tfidf.js";
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { subject as stat } from "../text/u2-1-1.js";
import { subject as corp } from "../text/u2-1-2.js";
import { subject as ngr } from "../text/u2-2-1.js";
import { bar } from "./cosine.js";
import { slideRow } from "./slide.js";

const int = (x) => fmt(x, 0);
export const model = (sentences, boundary = false) => buildModel(sentences.map((s) => sentenceTokens(s, { boundary })));
const shown = (s) => s.trim().split(/\s+/); // words as written, for chips
const chips = (ws, pre, cls = () => "") => ws.map((t, i) => ({ id: `${pre}${i}`, t, cls: cls(t, i) }));
const commas = (n) => n.toLocaleString("en-US");
// log-scale bar for numbers that differ by orders of magnitude: the bar length is the digit count, the text the number
export const logBar = (id, label, value, top) => ({ id, label, value: Math.log10(value), max: Math.log10(top), text: commas(value) });

// ---- 2.1.1 ----
export function statFacts() {
  const m = model(stat.data.corpus);
  return { pLove: bigramProb(m, "i", "love"), pAI: bigramProb(m, "love", "ai"), pNLP: bigramProb(m, "love", "nlp"), pPython: bigramProb(m, "love", "python") };
}
export function statStates() {
  const f = statFacts();
  const sent = shown("The movie is not good");
  const strengths = ["learns automatically", "scales to large data", "beats hand-written rules", "adapts to new text"];
  const limits = ["needs a lot of data", "rare words are hard", "no deep meaning", "data bias"];
  const apps = ["machine translation", "speech recognition", "predictive text", "spell checking", "chatbots", "search engines", "text classification", "question answering"];
  return [
    {
      legend: [{ t: "wrong verdict", cls: "is-miss" }, { t: "right verdict", cls: "is-win" }],
      rows: [
        { label: "Hand-written rule: if the sentence contains good, it is positive", chips: [...chips(sent, "r", (t) => (t === "good" ? "is-new" : "")), { id: "rv", t: "positive", sub: "wrong", cls: "is-miss" }] },
        { label: "Model trained on many labelled sentences", chips: [...chips(sent, "m", (t) => (t === "not" || t === "good" ? "is-new" : "")), { id: "mv", t: "negative", sub: "right", cls: "is-win" }] },
      ],
      note: "Same sentence, two verdicts: the rule reacts to good, the trained model also sees not.",
    },
    {
      rows: [
        ...stat.data.corpus.map((s, i) => ({ label: i ? "" : "Three sentences", chips: chips(shown(s), `c${i}`, (t, k) => (k === 1 ? "is-win" : "")) })),
        { label: "What follows I", bars: [bar("pl", "love", f.pLove, 1)] },
      ],
      note: "The highlighted word is the one after I in every sentence.",
    },
    {
      rows: [
        { label: "I love ___", chips: [{ id: "p1", t: "I" }, { id: "p2", t: "love" }, { id: "p3", t: "___", cls: "is-off" }] },
        { label: "Learned probability of the next word", bars: [bar("a1", "AI", f.pAI, 1), bar("a2", "NLP", f.pNLP, 1), bar("a3", "Python", f.pPython, 1)] },
      ],
    },
    { rows: [{ label: "A corpus feeds", chips: apps.map((t, i) => ({ id: `a${i}`, t, cls: "is-new" })) }], note: "Each application is linked to the corpus." },
    {
      legend: [{ t: "strength", cls: "is-win" }, { t: "limit", cls: "is-miss" }],
      rows: [
        { label: "Strengths", chips: strengths.map((t, i) => ({ id: `s${i}`, t, cls: "is-win" })) },
        { label: "Limits", chips: limits.map((t, i) => ({ id: `l${i}`, t, cls: "is-miss", sub: t === "data bias" ? "copied from the text" : "" })) },
      ],
    },
  ];
}
export const statFigure = rowsFigure(() => statStates());

// ---- 2.1.2 ----
const ex = (id) => corp.data.examples.find((e) => e.id === id);
export function corpusFacts() {
  const [three, ex1, love, cdb] = ["three-sentences", "ex1", "love-corpus", "cat-dog-bird"].map(ex);
  const m3 = model(three.sentences.map((s) => s.replace(/\./g, "")));
  const toks = tokenize(ex1.docs[0]);
  const vocab = vocabulary([toks]);
  const [counts] = countMatrix([toks], vocab);
  const mLove = model(love.sentences);
  const mCat = model(cdb.sentences);
  return {
    three: { N: m3.N, V: m3.V, pCat: unigramProb(m3, "cat"), pSat: bigramProb(m3, "cat", "sat") },
    ex1: { N: toks.length, V: vocab.length, vocab, counts, pI: unigramProb(model(ex1.docs), "i"), pPython: unigramProb(model(ex1.docs), "python") },
    love: { N: mLove.N, V: mLove.V, pAI: bigramProb(mLove, "love", "ai"), pNLP: bigramProb(mLove, "love", "nlp") },
    catDogBird: { N: mCat.N, pCat: unigramProb(mCat, "cat") },
    tf: termFrequency([counts])[0],
  };
}
export function corpusStates() {
  const f = corpusFacts();
  const [three, , love, cdb] = ["three-sentences", "ex1", "love-corpus", "cat-dog-bird"].map(ex);
  const two = love.sentences; // I love NLP / I love AI
  const toks2 = two.flatMap(shown);
  const vocab2 = [...new Set(toks2.map((t) => t.toLowerCase()))];
  const cdbWords = shown(cdb.sentences[0]);
  const histories = ["the cat sat on the", "the cat sat on the"];
  const hist = shown(histories[0]);
  const k = shown("the cat sat on the mat");
  return [
    {
      rows: [
        { label: `${int(f.love.N)} tokens`, chips: toks2.map((t, i) => ({ id: `t${i}`, t, sub: i < 3 ? "sentence 1" : "sentence 2" })) },
        { label: `${int(f.love.V)} vocabulary words`, chips: vocab2.map((t) => ({ id: `v${t}`, t: t === "i" ? "I" : t === "nlp" ? "NLP" : t === "ai" ? "AI" : t, cls: "is-win" })) },
      ],
      note: `The corpus has ${int(f.love.N)} tokens but only ${int(f.love.V)} words in its vocabulary.`,
    },
    {
      rows: [
        { label: `Corpus: ${cdb.sentences[0]}`, chips: chips(cdbWords, "w", (t) => (t === "cat" ? "is-win" : "")) },
        { label: "Share of the words", bars: [bar("pc", "cat", f.catDogBird.pCat, 1), bar("pd", "dog", 1 / f.catDogBird.N, 1), bar("pb", "bird", 1 / f.catDogBird.N, 1)] },
      ],
      note: `P(cat) = 2 / ${int(f.catDogBird.N)}.`,
    },
    {
      rows: [
        { label: "What follows love", chips: [{ id: "l", t: "love", cls: "is-win" }, { id: "ai", t: "AI", sub: `1 of ${int(2)}`, cls: "is-new" }, { id: "nlp", t: "NLP", sub: `1 of ${int(2)}`, cls: "is-new" }] },
        { label: "P(next | love)", bars: [bar("a", "AI", f.love.pAI, 1), bar("n", "NLP", f.love.pNLP, 1)] },
      ],
    },
    {
      rows: [
        { label: "cat dog cat cat bird", chips: chips(shown("cat dog cat cat bird"), "m", (t) => (t === "cat" ? "is-win" : "")) },
        { label: "Maximum likelihood estimate of P(cat)", bars: [bar("mle", "3 of 5 tokens", unigramProb(model(["cat dog cat cat bird"]), "cat"), 1)] },
      ],
    },
    {
      legend: [{ t: "history kept", cls: "is-new" }, { t: "forgotten", cls: "is-off" }, { t: "predicted", cls: "is-win" }],
      rows: [
        { label: "Full history", chips: [...chips(hist, "h", () => "is-new"), { id: "tg", t: "mat", cls: "is-win" }] },
        { label: "Bigram: one word of history", chips: [...chips(hist, "g", (t, i) => (i === hist.length - 1 ? "is-new" : "is-off")), { id: "tg2", t: "mat", cls: "is-win" }] },
        { label: "Trigram: two words of history", chips: [...chips(hist, "x", (t, i) => (i >= hist.length - 2 ? "is-new" : "is-off")), { id: "tg3", t: "mat", cls: "is-win" }] },
      ],
      note: `A sentence of ${int(k.length)} words; only the kept words serve as history for the next word.`,
    },
    {
      rows: [
        ...three.sentences.map((s, i) => ({ label: `Sentence ${int(i + 1)}`, chips: chips(shown(s.replace(/\./g, "")), `s${i}`, (t) => (t.toLowerCase() === "cat" ? "is-win" : "")) })),
        { label: `${int(f.three.N)} tokens, ${int(f.three.V)} vocabulary words`, bars: [bar("pc", "P(cat)", f.three.pCat, 1), bar("ps", "P(sat | cat)", f.three.pSat, 1)] },
      ],
      note: "Full stops dropped and words lower-cased.",
    },
  ];
}
export const corpusFigure = rowsFigure(() => corpusStates());

/** Step part: the word-frequency counter on the 9-word sentence. */
export function counterSteps() {
  const f = corpusFacts();
  const e = ex("ex1");
  const ws = shown(e.docs[0]);
  const names = f.ex1.vocab.map((w) => (w === "i" ? "I" : w === "nlp" ? "NLP" : w));
  const countBars = f.ex1.counts.map((c, i) => bar(`c${i}`, names[i], c, 2, 0));
  return [
    { label: "Split into words", caption: `The sentence has N = ${int(f.ex1.N)} words.`, values: { N: int(f.ex1.N) }, highlight: "N", rows: [{ chips: chips(ws, "t") }] },
    { label: "Count each word", caption: "Count how often each distinct word occurs.", values: Object.fromEntries(names.map((n, i) => [n, int(f.ex1.counts[i])])), rows: [{ bars: countBars }] },
    { label: "Vocabulary size", caption: `${int(f.ex1.V)} distinct words: the vocabulary.`, values: { V: int(f.ex1.V), N: int(f.ex1.N) }, highlight: "V", rows: [{ chips: names.map((n, i) => ({ id: `v${i}`, t: n, sub: `×${int(f.ex1.counts[i])}`, cls: "is-win" })) }] },
    { label: "P(I)", caption: "Divide the count of I by the total.", latex: T`P(\text{I})=\dfrac{${int(f.ex1.counts[0])}}{${int(f.ex1.N)}}=${fmt(f.ex1.pI, 4)}`, values: { "P(I)": f.ex1.pI }, highlight: "P(I)", rows: [{ bars: [bar("pi", "P(I)", f.ex1.pI, 1)] }] },
    { label: "P(Python)", caption: "The same for a word that occurs once.", latex: T`P(\text{Python})=\dfrac{1}{${int(f.ex1.N)}}=${fmt(f.ex1.pPython, 4)}`, values: { "P(Python)": f.ex1.pPython }, highlight: "P(Python)", rows: [{ bars: [bar("pi", "P(I)", f.ex1.pI, 1), bar("pp", "P(Python)", f.ex1.pPython, 1)] }] },
  ];
}
export const counterStepper = steppedFigure(() => counterSteps());

// ---- 2.2.1 n-grams ----
const sent = (id) => ngr.data.sentences.find((s) => s.id === id).text;
export function ngramFacts() {
  const [a, b, c] = ["studying", "natural", "mat"].map((id) => tokenize(sent(id)));
  const count = (ts, n) => ngrams(ts, n).length;
  const [V1, V2] = ngr.data.vocabSizes;
  return {
    studying: [1, 2, 3, 4].map((n) => count(a, n)),
    natural: [1, 2, 3, 4].map((n) => count(b, n)),
    matBigrams: ngrams(c, 2).map((g) => g.join(" ")),
    withMarkers: sentenceTokens(sent("studying")).length,
    markerBigrams: ngrams(sentenceTokens(sent("studying")), 2).length,
    possible: { v: V1, bi: possibleNgrams(V1, 2), tri: possibleNgrams(V1, 3), v2: V2, bi2: possibleNgrams(V2, 2) },
    L: a.length,
  };
}
// one frame per window stop, n = 1 to 4; every stop drops its n-gram into its row
const slideFrames = (ts, ns) =>
  ns.flatMap((n) => ngrams(ts, n).map((g, i) => ({ win: [i, i + n], emit: [{ lane: `n${n}`, t: g.join(" "), hue: "match" }] })));

export function ngramStates() {
  const f = ngramFacts();
  const ts = shown(sent("studying"));
  const ns = [1, 2, 3, 4];
  const toks = ts;
  const frames = slideFrames(ts, ns);
  const cum = (i) => i + 1;
  const bi = ngr.data.sentences;
  const hist = shown("the cat sat on the");
  const ex2 = shown("I love natural language processing");
  return [
    {
      legend: [{ t: "n-gram counted", hue: "match" }],
      rows: [{ el: slideRow({ tokens: toks, frames, lanes: ns.map((n) => ({ key: `n${n}`, label: `${n}-grams` })), count: { label: "n-grams found:", of: cum } }) }],
      note: "A window of n words moves one word at a time and each stop is one n-gram.",
    },
    {
      rows: [
        { label: `${int(ts.length)} words: I love studying NLP`, bars: ns.map((n, i) => bar(`s${n}`, `n = ${int(n)}`, f.studying[i], ts.length, 0)) },
        { label: `${int(ex2.length)} words: I love natural language processing`, bars: ns.map((n, i) => bar(`e${n}`, `n = ${int(n)}`, f.natural[i], ex2.length, 0)) },
      ],
      note: "Count of n-grams of each length n for the two sentences.",
    },
    {
      rows: [
        { label: "I drink ___", chips: [{ id: "i", t: "I" }, { id: "d", t: "drink" }, { id: "b", t: "___", cls: "is-off" }] },
        { label: "Probability of the next word, counted from a toy corpus", bars: drinkBars() },
      ],
      note: "Toy corpus of six sentences. The model gives an unseen word like elephant 0.",
    },
    {
      legend: [{ t: "history", cls: "is-miss" }, { t: "predicted", cls: "is-win" }],
      rows: [
        { label: "Chain rule: P(w1) × P(w2 | w1) × P(w3 | w1 w2) ×…", chips: [...chips(hist, "h", () => "is-miss"), { id: "t", t: "mat", cls: "is-win" }] },
      ],
      note: "The last factor conditions on every earlier word.",
    },
    {
      legend: [{ t: "history kept", cls: "is-new" }, { t: "forgotten", cls: "is-off" }, { t: "predicted", cls: "is-win" }],
      rows: [
        { label: "Bigram: one word of history", chips: [...chips(hist, "h", (t, i) => (i === hist.length - 1 ? "is-new" : "is-off")), { id: "t", t: "mat", cls: "is-win" }] },
        { label: "Trigram: two words of history", chips: [...chips(hist, "g", (t, i) => (i >= hist.length - 2 ? "is-new" : "is-off")), { id: "t2", t: "mat", cls: "is-win" }] },
      ],
      note: `Sentence: ${bi[2].text}.`,
    },
    {
      rows: [{ label: `Possible n-grams for V = ${commas(f.possible.v)} (bar length: number of digits)`, bars: [logBar("b1", "bigrams, V²", f.possible.bi, f.possible.tri), logBar("b3", "trigrams, V³", f.possible.tri, f.possible.tri)] }],
      note: "Each n-gram that occurs in the corpus lights one cell; most cells stay empty.",
    },
  ];
}
function drinkBars() {
  const m = model(["I drink water", "I drink water", "I drink water", "I drink coffee", "I drink coffee", "I drink tea"]);
  return ["water", "coffee", "tea", "elephant"].map((w) => bar(`d${w}`, w, m.bigram.has(`drink ${w}`) ? bigramProb(m, "drink", w) : 0, 1));
}
export const ngramFigure = rowsFigure(() => ngramStates());

/** Step part: count the n-grams of one sentence, n = 1 to 4, then with markers. */
export function ngramSteps() {
  const ts = tokenize(sent("mat"));
  const L = ts.length;
  const out = [1, 2, 3, 4].map((n) => {
    const gs = ngrams(ts, n).map((g) => g.join(" "));
    return {
      label: `${int(n)}-grams`,
      caption: `Move a window of ${int(n)} word${n > 1 ? "s" : ""}: ${int(gs.length)} stops.`,
      latex: T`L-n+1=${int(L)}-${int(n)}+1=${int(gs.length)}`,
      values: { L: int(L), n: int(n), "n-grams": int(gs.length) },
      highlight: "n-grams",
      rows: [{ label: `The sentence "the cat sat on the mat"`, chips: gs.map((g, i) => ({ id: `g${n}${i}`, t: g, hue: "match" })) }],
    };
  });
  const marked = sentenceTokens(sent("mat"));
  out.push({
    label: "With markers",
    caption: `Adding ${BOS} and ${EOS} makes ${int(marked.length)} tokens and ${int(ngrams(marked, 2).length)} bigrams.`,
    values: { tokens: int(marked.length), bigrams: int(ngrams(marked, 2).length) },
    highlight: "bigrams",
    rows: [{ chips: marked.map((t, i) => ({ id: `m${i}`, t, cls: t === BOS || t === EOS ? "is-new" : "" })) }],
  });
  return out;
}
export const ngramStepper = steppedFigure(() => ngramSteps());
