// 4.2.1 query, key, value and 4.2.2 scaled dot-product attention: row figures; every number from js/core.
import { attention, histogram, matmul, saturationDemo, softmax } from "../../../core/attention.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { arcsRow, barsRow, chain, chipRow, histRow, matRow, vec } from "./blocks.js";

const TOK = ["token 1", "token 2"];
const SENT = ["The", "dog", "barked", "because", "it", "heard", "thunder"];
const K_LEGEND = [{ t: "query", hue: "q" }, { t: "key", hue: "k" }, { t: "value", hue: "v" }];

/** One picture per step of the 4.2.1 stepper (project, compare, scale, normalise, blend). */
export function qkvPicture(i, c) {
  const m = (label, M, o) => matRow(label, M, { rows: TOK, ...o });
  const qkv = [m("Q = X·W_q", c.Q, { c: "q", dec: 0 }), m("K = X·W_k", c.K, { c: "k", dec: 0 }), m("V = X·W_v", c.V, { c: "v", dec: 0 })];
  return [
    { legend: K_LEGEND, rows: qkv },
    { legend: K_LEGEND, rows: [m("Scores S = Q·Kᵀ", c.scores, { c: "ink", dec: 0, cols: TOK })] },
    { rows: [m("Scaled S / √dₖ", c.scaled, { c: "ink", cols: TOK })] },
    { legend: [{ t: "attention weight (rows add up to 1)", hue: "attn" }], rows: [m("Weights A", c.weights, { c: "attn", domain: [0, 1], cols: TOK })] },
    { legend: K_LEGEND, rows: [m("Weights A", c.weights, { c: "attn", domain: [0, 1], cols: TOK }), m("Output Z = A·V", c.output, { c: "ctx" })] },
  ][i];
}

/** 4.2.1 theory; c = c421 values, ex = qkv example. */
export const qkvFigure = (c, ex) => {
  const swapped = [ex.X[1], ex.X[0]];
  const z2 = attention(matmul(swapped, ex.Wq), matmul(swapped, ex.Wk), matmul(swapped, ex.Wv)).output;
  const m = (label, M, o) => matRow(label, M, { rows: TOK, ...o });
  return rowsFigure(() => [
    {
      note: "An illustration of a pattern a model may learn, not measured weights.",
      legend: [...K_LEGEND, { t: "attention (it looks at dog)", hue: "attn" }],
      rows: [arcsRow("The query of it reaches the key of dog; the value of dog flows back", { layout: "line", left: SENT.map((t, i) => ({ t, c: i === 4 ? "q" : i === 1 ? "k" : null })), links: [{ from: 4, to: 1, w: 0.9, c: "attn" }, { from: 1, to: 4, w: 0.4, c: "v" }] })],
    },
    { legend: K_LEGEND, rows: [m("Input X (one row per token)", ex.X, { c: "emb", dec: 0 }), m("W_q", ex.Wq, { c: "q", dec: 0 }), m("W_k", ex.Wk, { c: "k", dec: 0 }), m("W_v", ex.Wv, { c: "v", dec: 0 })] },
    { legend: K_LEGEND, rows: [m("X", ex.X, { c: "emb", dec: 0 }), ...qkvPicture(0, c).rows] },
    { legend: [{ t: "attention weight", hue: "attn" }], rows: [m("Scores Q·Kᵀ", c.scores, { c: "ink", dec: 0, cols: TOK }), m("Scaled, divided by √2", c.scaled, { c: "ink", cols: TOK }), m("Weights A (each row adds up to 1)", c.weights, { c: "attn", domain: [0, 1], cols: TOK })] },
    { legend: K_LEGEND, rows: [m("Weights A", c.weights, { c: "attn", domain: [0, 1], cols: TOK }), m("Values V", c.V, { c: "v", dec: 0 }), m("Output Z = A·V", c.output, { c: "ctx" })] },
    { note: "Swap tokens 1 and 2 in the input: the output rows come out swapped.", rows: [m("Z in the original order", c.output, { c: "ctx" }), m("Z with tokens 1 and 2 swapped", z2, { c: "ctx", rows: ["token 2", "token 1"] })] },
  ]);
};

/** One picture per step of the 4.2.2 stepper (Q1: compare, scale, normalise, hand blend, exact blend). */
export function q1Picture(i, c, ex) {
  const keys = ["key 1", "key 2"];
  const bars = (v, cl, max) => keys.map((label, k) => ({ label, value: v[k], max, c: cl, dec: 4 }));
  return [
    { rows: [barsRow("Scores q·k", bars(c.q1Scores, null, 2), { c: "ink" })] },
    { rows: [barsRow("Scores q·k", bars(c.q1Scores, null, 2), { c: "ink" }), barsRow("Scaled by √dₖ", bars(c.q1Scaled, null, 2), { c: "ink" })] },
    { legend: [{ t: "attention weight", hue: "attn" }], rows: [barsRow("Scaled scores", bars(c.q1Scaled, null, 2), { c: "ink" }), barsRow("Weights (add up to 1)", bars(c.q1Weights, "attn", 1))] },
    { legend: [{ t: "value", hue: "v" }, { t: "output", hue: "ctx" }], rows: [matRow("Values V", ex.q1.V, { c: "v", dec: 0, rows: keys }), chipRow("Output with weights rounded to 4 decimals (hand method)", [{ t: vec(c.q1OutputHand), hue: "ctx", cls: "is-win" }])] },
    { legend: [{ t: "output", hue: "ctx" }], rows: [chipRow("Hand method", [{ t: vec(c.q1OutputHand), hue: "ctx" }]), chipRow("Exact arithmetic", [{ t: vec(c.q1OutputExact), hue: "ctx", cls: "is-win" }])] },
  ][i];
}

/** 4.2.2 theory; c = c422 values, ex = the text file's examples. */
export const scaledFigure = (c, ex) => {
  const demo = saturationDemo(ex.scale.dk);
  const bins = (v) => histogram(v, -24, 24, 24);
  const keys = ["key 1", "key 2"];
  const w = (label, v) => barsRow(label, keys.map((k, i) => ({ label: k, value: v[i], c: "attn" })));
  const gaps = [0, 2, 4, 8].map((g) => {
    const a = softmax([g, 0])[0];
    return { label: `score gap ${g}`, value: a * (1 - a), max: 0.25, c: "grad" };
  });
  return rowsFigure(() => [
    { note: "Five steps in a row; each box hands a matrix to the next.", rows: [chipRow("Attention(Q, K, V)", chain([{ t: "Project", sub: "Q, K, V" }, { t: "Compare", sub: "Q·Kᵀ" }, { t: "Scale + mask", sub: "÷ √dₖ + M" }, { t: "Normalise", sub: "row softmax" }, { t: "Aggregate", sub: "A·V" }]))] },
    { legend: [{ t: "attention weight", hue: "attn" }], rows: [...q1Picture(2, c, ex).rows] },
    { legend: [{ t: "value", hue: "v" }, { t: "output", hue: "ctx" }], rows: q1Picture(4, c, ex).rows.concat([matRow("Weights A", [c.q1Weights], { c: "attn", domain: [0, 1], cols: keys })]) },
    {
      note: `With d_k = ${ex.scale.dk} the raw scores spread about ${fmt(Math.sqrt(demo.raw.variance), 1)}; after the division they spread about ${fmt(Math.sqrt(demo.scaled.variance), 1)}. Same random draws.`,
      rows: [histRow("Scores before scaling", bins(demo.raw.dots), { lo: -24, hi: 24, aria: "Histogram of raw scores, wide" }), histRow("Scores divided by √dₖ", bins(demo.scaled.dots), { lo: -24, hi: 24, c: "attn", aria: "Histogram of scaled scores, narrow" })],
    },
    {
      note: "Softmax weights for a big score gap, and the slope a(1 − a) at each gap.",
      legend: [{ t: "gradient", hue: "grad" }, { t: "attention weight", hue: "attn" }],
      rows: [barsRow(`Weights for scores [${ex.scale.big.join(", ")}]`, c.bigWeights.map((value, i) => ({ label: keys[i], value, c: "attn" }))), barsRow("Slope a(1 − a)", gaps)],
    },
    { note: "Same scores with no scaling, divided by √dₖ, and divided by d_k.", legend: [{ t: "attention weight", hue: "attn" }], rows: [w("No scaling", c.q1Unscaled), w("Divide by √dₖ (correct)", c.q1Weights), w("Divide by d_k (too flat)", c.q1DividedByDk)] },
    { legend: [{ t: "attention weight", hue: "attn" }, { t: "value", hue: "v" }, { t: "output", hue: "ctx" }], rows: [matRow("Weights A (query rows, key columns)", c.aliceWeights, { c: "attn", domain: [0, 1], rows: ["query 1", "query 2"], cols: keys }), matRow("Values V", ex.alice.V, { c: "v", dec: 0, rows: keys }), matRow("Output Z = A·V", c.aliceOutputExact, { c: "ctx", rows: ["query 1", "query 2"] })] },
  ]);
};
