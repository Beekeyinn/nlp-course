import { useMemo } from "react";
import { StageFlow } from "../StageFlow.jsx";
import { lit, sizeOf } from "./transformer-block.jsx";

const GAP = 96; // fits "pair 0: 1×2" beside the arrow
const ROW_GAP = 32;
const MID = 9; // row of the boxes centred between the two pair lanes: keeps them out of the lane row heights

// Position-code boxes, then the embedding joins: pick pairs, angles, two pair lanes, assemble, add the embedding.
// at = step that reaches a box; edges light with the box they feed. lines = the box's maths for the dialog.
const STAGES = [
  {
    id: "pick",
    label: "Pick pairs",
    col: 0,
    row: MID,
    at: 0,
    op: "d ÷ 2 pairs",
    out: "{{pairs}} pairs, d = {{d}}",
    title: "Pick pairs",
    body: { lines: ["i = 0: ÷ {{g.divisors.0}}", "i = 1: ÷ {{g.divisors.1}}"] },
    lines: [
      String.raw`$d_{\text{model}}$ = {{d}}, so {{pairs}} pairs, each with a sine and a cosine`,
      String.raw`divisor = $ {{base}}^{2i/d}$`,
      String.raw`$i$ = 0: {{g.divisors.0}}`,
      String.raw`$i$ = 1: {{g.divisors.1}}`,
    ],
  },
  {
    id: "angles",
    label: "Angles",
    col: 1,
    row: MID,
    at: 1,
    op: "pos ÷ divisor",
    out: "position {{pos}}",
    title: "Angles",
    body: { lines: ["θ₀ = {{g.angles.0}}", "θ₁ = {{g.angles.1}}"] },
    lines: [
      String.raw`$\theta_0$ = {{pos}} / {{g.divisors.0}} = {{g.angles.0}} radians`,
      String.raw`$\theta_1$ = {{pos}} / {{g.divisors.1}} = {{g.angles.1}} radians`,
    ],
  },
  {
    id: "pair0",
    label: "Pair 0",
    col: 2,
    row: 0,
    at: 2,
    op: "sin, cos of θ₀",
    out: "sine, cosine",
    title: "Pair 0",
    body: (v) => ({ grid: [[v.f.pe[0], v.f.pe[1]]], gridLabel: "Pair 0: sine, then cosine" }),
    lines: [String.raw`$\sin {{g.angles.0}}$ = {{f.pe.0}}`, String.raw`$\cos {{g.angles.0}}$ = {{f.pe.1}}`],
  },
  {
    id: "pair1",
    label: "Pair 1",
    col: 2,
    row: 1,
    at: 3,
    op: "sin, cos of θ₁",
    out: "sine, cosine",
    title: "Pair 1",
    body: (v) => ({ grid: [[v.f.pe[2], v.f.pe[3]]], gridLabel: "Pair 1: sine, then cosine" }),
    lines: [String.raw`$\sin {{g.angles.1}}$ = {{f.pe.2}}`, String.raw`$\cos {{g.angles.1}}$ = {{f.pe.3}}`],
  },
  {
    id: "assemble",
    label: "Assemble",
    col: 3,
    row: MID,
    at: 4,
    op: "interleave",
    out: "PE({{pos}}): {{d}} numbers",
    title: "Assemble",
    body: (v) => ({ grid: [v.f.pe], gridLabel: "Position code" }),
    lines: ["PE({{pos}}) = [{{f.pe.0}}, {{f.pe.1}}, {{f.pe.2}}, {{f.pe.3}}]", "Order: sine, cosine, sine, cosine."],
  },
  {
    id: "embed",
    label: "Token embedding",
    col: 3,
    row: 2,
    at: 5,
    op: "row for the word",
    out: "word: {{token}}",
    title: "Token embedding",
    body: (v) => ({ grid: [v.g.embedding], gridLabel: "Embedding of the word" }),
    lines: ["Embedding of {{token}} (position {{pos}}) = [{{g.embedding.0}}, {{g.embedding.1}}, {{g.embedding.2}}, {{g.embedding.3}}]"],
  },
  {
    id: "sum",
    label: "Embedding + PE",
    col: 4,
    row: MID,
    at: 5,
    op: "add, same width",
    out: "{{d}} numbers",
    title: "Embedding + PE",
    body: (v) => ({ grid: [v.f.embedPe], gridLabel: "Embedding plus position code" }),
    lines: [
      "Embedding = [{{g.embedding.0}}, {{g.embedding.1}}, {{g.embedding.2}}, {{g.embedding.3}}]",
      "PE({{pos}}) = [{{f.pe.0}}, {{f.pe.1}}, {{f.pe.2}}, {{f.pe.3}}]",
      "Sum = [{{f.embedPe.0}}, {{f.embedPe.1}}, {{f.embedPe.2}}, {{f.embedPe.3}}]",
    ],
  },
];

const EDGES = [
  { id: "e0", source: "pick", target: "angles", packet: "pairs: d/2", at: 1 },
  { id: "e1", source: "angles", target: "pair0", packet: "θ₀", at: 2 },
  { id: "e2", source: "angles", target: "pair1", packet: "θ₁", at: 3 },
  { id: "e3", source: "pair0", target: "assemble", packet: "pair 0: 1×2", at: 4 },
  { id: "e4", source: "pair1", target: "assemble", packet: "pair 1: 1×2", at: 4 },
  { id: "e5", source: "assemble", target: "sum", packet: "PE: 1×{{d}}", at: 5 },
  { id: "e6", source: "embed", target: "sum", packet: "e: 1×{{d}}", at: 5 },
];

/** See-it figure for 4.2.4: two pair lanes build the position code, then it is added to the word's embedding. */
export default function See424({ step = 0, values, animate = true }) {
  const stages = useMemo(() => {
    const h = (id) => sizeOf(STAGES.find((s) => s.id === id), values).h;
    const h0 = h("pair0");
    const centre = (h0 + ROW_GAP + h("pair1")) / 2;
    // Boxes between the lanes centre on the line between them.
    return STAGES.map((s) => (s.row === MID ? { ...s, y: centre - sizeOf(s, values).h / 2 } : s));
  }, [values]);
  const active = useMemo(() => lit(stages, EDGES, 6), [stages]);
  return <StageFlow stages={stages} edges={EDGES} active={active} step={step} values={values} gap={GAP} rowGap={ROW_GAP} animate={animate} label="Positional encoding: two pair lanes, then added to the embedding" />;
}
