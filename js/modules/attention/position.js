// Sinusoidal positional encoding: heatmap, wavelength sliders, rotation property, extrapolation vs learned table.
import { learnedPeParams, peCurve, peOmega, peWavelength, peRotate, peRotation, positionalEncoding, positionalEncodingMatrix } from "../../core/attention.js";
import { fmt } from "../../ui/format.js";
import { maxOf } from "../../core/num.js";
import { dfn, h, s, setText, store } from "../../ui/dom.js";
import { controls, rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { texMat } from "../../ui/katex.js";

const ROWS = 12;

function buildTable(body, env) {
  const st = store({ d: 4, pos: 2 });
  const fig = env.visual(body, "pe-heatmap", {
    title: "Positional encoding table",
    caption: `${dfn("positional encoding")}: row = position, column = dimension. Even columns are sines, odd columns are cosines, with angles in ${dfn("radian", "radians")}. Left columns wiggle fast, right columns slowly.`,
  });
  const dF = rangeField("Model dimension d_model", { min: 4, max: 12, step: 2, value: 4 }, (d) => st.set({ d }));
  const pF = rangeField("Position pos", { min: 0, max: ROWS - 1, step: 1, value: 2 }, (pos) => st.set({ pos }));
  const mapEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(dF.el, pF.el), mapEl, dl);
  let map = null;
  function render({ d, pos }) {
    const M = positionalEncodingMatrix(ROWS, d);
    const opts = {
      rowLabels: M.map((_, p) => String(p)),
      colLabels: Array.from({ length: d }, (_, k) => `${k} ${k % 2 ? "cos" : "sin"}`),
      colorVar: "--c-pos",
      domain: [-1, 1],
      decimals: 2,
      caption: "Positional encoding values, row = position",
    };
    if (!map) map = env.ctx.plots.heatmap(mapEl, M, opts);
    else map.update(M, opts);
    renderValues(dl, { [`PE(${pos})`]: positionalEncoding(pos, d), "angles pos / 10000^(2i/d)": Array.from({ length: d / 2 }, (_, i) => pos * peOmega(i, d)) }, [`PE(${pos})`]);
  }
  st.on(render);
  render(st.get());
}

function buildWaves(body, env) {
  const st = store({ i: 0, logBase: 4 });
  const fig = env.visual(body, "pe-wavelength", {
    title: "Wavelength sliders",
    caption: `Pick a frequency pair and a base. Small i has a short ${dfn("wavelength")} and repeats every few tokens; large i barely moves across the sentence.`,
  });
  const iF = rangeField("Frequency pair i (d_model = 8)", { min: 0, max: 3, step: 1, value: 0 }, (i) => st.set({ i }));
  const bF = rangeField("Base (the 10000)", { min: 2, max: 5, step: 0.5, value: 4, show: (v) => String(Math.round(10 ** v)) }, (logBase) => st.set({ logBase }));
  const plotEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(iF.el, bF.el), plotEl, dl);
  let plot = null;
  function render({ i, logBase }) {
    const base = 10 ** logBase;
    const c = peCurve(i, 8, base, 64);
    const series = [
      { name: "sin", colorVar: "--c-pos", points: c.sin },
      { name: "cos", colorVar: "--c-pos", dash: true, points: c.cos },
    ];
    const opts = { xDomain: [0, 63], yDomain: [-1, 1], xLabel: "position", yLabel: "value", title: `sin and cos of pair ${i}` };
    if (!plot) plot = env.ctx.plots.linePlot(plotEl, series, opts);
    else plot.update(series, opts);
    renderValues(
      dl,
      {
        "base": String(Math.round(base)),
        "angular frequency ω": c.omega,
        "wavelength 2π/ω (positions)": c.wavelength,
        "wavelength, fastest pair (i = 0)": peWavelength(0, 8, base),
        "wavelength, slowest pair (i = 3)": peWavelength(3, 8, base),
        [`[sin, cos] of pair ${i} at position 5`]: positionalEncoding(5, 8, base).slice(2 * i, 2 * i + 2),
      },
      ["wavelength 2π/ω (positions)"],
    );
  }
  st.on(render);
  render(st.get());
}

function buildRotation(body, env) {
  const st = store({ i: 0, pos: 2, k: 3 });
  const fig = env.visual(body, "pe-rotation", {
    title: "PE(pos + k) is a rotation of PE(pos)",
    caption: `One (sin, cos) pair is a point on a circle. Moving k tokens is a ${dfn("rotation")} by ωk, whatever pos is. That makes relative offsets easy to learn.`,
  });
  const iF = rangeField("Frequency pair i (d_model = 8)", { min: 0, max: 3, step: 1, value: 0 }, (i) => st.set({ i }));
  const pF = rangeField("Position pos", { min: 0, max: 30, step: 1, value: 2 }, (pos) => st.set({ pos }));
  const kF = rangeField("Shift k", { min: 0, max: 20, step: 1, value: 3 }, (k) => st.set({ k }));
  const svgEl = h("div", { class: "plot-slot" });
  const rotEl = h("div", { class: "rot-tex" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(iF.el, pF.el, kF.el), h("div", { class: "lab-grid" }, svgEl, h("div", {}, rotEl, dl)));
  const circle = (pair, pair2) => {
    const R = 70;
    const c = [100, 90];
    const pt = (p) => [c[0] + R * p[1], c[1] - R * p[0]]; // x = cos, y = sin
    const arrow = (p, dash, label) => {
      const [x, y] = pt(p);
      return [s("line", { class: `rot-arrow${dash ? " is-dash" : ""}`, x1: c[0], y1: c[1], x2: x, y2: y }), s("circle", { class: "rot-dot", cx: x, cy: y, r: 5 }), s("text", { x: x + (x >= c[0] ? 8 : -8), y: y + (y >= c[1] ? 14 : -8), "text-anchor": x >= c[0] ? "start" : "end" }, label)];
    };
    return s(
      "svg",
      { viewBox: "0 0 200 180", class: "rot-svg", role: "img", "aria-label": `Unit circle with two arrows: pair at pos (${fmt(pair[0], 2)} sin, ${fmt(pair[1], 2)} cos) and after the shift (${fmt(pair2[0], 2)} sin, ${fmt(pair2[1], 2)} cos)` },
      s("circle", { class: "rot-ring", cx: c[0], cy: c[1], r: R }),
      s("line", { class: "rot-axis", x1: c[0] - R - 6, y1: c[1], x2: c[0] + R + 6, y2: c[1] }),
      s("line", { class: "rot-axis", x1: c[0], y1: c[1] - R - 6, x2: c[0], y2: c[1] + R + 6 }),
      ...arrow(pair, false, "pos"),
      ...arrow(pair2, true, "pos + k"),
    );
  };
  function render({ i, pos, k }) {
    const d = 8;
    const w = peOmega(i, d);
    const now = positionalEncoding(pos, d).slice(2 * i, 2 * i + 2);
    const direct = positionalEncoding(pos + k, d).slice(2 * i, 2 * i + 2);
    const rotated = peRotate(now, w, k);
    svgEl.replaceChildren(circle(now, direct));
    env.ctx.katex.tex(rotEl, String.raw`\pos{\begin{bmatrix}\sin\omega(p{+}k)\\\cos\omega(p{+}k)\end{bmatrix}}=${texMat(peRotation(w, k), 4, "c-pos")}\pos{\begin{bmatrix}\sin\omega p\\\cos\omega p\end{bmatrix}}`, { display: true });
    renderValues(
      dl,
      { "pair at pos": now, "pair at pos + k (direct)": direct, "pair at pos + k (rotated)": rotated, "largest difference": maxOf(direct.map((x, j) => Math.abs(x - rotated[j]))), "rotation angle ωk (rad)": w * k },
      ["largest difference"],
    );
  }
  st.on(render);
  render(st.get());
}

function buildExtrapolate(body, env) {
  const st = store({ len: 8, pos: 12, d: 4 });
  const fig = env.visual(body, "pe-extrapolation", {
    title: "Sinusoidal versus learned table",
    caption: `A ${dfn("learned positional encoding")} has one row per training position. A ${dfn("sinusoidal")} formula has no such limit, so it allows ${dfn("extrapolation")}.`,
  });
  const lF = rangeField("Trained length L", { min: 4, max: 16, step: 1, value: 8 }, (len) => st.set({ len }));
  const pF = rangeField("Test position", { min: 0, max: 40, step: 1, value: 12 }, (pos) => st.set({ pos }));
  const dl = h("dl", { class: "st-values" });
  const note = h("p", { class: "trap-note", role: "status" });
  fig.append(controls(lF.el, pF.el), dl, note);
  function render({ len, pos, d }) {
    const inside = pos < len;
    renderValues(dl, {
      "learned table parameters": String(learnedPeParams(len, d)),
      "sinusoid parameters": "0",
      "learned row at this position": inside ? "found" : "no row, nothing to look up",
      [`sinusoid PE(${pos})`]: positionalEncoding(pos, d),
    });
    setText(note, inside ? "Inside the trained range: both methods give a vector." : "Beyond the trained range: only the sinusoid still gives a vector.");
  }
  st.on(render);
  render(st.get());
}

export function buildPosition(body, env) {
  buildTable(body, env);
  buildWaves(body, env);
  buildRotation(body, env);
  buildExtrapolate(body, env);
}
