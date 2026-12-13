// Exam-style problem cards: editable givens, live answer key (golden markers), reveal-next-step checkers.
import { cellPath, cumProd, forgetGate, hadamard, lstmParams, lstmScalarRun, rnnForward, rnnParams, scalarRnn } from "../../core/lstm.js";
import { fmt } from "../../ui/format.js";
import { h, T } from "../../ui/dom.js";
import { texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { SLIDE27, SLIDE27_STATED_F } from "./params.js";
import { controls, field, matrixEditor } from "../../ui/forms.js";
import { bm, gateLine, gateTable, num } from "./util.js";
import { problems } from "./problems.js";

const f4 = (x) => fmt(x, 4);
const par = (x) => (x < 0 ? `(${num(x)})` : num(x));
const flat = (v) => `[${[].concat(v).flat(Infinity).map(f4).join(", ")}]`;
const one = (g) => lstmScalarRun(g.p, [g.x], g.h, g.c)[0];
const GATE_ROWS = [
  ["f", "forget f", "c-gate-hi"],
  ["i", "input i", "c-gate-hi"],
  ["C", "candidate C̃ (tanh)", "c-cell"],
  ["o", "output o", "c-gate-hi"],
];
const weightTable = (g, change) => gateTable(g.p, GATE_ROWS, "Weights: gate = σ($w_h$ · h(t−1) + $w_x$ · x(t) + b); the candidate uses tanh.", (p) => change({ p })).el;
const showP = (p) => ({ "given weights $w_h$, $w_x$, b: forget": [p.fh, p.fx, p.fb], "input": [p.ih, p.ix, p.ib], "candidate": [p.Ch, p.Cx, p.Cb], "output": [p.oh, p.ox, p.ob] });

// Gate lines for one scalar step, aligned for display.
const gateLines = (p, r) =>
  T`\begin{aligned}${gateLine(T`\gatehi{f}`, "\\sigma", p.fh, p.fx, p.fb, r.hPrev, r.x, r.pre.f, r.f)}\\${gateLine(T`\gatehi{i}`, "\\sigma", p.ih, p.ix, p.ib, r.hPrev, r.x, r.pre.i, r.i)}\\${gateLine(T`\tilde{C}`, "\\tanh", p.Ch, p.Cx, p.Cb, r.hPrev, r.x, r.pre.C, r.cand)}\\${gateLine(T`\gatehi{o}`, "\\sigma", p.oh, p.ox, p.ob, r.hPrev, r.x, r.pre.o, r.o)}\end{aligned}`;

const cellLines = (r, t = "t", tp = "t-1") =>
  T`\begin{aligned}\cell{C_{${t}}}&=\gatehi{f}*\cell{C_{${tp}}}+\gatehi{i}*\tilde{C}=${f4(r.f)}\cdot${par(r.cPrev)}+${f4(r.i)}\cdot${par(r.cand)}=${f4(r.c)}\\\hid{h_{${t}}}&=\gatehi{o}*\tanh(\cell{C_{${t}}})=${f4(r.o)}\cdot${par(r.tanhC)}=${f4(r.h)}\end{aligned}`;

// Each kind: editors(g, change), restate(g), key(g, p) -> [{label, value, golden?}], steps(g, part) -> [thunk -> {text, tex?}], note?(g).
const KINDS = {
  slide27: {
    editors: (g, change) => [
      matrixEditor("$W_f$ (3 by 4, acts on [h, x])", g.Wf, { cls: "c-gate-hi", name: "W_f", onChange: (Wf) => change({ Wf }) }),
      controls(
        matrixEditor("b_f", g.bf, { cls: "c-gate-hi", name: "b_f", onChange: (bf) => change({ bf }) }),
        matrixEditor("C(t−1)", g.c, { cls: "c-cell", name: "C(t−1)", onChange: (c) => change({ c }) }),
      ),
      controls(
        matrixEditor("h(t−1)", g.h, { cls: "c-hidden", name: "h(t−1)", onChange: (hh) => change({ h: hh }) }),
        matrixEditor("x(t)", g.x, { name: "x(t)", onChange: (x) => change({ x }) }),
      ),
    ],
    restate: (g) => ({ "given x(t)": g.x, "given h(t−1)": g.h, "given C(t−1)": g.c, "given $b_f$": g.bf }),
    key(g, p) {
      const r = forgetGate(g.Wf, g.bf, g.h, g.x);
      return [
        { label: "stacked [h(t−1), x(t)]", value: r.z },
        { label: "pre-activation $W_f$ · [h, x] + $b_f$", value: r.pre },
        { label: "forget gate f(t)", value: r.f, golden: p.golden?.f },
        { label: "gated cell state f(t) * C(t−1)", value: hadamard(r.f, g.c), golden: p.golden?.fc },
        { label: "the printed f(t) (does not follow, see Erratum note)", value: SLIDE27_STATED_F },
      ];
    },
    steps(g, part) {
      const r = () => forgetGate(g.Wf, g.bf, g.h, g.x);
      if (part === 0)
        return [
          () => ({ text: "<strong>Stack the input,</strong> hidden part first.", tex: T`[h_{t-1},x_t]=${texRow(r().z, 4)}` }),
          () => ({ text: "<strong>Multiply by $W_f$ and add $b_f$.</strong> Row by row: dot the row with the stacked vector.", tex: T`W_f\,[h_{t-1},x_t]+b_f=${bm(g.Wf, "c-gate-hi")}${bm(r().z)}+${bm(g.bf)}=${texRow(r().pre, 4)}` }),
          () => ({ text: "<strong>Apply the sigmoid</strong> to each entry.", tex: T`\gatehi{f_t}=\sigma(${texRow(r().pre, 4)})=${texRow(r().f, 4, "c-gate-hi")}` }),
        ];
      return [
        () => ({ text: "<strong>Multiply entry by entry:</strong> each belt entry is scaled by its own forget value. A value near 0 erases it.", tex: T`\gatehi{f_t}*\cell{C_{t-1}}=${texRow(r().f, 4)}*${texRow(g.c, 4)}=${texRow(hadamard(r().f, g.c), 4, "c-cell")}` }),
      ];
    },
    note: () =>
      `<strong>Erratum note.</strong> The printed example states f<sub>t</sub> = ${flat(SLIDE27_STATED_F)}, but its own W<sub>f</sub> and b<sub>f</sub> give ${flat(forgetGate(SLIDE27.Wf, SLIDE27.bf, SLIDE27.h, SLIDE27.x).f)}. Also h<sub>t-1</sub> has 2 entries while C<sub>t-1</sub> has 3. Answer with the computed values; the exam marks the method.`,
  },
  "lstm-step": {
    editors: (g, change) => [controls(field("x(t)", g.x, (x) => change({ x })), field("h(t−1)", g.h, (hh) => change({ h: hh })), field("C(t−1)", g.c, (c) => change({ c }))), weightTable(g, change)],
    restate: (g) => ({ "given x(t), h(t−1), C(t−1)": [g.x, g.h, g.c], ...showP(g.p) }),
    key(g) {
      const r = one(g);
      return [
        { label: "[h(t−1), x(t)]", value: r.z },
        { label: "f, i, C̃, o", value: [r.f, r.i, r.cand, r.o] },
        { label: "f * C(t−1), i * C̃", value: [r.fc, r.ic] },
        { label: "C(t), h(t)", value: [r.c, r.h] },
      ];
    },
    steps: (g, part) =>
      part === 0
        ? [() => ({ text: "<strong>Gates.</strong> Each gate is its weights times the stacked input, plus its bias, through σ (the candidate through tanh).", tex: gateLines(g.p, one(g)) })]
        : [() => ({ text: "<strong>Update.</strong> Keep f of the old cell state, add i of the candidate, then show o of tanh(C).", tex: cellLines(one(g)) })],
  },
  "lstm-seq": {
    editors: (g, change) => [controls(...g.xs.map((x, i) => field(`x(${i + 1})`, x, (v) => change({ xs: g.xs.map((o, k) => (k === i ? v : o)) }))), field("h(0)", g.h0, (h0) => change({ h0 })), field("C(0)", g.c0, (c0) => change({ c0 }))), weightTable(g, change)],
    restate: (g) => ({ "given x(1), x(2)": g.xs, "given h(0), C(0)": [g.h0, g.c0], ...showP(g.p) }),
    key(g) {
      const run = lstmScalarRun(g.p, g.xs, g.h0, g.c0);
      return run.flatMap((r) => [
        { label: `t=${r.t}: f, i, C̃, o`, value: [r.f, r.i, r.cand, r.o] },
        { label: `t=${r.t}: C(${r.t}), h(${r.t})`, value: [r.c, r.h] },
      ]);
    },
    steps: (g) =>
      g.xs.map((_, k) => () => {
        const r = lstmScalarRun(g.p, g.xs, g.h0, g.c0)[k];
        return { text: `<strong>Step t = ${k + 1}.</strong> Inputs: x = ${num(r.x)}, h(${k}) = ${f4(r.hPrev)}, C(${k}) = ${f4(r.cPrev)}. Same weights as the previous step.`, tex: T`\begin{gathered}${gateLines(g.p, r)}\\${cellLines(r, String(k + 1), String(k))}\end{gathered}` };
      }),
  },
  rnn: {
    editors: (g, change) => [
      controls(field("w_hh", g.p.whh, (whh) => change({ p: { ...g.p, whh } })), field("w_xh", g.p.wxh, (wxh) => change({ p: { ...g.p, wxh } })), field("b", g.p.b, (b) => change({ p: { ...g.p, b } }))),
      controls(...g.xs.map((x, i) => field(`x(${i + 1})`, x, (v) => change({ xs: g.xs.map((o, k) => (k === i ? v : o)) }))), field("h(0)", g.h0, (h0) => change({ h0 }))),
    ],
    restate: (g) => ({ "given $w_{\\text{hh}}$, $w_{\\text{xh}}$, b": [g.p.whh, g.p.wxh, g.p.b], "given x(1..3)": g.xs, "given h(0)": g.h0 }),
    key(g) {
      const st = rnnForward(scalarRnn(g.p), g.xs.map((x) => [x]), [g.h0]);
      return st.flatMap((s, i) => [{ label: `t=${i + 1}: pre-activation, h(${i + 1})`, value: [s.a[0], s.h[0]] }]);
    },
    steps: (g) =>
      g.xs.map((_, k) => () => {
        const s = rnnForward(scalarRnn(g.p), g.xs.map((x) => [x]), [g.h0])[k];
        const prev = k === 0 ? g.h0 : rnnForward(scalarRnn(g.p), g.xs.map((x) => [x]), [g.h0])[k - 1].h[0];
        return {
          text: `<strong>Step t = ${k + 1}.</strong> Mix the old state with the new input, then apply tanh.`,
          tex: T`\hid{h_${k + 1}}=\tanh(${num(g.p.whh)}\cdot${par(prev)}+${num(g.p.wxh)}\cdot${par(g.xs[k])}+${par(g.p.b)})=\tanh(${f4(s.a[0])})=${f4(s.h[0])}`,
        };
      }),
  },
  count: {
    editors: (g, change) => [controls(field("input size $n_x$", g.nx, (nx) => change({ nx: Math.max(1, Math.round(nx)) })), field("hidden size $n_h$", g.nh, (nh) => change({ nh: Math.max(1, Math.round(nh)) })))],
    restate: (g) => ({ "given $n_x$, $n_h$": [g.nx, g.nh] }),
    key: (g, p) => [
      { label: "(a) RNN, two biases", value: rnnParams(g.nh, g.nx, 2), golden: p.golden?.a },
      { label: "(b) RNN, one bias", value: rnnParams(g.nh, g.nx, 1) },
      { label: "(c) LSTM, one bias per gate", value: lstmParams(g.nh, g.nx, 1) },
      { label: "LSTM, two biases per gate (PyTorch)", value: lstmParams(g.nh, g.nx, 2) },
    ],
    steps: (g, part) => {
      const w = g.nh * g.nh + g.nh * g.nx;
      return [
        () => ({
          text: "<strong>Count the weights and the biases.</strong> $W_{\\text{hh}}$ is $n_h$ by $n_h$, $W_{\\text{xh}}$ is $n_h$ by $n_x$, and each bias vector has $n_h$ entries. PyTorch keeps two bias vectors, the textbook equation one.",
          tex: part === 0 ? T`${g.nh}\cdot${g.nh}+${g.nh}\cdot${g.nx}+2\cdot${g.nh}=${rnnParams(g.nh, g.nx, 2)}` : part === 1 ? T`${g.nh}\cdot${g.nh}+${g.nh}\cdot${g.nx}+${g.nh}=${rnnParams(g.nh, g.nx, 1)}` : T`4\,(${w}+${g.nh})=${lstmParams(g.nh, g.nx, 1)}`,
        }),
      ];
    },
  },
  path: {
    editors: (g, change) => [
      controls(...g.fs.map((f, i) => field(`f(${i + 1})`, f, (v) => change({ fs: g.fs.map((o, k) => (k === i ? v : o)) })))),
      controls(...g.ws.map((w, i) => field(`RNN w(${i + 1})`, w, (v) => change({ ws: g.ws.map((o, k) => (k === i ? v : o)) })))),
      controls(...g.slopes.map((s, i) => field(`tanh slope(${i + 1})`, s, (v) => change({ slopes: g.slopes.map((o, k) => (k === i ? v : o)) })))),
    ],
    restate: (g) => ({ "given forget gates f(1..4)": g.fs, "given RNN weights w": g.ws, "given tanh slopes": g.slopes }),
    key(g) {
      const fac = g.ws.map((w, j) => w * g.slopes[j]);
      return [
        { label: "LSTM running products f(1), f(1)f(2), ...", value: cumProd(g.fs).slice(1) },
        { label: "RNN factors w·slope", value: fac },
        { label: "RNN running products", value: cumProd(fac).slice(1) },
      ];
    },
    steps: (g, part) => {
      const fac = g.ws.map((w, j) => w * g.slopes[j]);
      return part === 0
        ? [() => ({ text: "<strong>Multiply the forget gates</strong> along the belt.", tex: T`\grad{\frac{\partial C_4}{\partial C_0}}=${g.fs.map((f) => f4(f)).join("\\cdot")}=${f4(cellPath(g.fs, 0, g.fs.length))}` })]
        : [
            () => ({ text: "<strong>Per-step factor.</strong> Multiply each weight by its tanh slope.", tex: T`${g.ws.map((w, j) => `${num(w)}\\cdot${num(g.slopes[j])}`).join(",\\;")}=${texRow(fac, 4)}` }),
            () => ({ text: "<strong>Multiply the four factors.</strong>", tex: T`\grad{\frac{\partial h_4}{\partial h_0}}=${fac.map((f) => f4(f)).join("\\cdot")}=${f4(cumProd(fac).at(-1))}` }),
          ];
    },
  },
};

function theory(parent, env, p) {
  const { ctx } = env;
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");
  const body = ctx.sections.collapsible(fig, "Show the model answer and marking scheme");
  p.modelAnswer.forEach((part) => {
    const box = h("div", { class: "tr-body", html: part.text });
    if (part.tex) ctx.katex.formula(box, part.tex, part.inWords ?? "—");
    body.append(h("section", { class: "tr-part" }, h("h4", {}, part.part, h("span", { class: "marks" }, `${part.marks} mark${part.marks > 1 ? "s" : ""}`)), box, h("p", { class: "tr-earn", html: `<strong>Earned by:</strong> ${part.earn}` })));
  });
  body.append(h("h4", {}, "Common mistakes"), h("ul", { class: "plain" }, ...p.mistakes.map((m) => h("li", { html: m }))));
  fig.prepend(h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`)), h("p", { class: "q-text" }, p.prompt), h("p", { class: "q-text" }, "Write your answer first, then open the model answer. The Answer Trainer below times you."));
}

function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  const checkers = h("div", { class: "checkers" });
  const restated = h("dl", { class: "st-values" });

  // Rebuild checkers on every change but keep what the student typed
  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: kind.steps(g, k) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    const entries = kind.key(g, p);
    renderValues(dl, Object.fromEntries(entries.map((e) => [e.label, e.value])));
    entries.forEach((e, i) => e.golden && dl.children[i].querySelector("dd").setAttribute("data-golden", e.golden));
    renderValues(restated, kind.restate(g));
    mountCheckers();
  }
  const change = (patch) => {
    Object.assign(g, patch);
    refresh();
  };

  fig.append(
    h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`)),
    h("p", { class: "q-text" }, p.prompt),
    h("p", { class: "q-text" }, p.ask),
    ...(kind.note ? [h("p", { class: "note", html: kind.note(g) })] : []),
    h("div", { class: "given" }, ...kind.editors(g, change)),
    restated,
  );
  // Closed until opened, so practising is not spoiled; the live key (with golden markers) sits inside.
  const key = ctx.sections.answerKey(fig, { title: "Answer key", hint: "Live answer key. Try the problem first, then open this." });
  key.body.append(dl);
  fig.append(checkers);
  refresh();
}

export function buildExam(body, env) {
  const first = problems.filter((p) => p.id === "exam-q4" || p.id === "pb-lstm-slide27");
  const more = problems.filter((p) => !first.includes(p));
  first.forEach((p) => (p.type === "theory" ? theory(body, env, p) : card(body, env, p)));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => (p.type === "theory" ? theory(extra, env, p) : card(extra, env, p)));
}
