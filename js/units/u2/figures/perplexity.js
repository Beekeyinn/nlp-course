// Figures of 2.2.4 (perplexity): the probability chain multiplies and the N-th root is taken. Every number comes from js/core.
import { crossEntropy, effectiveBranching, loadedDie, perplexity, sentencePerplexity, sentenceTokens } from "../../../core/ngram.js";
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { subject as ppText } from "../text/u2-2-4.js";
import { chainRow } from "./chain.js";
import { bar } from "./cosine.js";
import { model } from "./lang.js";
import { disp } from "./lm.js";

const int = (x) => fmt(x, 0);
const f4 = (x) => fmt(x, 4);
const D = ppText.data;
// the two model scores in the "compare" pitfall: given in the exam wording, not computed
export const PP_AB = { A: 120, B: 85 };

const mdl = () => model(D.corpus.sentences, D.corpus.boundary);
const score = (id, k = 0) => {
  const t = D.tests.find((x) => x.id === id).text;
  return sentencePerplexity(mdl(), sentenceTokens(t, { boundary: true }), k);
};
const label = (f) => `P(${disp(f.next)} | ${disp(f.prev)})`;
const factors = (r) => r.factors.map((f) => ({ t: label(f), p: f.p }));

/** Numbers the 2.2.4 text and pitfalls quote. */
export function ppFacts() {
  const like = score("like-nlp");
  const likeK1 = score("like-nlp", 1);
  const love = score("love-ai");
  const loveK1 = score("love-ai", 1);
  const m = mdl();
  return {
    like,
    likeK1,
    love,
    loveK1,
    V: m.V,
    three: { product: D.probs.reduce((a, b) => a * b, 1), pp: perplexity(D.probs), bits: crossEntropy(D.probs, 2) },
    four: perplexity([0.25, 0.25, 0.25, 0.25]),
    die: { six: effectiveBranching(loadedDie(6, 1 / 6)), loaded: effectiveBranching(loadedDie(6, 0.5)) },
    curve: [0, 0.1, 1].map((k) => ({ k, pp: score("like-nlp", k).perplexity })),
  };
}

const surprise = (p) => (p > 0 ? -Math.log2(p) : Infinity);

export function ppStates() {
  const f = ppFacts();
  const r = f.like;
  const fs = factors(r);
  const worst = Math.max(...r.factors.map((x) => surprise(x.p)));
  const sBars = r.factors.map((x, i) => ({ ...bar(`s${i}`, label(x), surprise(x.p), worst), text: `${fmt(surprise(x.p), 4)} bits`, fmt: (n) => `${fmt(n, 4)} bits` }));
  const hBar = { ...bar("h", "mean: H", r.crossEntropyBits, worst), text: `${f4(r.crossEntropyBits)} bits`, fmt: (n) => `${f4(n)} bits` };
  const die = (id, probs) => probs.map((p, i) => bar(`${id}${i}`, `face ${int(i + 1)}`, p, 1));
  return [
    { rows: [{ label: "Surprise of each word: −log2 of its probability", bars: sBars }, { bars: [hBar] }], note: "Bits per word, then their average H." },
    { rows: [{ el: chainRow({ factors: fs }) }], note: `${int(r.N)} predicted words: the product is ${f4(r.prob)} and its root is ${f4(r.perplexity)}.` },
    {
      rows: [
        { label: "Surprise of each word", bars: sBars },
        { label: "Average, then exponentiate", bars: [hBar] },
        { chips: [{ id: "pp", t: "PP = 2^H", sub: f4(r.perplexity), hue: "prob", cls: "is-win" }, { id: "nat", t: "same with e^H", sub: `H = ${f4(r.crossEntropyNats)} nats` }] },
      ],
      note: "Bits with 2^H and nats with e^H land on the same PP.",
    },
    {
      rows: [
        { label: "Fair die: six equal faces", bars: die("f", loadedDie(6, 1 / 6)) },
        { chips: [{ id: "pf", t: "PP", sub: f4(f.die.six), hue: "prob", cls: "is-win" }] },
        { label: "Loaded die: face 1 has probability 0.5", bars: die("l", loadedDie(6, 0.5)) },
        { chips: [{ id: "pl", t: "PP", sub: f4(f.die.loaded), hue: "prob", cls: "is-win" }] },
      ],
      note: "PP of the fair die against the loaded die.",
    },
    { rows: [{ el: chainRow({ factors: fs }) }], note: `PP = ${f4(r.prob)}^(−1/${int(r.N)}) = ${f4(r.perplexity)}; in bits H = ${f4(r.crossEntropyBits)}.` },
    {
      rows: [
        { label: `Without smoothing: ${D.tests[1].text}`, el: chainRow({ factors: factors(f.love), upTo: "root" }) },
        { label: `Add-one smoothing, V = ${int(f.V)}`, el: chainRow({ factors: factors(f.loveK1), upTo: "root" }) },
      ],
      note: `One unseen pair gives probability 0 and PP = ${fmt(f.love.perplexity, 4)}. Smoothing makes it finite.`,
    },
    {
      rows: [
        { label: "Same test text, same vocabulary: lower is better", bars: [bar("a", "Model A", PP_AB.A, PP_AB.A, 0), bar("b", "Model B (better)", PP_AB.B, PP_AB.A, 0)] },
        { label: "Different vocabulary or tokeniser", chips: [{ id: "c", t: "Model C", sub: "not comparable", cls: "is-off" }] },
      ],
      note: "Model C is shown apart from A and B.",
    },
  ];
}
export const ppFigure = rowsFigure(() => ppStates());

/** Step part: one sentence from pair probabilities to perplexity. */
export function ppSteps() {
  const f = ppFacts();
  const r = f.like;
  const fs = factors(r);
  const toks = sentenceTokens(D.tests[0].text, { boundary: true });
  const stage = (upTo) => [{ el: chainRow({ factors: fs, upTo }) }];
  return [
    { label: "Mark the sentence", caption: `${toks.map(disp).join(" ")}: ${int(r.N)} words are predicted, the start marker is only context.`, values: { N: int(r.N) }, highlight: "N", rows: [{ chips: toks.map((t, i) => ({ id: `t${i}`, t: disp(t), cls: i === 0 ? "is-new" : "" })) }] },
    { label: "Look up each pair", caption: "Each word gets its probability from the training counts.", latex: T`${fs.map((x) => `\\text{${x.t.replace(/[<>]/g, "")}}`).join(",\\,")}`, values: { probabilities: fs.map((x) => f4(x.p)).join(", ") }, rows: stage("factors") },
    { label: "Multiply", caption: "The chain rule with a one-word memory: multiply the probabilities.", latex: T`P(W)=${fs.map((x) => f4(x.p)).join("\\times")}=${f4(r.prob)}`, values: { "P(sentence)": r.prob }, highlight: "P(sentence)", rows: stage("product") },
    { label: "Take the root", caption: `Per word: take the ${int(r.N)}-th root of the inverse.`, latex: T`\mathrm{PP}=${f4(r.prob)}^{-1/${int(r.N)}}=${f4(r.perplexity)}`, values: { perplexity: r.perplexity }, highlight: "perplexity", rows: stage("root") },
    { label: "In bits", caption: "The same number as 2 to the cross-entropy.", latex: T`H=${f4(r.crossEntropyBits)}\text{ bits},\quad 2^{H}=${f4(2 ** r.crossEntropyBits)}`, values: { "H (bits)": r.crossEntropyBits, "2^H": 2 ** r.crossEntropyBits }, highlight: "2^H", rows: stage("root") },
    { label: "Effect of smoothing", caption: "The same sentence under three values of k.", values: Object.fromEntries(f.curve.map((c) => [`k = ${fmt(c.k, 1)}`, c.pp])), rows: [{ bars: f.curve.map((c) => bar(`k${c.k}`, `k = ${fmt(c.k, 1)}`, c.pp, Math.max(...f.curve.map((x) => x.pp)))) }] },
  ];
}
export const ppStepper = steppedFigure(() => ppSteps());
