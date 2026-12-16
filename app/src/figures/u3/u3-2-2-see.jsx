import { useMemo } from "react";
import { Unrolled, sub } from "./unrolled.jsx";

const W = 170; // box width: widest body line "∂L/∂h₃ = -1.0694"
const T = [0, 1, 2]; // the three time steps of the worked run
const LAST = 7; // update step

// Rows: 0 forward sweep, 1 backward sweep (loss sits at the right end of it), 2 the shared weight.
// `at` = step that first reaches the box. Dialog lines hold the maths of the box.
const forward = (t) => {
  const n = t + 1;
  const prev = t === 0 ? "{{h0}}" : `{{f.h.${t - 1}}}`;
  return {
    id: `f${n}`,
    label: `Forward t = ${n}`,
    sub: "one tanh step",
    col: t,
    row: 0,
    at: t,
    width: W,
    body: { lines: [`x${sub(n)} = {{f.xs.${t}}}`, `h${sub(n)} = {{f.h.${t}}}`, `slope = {{f.slopes.${t}}}`] },
    title: `Forward, step ${n}`,
    lines: [
      String.raw`$h_${n}$ = tanh({{p.whh}}·${prev} + {{p.wxh}}·({{xs.${t}}}) + {{p.b}}) = {{f.h.${t}}}`,
      String.raw`Slope $1-h_${n}^{2}$ = {{f.slopes.${t}}}, kept for the backward sweep.`,
    ],
  };
};

const backward = (t) => {
  const n = t + 1;
  const prev = t === 0 ? "{{h0}}" : `{{f.h.${t - 1}}}`;
  const back = t === 0 ? [] : [String.raw`$\partial L/\partial h_${t}$ = {{p.whh}}·({{f.delta.${t}}}) = {{f.dh.${t}}} goes on to step ${t}.`];
  return {
    id: `b${n}`,
    label: `Backward t = ${n}`,
    sub: "slope, then weight",
    col: t,
    row: 1,
    at: 6 - t,
    width: W,
    body: { lines: [`∂L/∂h${sub(n)} = {{f.dh.${n}}}`, `δ${sub(n)} = {{f.delta.${t}}}`, `δ${sub(n)}·h${sub(t)} = {{f.terms.${t}}}`] },
    title: `Backward, step ${n}`,
    lines: [
      String.raw`$\delta_${n}$ = {{f.dh.${n}}}·{{f.slopes.${t}}} = {{f.delta.${t}}}`,
      String.raw`$\delta_${n} h_${t}$ = {{f.delta.${t}}}·${prev} = {{f.terms.${t}}}`,
      ...back,
    ],
  };
};

const LOSS = {
  id: "loss",
  label: "Loss",
  sub: "last state against the target",
  col: 3,
  row: 1,
  at: 3,
  width: W,
  body: { lines: ["target y = {{f.y}}", "L = {{f.loss}}", "∂L/∂h₃ = {{f.dh.3}}"] },
  title: "Loss",
  lines: [String.raw`$L=\tfrac{1}{2}(h_3-y)^{2}$ = {{f.loss}}`, String.raw`$\partial L/\partial h_3=h_3-y$ = {{f.h.2}} − {{y}} = {{f.dh.3}}`],
};

// The weight's box changes with the step: a running sum while the terms arrive, then the update.
function weight(step) {
  const k = Math.min(Math.max(step - 3, 1), 3);
  const updating = step >= LAST;
  return {
    id: "w",
    label: "Shared weight wₕₕ",
    sub: updating ? "after the update" : "one weight, every step",
    col: 1,
    row: 2,
    at: 4,
    width: 210,
    body: { lines: updating ? ["gradient = {{f.gW}}", "rate η = {{f.eta}}", "new wₕₕ = {{f.next}}"] : ["wₕₕ = {{f.p.whh}}", `terms added: ${k} of 3`, `running sum = {{f.running.${k - 1}}}`] },
    title: "Shared weight",
    lines: updating
      ? [String.raw`$w_{hh}$ = {{p.whh}} − {{eta}}·({{f.gW}}) = {{f.next}}`, "Loss with the new weight: {{f.lossAfter}}, down from {{f.loss}}."]
      : [String.raw`$\delta_3 h_2$ = {{f.terms.2}}`, String.raw`$\delta_2 h_1$ = {{f.terms.1}}`, String.raw`$\delta_1 h_0$ = {{f.terms.0}}`, `Running sum after ${k} of 3 terms: {{f.running.${k - 1}}}`],
  };
}

const STAGES = [...T.map(forward), LOSS, ...T.map(backward)];

const e = (id, source, target, at, idle, live, extra) => ({ id, source, target, at, idle, live, ...extra });
const EDGES = [
  e("ff1", "f1", "f2", 1, "h₁", "h₁ = {{f.h.0}}"),
  e("ff2", "f2", "f3", 2, "h₂", "h₂ = {{f.h.1}}"),
  e("ffl", "f3", "loss", 3, "h₃", "h₃ = {{f.h.2}}", { fromSide: "right", toSide: "top" }),
  e("bl3", "loss", "b3", 4, "∂L/∂h₃", "∂L/∂h₃ = {{f.dh.3}}", { fromSide: "left", toSide: "right" }),
  e("bb2", "b3", "b2", 5, "wₕₕ·δ₃", "wₕₕ·δ₃ = {{f.dh.2}}", { fromSide: "left", toSide: "right" }),
  e("bb1", "b2", "b1", 6, "wₕₕ·δ₂", "wₕₕ·δ₂ = {{f.dh.1}}", { fromSide: "left", toSide: "right" }),
  ...T.map((t) => e(`tw${t + 1}`, `b${t + 1}`, "w", 6 - t, "term", `term {{f.terms.${t}}}`, { fromSide: "bottom", toSide: "top" })),
];

const LIT = [["f1"], ["ff1", "f2"], ["ff2", "f3"], ["ffl", "loss"], ["bl3", "b3", "tw3", "w"], ["bb2", "b2", "tw2", "w"], ["bb1", "b1", "tw1", "w"], ["w"]];

const GROUPS = [
  { id: "fw", label: "Forward, left to right", nodeIds: ["f1", "f2", "f3"] },
  { id: "bw", label: "Backward, right to left", nodeIds: ["b1", "b2", "b3"] },
];

const item = (name, value) => ({ name, value });
const fwd = (t) => (v) => ({
  inLabel: "In",
  input: [item(`x${sub(t + 1)}`, v.f.xs[t]), item(`h${sub(t)}`, t === 0 ? v.f.h0 : v.f.h[t - 1])],
  output: [item(`h${sub(t + 1)}`, v.f.h[t]), item("slope", v.f.slopes[t])],
});
const back = (t) => (v) => ({
  input: [item(`∂L/∂h${sub(t + 1)}`, v.f.dh[t + 1]), item("slope", v.f.slopes[t])],
  output: [item(`δ${sub(t + 1)}`, v.f.delta[t]), item(`δ${sub(t + 1)}·h${sub(t)}`, v.f.terms[t])],
});
const STRIP = [
  fwd(0),
  fwd(1),
  fwd(2),
  (v) => ({ input: [item("h₃", v.f.h[2]), item("y", v.f.y)], output: [item("L", v.f.loss), item("∂L/∂h₃", v.f.dh[3])] }),
  back(2),
  back(1),
  back(0),
  (v) => ({ input: [item("gradient", v.f.gW), item("wₕₕ", v.f.p.whh), item("η", v.f.eta)], output: [item("new wₕₕ", v.f.next), item("loss", v.f.lossAfter)] }),
];

/** See-it figure for 3.2.2: three forward steps, the loss, three backward steps right to left, and the update of the shared weight. */
export default function See322({ step = 0, values, animate = true }) {
  const stages = useMemo(() => [...STAGES, weight(step)], [step]);
  return (
    <Unrolled
      stages={stages}
      edges={EDGES}
      lit={LIT}
      strip={STRIP}
      groups={GROUPS}
      step={step}
      values={values}
      animate={animate}
      gap={140}
      rowGap={52}
      label="Backpropagation through time: forward sweep, loss, backward sweep and the shared weight"
    />
  );
}
