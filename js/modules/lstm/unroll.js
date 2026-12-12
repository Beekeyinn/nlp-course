// Unrolled LSTM step-through: t = 1..4, three phases per step (gates, cell, output). Numbers: js/core. Weights come from the lab.
import { cellPath, lstmScalarRun } from "../../core/lstm.js";
import { h, s, T, dfn, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { SEQ_IN } from "./params.js";
import { controls, field } from "../../ui/forms.js";
import { gateColor, gateLine, num } from "./util.js";

const par = (x) => (x < 0 ? `(${num(x)})` : num(x)); // brackets keep a negative factor readable
const f4 = (x) => fmt(x, 4);
const PHASES = ["gates", "cell", "output"];

function stepsFor(p, seq) {
  const run = lstmScalarRun(p, seq.xs, seq.h0, seq.c0);
  const line = (sym, act, wh, wx, b, r, pre, val) => gateLine(sym, act, wh, wx, b, r.hPrev, r.x, pre, val);
  const out = [];
  run.forEach((r, k) => {
    const t = k + 1;
    const same = t > 1 ? " The weights are the same as in the previous step." : "";
    out.push({
      t,
      phase: 0,
      label: `t = ${t}: gates`,
      caption: `Step ${t}. Three layers read [h(${t - 1}), x(${t})] = [${f4(r.hPrev)}, ${f4(r.x)}]: forget, input and candidate.${same}`,
      latex: T`\begin{aligned}${line(T`\gatehi{f_${t}}`, "\\sigma", p.fh, p.fx, p.fb, r, r.pre.f, r.f)}\\${line(T`\gatehi{i_${t}}`, "\\sigma", p.ih, p.ix, p.ib, r, r.pre.i, r.i)}\\${line(T`\tilde{C}_${t}`, "\\tanh", p.Ch, p.Cx, p.Cb, r, r.pre.C, r.cand)}\end{aligned}`,
      values: { [`f(${t})`]: r.f, [`i(${t})`]: r.i, [`C̃(${t})`]: r.cand },
      highlight: [`f(${t})`, `i(${t})`, `C̃(${t})`],
    });
    out.push({
      t,
      phase: 1,
      label: `t = ${t}: cell`,
      caption: `Update the belt: keep the fraction f of C(${t - 1}) and add the fraction i of the candidate.`,
      latex: T`\cell{C_${t}}=\gatehi{f_${t}}*\cell{C_${t - 1}}+\gatehi{i_${t}}*\tilde{C}_${t}=${f4(r.f)}\cdot${par(r.cPrev)}+${f4(r.i)}\cdot${par(r.cand)}=${par(r.fc)}+${par(r.ic)}=${f4(r.c)}`,
      values: { [`f * C(${t - 1})`]: r.fc, "i * C̃": r.ic, [`C(${t})`]: r.c },
      highlight: [`C(${t})`],
    });
    out.push({
      t,
      phase: 2,
      label: `t = ${t}: output`,
      caption: `The output gate decides how much of tanh C(${t}) to show. h(${t}) goes to the next step along with C(${t}).`,
      latex: T`\begin{aligned}${line(T`\gatehi{o_${t}}`, "\\sigma", p.oh, p.ox, p.ob, r, r.pre.o, r.o)}\\\hid{h_${t}}=\gatehi{o_${t}}*\tanh(\cell{C_${t}})=${f4(r.o)}\cdot${par(r.tanhC)}=${f4(r.h)}\end{aligned}`,
      values: { [`o(${t})`]: r.o, [`tanh C(${t})`]: r.tanhC, [`h(${t})`]: r.h },
      highlight: [`h(${t})`],
    });
  });
  const fs = run.map((r) => r.f);
  const last = run.length;
  out.push({
    t: last,
    phase: 3,
    label: "Gradient path",
    caption: `Along the belt, the direct path from C(${last}) back to C(1) multiplies the forget gates f(2) to f(${last}). If they stay near 1, the gradient survives the whole chain.`,
    latex: T`\frac{\partial \cell{C_${last}}}{\partial \cell{C_1}}\approx${fs.slice(1).map((f, j) => T`\gatehi{f_${j + 2}}`).join("\\,")}=${fs.slice(1).map(f4).join("\\cdot")}=${f4(cellPath(fs, 1, last))}`,
    values: { ...Object.fromEntries(fs.slice(1).map((f, j) => [`f(${j + 2})`, f])), [`∂C(${last})/∂C(1)`]: cellPath(fs, 1, last) },
    highlight: [`∂C(${last})/∂C(1)`],
  });
  return out;
}

const W = 760;
const X0 = (k) => 20 + (k - 1) * 184;
const text = (x, y, str, cls = "lc-t", anchor = "middle") => s("text", { x, y, class: cls, "text-anchor": anchor }, str);

// Chain picture. A cell shows what is already computed: earlier cells fully, the current one up to its phase, later ones not at all.
function drawChain(svg, run, cur) {
  const shown = (k, from) => k < cur.t || (k === cur.t && cur.phase >= from);
  const kids = [text(20, 12, "Cell state C: the belt", "lc-cell", "start"), s("path", { d: "M20 46H736", class: "uc-belt" }), s("path", { d: "M726 39L740 46L726 53z", class: "lc-arrow" })];
  run.forEach((r, i) => {
    const k = i + 1;
    const x = X0(k);
    const now = k === cur.t;
    kids.push(
      s("rect", { x, y: 66, width: 164, height: 124, rx: 10, class: `uc-cell${now ? " is-now" : ""}${k > cur.t ? " is-future" : ""}` }),
      text(x + 82, 86, `t = ${k}`, "lc-b"),
    );
    [["f", r.f, 0, 30], ["i", r.i, 0, 82], ["o", r.o, 2, 134]].forEach(([name, v, from, dx]) => {
      const on = shown(k, from);
      kids.push(
        s("circle", { cx: x + dx, cy: 126, r: 17, class: on ? "uc-gate" : "uc-gate is-off", style: on ? `fill:${gateColor(v)}` : null }),
        text(x + dx, 160, on ? `${name} ${fmt(v, 2)}` : `${name} …`, "lc-m"),
      );
    });
    kids.push(
      s("rect", { x: x + 12, y: 24, width: 140, height: 28, rx: 6, class: shown(k, 1) ? "lc-crate uc-c" : "lc-crate uc-c is-off" }),
      text(x + 82, 43, shown(k, 1) ? `C(${k}) = ${fmt(r.c, 3)}` : `C(${k}) …`),
      s("rect", { x: x + 12, y: 212, width: 140, height: 28, rx: 6, class: shown(k, 2) ? "lc-crate lc-hid" : "lc-crate lc-hid is-off" }),
      text(x + 82, 231, shown(k, 2) ? `h(${k}) = ${fmt(r.h, 3)}` : `h(${k}) …`),
      s("path", { d: `M${x + 82} 190V212`, class: "uc-link" }),
      text(x + 82, 272, `x(${k}) = ${fmt(r.x, 2)}`, "lc-m"),
    );
    if (k < run.length) kids.push(s("path", { d: `M${x + 152} 226H${X0(k + 1) + 12}`, class: "uc-link" }));
  });
  svg.setAttribute(
    "aria-label",
    `Unrolled LSTM over ${run.length} steps. Now at t = ${cur.t}, ${PHASES[cur.phase] ?? "gradient path"}. Cell states so far: ${run.filter((_, i) => shown(i + 1, 1)).map((r) => fmt(r.c, 2)).join(", ") || "none"}.`,
  );
  svg.replaceChildren(...kids);
}

/** model = lab store (weights p are shared). */
export function buildUnroll(body, env, model) {
  const seq = store({ ...SEQ_IN, xs: [...SEQ_IN.xs] });
  const fig = env.visual(body, "lstm-unrolled", {
    title: "The LSTM unrolled: t = 1 to 4",
    caption: `Four copies of the cell share one set of ${dfn("weights")} (edit them in the lab). Press Step to go through ${dfn("gate", "gates")}, cell update and output for each ${dfn("time step")}. Faded parts have not been computed yet.`,
  });
  const ed = controls(
    ...seq.get().xs.map((v, i) => field(`x(${i + 1})`, v, (x) => seq.set({ xs: seq.get().xs.map((o, k) => (k === i ? x : o)) }))),
    field("h(0)", SEQ_IN.h0, (h0) => seq.set({ h0 })),
    field("C(0)", SEQ_IN.c0, (c0) => seq.set({ c0 })),
  );
  const svg = s("svg", { viewBox: `0 0 ${W} 290`, class: "chain-svg", role: "img" });
  const root = h("div");
  const sum = h("dl", { class: "st-values" });
  fig.append(ed, h("div", { class: "cell-wrap" }, svg), root, h("p", { class: "mini-h" }, "All four steps at once"), sum);

  const build = () => stepsFor(model.get().p, seq.get());
  const run = () => lstmScalarRun(model.get().p, seq.get().xs, seq.get().h0, seq.get().c0);
  const stepper = env.ctx.stepper.createStepper(root, build(), { onStep: (st) => drawChain(svg, run(), st) });
  // Summary shows every step, so any input or weight moves a visible number
  const paint = () => renderValues(sum, Object.fromEntries(run().flatMap((r) => [[`C(${r.t})`, r.c], [`h(${r.t})`, r.h]])), []);
  paint();
  const refresh = () => {
    stepper.setSteps(build());
    paint();
  };
  const offA = seq.on(refresh);
  const offB = model.on(refresh);
  env.track(() => {
    offA();
    offB();
    stepper.destroy();
  });
}
