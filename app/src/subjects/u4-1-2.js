// 4.1.2 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core.
import { softmax, softmaxParts } from "../../../js/core/attention.js";
import { additiveParams, seq2seqAttention } from "../../../js/core/additive.js";
import { fmt } from "../../../js/ui/format.js";
import { c412 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: gap 1, not the worked example's gap 2, so the answer cannot be recalled.
const ALT = { score1: 3, score2: 2, value1: 30, value2: 60 };

// One string for a vector or matrix: whole numbers plain, otherwise 4 dp. One rule per matrix, so columns look alike.
function text(v) {
  const num = [v].flat(Infinity).every(Number.isInteger) ? String : (x) => fmt(x);
  const go = (a) => (Array.isArray(a) ? `[${a.map(go).join(", ")}]` : num(a));
  return go(v);
}

// The toy sizes: additive parameters at the example size and at a realistic size (the comparison table prints both).
const BIG_SIZE = 64;

const blend = (w, v) => w.reduce((t, x, i) => t + x * v[i], 0);

export function bind(subject) {
  const { scores, values: vals } = subject.data.examples.lookup;
  const c = c412(subject.data.examples);
  const parts = softmaxParts(scores);
  const [lo, hi] = vals;

  const altScores = [ALT.score1, ALT.score2];
  const altVals = [ALT.value1, ALT.value2];
  const altW = softmax(altScores);
  const altTotal = altScores.reduce((t, x) => t + x, 0);
  const altShare = altScores.map((s) => s / altTotal); // scores / total: the not-softmax mistake
  const altHard = altVals[altScores.indexOf(Math.max(...altScores))];
  const altMean = (ALT.value1 + ALT.value2) / 2;

  // Sequence-to-sequence example: decoder state s against encoder states H, three score kinds.
  const { s, H, add } = subject.data.examples.seq2seq;
  const dot = seq2seqAttention(s, H, "dot");
  const scaled = seq2seqAttention(s, H, "scaled");
  const addR = seq2seqAttention(s, H, "additive", add);

  const raw = {
    scores,
    vals,
    gap: scores[0] - scores[1],
    exps: parts.exps,
    expSum: parts.sum,
    weights: c.lookupWeights,
    weightSum: c.lookupWeights.reduce((t, x) => t + x, 0),
    output: c.lookupOutput,
    even: scores.map(() => 1 / scores.length),
    unitGap: softmax([1, 0]), // weights for a score gap of one
    hard: scores.map((s) => (s === Math.max(...scores) ? 1 : 0)),
    mid: (lo + hi) / 2, // equal weights
    nearHigh: (lo + 3 * hi) / 4, // inside the range: weight 3/4 on the second value
    beyond: hi + (hi - lo) / 2, // outside the range: impossible
    // outRounded: weights rounded to 4 dp before the blend, the hand method; differs from out in the 3rd decimal.
    // Sequence-to-sequence example (exam, alignment figure, comparison table).
    s2s: { s, H, addW: add, dot, scaled, add: addR, params: additiveParams(s.length), paramsBig: additiveParams(BIG_SIZE), bigSize: BIG_SIZE, size: s.length },
    tanh: [1, 2, 3].map(Math.tanh),
    s2sScores: dot.scores,
    s2sWeights: dot.weights,
    s2sContext: dot.context,
    s2sAddScores: addR.scores,
    s2sAddWeights: addR.weights,
    alt: { hard: altHard, weights: altW, out: blend(altW, altVals), outRounded: blend(altW.map((w) => Math.round(w * 1e4) / 1e4), altVals), share: altShare, mean: altMean },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    altHard: altHard,
    right: blend(altW, altVals),
    rawShare: blend(altShare, altVals),
    altMean: altMean,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  const m = {
    s: text(s),
    H: text(H),
    I: text(add.Ws),
    v: text(add.v),
    dotScores: text(dot.scores),
    dotWeights: text(dot.weights),
    dotContext: text(dot.context),
    addScores: text(addR.scores),
    addWeights: text(addR.weights),
  };

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m }, compute: { input: { ...ALT }, options, optionKeys, labels: { score1: "first score", score2: "second score", value1: "first value", value2: "second value" } } };
}
