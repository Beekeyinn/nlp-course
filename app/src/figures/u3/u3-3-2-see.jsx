import { GatedCell } from "./gated-cell.jsx";

// Grid: columns 290 apart (160 wide box + 130 for packet labels); belt on top, four layers stacked below it.
const COL = [0, 290, 580, 870, 1160];
const H = 96; // every box same height so horizontal arrows stay level
const ROW = { belt: 0, f: 140, i: 280, c: 420, o: 560 };
const MID = (a, b) => (a + b) / 2 - H / 2;
const box = (id, label, sub, col, y, on, lines, extra = {}) => ({ id, label, sub, x: COL[col], y, height: H, on, ...extra, ...lines });

// body = numbers in the box once reached; lines = the box's maths for its dialog. {{x}} fills from bind().
const STAGES = [
  box("stack", "Stack", "[h(t−1), x(t)]", 0, MID(ROW.f, ROW.o), [0], {
    body: { lines: ["[{{hPrev}}, {{x}}]"] },
    title: "Stack",
    lines: [String.raw`$[h_{t-1}, x_t]$ = [{{hPrev}}, {{x}}]`, "The hidden part goes first. All four layers read this one vector."],
  }),
  box("cprev", "C(t−1)", "old cell state", 0, ROW.belt, [], {
    at: 1,
    body: { lines: ["{{cPrev}}"] },
    title: "Old cell state",
    lines: [String.raw`$C_{t-1}$ = {{cPrev}}`, "It rides the belt into the forget multiply."],
  }),
  box("f", "Forget gate f", "σ", 1, ROW.f, [1], {
    body: { lines: ["σ({{f.pre.f}})", "f = {{f.forget}}"] },
    title: "Forget gate",
    lines: [String.raw`$f_t$ = $\sigma$({{f.pre.f}}) = {{f.forget}}`],
  }),
  box("mulf", "f × C(t−1)", "keep", 1, ROW.belt, [1], {
    body: { lines: ["{{f.forget}} × {{cPrev}}", "= {{f.keep}}"] },
    title: "Forget multiply",
    lines: [String.raw`$f_t * C_{t-1}$ = {{f.forget}} × {{cPrev}} = {{f.keep}}`],
  }),
  box("i", "Input gate i", "σ", 1, ROW.i, [2], {
    body: { lines: ["σ({{f.pre.i}})", "i = {{f.input}}"] },
    title: "Input gate",
    lines: [String.raw`$i_t$ = $\sigma$({{f.pre.i}}) = {{f.input}}`],
  }),
  box("cand", "Candidate C̃", "tanh", 1, ROW.c, [2], {
    body: { lines: ["tanh({{f.pre.C}})", "C̃ = {{f.cand}}"] },
    title: "Candidate",
    lines: [String.raw`$\tilde{C}_t$ = tanh({{f.pre.C}}) = {{f.cand}}`, "The candidate is not a gate: it ranges from −1 to 1."],
  }),
  box("muli", "i × C̃", "write", 2, MID(ROW.i, ROW.c), [2], {
    body: { lines: ["{{f.input}} × {{f.cand}}", "= {{f.write}}"] },
    title: "Input multiply",
    lines: [String.raw`$i_t * \tilde{C}_t$ = {{f.input}} × {{f.cand}} = {{f.write}}`],
  }),
  box("add", "+", "kept plus written", 2, ROW.belt, [3], {
    body: { lines: ["{{f.keep}} + {{f.write}}", "= {{f.cell}}"] },
    title: "Cell update",
    lines: [String.raw`$C_t$ = {{f.keep}} + {{f.write}} = {{f.cell}}`],
  }),
  box("cout", "C(t)", "new cell state", 3, ROW.belt, [3, 6], {
    body: { lines: ["{{f.cell}}"] },
    title: "New cell state",
    lines: [String.raw`$C_t$ = {{f.cell}}`, "It leaves the belt here and is copied to the next time step."],
  }),
  box("o", "Output gate o", "σ", 1, ROW.o, [4], {
    body: { lines: ["σ({{f.pre.o}})", "o = {{f.output}}"] },
    title: "Output gate",
    lines: [String.raw`$o_t$ = $\sigma$({{f.pre.o}}) = {{f.output}}`],
  }),
  box("tanh", "tanh C(t)", "squash", 3, ROW.i, [5], {
    body: { lines: ["tanh({{f.cell}})", "= {{f.tanhCell}}"] },
    title: "Tanh of the cell state",
    lines: [String.raw`tanh($C_t$) = tanh({{f.cell}}) = {{f.tanhCell}}`],
  }),
  box("mulo", "o × tanh C(t)", "show", 3, ROW.o, [5], {
    body: { lines: ["{{f.output}} × {{f.tanhCell}}", "= {{f.hidden}}"] },
    title: "Output multiply",
    lines: [String.raw`$h_t$ = $o_t$ * tanh($C_t$) = {{f.output}} × {{f.tanhCell}} = {{f.hidden}}`],
  }),
  box("hout", "h(t)", "new hidden state", 4, ROW.o, [5, 6], {
    body: { lines: ["{{f.hidden}}"] },
    title: "New hidden state",
    lines: [String.raw`$h_t$ = {{f.hidden}}`, "It is copied to the next time step, which uses the same weights."],
  }),
];

const edge = (id, source, target, on, packet, extra = {}) => ({ id, source, target, on, packet, ...extra });

// Arrows light at the step their data moves. The two loops are the copy to the next time step.
const EDGES = [
  edge("s-f", "stack", "f", [1]),
  edge("s-i", "stack", "i", [2]),
  edge("s-c", "stack", "cand", [2]),
  edge("s-o", "stack", "o", [4]),
  edge("c-mf", "cprev", "mulf", [1], "C(t−1) = {{cPrev}}"),
  edge("f-mf", "f", "mulf", [1], "f = {{f.forget}}", { fromSide: "top", toSide: "bottom" }),
  edge("i-mi", "i", "muli", [2], "i = {{f.input}}"),
  edge("c-mi", "cand", "muli", [2], "C̃ = {{f.cand}}"),
  edge("mf-a", "mulf", "add", [3], "kept {{f.keep}}"),
  edge("mi-a", "muli", "add", [3], "written {{f.write}}", { fromSide: "top", toSide: "bottom" }),
  edge("a-c", "add", "cout", [3], "C(t) = {{f.cell}}"),
  edge("c-t", "cout", "tanh", [5], "C(t) = {{f.cell}}", { fromSide: "bottom", toSide: "top" }),
  edge("t-mo", "tanh", "mulo", [5], "{{f.tanhCell}}", { fromSide: "bottom", toSide: "top" }),
  edge("o-mo", "o", "mulo", [5], "o = {{f.output}}"),
  edge("mo-h", "mulo", "hout", [5], "h(t) = {{f.hidden}}"),
  edge("loop-c", "cout", "cprev", [6], "next C(t−1) = {{f.cell}}", { route: "loop", lift: 56 }),
  edge("loop-h", "hout", "stack", [6], "next h(t−1) = {{f.hidden}}", { route: "loop", fromSide: "bottom", toSide: "bottom" }),
];

const GROUPS = [{ id: "belt", label: "Cell state belt", nodeIds: ["cprev", "mulf", "add", "cout"] }];

const item = (name, value) => ({ name, value });
const STACK = item("stack", "[{{hPrev}}, {{x}}]");

// In -> Out strip per step, the same numbers as the boxes.
const DATA = [
  { input: [item("h(t−1)", "{{hPrev}}"), item("x(t)", "{{x}}")], output: [STACK] },
  { input: [STACK, item("C(t−1)", "{{cPrev}}")], output: [item("f", "{{f.forget}}"), item("f × C(t−1)", "{{f.keep}}")] },
  {
    input: [STACK],
    output: [item("i", "{{f.input}}"), item("C̃", "{{f.cand}}"), item("i × C̃", "{{f.write}}")],
  },
  { input: [item("f × C(t−1)", "{{f.keep}}"), item("i × C̃", "{{f.write}}")], output: [item("C(t)", "{{f.cell}}")] },
  { input: [STACK], output: [item("o", "{{f.output}}")] },
  { input: [item("C(t)", "{{f.cell}}"), item("o", "{{f.output}}")], output: [item("tanh C(t)", "{{f.tanhCell}}"), item("h(t)", "{{f.hidden}}")] },
  { input: [item("C(t)", "{{f.cell}}"), item("h(t)", "{{f.hidden}}")], output: [item("next C(t−1)", "{{f.cell}}"), item("next h(t−1)", "{{f.hidden}}")] },
];

export const SPEC = { stages: STAGES, edges: EDGES, groups: GROUPS, data: DATA };

/** See-it figure for 3.3.2: the LSTM cell drawn as the real cell (belt, four layers, multiply and add nodes), seven steps. */
export default function See332({ step = 0, values, animate = true }) {
  return <GatedCell spec={SPEC} step={step} values={values} animate={animate} wrap={false} label="LSTM cell: cell-state belt, four layers, multiply and add nodes" />;
}
