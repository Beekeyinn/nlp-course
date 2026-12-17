import { useMemo } from "react";
import { BOX_W } from "../flowGeometry.js";
import { Unrolled, sub } from "./unrolled.jsx";

// Grid: row 0 fwd, row 1 loss + bwd (right to left), row 2 weight under b2. Edge = straight or one elbow. Sizes fixed: same layout every step.
const N = 3; // time steps. One count: ids, h₃, b3 text stay literal
const T = Array.from({ length: N }, (_, t) => t);
const BACK = [...T].reverse(); // bwd order = data flow = tab order
const UPDATE = 2 * N + 1; // step: N fwd, loss, N bwd, then update
const W = 152; // box: widest line "target y = 0.5000" 122px + pad + 3px lit border
const WW = 190; // weight box: widest sub "one weight, every step" 158px + pad + border
const H = 108; // all boxes: edge ends line up
const G = 140; // gap 132 (P - BOX_W) holds widest bwd chip: ∂L/∂h₃ ~124px, wₕₕ·δ₃ ~119px. Bwd skip crossesGap: tests guard
const P = W + G; // col pitch. StageFlow col floor BOX_W, so gap = P - BOX_W
export const GAP = P - BOX_W;
const ROW_GAP = 60; // air between rows: term elbows + chips clear boxes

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
    height: H,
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
    sub: "slope, then wₕₕ",
    col: t,
    row: 1,
    at: 2 * N - t,
    width: W,
    height: H,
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
  sub: "h₃ against target",
  col: N,
  row: 1,
  at: N,
  width: W,
  height: H,
  body: { lines: ["target y = {{f.y}}", "L = {{f.loss}}", "∂L/∂h₃ = {{f.dh.3}}"] },
  title: "Loss",
  lines: [String.raw`$L=\tfrac{1}{2}(h_3-y)^{2}$ = {{f.loss}}`, String.raw`$\partial L/\partial h_3=h_3-y$ = {{f.h.2}} − {{y}} = {{f.dh.3}}`],
};

// Weight box per step: running sum while terms arrive, then update.
export function weight(step) {
  const k = Math.min(Math.max(step - N, 1), N);
  const updating = step >= UPDATE;
  return {
    id: "w",
    label: "Shared weight wₕₕ",
    sub: updating ? "after the update" : "one weight, every step",
    col: N + 1, // own col: col 1 stays box width
    // ponytail: x hand-set under b2, not col-relative. Holds while crossesGap chips (ff1, ff2) <= GAP - 24 = 108px, ~13 ch (today 11 ch, 88px): past it StageFlow widens cols, w drifts off b2.
    x: P + (W - WW) / 2,
    row: 2,
    at: N + 1,
    width: WW,
    height: H,
    body: { lines: updating ? ["gradient = {{f.gW}}", "rate η = {{f.eta}}", "new wₕₕ = {{f.next}}"] : ["wₕₕ = {{f.p.whh}}", `terms added: ${k} of ${N}`, `running sum = {{f.running.${k - 1}}}`] },
    title: "Shared weight",
    lines: updating
      ? [String.raw`$w_{hh}$ = {{p.whh}} − {{eta}}·({{f.gW}}) = {{f.next}}`, "Loss with the new weight: {{f.lossAfter}}, down from {{f.loss}}."]
      : [String.raw`$\delta_3 h_2$ = {{f.terms.2}}`, String.raw`$\delta_2 h_1$ = {{f.terms.1}}`, String.raw`$\delta_1 h_0$ = {{f.terms.0}}`, `Running sum after ${k} of ${N} terms: {{f.running.${k - 1}}}`],
  };
}

export const STAGES = [...T.map(forward), LOSS, ...BACK.map(backward)];

const e = (id, source, target, at, idle, live, extra) => ({ id, source, target, at, idle, live, ...extra });
// elbow = one bend, perpendicular sides. Terms: b3 down then left, b2 straight down, b1 down then right.
const elbow = (fromSide, toSide) => ({ route: "elbow", fromSide, toSide });
export const EDGES = [
  e("ff1", "f1", "f2", 1, "h₁", "h₁ = {{f.h.0}}"),
  e("ff2", "f2", "f3", 2, "h₂", "h₂ = {{f.h.1}}"),
  e("ffl", "f3", "loss", N, "h₃", "h₃ = {{f.h.2}}", elbow("right", "top")),
  e("bl3", "loss", "b3", N + 1, "∂L/∂h₃", "∂L/∂h₃ = {{f.dh.3}}", { fromSide: "left", toSide: "right" }),
  e("bb2", "b3", "b2", N + 2, "wₕₕ·δ₃", "wₕₕ·δ₃ = {{f.dh.2}}", { fromSide: "left", toSide: "right" }),
  e("bb1", "b2", "b1", N + 3, "wₕₕ·δ₂", "wₕₕ·δ₂ = {{f.dh.1}}", { fromSide: "left", toSide: "right" }),
  ...BACK.map((t) => e(`tw${t + 1}`, `b${t + 1}`, "w", 2 * N - t, "term", `term {{f.terms.${t}}}`, t === 1 ? { fromSide: "bottom", toSide: "top" } : elbow("bottom", t === 0 ? "left" : "right"))),
];

const LIT = [["f1"], ["ff1", "f2"], ["ff2", "f3"], ["ffl", "loss"], ["bl3", "b3", "tw3", "w"], ["bb2", "b2", "tw2", "w"], ["bb1", "b1", "tw1", "w"], ["w"]];

const GROUPS = [
  { id: "fw", label: "Forward, left to right", nodeIds: ["f1", "f2", "f3"] },
  { id: "bw", label: "Backward, right to left", nodeIds: ["b3", "b2", "b1"] },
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

/** See-it 3.2.2: forward sweep, loss, backward sweep right to left, shared-weight update. */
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
      gap={GAP}
      rowGap={ROW_GAP}
      wrap={false}
      label="Backpropagation through time: forward sweep, loss, backward sweep and the shared weight"
    />
  );
}
