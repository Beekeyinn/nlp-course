// 4.2.4 positional encoding: sine/cosine waves with a sliding position marker and the pos = 2 vector, shift by rotation.
import { peCurve, positionalEncoding } from "../../../core/attention.js";
import { h, s } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { SRC_VOCAB } from "../../../modules/attention/toy.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { chain, chipRow, matRow } from "./blocks.js";

const COLS = ["sin θ₀", "cos θ₀", "sin θ₁", "cos θ₁"];
const KEY = [{ t: "position code", hue: "pos" }];

/** Waves over positions 0..n-1. o: curves [{ label, pts, slow }], at, from (marker slides from here), n. Readouts count to their new value. */
const waveRow = (label, o) => ({
  label,
  el(ctx, a) {
    const [W, H, P] = [360, 130, 12];
    const X = (p) => P + (p / (o.n - 1)) * (W - 2 * P);
    const Y = (v) => H / 2 - v * (H / 2 - 14);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "u4-svg", role: "img", "aria-label": o.aria ?? "Sine waves over positions" });
    svg.append(s("line", { x1: P, x2: W - P, y1: H / 2, y2: H / 2, class: "u4-axis" }));
    o.curves.forEach((cv) => svg.append(s("polyline", { points: cv.pts.map(([p, v]) => `${X(p).toFixed(1)},${Y(v).toFixed(1)}`).join(" "), class: "u4-wave", "data-c": "pos", "data-slow": cv.slow ? "" : null, fill: "none" })));
    const g = s("g", { class: "u4-marker" }, s("line", { x1: X(o.at), x2: X(o.at), y1: 6, y2: H - 6, class: "u4-axis is-mark" }), ...o.curves.map((cv) => s("circle", { cx: X(o.at), cy: Y(cv.pts[o.at][1]), r: 4.5, class: "u4-dot", "data-c": "pos" })));
    svg.append(g);
    const outs = o.curves.map((cv) => h("output", { class: "u4-val" }, fmt(cv.pts[o.at][1], 4)));
    const reads = h("div", { class: "u4-reads" }, ...o.curves.map((cv, i) => h("p", {}, `${cv.label} at position ${o.at}: `, outs[i])));
    if (a.animate && o.from != null && o.from !== o.at)
      a.later(() => {
        ctx.motion.animate(g, [{ transform: `translateX(${X(o.from) - X(o.at)}px)` }], { dur: "--dur-beat", ease: "--ease-in-out" });
        o.curves.forEach((cv, i) => ctx.motion.tween(outs[i], cv.pts[o.from][1], cv.pts[o.at][1], { fmt: (x) => fmt(x, 4) }));
      });
    return h("div", { class: "u4-svgwrap" }, svg, reads);
  },
});

/** One picture per step of the 4.2.4 stepper (pairs, angles, pair 0, pair 1, assemble). */
export function pePicture(i, c) {
  const [a0, a1] = c.q2Angles;
  const pe = c.q2Pe;
  const vec4 = (k) => [pe[0], pe[1], k > 0 ? pe[2] : NaN, k > 0 ? pe[3] : NaN];
  return [
    { legend: KEY, rows: [chipRow("$d_{\\text{model}}$ = 4 gives two pairs", [{ t: "pair i = 0", sub: "slots 0, 1" }, { t: "pair i = 1", sub: "slots 2, 3" }])] },
    { legend: KEY, rows: [chipRow("Angle θ = pos / 10000^(2i/d), radians", [{ t: `θ₀ = ${fmt(a0, 2)}`, hue: "pos" }, { t: `θ₁ = ${fmt(a1, 2)}`, hue: "pos" }])] },
    { legend: KEY, rows: [matRow("PE(2), pair 0 filled", [[pe[0], pe[1], NaN, NaN]], { c: "pos", domain: [-1, 1], cols: COLS })] },
    { legend: KEY, rows: [matRow("PE(2), pair 1 filled", [vec4(1)], { c: "pos", domain: [-1, 1], cols: COLS })] },
    { legend: KEY, rows: [matRow("PE(2) = [sin θ₀, cos θ₀, sin θ₁, cos θ₁]", [vec4(1)], { c: "pos", domain: [-1, 1], cols: COLS })] },
  ][i];
}

/** 4.2.4 theory; c = c424 values, ex = the text file's examples. */
export const peFigure = (c, ex) => {
  const [fast, slow] = [peCurve(0, ex.q2.d, 10000, 21), peCurve(1, ex.q2.d, 10000, 21)];
  const curves = [{ label: "fast clock, pair 0, sin", pts: fast.sin }, { label: "slow clock, pair 1, sin", pts: slow.sin, slow: true }];
  const E = ["the", "cat", "sleeps"].map((w) => SRC_VOCAB[w]);
  const PE = [0, 1, 2].map((p) => positionalEncoding(p, ex.q2.d));
  const sum = E.map((r, i) => r.map((x, j) => x + PE[i][j]));
  const tk = ["The", "cat", "sat"];
  return rowsFigure(() => [
    { rows: [chipRow("Sentence A", tk.map((t) => ({ t }))), chipRow("Sentence B", [...tk].reverse().map((t) => ({ t }))), chipRow("Self-attention output", [{ t: "same vectors, shuffled", sub: "order is not visible", cls: "is-miss" }])] },
    {
      legend: [{ t: "embedding", hue: "emb" }, { t: "position code", hue: "pos" }],
      rows: [matRow("Embedding E(token)", E, { c: "emb", rows: tk, dec: 2 }), matRow("Position code PE(p)", PE, { c: "pos", rows: ["p = 0", "p = 1", "p = 2"], dec: 2, domain: [-1, 1] }), matRow("z = E + PE", sum, { c: "ink", rows: tk, dec: 2 })],
    },
    { legend: KEY, rows: [chipRow("Slots of one position code", [{ t: "sin(pos / 1)", sub: "divisor 1", hue: "pos" }, { t: "cos(pos / 1)", sub: "divisor 1", hue: "pos" }, { t: "sin(pos / 100)", sub: "divisor 100", hue: "pos" }, { t: "cos(pos / 100)", sub: "divisor 100", hue: "pos" }])] },
    { legend: KEY, rows: [chipRow("Angles for pos = 2", [{ t: `θ₀ = ${fmt(c.q2Angles[0], 2)}`, hue: "pos" }, { t: `θ₁ = ${fmt(c.q2Angles[1], 2)}`, hue: "pos" }]), matRow("PE(2)", [c.q2Pe], { c: "pos", domain: [-1, 1], cols: COLS })] },
    { note: "The fast pair turns about three times in 20 positions; the slow pair barely bends.", legend: KEY, rows: [waveRow("Sine of pair 0 and pair 1", { curves, at: ex.q2.pos, from: 0, n: 21, aria: "Two sine waves over positions 0 to 20, with a marker at position 2" })] },
    { legend: KEY, rows: [matRow("PE(2)", [c.q2Pe], { c: "pos", domain: [-1, 1], cols: COLS }), matRow("Rotate each pair by k = 1", [c.q2Shifted], { c: "pos", domain: [-1, 1], cols: COLS }), matRow("PE(3), computed directly", [c.pos3Pe], { c: "pos", domain: [-1, 1], cols: COLS })] },
    {
      legend: KEY,
      rows: [chipRow("Three ways to give position", chain([{ t: "Sinusoidal", sub: "no parameters", cls: "is-win" }, { t: "Learned", sub: `${ex.learned.maxLen} rows to train`, cls: "is-off" }, { t: "Rotary", sub: "turns Q and K by position", cls: "is-off" }]))],
    },
  ]);
};
