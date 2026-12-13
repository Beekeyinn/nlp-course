// Two data-flow animations. Cell block labels mirror LSTM.pptx slides 22-30 (belt, sigma/tanh layers, pointwise x and +).
// Numbers: js/core (toy weights are deterministic, see toyLstmParams). Vector sizes are editable so shape labels move.
import { lstmStep, rnnForward, toyLstmParams, toyRnnParams, zeros } from "../../core/lstm.js";
import { h, T, dfn, store } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { controls, numInput, selectField } from "../../ui/forms.js";

const sh = (...d) => `[${d.join(", ")}]`;
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 244, y: row * 190, w: 124, h: 64, colorVar, math }); // 244 pitch = 120-unit edges
const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });
const cut = (a, n) => a.slice(0, n);

// ---- toy inputs ----

const CELL_DEFAULT = { nH: 2, nX: 1, x: [1, 0.5], h: [0.5, -0.3, 0.2], c: [1, -0.5, 0.3] };
const SEQ_DEFAULT = { nH: 2, nX: 1, xs: [[1, 0.5], [0.5, -0.5], [-1, 0.25], [0.8, 0]], y: [0.5, -0.5, 0.2] };

const cellOf = (s) => {
  const P = toyLstmParams(s.nH, s.nX);
  return { P, r: lstmStep(P, cut(s.x, s.nX), cut(s.h, s.nH), cut(s.c, s.nH)) };
};
const seqOf = (s) => {
  const P = toyRnnParams(s.nH, s.nX);
  const steps = rnnForward(P, s.xs.map((x) => cut(x, s.nX)), zeros(s.nH));
  const hT = steps[steps.length - 1].h;
  return { P, steps, loss: 0.5 * hT.reduce((t, v, i) => t + (v - s.y[i]) ** 2, 0) };
};

/** Row of n number inputs bound to values[i]; onChange(newArray). */
function vecInputs(label, values, n, onChange) {
  const cur = values.slice();
  return h(
    "div",
    { class: "vec-in", role: "group", "aria-label": label },
    h("span", { class: "fld-l" }, label),
    ...Array.from({ length: n }, (_, i) =>
      numInput(cur[i], `${label} entry ${i + 1}`, (v) => {
        cur[i] = v;
        onChange(cur.slice());
      }),
    ),
  );
}

/** Size selects plus value inputs from spec(state, set, get); the inputs are rebuilt only when a size changes. */
function toyEditor(parent, toy, spec, track) {
  const sizes = controls(
    selectField("Hidden size nₕ", [[1, "1"], [2, "2"], [3, "3"]], toy.get().nH, (v) => toy.set({ nH: Number(v) })).el,
    selectField("Input size nₓ", [[1, "1"], [2, "2"]], toy.get().nX, (v) => toy.set({ nX: Number(v) })).el,
  );
  const inputs = h("div", { class: "toy-in" });
  parent.append(sizes, inputs);
  let key = "";
  const build = (s) => {
    const k = `${s.nH}|${s.nX}`;
    if (k === key) return; // sizes unchanged: leave inputs (and focus) alone
    key = k;
    inputs.replaceChildren(...spec(s, (patch) => toy.set(patch), toy.get));
  };
  build(toy.get());
  track(toy.on(build));
}

// ---- LSTM cell ----

function cellSpec() {
  const C = (s) => cellOf(s);
  const boxes = [
    B("cprev", "C(t−1)", 0, 0, "--c-cell", (s) => M(T`\cell{C_{t-1}}`, "the long-term memory arriving on the belt from the previous step.", { "C(t−1)": cut(s.c, s.nH) })),
    B("fx", "× forget valve", 1, 0, "--c-cell", (s) => M(T`\gatehi{f_t}*\cell{C_{t-1}}`, "each belt entry is multiplied by its forget value: 0 erases it, 1 keeps it.", { "f(t)": C(s).r.f, "f * C(t−1)": C(s).r.fc })),
    B("add", "+ add new memory", 2, 0, "--c-cell", (s) => M(T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t`, "the kept memory plus the newly admitted memory.", { "f * C(t−1)": C(s).r.fc, "i * C̃": C(s).r.ic, "C(t)": C(s).r.c })),
    B("ct", "C(t) belt out", 3, 0, "--c-cell", (s) => M(T`\cell{C_t}`, "the updated long-term memory, sent on to the next step.", { "C(t)": C(s).r.c })),
    B("ht", "h(t) output", 4, 0, "--c-hidden", (s) => M(T`\hid{h_t}=\gatehi{o_t}*\tanh(\cell{C_t})`, "the short-term state: the part of the memory the output gate lets out.", { "h(t)": C(s).r.h })),
    B("ix", "× input valve", 2, 1, "--c-cell", (s) => M(T`\gatehi{i_t}*\tilde{C}_t`, "the candidate, scaled by how much the input gate lets in.", { "i(t)": C(s).r.i, "C̃(t)": C(s).r.cand, "i * C̃": C(s).r.ic })),
    B("tanhC", "tanh", 3, 1, "--c-cell", (s) => M(T`\tanh(\cell{C_t})`, "squash the cell state to between −1 and 1 before it is shown.", { "C(t)": C(s).r.c, "tanh C(t)": C(s).r.tanhC })),
    B("ox", "× output valve", 4, 1, "--c-hidden", (s) => M(T`\gatehi{o_t}*\tanh(\cell{C_t})`, "the squashed memory scaled by the output gate.", { "o(t)": C(s).r.o, "tanh C(t)": C(s).r.tanhC, "h(t)": C(s).r.h })),
    B("f", "σ forget gate", 0.5, 2, "--c-gate-hi", (s) => M(T`\gatehi{f_t}=\sigma(W_f\cdot[h_{t-1},x_t]+b_f)`, "a sigmoid layer looks at [h, x] and outputs one number in (0, 1) per cell entry.", { W_f: C(s).P.Wf, b_f: C(s).P.bf, "f(t)": C(s).r.f })),
    B("i", "σ input gate", 1.5, 2, "--c-gate-hi", (s) => M(T`\gatehi{i_t}=\sigma(W_i\cdot[h_{t-1},x_t]+b_i)`, "how much of the new candidate to let in.", { W_i: C(s).P.Wi, b_i: C(s).P.bi, "i(t)": C(s).r.i })),
    B("cand", "tanh candidate", 2.5, 2, "--c-cell", (s) => M(T`\tilde{C}_t=\tanh(W_C\cdot[h_{t-1},x_t]+b_C)`, "the proposed new content, between −1 and 1.", { W_C: C(s).P.WC, b_C: C(s).P.bC, "C̃(t)": C(s).r.cand })),
    B("o", "σ output gate", 3.5, 2, "--c-gate-hi", (s) => M(T`\gatehi{o_t}=\sigma(W_o\,[h_{t-1},x_t]+b_o)`, "how much of the squashed memory to show as the hidden state.", { W_o: C(s).P.Wo, b_o: C(s).P.bo, "o(t)": C(s).r.o })),
    B("cat", "concatenate [h, x]", 2, 3, "--c-hidden", (s) => M(T`[h_{t-1},x_t]`, "stack the old hidden state and the new input into one vector; hidden part first.", { "[h(t−1), x(t)]": C(s).r.z })),
    B("hin", "h(t−1)", 0.5, 3, "--c-hidden", (s) => M(T`\hid{h_{t-1}}`, "the previous short-term state.", { "h(t−1)": cut(s.h, s.nH) })),
    B("xin", "x(t)", 3.5, 3, null, (s) => M(T`x_t`, "the new input at this time step.", { "x(t)": cut(s.x, s.nX) })),
  ];
  const vec = (s) => sh(s.nH);
  const edges = [
    E("hin", "cat", vec),
    E("xin", "cat", (s) => sh(s.nX)),
    E("cat", "f", (s) => sh(s.nH + s.nX)),
    E("cat", "i", (s) => sh(s.nH + s.nX)),
    E("cat", "cand", (s) => sh(s.nH + s.nX)),
    E("cat", "o", (s) => sh(s.nH + s.nX)),
    E("cprev", "fx", vec),
    E("f", "fx", vec),
    E("fx", "add", vec),
    E("i", "ix", vec),
    E("cand", "ix", vec),
    E("ix", "add", vec),
    E("add", "ct", vec),
    E("ct", "tanhC", vec),
    E("tanhC", "ox", vec),
    E("o", "ox", vec),
    E("ox", "ht", vec),
  ];
  const steps = (s) => {
    const r = C(s).r;
    return [
      { caption: "The old hidden state h(t−1) and the new input x(t) are joined into one vector.", active: ["hin", "xin", "cat"], packets: [pk("hin>cat", "h(t−1)", "--c-hidden"), pk("xin>cat", "x(t)", null)], values: { "[h(t−1), x(t)]": r.z } },
      { caption: "Forget gate: a sigmoid layer outputs a number between 0 and 1 for every belt entry. Near 0 means forget.", active: ["f"], packets: [pk("cat>f", "[h, x]", "--c-hidden")], values: { "f(t)": r.f } },
      { caption: "The belt brings C(t−1). The forget valve multiplies each entry by its forget value.", active: ["cprev", "fx"], packets: [pk("cprev>fx", "C(t−1)", "--c-cell"), pk("f>fx", "f(t)", "--c-gate-hi")], values: { "C(t−1)": cut(s.c, s.nH), "f * C(t−1)": r.fc } },
      { caption: "Input gate and candidate: the gate says how much to write, tanh proposes what to write.", active: ["i", "cand"], packets: [pk("cat>i", "[h, x]", "--c-hidden"), pk("cat>cand", "[h, x]", "--c-hidden")], values: { "i(t)": r.i, "C̃(t)": r.cand } },
      { caption: "The input valve multiplies the candidate by the input gate: the new memory that gets through.", active: ["ix"], packets: [pk("i>ix", "i(t)", "--c-gate-hi"), pk("cand>ix", "C̃(t)", "--c-cell")], values: { "i * C̃": r.ic } },
      { caption: "Add: C(t) = f * C(t−1) + i * C̃(t). The belt now carries the updated long-term memory.", active: ["add", "ct"], packets: [pk("fx>add", "f * C", "--c-cell"), pk("ix>add", "i * C̃", "--c-cell"), pk("add>ct", "C(t)", "--c-cell")], values: { "C(t)": r.c } },
      { caption: "Output gate: tanh squashes C(t), and the output gate decides how much of it to show.", active: ["tanhC", "o"], packets: [pk("ct>tanhC", "C(t)", "--c-cell"), pk("cat>o", "[h, x]", "--c-hidden")], values: { "tanh C(t)": r.tanhC, "o(t)": r.o } },
      { caption: "h(t) = o(t) * tanh C(t) leaves as the output and as the next step's hidden state.", active: ["ox", "ht"], packets: [pk("tanhC>ox", "tanh C", "--c-cell"), pk("o>ox", "o(t)", "--c-gate-hi"), pk("ox>ht", "h(t)", "--c-hidden")], values: { "h(t)": r.h } },
    ];
  };
  const spec = (s, set) => [
    vecInputs("x(t)", s.x, s.nX, (x) => set({ x })),
    vecInputs("h(t−1)", s.h, s.nH, (hh) => set({ h: hh })),
    vecInputs("C(t−1)", s.c, s.nH, (c) => set({ c })),
  ];
  return { boxes, edges, steps, spec, summary: (s) => ({ "C(t)": C(s).r.c, "h(t)": C(s).r.h }) };
}

// ---- RNN unrolled ----

function rnnSpec() {
  const S = (s) => seqOf(s);
  const cellMath = (t) => (s) =>
    M(T`\hid{h_${t}}=\tanh(W_{hh}\hid{h_${t - 1}}+W_{xh}x_${t}+b)`, "the same small network every step: mix the old state with the new input, then squash with tanh.", { W_hh: S(s).P.Whh, W_xh: S(s).P.Wxh, b: S(s).P.b, [`a(${t})`]: S(s).steps[t - 1].a, [`h(${t})`]: S(s).steps[t - 1].h });
  const boxes = [
    B("h0", "h(0) = 0", 0, 0, "--c-hidden", (s) => M(T`\hid{h_0}=\mathbf{0}`, "the empty memory before the first word.", { "h(0)": zeros(s.nH) })),
    ...[1, 2, 3, 4].map((t) => B(`A${t}`, `RNN cell t=${t}`, t, 0, "--c-hidden", cellMath(t))),
    ...[1, 2, 3, 4].map((t) => B(`x${t}`, `x(${t})`, t, 1, null, (s) => M(T`x_${t}`, `the input at time step ${t}.`, { [`x(${t})`]: cut(s.xs[t - 1], s.nX) }))),
    B("loss", "Loss L", 4, -1, "--c-grad", (s) => M(T`L=\tfrac12\lVert \hid{h_4}-y\rVert^{2}`, "how far the last hidden state is from the target y; training pushes this down.", { y: cut(s.y, s.nH), "h(4)": S(s).steps[3].h, L: S(s).loss })),
  ];
  const hv = (s) => sh(s.nH);
  const edges = [
    E("h0", "A1", hv),
    E("A1", "A2", hv),
    E("A2", "A3", hv),
    E("A3", "A4", hv),
    ...[1, 2, 3, 4].map((t) => E(`x${t}`, `A${t}`, (s) => sh(s.nX))),
    E("A4", "loss", hv),
  ];
  const steps = (s) => {
    const st = S(s).steps;
    const move = (t) => ({
      caption: `Step ${t}: the cell reads x(${t}) and the memory h(${t - 1}), and writes h(${t}) = tanh(W_hh h(${t - 1}) + W_xh x(${t}) + b).`,
      active: [`A${t}`],
      packets: [pk(t === 1 ? "h0>A1" : `A${t - 1}>A${t}`, `h(${t - 1})`, "--c-hidden"), pk(`x${t}>A${t}`, `x(${t})`, null)],
      values: { [`a(${t})`]: st[t - 1].a, [`h(${t})`]: st[t - 1].h },
    });
    return [
      move(1),
      move(2),
      move(3),
      move(4),
      { caption: "The last hidden state is compared with the target to give the loss.", active: ["A4", "loss"], packets: [pk("A4>loss", "h(4)", "--c-hidden")], values: { "h(4)": st[3].h, L: S(s).loss } },
      { caption: "All four cells are copies of one cell: the same W_hh, W_xh and b at every step, so unrolling adds no parameters.", active: ["A1", "A2", "A3", "A4"], packets: [], values: { W_hh: S(s).P.Whh, W_xh: S(s).P.Wxh, b: S(s).P.b } },
    ];
  };
  const spec = (s, set, get) => [0, 1, 2, 3].map((t) => vecInputs(`x(${t + 1})`, s.xs[t], s.nX, (x) => set({ xs: get().xs.map((old, k) => (k === t ? x : old)) })));
  return { boxes, edges, steps, spec, summary: (s) => ({ "h(4)": S(s).steps[3].h, "loss L": S(s).loss }) };
}

function mountFlow(parent, env, { title, caption, init, build }) {
  const body = env.ctx.sections.collapsible(parent, title);
  body.parentElement.open = true;
  const fig = env.visual(body, "dataflow", { caption });
  const toy = store(init);
  const spec = build();
  const ed = h("div", { class: "toy-ed" });
  const root = h("div");
  const out = h("dl", { class: "st-values" });
  fig.append(ed, root, out);
  toyEditor(ed, toy, spec.spec, env.track);
  const df = env.ctx.dataflow.createDataFlow(root, { boxes: spec.boxes, edges: spec.edges, steps: spec.steps, state: toy.get() });
  const paint = (s) => renderValues(out, spec.summary(s), Object.keys(spec.summary(s)));
  paint(toy.get());
  const off = toy.on((s) => {
    df.update(s);
    paint(s);
  });
  env.track(() => {
    off();
    df.destroy();
  });
}

// Unit 3 pages reuse the cell spec, its default toy input and the editor pieces (js/pages/u3-3-2.js).
export { CELL_DEFAULT, cellOf, cellSpec, toyEditor, vecInputs };

export function buildFlows(body, env) {
  mountFlow(body, env, {
    title: "1. One LSTM cell",
    init: CELL_DEFAULT,
    build: cellSpec,
    caption: `One ${dfn("time step")} of the cell, mirroring the standard picture: the belt on top, three ${dfn("sigmoid")} gates as valves, a ${dfn("tanh")} candidate, and the pointwise × and +. Select any box for its formula and numbers. The weights are fixed toy numbers; the sizes and inputs below are yours. The line under the diagram shows the final result for your inputs.`,
  });
  mountFlow(body, env, {
    title: "2. An RNN unrolled through time",
    init: SEQ_DEFAULT,
    build: rnnSpec,
    caption: `The loop drawn as four copies, one per ${dfn("time step")}. This is ${dfn("unrolling")}. Each copy passes its ${dfn("hidden state")} to the next, and all copies share the same ${dfn("weights")}.`,
  });
}
