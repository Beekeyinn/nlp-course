import { Unrolled, perStep, sub } from "./unrolled.jsx";

const W = 150; // box width: widest body line "reads x′₁ = 0.5000"
// One row, left to right: encoder steps t = 1..m, the context, decoder step 1, the output token, decoder step 2.
// `at` = step that first reaches the box (its numbers appear then). Dialog lines hold the maths of the box.
const gateLine = (p) => String.raw`$f$ = {{f.${p}.f}}, $i$ = {{f.${p}.i}}, $\tilde C$ = {{f.${p}.cand}}, $o$ = {{f.${p}.o}}`;

const ENCODER = perStep(3, (t) => {
  const n = t + 1;
  const p = `enc.${t}`;
  return {
    id: `e${n}`,
    label: `Encoder t = ${n}`,
    sub: "same weights",
    at: t,
    width: W,
    body: { lines: [`reads x${sub(n)} = {{f.${p}.x}}`, `C${sub(n)} = {{f.${p}.c}}`, `h${sub(n)} = {{f.${p}.h}}`] },
    title: `Encoder step ${n}`,
    lines: [
      String.raw`$z$ = [{{f.${p}.hPrev}}, {{f.${p}.x}}]`,
      gateLine(p),
      String.raw`$\cell{C_${n}}$ = {{f.${p}.c}}`,
      String.raw`$\hid{h_${n}}$ = {{f.${p}.h}}`,
    ],
  };
});

const decoder = (key, n, at, col, from) => ({
  id: `d${n}`,
  label: `Decoder step ${n}`,
  sub: n === 1 ? "from the context" : "from step 1",
  col,
  at,
  width: W,
  body: { lines: [`reads x′${sub(n)} = {{f.${n === 1 ? "decX" : "decX2"}}}`, `C′${sub(n)} = {{f.${key}.c}}`, `h′${sub(n)} = {{f.${key}.h}}`] },
  title: `Decoder step ${n}`,
  lines: [
    `Input {{f.${n === 1 ? "decX" : "decX2"}}}, starting from (${from}).`,
    gateLine(key),
    String.raw`$\cell{C'_${n}}$ = {{f.${key}.c}}`,
    String.raw`$\hid{h'_${n}}$ = {{f.${key}.h}}`,
  ],
});

const STAGES = [
  ...ENCODER,
  {
    id: "ctx",
    label: "Context",
    op: "[2 nₕ]",
    out: "(hₘ, Cₘ), m = 3",
    col: 3,
    at: 3,
    width: W,
    body: { lines: ["h₃ = {{f.ctxH}}", "C₃ = {{f.ctxC}}", "size {{f.ctxSize}} numbers"] },
    title: "Context vector",
    lines: [
      String.raw`context = ($\hid{h_3}$, $\cell{C_3}$) = ({{f.ctxH}}, {{f.ctxC}})`,
      String.raw`A real encoder with $n_h$ = {{nh}} passes {{nh}} + {{nh}} = {{ctxSize}} numbers, for {{shortInput}} tokens or {{longInput}}.`,
    ],
  },
  decoder("dec", 1, 4, 4, "{{f.ctxH}}, {{f.ctxC}}"),
  {
    id: "out",
    label: "Output token",
    sub: "linear layer",
    col: 5,
    at: 5,
    width: W,
    body: { lines: ["scores: [|V|]", "best word is chosen"] },
    title: "Output token",
    lines: [
      String.raw`The decoder state $\hid{h'_1}$ = {{f.dec.h}} goes through a linear layer.`,
      String.raw`It gives one score for each of the $|V|$ words; the best word is the first output token.`,
    ],
  },
  decoder("dec2", 2, 6, 6, "{{f.dec.h}}, {{f.dec.c}}"),
];

const e = (id, source, target, at, idle, live, extra) => ({ id, source, target, at, idle, live, ...extra });
const EDGES = [
  e("ee1", "e1", "e2", 1, "(h₁, C₁)", "({{f.enc.0.h}}, {{f.enc.0.c}})"),
  e("ee2", "e2", "e3", 2, "(h₂, C₂)", "({{f.enc.1.h}}, {{f.enc.1.c}})"),
  e("ee3", "e3", "ctx", 3, "(h₃, C₃)", "({{f.ctxH}}, {{f.ctxC}})"),
  e("ec", "ctx", "d1", 4, "context", "{{f.ctxSize}} numbers"),
  e("eo", "d1", "out", 5, "h′₁", "h′₁ = {{f.dec.h}}"),
  // Feedback: the chosen token is the next input. Arc over the boxes, not along them.
  e("loop", "out", "d2", 6, "token", "token is x′₂ = {{f.decX2}}", { route: "loop", fromSide: "top", toSide: "top" }),
  // The decoder's own state passes on beneath.
  e("skip", "d1", "d2", 6, "(h′₁, C′₁)", "({{f.dec.h}}, {{f.dec.c}})", { route: "skip", fromSide: "bottom", toSide: "bottom" }),
];

const LIT = [["e1"], ["ee1", "e2"], ["ee2", "e3"], ["ee3", "ctx"], ["ec", "d1"], ["eo", "out"], ["loop", "skip", "d2"]];

const GROUPS = [
  { id: "enc", label: "Encoder", nodeIds: ["e1", "e2", "e3"] },
  { id: "dec", label: "Decoder", nodeIds: ["d1", "out", "d2"] },
];

const item = (name, value) => ({ name, value });
const enc = (t) => (v) => {
  const s = v.f.enc[t];
  return { input: [item(`x${sub(t + 1)}`, s.x), item(`h${sub(t)}`, s.hPrev), item(`C${sub(t)}`, s.cPrev)], output: [item(`C${sub(t + 1)}`, s.c), item(`h${sub(t + 1)}`, s.h)] };
};
const STRIP = [
  enc(0),
  enc(1),
  enc(2),
  (v) => ({ input: [item("h₃", v.f.ctxH), item("C₃", v.f.ctxC)], output: [item("context", `${v.ctxSize} numbers, for any input length`)] }),
  (v) => ({ input: [item("x′₁", v.f.decX), item("h₃", v.f.ctxH), item("C₃", v.f.ctxC)], output: [item("C′₁", v.f.dec.c), item("h′₁", v.f.dec.h)] }),
  (v) => ({ input: [item("h′₁", v.f.dec.h)], output: [{ value: "one score per word" }, { value: "best word is the output token" }] }),
  (v) => ({ input: [item("x′₂", v.f.decX2), item("h′₁", v.f.dec.h), item("C′₁", v.f.dec.c)], output: [item("C′₂", v.f.dec2.c), item("h′₂", v.f.dec2.h)] }),
];

/** See-it figure for 3.4.2: each encoder step, the context, decoder step 1, the output token fed back, decoder step 2. */
export default function See342({ step = 0, values, animate = true }) {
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
      gap={130}
      label="Encoder-decoder: encoder steps, context, and decoder steps with the output fed back"
    />
  );
}
