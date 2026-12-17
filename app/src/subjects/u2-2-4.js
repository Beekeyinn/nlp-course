// 2.2.4 binding (takes the loaded text subject; no calc.js exists for Unit 2): raw numbers at top level, 4-dp strings under values.f (integers plain), values.s = display strings (sentence, token lists, pair labels), the only string values. Every number comes from js/core/ngram.js applied to subject.data.
// Hazard: the core returns Infinity for a zero probability. Infinity/NaN are never bound: the unsmoothed love-AI perplexity is not a value here, the text says "infinite" in words.
import { BOS, EOS, buildModel, crossEntropy, effectiveBranching, loadedDie, perplexity, sentencePerplexity, sentenceTokens } from "../../../js/core/ngram.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> display strings, same shape. fill() prints numbers raw, so display needs this.
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const product = (v) => v.reduce((a, b) => a * b, 1);

export function bind(subject) {
  const D = subject.data;
  const model = buildModel(D.corpus.sentences.map((s) => sentenceTokens(s, { boundary: D.corpus.boundary })));
  const textOf = (id) => D.tests.find((t) => t.id === id).text;
  const score = (id, k = 0) => sentencePerplexity(model, sentenceTokens(textOf(id), { boundary: true }), k);

  const like = score("like-nlp");
  const likeK1 = score("like-nlp", 1);
  const love = score("love-ai"); // MLE: prob 0, perplexity Infinity (only prob and factors are read)
  const loveK1 = score("love-ai", 1);

  // Display tokens keep the typed case; the model tokens are lower-case.
  const shown = [BOS, ...textOf("like-nlp").split(/\s+/), EOS];
  const pair = (i) => `P(${shown[i + 1]} | ${shown[i]})`;
  const loveShown = textOf("love-ai").split(/\s+/);
  const loveFactor = love.factors.find((f) => f.p === 0); // the unseen pair

  const probs = D.probs;
  const { alt: ALT, ab: AB, eq: EQ, die: DIE } = D; // compute-question and exam-wording inputs live in subject.data
  const fourP = probs[1]; // the 0.25 word: four of them give perplexity 4
  const logs = like.factors.map((f) => Math.log(f.p));
  const alt = [ALT.p1, ALT.p2, ALT.p3];

  const eqProbs = Array(EQ.n).fill(1 / EQ.k);

  const altRight = perplexity(alt);
  const altValues = {
    product: product(alt), // mistake: stop at the product
    right: altRight,
    meanInverse: mean(alt.map((p) => 1 / p)), // mistake: average the inverses instead of the geometric root
    invProduct: 1 / product(alt), // mistake: invert but skip the root
  };

  const raw = {
    V: model.V,
    N: like.N,
    tokenCount: like.N + 1,
    factors: like.factors.map((f) => f.p),
    pairCounts: like.factors.map((f) => [model.bigram.get(`${f.prev} ${f.next}`) ?? 0, model.context.get(f.prev)]),
    prob: like.prob,
    logs,
    logSum: logs.reduce((a, b) => a + b, 0),
    negLogSum: -logs.reduce((a, b) => a + b, 0),
    nats: like.crossEntropyNats,
    bits: like.crossEntropyBits,
    pp: like.perplexity,
    twoToH: 2 ** like.crossEntropyBits,
    likeK1Pp: likeK1.perplexity,
    // love AI, no smoothing: the factors and the zero product only
    loveFactors: love.factors.map((f) => f.p),
    loveProb: love.prob,
    unseenCounts: [model.bigram.get(`${loveFactor.prev} ${loveFactor.next}`) ?? 0, model.context.get(loveFactor.prev)],
    // love AI, add-one smoothing
    smoothFactors: loveK1.factors.map((f) => f.p),
    smoothCounts: loveK1.factors.map((f) => [model.bigram.get(`${f.prev} ${f.next}`) ?? 0, model.context.get(f.prev)]), // pair count, history count
    smoothProb: loveK1.prob,
    smoothPp: loveK1.perplexity,
    // three probabilities of the chain-to-root exam problem
    probs,
    nProbs: probs.length,
    product: product(probs),
    pp3: perplexity(probs),
    bits3: crossEntropy(probs, 2),
    fourP,
    four: perplexity(Array(4).fill(fourP)),
    die: {
      sides: DIE.sides,
      six: effectiveBranching(loadedDie(DIE.sides, 1 / DIE.sides)),
      loadedFirst: DIE.loadedFirst,
      loaded: effectiveBranching(loadedDie(DIE.sides, DIE.loadedFirst)),
    },
    ab: AB,
    eq: { n: EQ.n, k: EQ.k, p: 1 / EQ.k, times: EQ.n * EQ.k, pp: perplexity(eqProbs) },
    // intuition: how many equally likely choices each probability stands for
    choices: probs.map((p) => 1 / p),
    // compute-question explanations
    alt: altValues,
    // exam checker keys: one flat answer per part, in the order the part asks
    likeChain: [...like.factors.map((f) => f.p), like.prob, like.perplexity],
    threeProductPp: [product(probs), perplexity(probs)],
  };

  // Hand values the steps state beside the exact ones: printed factors multiplied, 2^H at the printed bits, root of the 4-dp product.
  const r4 = (x) => Math.round(x * 1e4) / 1e4;
  const handProd = r4(like.factors.map((f) => r4(f.p)).reduce((a, b) => a * b, 1) + 1e-9);

  const s = {
    corpus: [...D.corpus.sentences],
    handProd: handProd.toFixed(4),
    bitsFromNats: (r4(like.crossEntropyNats) / Math.LN2).toFixed(4),
    pairLove: [BOS, ...loveShown, EOS].slice(1).map((w, i) => `P(${w} | ${[BOS, ...loveShown, EOS][i]})`),
    twoToHand: (2 ** r4(like.crossEntropyBits)).toFixed(4),
    smoothPpHand: (r4(loveK1.prob) ** (-1 / loveK1.N)).toFixed(4),
    sentence: textOf("like-nlp"),
    tokens: shown.join(" "),
    predicted: `${shown.slice(1, -1).join(", ")} and ${EOS}`,
    pair0: pair(0),
    pair1: pair(1),
    pair2: pair(2),
    pair3: pair(3),
    loveSentence: textOf("love-ai"),
    pairUnseen: `P(${loveShown[2]} | ${loveShown[1]})`,
  };

  // Ascending, so the correct value sits at index 1 (text answer: 1) for this input.
  const options = [altValues.product, altValues.right, altValues.meanInverse, altValues.invProduct].sort((a, b) => a - b);

  return { values: { ...raw, f: fmtTree(raw), s }, compute: { input: { ...ALT }, labels: { p1: "first probability", p2: "second probability", p3: "third probability" }, options } };
}
