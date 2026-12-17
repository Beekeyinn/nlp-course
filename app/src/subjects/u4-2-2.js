// 4.2.2 binding: bind(subject) -> raw values, values.f 4-dp strings, compute data.
import { attention, roundTo, scoresToWeights, softmax, softmaxJacobian, softmaxParts } from "../../../js/core/attention.js";
import { fmt } from "../../../js/ui/format.js";
import { c422 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Lead of key 1 in units of one spread of the raw scores; the intuition figure reads the same constant.
export const SPREAD = 1;

// One string for a vector or matrix: whole numbers plain, otherwise 4 dp. One rule per matrix, so columns look alike.
function text(v) {
  const num = [v].flat(Infinity).every(Number.isInteger) ? String : (x) => fmt(x);
  const go = (a) => (Array.isArray(a) ? `[${a.map(go).join(", ")}]` : num(a));
  return go(v);
}

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { score1: 5, score2: 1, dk: 4 };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c422(ex);
  const { q1, scale, var4, wide } = ex;

  // Extra exam problems: a four-dimensional query, and a wide key size with raw scores [8, 4].
  const v4 = attention(var4.Q, var4.K, var4.V);
  const v4Hand = attention(var4.Q, var4.K, var4.V, { roundDigits: 4 });
  const wideSd = Math.sqrt(wide.dk);
  const wideRaw = scoresToWeights(wide.scores, wide.dk, { scale: false }).weights;
  const wideScaled = scoresToWeights(wide.scores, wide.dk).weights;
  const dk = q1.Q.length;
  const parts = softmaxParts(c.q1Scaled);

  const altScores = [ALT.score1, ALT.score2];
  const altRight = scoresToWeights(altScores, ALT.dk);
  const altRaw = scoresToWeights(altScores, ALT.dk, { scale: false });
  const altByDk = scoresToWeights(altScores, ALT.dk, { scale: false, temperature: ALT.dk });

  // Blend for the one query: bars use exact weights; the table shows the paper way (weights rounded to 4 dp, each row scaled, rows added, 4 dp) and the exact output.
  const addRows = (rows) => rows[0].map((_, d) => rows.reduce((a, r) => a + r[d], 0));
  const hw = c.q1Weights.map((x) => roundTo(x, 4));
  const hardParts = hw.map((w, j) => q1.V[j].map((v) => roundTo(w * v, 4)));
  const mix = {
    weight: hw,
    part: hardParts,
    sum: addRows(hardParts).map((x) => roundTo(x, 4)),
    weightSum: roundTo(hw.reduce((a, x) => a + x, 0), 4),
    exactWeight: c.q1Weights,
    exactPart: c.q1Weights.map((w, j) => q1.V[j].map((v) => w * v)),
    exactSum: c.q1OutputExact,
    exactWeightSum: c.q1Weights.reduce((a, x) => a + x, 0),
    max: Math.max(...q1.V.flat()),
  };

  const raw = {
    mix,
    q: q1.Q,
    K: q1.K,
    V: q1.V,
    dk,
    sqrtDk: Math.sqrt(dk),
    scores: c.q1Scores,
    scaled: c.q1Scaled,
    weights: c.q1Weights,
    out: c.q1OutputExact,
    outRounded: c.q1OutputHand,
    exps: parts.exps,
    expSum: parts.sum,
    weightSum: c.q1Weights.reduce((t, x) => t + x, 0),
    unscaled: c.q1Unscaled,
    dividedByDk: c.q1DividedByDk,
    even: c.q1Scores.map(() => 1 / c.q1Scores.length),
    hand2dp: c.hand2dp,
    steady: softmax([SPREAD, 0]), // a key one spread ahead, after scaling
    bigDk: scale.dk,
    bigScores: scale.big,
    bigWeights: c.bigWeights,
    bigSlope: c.bigSlope,
    sdRaw: c.sqrtDk64,
    sdScaled: c.sqrtDk64 / Math.sqrt(scale.dk),
    sdInverse: 1 / c.sqrtDk64,
    var1Scores: c.var1Scores,
    var1Scaled: c.var1Scaled,
    var1Weights: c.var1Weights,
    var1Out: c.var1OutputExact,
    var1OutRounded: c.var1OutputHand,
    aliceScores: c.aliceScores,
    aliceScaled: c.aliceScaled,
    aliceWeights: c.aliceWeights,
    aliceOut: c.aliceOutputExact,
    aliceOut3dp: c.aliceOutput3dp,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    q1Chain: [c.q1Scores, c.q1Scaled, c.q1Weights],
    var1ScoresScaled: [c.var1Scores, c.var1Scaled],
    var1Result: [c.var1Weights, c.var1OutputHand],
    aliceScoresScaled: [c.aliceScores, c.aliceScaled],
    // Extra exam problems (var4: four-dimensional query; wide: key size 16).
    var4: { ...var4, dk: var4.Q.length, sqrtDk: Math.sqrt(var4.Q.length), scores: v4.scores, scaled: v4.scaled, gap: v4.scaled[0] - v4.scaled[1], weights: v4.weights, out: v4.output, outRounded: v4Hand.output },
    wide: { ...wide, sd: wideSd, rawGap: wide.scores[0] - wide.scores[1], raw: wideRaw, scaled: wideScaled, slope: [softmaxJacobian(wideRaw)[0][0], softmaxJacobian(wideScaled)[0][0]] },
    var4ScoresScaled: [v4.scores, v4.scaled],
    var4Weights: v4.weights,
    var4OutRounded: v4Hand.output,
    wideSd: [wideSd],
    wideRaw,
    wideScaled,
    wideSlope: [softmaxJacobian(wideRaw)[0][0], softmaxJacobian(wideScaled)[0][0]],
    // Compute-question explanations.
    alt: { sqrtDk: Math.sqrt(ALT.dk), scaled: altRight.scaled, weights: altRight.weights },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    secondKey: altRight.weights[1],
    byDk: altByDk.weights[0],
    right: altRight.weights[0],
    raw: altRaw.weights[0],
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  const m = {
    q1: { Q: text(q1.Q), K: text(q1.K), V: text(q1.V) },
    mix: { value: q1.V.map(text), part: hardParts.map(text), sum: text(mix.sum), exactSum: text(mix.exactSum) },
    var4: {
      Q: text(var4.Q),
      K: text(var4.K),
      V: text(var4.V),
      scores: text(v4.scores),
      scaled: text(v4.scaled),
      weights: text(v4.weights),
      out: text(v4.output),
      outRounded: text(v4Hand.output),
    },
    wide: { raw: text(wideRaw), scaled: text(wideScaled), scaledScores: text(wide.scores.map((x) => x / wideSd)) },
  };

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m }, compute: { input: { ...ALT }, options, optionKeys, labels: { score1: "first key score", score2: "second key score", dk: "key size" } } };
}
