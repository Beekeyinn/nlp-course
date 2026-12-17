import { GatedCell } from "./gated-cell.jsx";

// Grid: columns 290 apart (160 wide box + 130 for packet labels). Top row = the h(t−1) path; gates and candidate below it.
const COL = [0, 290, 580, 870, 1160];
const H = 96; // every box same height so horizontal arrows stay level
const ROW = { top: 0, z: 156, r: 312 };
const box = (id, label, sub, col, y, on, rest) => ({ id, label, sub, x: COL[col], y, height: H, on, ...rest });

// body = numbers in the box once reached; lines = the box's maths for its dialog. {{x}} fills from bind().
const STAGES = [
  box("hprev", "h(t−1)", "old state", 0, ROW.top, [0], {
    body: { lines: ["{{hPrev}}"] },
    title: "Old state",
    lines: [String.raw`$h_{t-1}$ = {{hPrev}}`, "It travels along the top row, past the gates and the candidate, to the blend."],
  }),
  box("stack", "Stack", "[h(t−1), x(t)]", 0, 234, [0], {
    body: { lines: ["[{{hPrev}}, {{x}}]"] },
    title: "Stack",
    lines: [String.raw`$[h_{t-1}, x_t]$ = [{{hPrev}}, {{x}}]`, "Both gates read this one vector."],
  }),
  box("z", "Update gate z", "σ", 1, ROW.z, [1], {
    body: { lines: ["σ({{f.zPre}})", "z = {{f.z}}"] },
    title: "Update gate",
    lines: [String.raw`$\gatehi{z_t}=\sigma({{p.zh}}\cdot{{hPrev}}+{{p.zx}}\cdot{{x}})=\sigma({{f.zPre}})={{f.z}}$`, "The update gate waits for the blend at the end."],
  }),
  box("r", "Reset gate r", "σ", 1, ROW.r, [1], {
    body: { lines: ["σ({{f.rPre}})", "r = {{f.r}}"] },
    title: "Reset gate",
    lines: [String.raw`$\gatehi{r_t}=\sigma({{p.rh}}\cdot{{hPrev}}+{{p.rx}}\cdot{{x}})=\sigma({{f.rPre}})={{f.r}}$`, "The reset gate goes to the next box, r × h(t−1)."],
  }),
  box("mulr", "r × h(t−1)", "reset state", 2, ROW.r, [2], {
    body: { lines: ["{{f.r}} × {{hPrev}}", "= {{f.rh}}"] },
    title: "Reset state",
    lines: [String.raw`$\gatehi{r_t}\cdot h_{t-1}$ = {{f.r}}·{{hPrev}} = {{f.rh}}`],
  }),
  box("cand", "Candidate h̃", "tanh", 3, ROW.r, [3], {
    body: { lines: ["tanh({{f.candPre}})", "h̃ = {{f.cand}}"] },
    title: "Candidate",
    lines: [String.raw`$\tilde h_t=\tanh({{p.ch}}\cdot{{f.rh}}+{{p.cx}}\cdot{{x}})=\tanh({{f.candPre}})={{f.cand}}$`, "The candidate reads the reset state and the input."],
  }),
  box("keep", "(1−z) × h(t−1)", "keep", 1, ROW.top, [4], {
    body: { lines: ["{{f.keep}} × {{hPrev}}", "= {{f.keepPart}}"] },
    title: "Kept part",
    lines: [String.raw`$(1-\gatehi{z_t})\,h_{t-1}$ = {{f.keep}}·{{hPrev}} = {{f.keepPart}}`],
  }),
  box("write", "z × h̃", "write", 3, ROW.z, [4], {
    body: { lines: ["{{f.z}} × {{f.cand}}", "= {{f.writePart}}"] },
    title: "Written part",
    lines: [String.raw`$\gatehi{z_t}\,\tilde h_t$ = {{f.z}}·{{f.cand}} = {{f.writePart}}`],
  }),
  box("blend", "+", "kept plus written", 3, ROW.top, [4], {
    body: { lines: ["{{f.keepPart}} + {{f.writePart}}", "= {{f.h}}"] },
    title: "New state",
    lines: [
      String.raw`$h_t=(1-\gatehi{z_t})\,h_{t-1}+\gatehi{z_t}\,\tilde h_t$`,
      "{{f.keepPart}} + {{f.writePart}} = {{f.h}}",
    ],
  }),
  box("hout", "h(t)", "new state", 4, ROW.top, [4], {
    body: { lines: ["{{f.h}}"] },
    title: "New state out",
    lines: [String.raw`$h_t$ = {{f.h}}`, "It is copied to the next time step, which uses the same weights."],
  }),
];

const edge = (id, source, target, on, packet, extra = {}) => ({ id, source, target, on, packet, ...extra });

// Arrows light at the step their data moves. Dashed arrows skip the box between; the loop is the copy to the next step.
const EDGES = [
  edge("h-s", "hprev", "stack", [0], "h(t−1) = {{hPrev}}", { fromSide: "bottom", toSide: "top" }),
  edge("s-z", "stack", "z", [1]),
  edge("s-r", "stack", "r", [1]),
  edge("s-mr", "stack", "mulr", [2], "h(t−1) = {{hPrev}}", { route: "skip", fromSide: "bottom", toSide: "bottom" }),
  edge("r-mr", "r", "mulr", [2], "r = {{f.r}}"),
  edge("mr-c", "mulr", "cand", [3], "{{f.rh}}"),
  edge("s-c", "stack", "cand", [3], "x = {{x}}", { route: "skip", fromSide: "bottom", toSide: "bottom", lift: 56 }),
  edge("z-k", "z", "keep", [4], "1 − z = {{f.keep}}", { fromSide: "top", toSide: "bottom" }),
  edge("h-k", "hprev", "keep", [4], "h(t−1) = {{hPrev}}"),
  edge("z-w", "z", "write", [4], "z = {{f.z}}"),
  edge("c-w", "cand", "write", [4], "h̃ = {{f.cand}}", { fromSide: "top", toSide: "bottom" }),
  edge("k-b", "keep", "blend", [4], "kept {{f.keepPart}}", { route: "skip", fromSide: "right", toSide: "left" }),
  edge("w-b", "write", "blend", [4], "written {{f.writePart}}", { fromSide: "top", toSide: "bottom" }),
  edge("b-h", "blend", "hout", [4], "h(t) = {{f.h}}"),
  edge("loop-h", "hout", "hprev", [4], "next h(t−1) = {{f.h}}", { route: "loop", lift: 40 }),
];

const item = (name, value) => ({ name, value });
const STACK = item("stack", "[{{hPrev}}, {{x}}]");

// In -> Out strip per step, the same numbers as the boxes.
const DATA = [
  { input: [item("h(t−1)", "{{hPrev}}"), item("x(t)", "{{x}}")], output: [STACK] },
  { input: [STACK], output: [item("z", "{{f.z}}"), item("r", "{{f.r}}")] },
  { input: [item("r", "{{f.r}}"), item("h(t−1)", "{{hPrev}}")], output: [item("r × h(t−1)", "{{f.rh}}")] },
  { input: [item("r × h(t−1)", "{{f.rh}}"), item("x(t)", "{{x}}")], output: [item("h̃", "{{f.cand}}")] },
  {
    input: [item("z", "{{f.z}}"), item("h(t−1)", "{{hPrev}}"), item("h̃", "{{f.cand}}")],
    output: [item("(1−z) × h(t−1)", "{{f.keepPart}}"), item("z × h̃", "{{f.writePart}}"), item("h(t)", "{{f.h}}")],
  },
];

export const SPEC = { stages: STAGES, edges: EDGES, groups: [], data: DATA };

/** See-it figure for 3.3.3: one GRU step drawn as the real unit (two gates, reset multiply, candidate, blend, h(t−1) path), five steps. */
export default function See333({ step = 0, values, animate = true }) {
  return <GatedCell spec={SPEC} step={step} values={values} animate={animate} wrap={false} label="GRU step: update gate, reset gate, candidate and blend, with the h(t−1) path" />;
}
