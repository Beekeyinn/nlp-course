// 8.2.2 figures: counts to colour, value to t, scales, map kinds, confusion matrix, attention map, patterns, same output from different maps.
// Cell colour = tint of a hue token over the surface, capped so the printed number keeps >= 4.5:1; the number is always printed too.
import { attention, causalMask } from "../../../core/attention.js";
import { legendStops, normalise } from "../../../core/heatmaps.js";
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { COUNTS, D, heatFacts } from "../facts/heat.js";
import { bar, chip, stageFigure } from "./stage.js";

const f4 = (x) => fmt(x, 4);
const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;
const COUNT_HUE = "--c-scale-pos";
const ATTN_HUE = "--c-attn";

/** Grid cell shaded by t (0..1) in a hue token; text printed beside the shade. */
const shade = (text, t, hue = COUNT_HUE, sub) => ({ t: text, sub, style: `background:color-mix(in srgb, var(${hue}) ${(Math.max(0, Math.min(1, t)) * 45).toFixed(0)}%, var(--surface-pop))` });

/** One-row colour bar: stops of a range, each stop a shaded cell with its value. */
function colourBar(id, range, hue, { diverging = false, d = 0 } = {}) {
  const stops = legendStops(range, 5, { diverging });
  return { id, caption: "Colour bar: low to high", head: ["scale", ...stops.map((s) => fmt(s.value, d))], rows: [["colour", ...stops.map((s) => shade("", s.t, diverging && s.side === "neg" ? "--c-scale-neg" : hue))]] };
}

const matrixGrid = (id, caption, rows, cols, M, t, hue, d, corner = "") => ({ id, caption, head: [corner, ...cols], rows: M.map((r, i) => [rows[i], ...r.map((v, j) => shade(fmt(v, d), t(v, i, j), hue))]) });

function states() {
  const f = heatFacts();
  const { cs, seq, div, conf, att, ne } = f;
  const [lo, hi] = cs.range;
  const names = conf.classes;
  const peak = Math.max(...conf.C.flat());
  const tw = D.selfAttention.tokens;
  // causal map: 4 toy tokens, self-attention with the mask above the diagonal
  const X = [[1, 0], [0, 1], [1, 1], [0.5, 0.5]];
  const causal = attention(X, X, X, { mask: causalMask(4) }).weights;
  const labels4 = ["t1", "t2", "t3", "t4"];
  // authored raw patterns -> row shares, so every row of every map sums to 1
  const pat = (fn) => normalise(Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => fn(i, j))), "rowshare");
  const diag = pat((i, j) => (i === j ? 6 : 1));
  const stripe = pat((i, j) => (j === 0 ? 6 : 1));
  const band = pat((i, j) => (Math.abs(i - j) <= 1 ? 4 : 0.5));
  const mapGrid = (id, caption, M) => matrixGrid(id, caption, labels4, labels4, M, (v) => v, ATTN_HUE, 2, "query \\ key");
  const sums = (M) => M.map((r) => fmt(r.reduce((a, b) => a + b, 0), 2));
  const attBars = (w) => ne.names.map((k, i) => bar(`weight on ${k}`, w[i], { d: 2 }));
  const withSums = (g, M) => ({ ...g, head: [...g.head, "row sum"], rows: g.rows.map((r, i) => [...r, sums(M)[i]]) });
  return [
    {
      rows: [
        { grid: matrixGrid("counts", "Word counts per document: shade follows the count", COUNTS.rows, COUNTS.cols, COUNTS.M, (v) => v / hi, COUNT_HUE, 0) },
        { grid: colourBar("bar", cs.range, COUNT_HUE) },
      ],
    },
    {
      rows: [
        { label: `Sequential: value ${int(cs.value)} on the range ${int(lo)} to ${int(hi)}`, bars: [bar("t", seq.t, { text: `(${int(cs.value)} - ${int(lo)}) / (${int(hi)} - ${int(lo)}) = ${plain(seq.t)}` })] },
        { grid: { id: "blend", caption: "The cell colour at that t", head: ["value", "t", "cell"], rows: [[int(cs.value), plain(seq.t), shade("", seq.t, COUNT_HUE)]] } },
        { label: `Diverging: value ${plain(cs.diverging.value)} on ${plain(cs.diverging.range[0])} to ${plain(cs.diverging.range[1])}`, bars: [bar("t", div.t, { text: `|${plain(cs.diverging.value)}| / ${plain(cs.diverging.range[1])} = ${plain(div.t)}, side ${div.side === "neg" ? "negative" : "positive"}` })] },
      ],
    },
    {
      rows: [
        { grid: { ...colourBar("seq", [0, 1], ATTN_HUE, { d: 2 }), caption: "Sequential: amounts from 0 to 1, one hue" } },
        { grid: { ...colourBar("div", [-1, 1], COUNT_HUE, { diverging: true, d: 1 }), caption: "Diverging: around a middle of 0, two hues, a blank middle" } },
        { grid: { id: "cat", caption: "Categorical: labels, no order", head: ["label", "cat", "dog", "mat", "bird"], rows: [["colour", ...["--c-cat-1", "--c-cat-2", "--c-cat-3", "--c-cat-4"].map((v) => shade("", 0.8, v))]] } },
      ],
    },
    {
      rows: [
        {
          grid: {
            id: "uses",
            caption: "What a cell means in five maps",
            head: ["Map", "Rows", "Columns", "Cell"],
            rows: [
              ["Word counts", "words", "documents", "how often the word occurs"],
              ["Correlation matrix", "features", "features", "correlation, -1 to +1"],
              ["Cosine similarity", "words", "words", "angle similarity of two embeddings"],
              ["Confusion matrix", "true class", "predicted class", "how many items"],
              ["Attention map", "query words", "key words", "attention weight, each row sums to 1"],
            ],
          },
        },
      ],
    },
    {
      note: `True labels ${conf.tt.join(" ")}; predictions ${conf.pp.join(" ")}.`,
      rows: [
        { grid: { id: "cm", caption: "Counts: true class down, predicted class across", head: ["true \\ predicted", ...names, "row total"], rows: conf.C.map((r, i) => [names[i], ...r.map((v) => shade(int(v), v / peak)), int(conf.rowSums[i])]) } },
        { grid: { id: "cmr", caption: "Each row divided by its total: the diagonal is recall", head: ["true \\ predicted", ...names, "row sum"], rows: conf.R.map((r, i) => [names[i], ...r.map((v) => shade(f4(v), v)), plain(r.reduce((a, b) => a + b, 0))]) } },
      ],
    },
    {
      rows: [
        { grid: withSums(matrixGrid("att", `Attention map for ${tw.join(" and ")}: query down, key across`, tw, tw, att.weights, (v) => v, ATTN_HUE, 4, "query \\ key"), att.weights) },
        { grid: withSums(mapGrid("causal", "A causal model: zeros above the diagonal", causal.map((r) => r.map((v) => (Number.isFinite(v) ? v : 0)))), causal) },
      ],
    },
    {
      rows: [
        { grid: mapGrid("diag", "Diagonal: tokens attend to themselves", diag) },
        { grid: mapGrid("stripe", "Vertical stripe: many tokens attend to one", stripe) },
        { grid: mapGrid("band", "Band: local context", band) },
      ],
    },
    {
      rows: [
        { label: "Weights one", bars: attBars(ne.w1) },
        { label: "Weights two", bars: attBars(ne.w2) },
        { label: "Weights three", bars: attBars(ne.w3) },
        { label: "Output of all three maps", chips: [chip(vec(ne.out1), "is-match", "weights one", "o1"), chip(vec(ne.out2), "is-match", "weights two", "o2"), chip(vec(ne.out3), "is-match", "weights three", "o3")] },
      ],
      note: `Three different maps give the same output ${vec(ne.out1)}.`,
    },
  ];
}

export const heatFigure = stageFigure(states);
