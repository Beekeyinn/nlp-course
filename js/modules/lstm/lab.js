// Lab: one scalar LSTM cell drawn as a conveyor belt with three butterfly valves. All numbers from js/core.
import { lstmScalarRun } from "../../core/lstm.js";
import { h, s, uid, dfn, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { EXAM_P, STEP_IN } from "./params.js";
import { controls, rangeField } from "../../ui/forms.js";
import { gateColor, gateTable } from "./util.js";

const W = 780;
const H = 380;
const BELT_Y = 70;

const text = (x, y, str, cls = "lc-t", anchor = "middle") => s("text", { x, y, class: cls, "text-anchor": anchor }, str);

// Butterfly valve. Closed = bar across the flow, open = bar along it. axis "h": belt flows right; "v": pipe flows vertically.
function valve(cx, cy, v, axis) {
  const angle = axis === "h" ? 90 * v : 90 * (1 - v);
  return s(
    "g",
    { class: "lc-valve", transform: `translate(${cx} ${cy})` },
    s("circle", { r: 24, class: "lc-ring" }),
    s("line", { y1: -19, y2: 19, class: "lc-bar", style: `stroke:${gateColor(v)}`, transform: `rotate(${angle})` }),
    s("circle", { r: 4, class: "lc-hub" }),
  );
}

const crate = (cx, cy, w, label, cls = "lc-crate") => s("g", {}, s("rect", { x: cx - w / 2, y: cy - 14, width: w, height: 28, rx: 6, class: cls }), text(cx, cy + 5, label));

function gateLabel(x, y, anchor, name, sym, pre, v) {
  return s("g", {}, text(x, y, name, "lc-m", anchor), text(x, y + 17, `${sym} = ${fmt(v, 4)}`, "lc-b", anchor), text(x, y + 34, `σ(${fmt(pre, 3)})`, "lc-m", anchor));
}

/** Draw the cell for step result r into svg. */
function draw(svg, r) {
  const grad = uid("lc-scale");
  svg.setAttribute(
    "aria-label",
    `LSTM cell. Forget valve ${fmt(r.f, 2)}, input valve ${fmt(r.i, 2)}, candidate ${fmt(r.cand, 2)}, output valve ${fmt(r.o, 2)}. The belt carries the cell state from ${fmt(r.cPrev, 2)} to ${fmt(r.c, 2)}. The hidden state is ${fmt(r.h, 2)}.`,
  );
  svg.replaceChildren(
    s(
      "defs",
      {},
      s("linearGradient", { id: grad }, s("stop", { offset: "0", style: "stop-color:var(--c-gate-lo)" }), s("stop", { offset: "1", style: "stop-color:var(--c-gate-hi)" })),
    ),
    text(10, 30, "Cell state C: the conveyor belt (long-term memory)", "lc-cell", "start"),
    // belt, then pipes under the valves
    s("rect", { x: 10, y: BELT_Y - 18, width: 706, height: 36, rx: 18, class: "lc-belt" }),
    s("path", { d: `M716 ${BELT_Y - 12} L736 ${BELT_Y} L716 ${BELT_Y + 12}z`, class: "lc-arrow" }),
    s("rect", { x: 457, y: BELT_Y + 18, width: 16, height: 212, class: "lc-pipe" }),
    s("rect", { x: 682, y: BELT_Y + 18, width: 16, height: 212, class: "lc-pipe" }),
    // crates riding the belt
    crate(88, BELT_Y, 150, `C(t−1) = ${fmt(r.cPrev, 4)}`),
    crate(335, BELT_Y, 150, `f * C(t−1) = ${fmt(r.fc, 4)}`),
    crate(588, BELT_Y, 130, `C(t) = ${fmt(r.c, 4)}`),
    s("circle", { cx: 465, cy: BELT_Y, r: 15, class: "lc-plus" }),
    text(465, BELT_Y + 6, "+", "lc-b"),
    // valves
    valve(215, BELT_Y, r.f, "h"),
    valve(465, 215, r.i, "v"),
    valve(690, 225, r.o, "v"),
    gateLabel(215, 122, "middle", "forget gate", "f(t)", r.pre.f, r.f),
    gateLabel(430, 200, "end", "input gate", "i(t)", r.pre.i, r.i),
    gateLabel(655, 210, "end", "output gate", "o(t)", r.pre.o, r.o),
    // sources and sinks
    s("rect", { x: 395, y: 300, width: 140, height: 38, rx: 8, class: "lc-tank" }),
    text(465, 324, `C̃(t) = ${fmt(r.cand, 4)}`),
    text(385, 324, `tanh(${fmt(r.pre.C, 3)}): the candidate`, "lc-m", "end"),
    crate(545, 150, 130, `i * C̃ = ${fmt(r.ic, 4)}`),
    crate(690, 150, 130, `tanh C = ${fmt(r.tanhC, 4)}`, "lc-crate lc-tanh"),
    crate(690, 330, 130, `h(t) = ${fmt(r.h, 4)}`, "lc-crate lc-hid"),
    text(650, 366, "Hidden state h: short-term output", "lc-hidden", "end"),
    text(10, 240, `inputs [h(t−1), x(t)] = [${fmt(r.hPrev, 2)}, ${fmt(r.x, 2)}]`, "lc-m", "start"),
    text(10, 257, "feed all four layers", "lc-m", "start"),
    // gate scale legend
    s("rect", { x: 10, y: 345, width: 170, height: 10, rx: 5, style: `fill:url(#${grad})`, class: "lc-scale" }),
    text(10, 372, "closed (0)", "lc-m", "start"),
    text(180, 372, "open (1)", "lc-m", "end"),
  );
}

/** Returns the model store { p, x, h, c } so other sections can share the weights. */
export function buildLab(body, env) {
  const model = store({ p: { ...EXAM_P }, ...STEP_IN });
  const fig = env.visual(body, "lstm-cell-lab", {
    title: "One LSTM cell: valves on a conveyor belt",
    caption: `The ${dfn("cell state")} rides the belt. Each ${dfn("gate")} is a valve: a bar across the belt means 0 (closed, red), along it means 1 (open, green). Slide the inputs or edit the ${dfn("weights")} and watch the valves turn.`,
  });

  const sx = rangeField("Input x(t)", { min: -2, max: 2, step: 0.1, value: STEP_IN.x, show: (v) => v.toFixed(1) }, (x) => model.set({ x }));
  const sh = rangeField("Hidden state h(t−1)", { min: -1, max: 1, step: 0.05, value: STEP_IN.h, show: (v) => v.toFixed(2) }, (hh) => model.set({ h: hh }));
  const sc = rangeField("Cell state C(t−1)", { min: -2, max: 2, step: 0.1, value: STEP_IN.c, show: (v) => v.toFixed(1) }, (c) => model.set({ c }));
  const rows = [
    ["f", "forget f", "c-gate-hi"],
    ["i", "input i", "c-gate-hi"],
    ["C", "candidate C̃ (tanh)", "c-cell"],
    ["o", "output o", "c-gate-hi"],
  ];
  const table = gateTable(model.get().p, rows, "Weights per gate: gate = σ(w_h · h(t−1) + w_x · x(t) + b). The candidate uses tanh instead of σ.", (p) => model.set({ p }));
  const reset = h(
    "button",
    {
      type: "button",
      class: "btn",
      onclick: () => {
        model.set({ p: { ...EXAM_P } });
        table.sync(EXAM_P);
      },
    },
    "Reset weights",
  );
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "cell-svg", role: "img" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(sx.el, sh.el, sc.el), h("div", { class: "cell-wrap" }, svg), dl, h("div", { class: "ctl-row" }, table.el, reset));

  function render({ p, x, h: hh, c }) {
    const r = lstmScalarRun(p, [x], hh, c)[0];
    draw(svg, r);
    renderValues(
      dl,
      {
        "[h(t−1), x(t)]": r.z,
        "f(t) forget": r.f,
        "i(t) input": r.i,
        "C̃(t) candidate": r.cand,
        "o(t) output": r.o,
        "f * C(t−1)": r.fc,
        "i * C̃": r.ic,
        "C(t) cell state": r.c,
        "tanh C(t)": r.tanhC,
        "h(t) hidden state": r.h,
      },
      ["C(t) cell state", "h(t) hidden state"],
    );
  }
  model.on(render);
  render(model.get());
  return model;
}
