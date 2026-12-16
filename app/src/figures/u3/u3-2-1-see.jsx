import { Unrolled, sub } from "./unrolled.jsx";

const W = 150; // box width: widest body line "new h₃ = -0.5694"
const X0 = 0; // folded cell column
const XU = W + 90; // first unrolled column, past the folded view
const PITCH = W + 100; // one step to the next; room for "h₁ = 0.7616" on the arrow
const T = [0, 1, 2]; // the three time steps of the worked run
const xAt = (t) => XU + t * PITCH;

// Rows: 0 output, 1 cell, 2 input. Folded view = one cell with a loop on its left; unrolled view = three copies of it.
// `at` = step that first reaches the box (its numbers appear then). Dialog lines hold the maths of the cell.
const hPrev = (t) => (t === 0 ? "{{f.h0}}" : `{{f.h.${t - 1}}}`);

const FOLDED = [
  { id: "fx", label: "Input xₜ", sub: "one input per step", x: X0, row: 2, at: 0, width: W },
  {
    id: "fcell",
    label: "Cell",
    sub: "reused every step",
    x: X0,
    row: 1,
    at: 0,
    width: W,
    body: { lines: ["wₕₕ = {{f.whh}}", "wₓₕ = {{f.wxh}}", "b = {{f.b}}"] },
    title: "Cell weights",
    lines: [String.raw`$w_{hh}$ = {{whh}}, $w_{xh}$ = {{wxh}}, $b$ = {{b}}`, "The loop sends the new memory back in as the old memory."],
  },
  { id: "fh", label: "Output hₜ", sub: "memory after the step", x: X0, row: 0, at: 0, width: W },
];

const unrolled = (t) => {
  const n = t + 1;
  return [
    { id: `ux${n}`, label: `Input x${sub(n)}`, op: "next input", out: `{{f.xs.${t}}}`, x: xAt(t), row: 2, at: 1, width: W },
    {
      id: `uc${n}`,
      label: `Cell t = ${n}`,
      sub: "same weights",
      x: xAt(t),
      row: 1,
      at: 2 + t,
      width: W,
      body: { lines: [`old h${sub(t)} = ${hPrev(t)}`, `sum a${sub(n)} = {{f.a.${t}}}`, `new h${sub(n)} = {{f.h.${t}}}`] },
      title: `Cell, step ${n}`,
      lines: [
        String.raw`$a_${n}$ = {{whh}}·${hPrev(t)} + {{wxh}}·{{xs.${t}}} + {{b}} = {{f.a.${t}}}`,
        String.raw`$h_${n}$ = tanh({{f.a.${t}}}) = {{f.h.${t}}}`,
      ],
    },
    { id: `uh${n}`, label: `Output h${sub(n)}`, op: "read out", out: `{{f.h.${t}}}`, x: xAt(t), row: 0, at: 2 + t, width: W },
  ];
};

const STAGES = [...FOLDED, ...T.flatMap(unrolled)];

const same = (s) => ({ idle: s, live: s, at: 0 });
const EDGES = [
  { id: "fex", source: "fx", target: "fcell", fromSide: "top", toSide: "bottom", ...same("xₜ") },
  { id: "feh", source: "fcell", target: "fh", fromSide: "top", toSide: "bottom", ...same("hₜ") },
  { id: "floop", source: "fcell", target: "fcell", route: "loop", fromSide: "left", toSide: "left", lift: 22, ...same("hₜ₋₁") },
  ...T.flatMap((t) => {
    const n = t + 1;
    return [
      { id: `ex${n}`, source: `ux${n}`, target: `uc${n}`, fromSide: "top", toSide: "bottom", idle: `x${sub(n)}`, live: `x${sub(n)} = {{f.xs.${t}}}`, at: 2 + t },
      { id: `eo${n}`, source: `uc${n}`, target: `uh${n}`, fromSide: "top", toSide: "bottom", idle: `h${sub(n)}`, live: `h${sub(n)} = {{f.h.${t}}}`, at: 2 + t },
      ...(t < 2 ? [{ id: `r${n}`, source: `uc${n}`, target: `uc${n + 1}`, idle: `h${sub(n)}`, live: `h${sub(n)} = {{f.h.${t}}}`, at: 3 + t }] : []),
    ];
  }),
];

// Ids lit at each step: the folded cell, the unrolled copies, then one time step at a time.
const lit = (t) => [`ux${t + 1}`, `ex${t + 1}`, ...(t > 0 ? [`r${t}`] : []), `uc${t + 1}`, `eo${t + 1}`, `uh${t + 1}`];
const LIT = [["fx", "fex", "fcell", "floop", "feh", "fh"], ["ux1", "ux2", "ux3", "r1", "r2"], lit(0), lit(1), lit(2)];

const GROUPS = [
  { id: "folded", label: "Folded", nodeIds: ["fx", "fcell", "fh"] },
  { id: "unrolled", label: "Unrolled", nodeIds: T.flatMap((t) => [`ux${t + 1}`, `uc${t + 1}`, `uh${t + 1}`]) },
];

const item = (name, value) => ({ name, value });
const run = (t) => (v) => ({
  inLabel: `Step ${t + 1} in`,
  outLabel: "Out",
  input: [item(`x${sub(t + 1)}`, v.f.xs[t]), item(`h${sub(t)}`, t === 0 ? v.f.h0 : v.f.h[t - 1])],
  output: [item(`a${sub(t + 1)}`, v.f.a[t]), item(`h${sub(t + 1)}`, v.f.h[t])],
});
const STRIP = [
  (v) => ({ inLabel: "Same in every copy", input: [item("wₕₕ", v.f.whh), item("wₓₕ", v.f.wxh), item("b", v.f.b)], outLabel: "Loops back", output: [{ value: "hₜ comes back as hₜ₋₁ of the next step" }] }),
  (v) => ({ inLabel: "Inputs", input: v.f.xs.map((x, t) => item(`x${sub(t + 1)}`, x)), outLabel: "Copies", output: [{ value: `${v.xs.length} copies, one set of weights` }] }),
  run(0),
  run(1),
  run(2),
];

/** See-it figure for 3.2.1: one cell folded with its loop, and the same cell unrolled over three inputs, run one step at a time. */
export default function See321({ step = 0, values, animate = true }) {
  return (
    <Unrolled
      stages={STAGES}
      edges={EDGES}
      lit={LIT}
      strip={STRIP}
      groups={GROUPS}
      step={step}
      values={values}
      animate={animate}
      gap={100}
      rowGap={44}
      label="A recurrent cell folded with its loop, then unrolled over three inputs"
    />
  );
}
