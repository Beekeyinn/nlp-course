// 4.2.3 multi-head attention: lanes of scalar heads, the two-token case, per-head maps, shapes.
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { arcsRow, arrow, barsRow, chain, chipRow, matRow, vec } from "./blocks.js";

const HEAD_KEY = [{ t: "head 1", hue: "h1" }, { t: "head 2", hue: "h2" }, { t: "head 3", hue: "h3" }];
const QKV = [{ t: "query", hue: "q" }, { t: "key", hue: "k" }, { t: "value", hue: "v" }, { t: "attention weight", hue: "attn" }];
const n = (x) => fmt(x, 0);

// tiles of one scalar head up to stage 0 project .. 3 blend
const tiles = (hd, upto) => [
  { t: `q = ${n(hd.q)}`, hue: "q" },
  { t: `k = ${n(hd.k)}`, hue: "k" },
  { t: `v = ${n(hd.v)}`, hue: "v" },
  ...(upto >= 1 ? [{ t: `score = ${n(hd.score)}`, sub: "q × k" }] : []),
  ...(upto >= 2 ? [{ t: `weight = ${n(hd.weight)}`, hue: "attn", sub: "softmax" }] : []),
  ...(upto >= 3 ? [{ t: `output = ${n(hd.output)}`, hue: "v", cls: "is-win" }] : []),
];

/** One picture per step of the 4.2.3 stepper (project, score, softmax, blend, concatenate). */
export function headsPicture(i, c) {
  const rows = (upto) => c.q3Heads.map((hd, k) => chipRow(`Head ${k + 1}`, tiles(hd, upto)));
  if (i === 4) return { legend: QKV, rows: [...rows(3), chipRow("Concatenate (side by side, not added)", [{ t: `[${c.q3Concat.map(n).join(", ")}]`, hue: "ctx", cls: "is-win" }])] };
  return { legend: QKV, rows: rows(i) };
}

/** 4.2.3 theory; c = c423 values, ex = the text file's examples. */
export const headsFigure = (c, ex) => {
  const tok = ["token 1", "token 2", "token 3"];
  const s2 = ex.two.xs.map((x) => `x = ${x}`);
  const dk = c.dk;
  return rowsFigure(() => [
    {
      legend: HEAD_KEY,
      rows: [arcsRow("Same sentence, three sets of arcs", { layout: "line", left: ["I", "love", "deep", "learning"].map((t) => ({ t })), links: [{ from: 0, to: 1, w: 0.7, c: "h1" }, { from: 2, to: 3, w: 0.7, c: "h1" }, { from: 1, to: 3, w: 0.5, c: "h2" }, { from: 0, to: 2, w: 0.4, c: "h3" }] })],
    },
    {
      rows: [chipRow("Input", [{ t: "X" }]), chipRow("Heads in parallel", [{ t: "head 1", sub: "W_q¹ W_k¹ W_v¹" }, { t: "head 2", sub: "W_q² W_k² W_v²" }, { t: "head h", sub: "W_qʰ W_kʰ W_vʰ" }]), chipRow("Then", chain([{ t: "Concat" }, { t: "× W_O" }]))],
    },
    { legend: QKV, rows: c.q3Heads.map((hd, k) => chipRow(`Head ${k + 1}, x = ${ex.q3.x}`, tiles(hd, 2))) },
    {
      legend: [{ t: "attention weight", hue: "attn" }],
      rows: [barsRow("Weight of a single score", [[18, c.softmaxOne18], [-100, c.softmaxOneNeg100], [1000, c.softmaxOne1000]].map(([sc, w]) => ({ label: `score ${sc}`, value: w[0], c: "attn" })))],
    },
    {
      legend: QKV,
      rows: [
        ...[c.twoHead1, c.twoHead2].map((hd, k) => barsRow(`Head ${k + 1}: weights of token 2's query over ${s2.join(" and ")}`, hd.weights.map((value, j) => ({ label: s2[j], value, c: "attn" })))),
        chipRow("Head outputs, then joined", [{ t: fmt(c.twoHead1.output, 4), hue: "v" }, { t: fmt(c.twoHead2.output, 4), hue: "v" }, arrow, { t: vec(c.twoConcat), hue: "ctx", cls: "is-win" }]),
      ],
    },
    {
      legend: [{ t: "attention weight", hue: "attn" }],
      rows: [matRow("Head 1 weights", c.mapHead1Weights, { c: "attn", domain: [0, 1], rows: tok, cols: tok }), matRow("Head 2 weights", c.mapHead2Weights, { c: "attn", domain: [0, 1], rows: tok, cols: tok })],
    },
    {
      note: `Cut ${ex.size.dModel} features into ${ex.size.h} heads of ${dk}, then join: same total width before and after.`,
      rows: [chipRow(`$d_{\\text{model}}$ = ${ex.size.dModel}`, Array.from({ length: ex.size.h }, (_, i) => ({ t: `head ${i + 1}`, sub: `dₖ = ${dk}` }))), chipRow("After concatenation", [{ t: `${ex.size.h} × ${dk} = ${ex.size.h * dk}`, cls: "is-win" }])],
    },
  ]);
};
