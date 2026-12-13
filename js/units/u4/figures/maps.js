// 4.2.5 attention maps and heatmaps: cells fill row by row; the weights come from js/core attention.
import { attention, causalMask, matmul, multiHead } from "../../../core/attention.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { arcsRow, barsRow, chipRow, matRow, stackRow, vec } from "./blocks.js";

const KEY = [{ t: "attention weight: pale 0, deep 1", hue: "attn" }];
const sums = (label, v, t) => chipRow(label, v.map((x, i) => ({ t: `${t[i]} ${fmt(x, 4)}` })));

/** One picture per step of the 4.2.5 stepper (score, scale, normalise, colour, read). */
export function mapPicture(i, c, ex) {
  const t = ex.map.tokens;
  const bars = (v, cl, max) => t.map((label, j) => ({ label, value: v[j], max, c: cl }));
  const heat = (o = {}) => matRow("Attention map (row = asking word, column = answering word)", c.mapWeights, { c: "attn", heat: true, domain: [0, 1], rows: t, cols: t, dec: 2, ...o });
  return [
    { rows: [barsRow(`Scores of "${t[2]}" against each key`, bars(c.row3Scores, null, Math.max(...c.row3Scores)), { c: "ink" })] },
    { rows: [barsRow(`Scaled scores of "${t[2]}"`, bars(c.row3Scaled, null, Math.max(...c.row3Scaled)), { c: "ink" })] },
    { legend: KEY, rows: [barsRow(`Weights of "${t[2]}" (add up to 1)`, bars(c.row3Weights, "attn", 1))] },
    { legend: KEY, rows: [heat()] },
    { legend: KEY, rows: [heat(), sums("Row sums", c.mapRowSums, t), sums("Column sums", c.mapColSums, t)] },
  ][i];
}

/** 4.2.5 theory; c = c425 values, ex = the text file's examples. */
export const mapsFigure = (c, ex) => {
  const t = ex.map.tokens;
  const { Q, K, V } = ex.map;
  const lower = (W) => W.map((r, i) => r.map((x, j) => (j > i ? null : x)));
  const wide = attention(Q, [...K, [1, 1]], [...V, [1, 0]]).weights;
  const heads = multiHead(Q, [0, 1].map((k) => ({ Wq: [[1 - k], [k]], Wk: [[1 - k], [k]], Wv: [[1 - k], [k]] }))).heads;
  const causal = attention(Q, K, V, { mask: causalMask(3) }).weights;
  const [mn, mx] = [Math.min(...c.row3Weights), Math.max(...c.row3Weights)];
  const norm = c.row3Weights.map((x) => (x - mn) / (mx - mn));
  const [A1, A2] = [[[0.5, 0.5, 0]], [[0, 0, 1]]];
  const [V1, V2] = [[[2, 0], [0, 2], [0, 0]], [[2, 0], [0, 2], [1, 1]]];
  const small = (label, W, rows, cols) => matRow(label, W, { c: "attn", domain: [0, 1], rows, cols, dec: 2 });
  return rowsFigure(() => [
    { legend: KEY, rows: [matRow("Attention map (row = asking word, column = answering word)", c.mapWeights, { c: "attn", heat: true, domain: [0, 1], rows: t, cols: t, dec: 2 })] },
    { note: `Row ${t[2]}: ${vec(c.row3Weights)}.`, legend: KEY, rows: [stackRow(`Row of "${t[2]}" as one bar`, t.map((label, j) => ({ label, value: c.row3Weights[j] })))] },
    { note: "Line width shows the weight.", legend: [{ t: "query", hue: "q" }, { t: "key", hue: "k" }, { t: "attention weight", hue: "attn" }], rows: [arcsRow(`"${t[2]}" over the three words`, { layout: "cols", left: t.map((w, i) => ({ t: w, c: i === 2 ? "q" : null })), right: t.map((w) => ({ t: w, c: "k" })), links: c.row3Weights.map((w, j) => ({ from: 2, to: j, w })) })] },
    { legend: KEY, rows: [matRow("Attention map", c.mapWeights, { c: "attn", heat: true, domain: [0, 1], rows: t, cols: t, dec: 2 }), sums("Row sums", c.mapRowSums, t), sums("Column sums", c.mapColSums, t)] },
    {
      legend: KEY,
      rows: [small("Square: 3 × 3", c.mapWeights, t, t), small("Lower-triangular", lower(causal), t, t), small("Rectangular: 3 queries × 4 keys", wide, t, ["k1", "k2", "k3", "k4"]), small("Head 1 of 2", heads[0].weights, t, t), small("Head 2 of 2", heads[1].weights, t, t)],
    },
    { note: "Each value is scaled to 0..1 between the smallest and the largest, then mapped to a colour.", legend: KEY, rows: [matRow("Value v", [c.row3Weights], { c: "ink", cols: t }), matRow("t = (v − min) / (max − min)", [norm], { c: "attn", domain: [0, 1], cols: t })] },
    {
      legend: KEY,
      rows: [small("Map 1: attends to the first two words", A1, ["query"], t), chipRow("Output of map 1", [{ t: vec(matmul(A1, V1)[0]), hue: "ctx" }]), small("Map 2: attends to the third word only", A2, ["query"], t), chipRow("Output of map 2", [{ t: vec(matmul(A2, V2)[0]), hue: "ctx", cls: "is-win" }])],
    },
  ]);
};
