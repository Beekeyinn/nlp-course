// BPTT step-through for a scalar vanilla RNN over three steps (the slides' h1, h2, h3). Numbers: js/core rnnBptt.
import { rnnBptt, scalarRnn } from "../../core/lstm.js";
import { h, T, dfn, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { RNN_IN, RNN_P } from "./params.js";
import { controls, field } from "../../ui/forms.js";
import { num } from "./util.js";

const f4 = (x) => fmt(x, 4);
const par = (x) => (x < 0 ? `(${num(x)})` : num(x));
const run = (p, xs, h0, y) => rnnBptt(scalarRnn(p), xs.map((x) => [x]), [h0], [y]);

function stepsFor({ p, xs, h0, y, eta }) {
  const r = run(p, xs, h0, y);
  const T3 = xs.length;
  const hs = r.steps.map((s) => s.h[0]);
  const slope = r.steps.map((s) => s.slope[0]);
  const dh = r.dh.map((v) => v[0]); // dL/dh_t, t = 0..T
  const term = r.terms.map((m) => m[0][0]); // effect of time k on dL/dW_hh
  const upd = { whh: p.whh - eta * r.gWhh[0][0], wxh: p.wxh - eta * r.gWxh[0][0], b: p.b - eta * r.gb[0] };
  const after = run(upd, xs, h0, y);
  const steps = [
    {
      label: "1. Forward",
      caption: "Run the network forward and remember every h(t) and its tanh slope 1 − h². The loss compares the last state with the target.",
      latex: T`${hs.map((v, i) => T`\hid{h_${i + 1}}=${f4(v)}`).join(",\\;")},\qquad L=\tfrac12(\hid{h_${T3}}-y)^2=${f4(r.loss)}`,
      values: { ...Object.fromEntries(hs.map((v, i) => [`h(${i + 1})`, v])), "slope 1−h² at t=3": slope[T3 - 1], loss: r.loss },
      highlight: "loss",
    },
    {
      label: `2. Start at t = ${T3}`,
      caption: `The loss depends on h(${T3}) directly: ∂L/∂h(${T3}) = h(${T3}) − y.`,
      latex: T`\grad{\frac{\partial L}{\partial h_${T3}}}=h_${T3}-y=${f4(hs[T3 - 1])}-${par(y)}=${f4(dh[T3])}`,
      values: { [`∂L/∂h(${T3})`]: dh[T3] },
      highlight: `∂L/∂h(${T3})`,
    },
  ];
  for (let t = T3; t >= 2; t--) {
    const factor = p.whh * slope[t - 1];
    steps.push({
      label: `${steps.length + 1}. Back to t = ${t - 1}`,
      caption: `Go one step back: multiply by the tanh slope of step ${t}, then by W_hh. This factor, ${f4(factor)}, is applied at every step back, so the gradient ${Math.abs(factor) < 1 ? "shrinks" : "grows"}.`,
      latex: T`\grad{\frac{\partial L}{\partial h_${t - 1}}}=\grad{\frac{\partial L}{\partial h_${t}}}\cdot(1-h_${t}^2)\cdot W_{hh}=${f4(dh[t])}\cdot${f4(slope[t - 1])}\cdot${par(p.whh)}=${f4(dh[t - 1])}`,
      values: { [`slope at t=${t}`]: slope[t - 1], "factor W_hh·slope": factor, [`∂L/∂h(${t - 1})`]: dh[t - 1] },
      highlight: `∂L/∂h(${t - 1})`,
    });
  }
  steps.push(
    {
      label: `${steps.length + 1}. Effect at each time`,
      caption: "W_hh is used at every step, so its gradient is the sum of one term per step: the effect at time 3, plus at time 2, plus at time 1.",
      latex: T`\frac{\partial L}{\partial W_{hh}}=\sum_{k=1}^{${T3}}\grad{\frac{\partial L}{\partial h_k}}(1-h_k^2)\,h_{k-1}=${term.map((v) => par(+v.toFixed(4))).reverse().join("+")}=${f4(r.gWhh[0][0])}`,
      values: { ...Object.fromEntries(term.map((v, i) => [`effect at time ${i + 1}`, v]).reverse()), "∂L/∂W_hh": r.gWhh[0][0] },
      highlight: "∂L/∂W_hh",
    },
    {
      label: `${steps.length + 2}. Update`,
      caption: `Gradient descent moves each weight a little against its gradient. With learning rate ${num(eta)}, the loss goes from ${f4(r.loss)} to ${f4(after.loss)}.`,
      latex: T`W_{hh}\leftarrow W_{hh}-\eta\frac{\partial L}{\partial W_{hh}}=${num(p.whh)}-${num(eta)}\cdot${par(+r.gWhh[0][0].toFixed(4))}=${f4(upd.whh)}`,
      values: { "new W_hh": upd.whh, "new W_xh": upd.wxh, "new b": upd.b, "loss before": r.loss, "loss after": after.loss },
      highlight: "loss after",
    },
  );
  return steps;
}

export function buildBptt(body, env) {
  const st = store({ p: { ...RNN_P }, xs: [...RNN_IN.xs], h0: RNN_IN.h0, y: RNN_IN.y, eta: 0.5 });
  const fig = env.visual(body, "bptt", {
    title: "Backpropagation through time, by hand",
    caption: `${dfn("bptt", "BPTT")} is the ${dfn("chain rule")} on the unrolled network: the ${dfn("gradient")} flows backward from the ${dfn("loss")} to the first step. Three steps, scalar weights, so every number can be checked by hand.`,
  });
  const set = (patch) => st.set(patch);
  const ed = controls(
    field("W_hh", RNN_P.whh, (whh) => set({ p: { ...st.get().p, whh } })),
    field("W_xh", RNN_P.wxh, (wxh) => set({ p: { ...st.get().p, wxh } })),
    field("b", RNN_P.b, (b) => set({ p: { ...st.get().p, b } })),
    ...RNN_IN.xs.map((v, i) => field(`x(${i + 1})`, v, (x) => set({ xs: st.get().xs.map((o, k) => (k === i ? x : o)) }))),
    field("target y", RNN_IN.y, (y) => set({ y })),
    field("learning rate η", 0.5, (eta) => set({ eta })),
  );
  const root = h("div");
  const sum = h("dl", { class: "st-values" });
  fig.append(ed, root, h("p", { class: "mini-h" }, "Result for the numbers above"), sum);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(st.get()));
  // Summary does not depend on the step shown, so every input changes a visible number
  const paint = (s) => {
    const r = run(s.p, s.xs, s.h0, s.y);
    const after = run({ whh: s.p.whh - s.eta * r.gWhh[0][0], wxh: s.p.wxh - s.eta * r.gWxh[0][0], b: s.p.b - s.eta * r.gb[0] }, s.xs, s.h0, s.y);
    renderValues(sum, { "loss L": r.loss, "∂L/∂W_hh": r.gWhh[0][0], "∂L/∂W_xh": r.gWxh[0][0], "∂L/∂b": r.gb[0], "loss after one update": after.loss }, ["loss after one update"]);
  };
  paint(st.get());
  const off = st.on((s) => {
    stepper.setSteps(stepsFor(s));
    paint(s);
  });
  env.track(() => {
    off();
    stepper.destroy();
  });
}
