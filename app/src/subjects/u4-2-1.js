// 4.2.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, whole-matrix text under values.m. Every number comes from js/core.
import { attention, matmul, roundTo, scoresToWeights, softmaxParts, rowSums, transpose } from "../../../js/core/attention.js";
import { fmt } from "../../../js/ui/format.js";
import { c421 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// One string for a vector or matrix: whole numbers plain, otherwise 4 dp. One rule per matrix, so columns look alike.
function text(v) {
  const num = [v].flat(Infinity).every(Number.isInteger) ? String : (x) => fmt(x);
  const go = (a) => (Array.isArray(a) ? `[${a.map(go).join(", ")}]` : num(a));
  return go(v);
}

// Must match exam[1].parts[0].ask "n = 4 tokens"; no data example holds it.
const SHAPE = { n: 4 };

// Compute-question input: not the worked example, so the answer cannot be recalled. X = I, so Q = Wq and K = Wk.
const ALT = { X: [[1, 0], [0, 1]], Wq: [[2, 0], [0, 1]], Wk: [[1, 1], [0, 1]] };

// One self-attention pass for an extra exam example: Q, K, V from X, then scores, scaled scores, weights and output.
function run({ X, Wq, Wk, Wv }) {
  const Q = matmul(X, Wq);
  const K = matmul(X, Wk);
  const V = matmul(X, Wv);
  const a = attention(Q, K, V);
  const dk = Q[0].length;
  return { X, Wq, Wk, Wv, Q, K, V, dk, sqrtDk: Math.sqrt(dk), scores: a.scores, scaled: a.scaled, weights: a.weights, output: a.output };
}

export function bind(subject) {
  const { qkv, qkv3, qkv4 } = subject.data.examples;
  const e3 = run(qkv3);
  const e4 = run(qkv4);
  const c = c421(subject.data.examples);
  const dk = c.Q[0].length;
  const parts = c.scaled.map(softmaxParts);

  // Token 1 of the alternative input, with each common mistake.
  const altQ = matmul(ALT.X, ALT.Wq);
  const altK = matmul(ALT.X, ALT.Wk);
  const altDk = altQ[0].length;
  const altS = matmul(altQ, transpose(altK));
  const altRight = scoresToWeights(altS, altDk);
  const first = (r) => r.weights[0][0];
  const keyed = {
    forgotTheTranspose: first(scoresToWeights(matmul(altQ, altK), altDk)),
    dividedByDK: first(scoresToWeights(altS, altDk, { scale: false, temperature: altDk })),
    right: first(altRight),
    skippedTheScaling: first(scoresToWeights(altS, altDk, { scale: false })),
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  // Blend for token 2 by hand: weight rounded to 4 dp, each value row scaled by it, rows added. Same 4 dp as the exact output row.
  const ask = Math.min(1, c.Q.length - 1);
  const hw = c.weights[ask].map((x) => roundTo(x, 4));
  const pieces = hw.map((w, j) => c.V[j].map((v) => roundTo(w * v, 4)));
  const mix = {
    token: ask + 1,
    weight: hw,
    part: pieces,
    sum: pieces[0].map((_, d) => roundTo(pieces.reduce((a, r) => a + r[d], 0), 4)),
    weightSum: roundTo(hw.reduce((a, x) => a + x, 0), 4),
    max: Math.max(...c.V.flat()),
  };

  const raw = {
    X: qkv.X,
    Wq: qkv.Wq,
    Wk: qkv.Wk,
    Wv: qkv.Wv,
    Q: c.Q,
    K: c.K,
    V: c.V,
    scores: c.scores,
    scaled: c.scaled,
    weights: c.weights,
    output: c.output,
    n: c.Q.length,
    dk,
    sqrtDk: Math.sqrt(dk),
    exps: parts.map((p) => p.exps),
    expSums: parts.map((p) => p.sum),
    weightSums: rowSums(c.weights),
    mix,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    qkvAll: [c.Q, c.K, c.V],
    weightsRow2: c.weights[1],
    scoreCount: SHAPE.n * SHAPE.n,
    // Extra exam problems: raw numbers for the text, flat answers for the checker.
    ex3: e3,
    ex4: { ...e4, wv: qkv4.Wv[0][0] },
    ex3QKV: [e3.Q, e3.K, e3.V],
    ex3ScoresScaled: [e3.scores, e3.scaled],
    ex3Weights: e3.weights,
    ex3Out: e3.output,
    ex4V: e4.V,
    ex4Scores1: e4.scores[0],
    ex4Weights1: e4.weights[0],
    ex4Out1: e4.output[0],
    // Compute-question explanations (token 1 = row 0).
    alt: { scores: altS[0], sqrtDk: Math.sqrt(altDk), scaled: altRight.scaled[0], weights: altRight.weights[0] },
  };

  const m = Object.fromEntries(
    ["X", "Wq", "Wk", "Wv", "Q", "K", "V", "scores", "scaled", "weights", "output"].map((k) => [k, text(raw[k])]),
  );

  m.mix = { value: c.V.map(text), part: pieces.map(text), sum: text(mix.sum) };

  m.ex3 = Object.fromEntries(Object.entries(e3).filter(([k]) => !["dk", "sqrtDk"].includes(k)).map(([k, v]) => [k, text(v)]));
  m.ex4 = { ...Object.fromEntries(["X", "Wq", "Wk", "Wv", "V"].map((k) => [k, text(e4[k])])), scores1: text(e4.scores[0]), weights1: text(e4.weights[0]), out1: text(e4.output[0]) };

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m },
    compute: { input: { X: text(ALT.X), Wq: text(ALT.Wq), Wk: text(ALT.Wk), dk: altDk }, options, optionKeys, labels: { X: "token matrix", Wq: "query weights", Wk: "key weights", dk: "key size" } },
  };
}
