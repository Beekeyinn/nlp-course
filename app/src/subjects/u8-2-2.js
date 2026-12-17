// 8.2.2 bind. Raw numbers top level; values.f 4dp, values.n trimmed, values.t lists. Numbers from core.
import { attention, causalMask, roundTo, rowSums, scoresToWeights, softmax, softmaxParts } from "../../../js/core/attention.js";
import { colNormalise, confusionMatrix, normalise, rowNormalise, valueToT } from "../../../js/core/heatmaps.js";
import { mixRows } from "../../../js/core/interpretability.js";
import { fmtTree } from "./fmt-tree.js";
import { near, trim4, vec } from "./u8-shared.js";

const mat = (M) => `[${M.map(vec).join(", ")}]`;
const same = (a, b) => a.length === b.length && a.every((x, i) => near(x, b[i]));

export function bind(subject) {
  const D = subject.data;

  // colour scale: one row per whole value, so the Intuition slider only looks up
  const { range, value, diverging } = D.colourScale;
  const [lo, hi] = range;
  if (!Number.isInteger(lo) || !Number.isInteger(hi) || !Number.isInteger(value) || value < lo || value > hi) throw new Error("u8-2-2: colourScale needs a whole value inside a whole range");
  const sweepRows = Array.from({ length: hi - lo + 1 }, (_, i) => ({ v: lo + i, t: valueToT(lo + i, range).t }));
  const dv = valueToT(diverging.value, diverging.range, { diverging: true });
  const scale = { lo, hi, v: value, t: valueToT(value, range).t, rows: sweepRows, div: { value: diverging.value, lo: diverging.range[0], hi: diverging.range[1], t: dv.t, side: dv.side } };

  // confusion matrix: rows true, columns predicted
  const { classes } = D.confusion;
  const truth = D.confusion.truth.split(" ");
  const pred = D.confusion.pred.split(" ");
  if (truth.length !== pred.length) throw new Error("u8-2-2: truth and pred must have the same length");
  const counts = confusionMatrix(truth, pred, classes);
  const rows = rowNormalise(counts);
  const cols = colNormalise(counts);
  const conf = {
    classes,
    truth: D.confusion.truth,
    pred: D.confusion.pred,
    // same labels run together, for a compact line of text
    truthRun: truth.join(""),
    predRun: pred.join(""),
    total: truth.length,
    pairs: truth.map((a, i) => ({ truth: a, pred: pred[i] })),
    counts,
    rowSums: rowSums(counts),
    rows,
    cols,
    // each cell over all emails, row-major
    all: normalise([counts.flat()], "rowshare")[0],
    rowShareSums: rowSums(rows),
  };

  // self-attention on two tokens
  const { tokens, Q, K, V } = D.selfAttention;
  const A = attention(Q, K, V);
  const parts = softmaxParts(A.scaled[0]);
  const dk = Q[0].length;
  const rounded0 = mixRows(A.weights[0].map((x) => roundTo(x, 4)), V);
  const att = {
    tokens,
    dk,
    sqrtDk: Math.sqrt(dk),
    Q,
    K,
    V,
    scores: A.scores,
    scaled: A.scaled,
    weights: A.weights,
    output: A.output,
    rowSums: rowSums(A.weights),
    exps: parts.exps,
    expSum: parts.sum,
    rounded0,
  };

  // causal mask on the same tokens: future scores blocked
  const masked = attention(Q, K, V, { mask: causalMask(Q.length) });
  const maskRow = masked.weights[0];
  const mask = { row: maskRow, unmasked: A.weights[0], uniform: softmax(A.weights[0].map(() => 0)), flipped: [...maskRow].reverse() };

  // a map is not an explanation: weights on A, B, D, one output
  const names = Object.keys(D.notExplanation.V);
  const nrows = names.map((k) => D.notExplanation.V[k]);
  const { weightsOne: w1, weightsTwo: w2, weightsThree: w3 } = D.notExplanation;
  const out1 = mixRows(w1, nrows);
  const out2 = mixRows(w2, nrows);
  const steps = D.sweep.steps;
  const sweep = Array.from({ length: steps + 1 }, (_, i) => {
    const s = i / steps;
    const w = [(1 - s) / 2, (1 - s) / 2, s];
    return { s, w, out: mixRows(w, nrows) };
  });
  // bad data throws here, not in figure: the slider must keep one output
  if (!same(out1, out2) || !sweep.every((x) => same(x.out, out1))) throw new Error("u8-2-2: every weight set must give the same output");
  const s0 = w3[2];
  if (!near(Math.round(s0 * steps) / steps, s0) || !near(w3[0], (1 - s0) / 2)) throw new Error("u8-2-2: weightsThree must sit on the slider grid");
  const ne = { names, rows: nrows, w1, w2, w3, out1, out2, out3: mixRows(w3, nrows), s0, steps, sweep };

  // compute Q: one query, two keys; one mistake per wrong option
  const a = D.alt;
  const ident = a.keys.map((_, i) => a.keys.map((__, j) => (i === j ? 1 : 0)));
  const aa = attention(a.query, a.keys, ident);
  const adk = a.query.length;
  const keyed = {
    noScale: attention(a.query, a.keys, ident, { scale: false }).weights,
    byDk: scoresToWeights(aa.scores, adk * adk).weights,
    right: aa.weights,
    share: normalise([aa.scores], "rowshare")[0],
  };
  const alt = { dk: adk, sqrtDk: Math.sqrt(adk), scores: aa.scores, scaled: aa.scaled, weights: aa.weights, noScale: keyed.noScale[0], byDk: keyed.byDk[0], share: keyed.share[0] };
  const options = [keyed.noScale[0], keyed.byDk[0], keyed.right[0], keyed.share[0]];

  const raw = {
    scale,
    conf,
    att,
    mask,
    ne,
    alt,
    // exam check keys, label order
    exConfusion: rows.flat(),
    exWeights: A.weights[0],
    exOutput: A.output[0],
    exNotExp: [...out1, ...out2],
  };

  const t = {
    conf: { counts: mat(counts), rows: mat(rows), cols: mat(cols) },
    att: {
      Q: mat(Q),
      K: mat(K),
      V: V.map(vec),
      Vm: mat(V),
      scores: mat(A.scores),
      scores0: vec(A.scores[0]),
      scaled0: vec(A.scaled[0]),
      w0: vec(A.weights[0]),
      out0: vec(A.output[0]),
      rounded0: vec(rounded0),
    },
    mask: { row: vec(mask.row), unmasked: vec(mask.unmasked), uniform: vec(mask.uniform), flipped: vec(mask.flipped) },
    ne: { a: vec(nrows[0]), b: vec(nrows[1]), d: vec(nrows[2]), w1: vec(w1), w2: vec(w2), out1: vec(out1), out2: vec(out2) },
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { query: a.query, firstKey: a.keys[0], secondKey: a.keys[1], dk: adk },
      options,
      optionKeys: Object.keys(keyed),
      labels: { query: "query vector", firstKey: "first key", secondKey: "second key", dk: "key length" },
    },
  };
}
