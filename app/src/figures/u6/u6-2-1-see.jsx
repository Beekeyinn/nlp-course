import { StageFlow } from "../StageFlow.jsx";

// op = what the box does (until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "embed",
    label: "Embed",
    op: "text to vector",
    out: "q = {{m.q}}",
    lines: ["q = {{m.q}}", "c1 = {{m.C.0}}", "c2 = {{m.C.1}}", "c3 = {{m.C.2}}"],
  },
  {
    id: "dot",
    label: "Dot product",
    op: "q · c",
    out: "{{dots.0}}, {{dots.1}}, {{dots.2}}",
    lines: ["q·c1 = {{dots.0}}", "q·c2 = {{dots.1}}", "q·c3 = {{dots.2}}", "Multiply matching numbers, then add."],
  },
  {
    id: "length",
    label: "Lengths",
    op: "|q|, |c|",
    out: "|q| = {{f.qNorm}}",
    lines: ["|q| = {{f.qNorm}}", "|c1| = {{f.norms.0}}", "|c2| = {{f.norms.1}}", "|c3| = {{f.norms.2}}"],
  },
  {
    id: "cosine",
    label: "Cosine",
    op: "dot ÷ lengths",
    out: "{{m.cosines}}",
    lines: ["cos(q, c1) = {{f.cosines.0}}", "cos(q, c2) = {{f.cosines.1}}", "cos(q, c3) = {{f.cosines.2}}", "Same direction scores 1; a right angle scores 0."],
  },
  {
    id: "rank",
    label: "Top-k",
    op: "sort, keep k",
    out: "chunk {{topIds.0}}, chunk {{topIds.1}}",
    lines: ["Sorted by cosine, highest first.", "Top-{{k}}: chunk {{topIds.0}} then chunk {{topIds.1}}."],
  },
  {
    id: "index",
    label: "Index",
    op: "probe a few cells",
    out: "{{g.scale.work}} of {{g.scale.n}}",
    lines: [
      "Exact: {{g.scale.n}} × {{scale.dim}} = {{g.scale.exactCost}} multiplications.",
      "IVF: {{scale.nprobe}} × {{g.scale.cellSize}} + {{scale.cells}} = {{g.scale.work}} comparisons.",
      "About {{scale.speedup}} times fewer.",
    ],
  },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["q, c1, c2, c3", "dots {{dots.0}}, {{dots.1}}, {{dots.2}}", "lengths {{f.norms.0}}, {{f.norms.1}}, {{f.norms.2}}", "cosines {{m.cosines}}", "top-{{k}} ids {{topIds.0}}, {{topIds.1}}"];

/** See-it figure for 6.2.1: the worked search stage by stage, then the index that avoids scoring everything. */
export default function See621({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Semantic search on the worked example, six stages" />;
}
