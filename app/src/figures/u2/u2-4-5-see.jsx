import { StageFlow } from "../StageFlow.jsx";

// op = what the box does (shown until its step); out = its live result (plain text: Flow sub is text only).
// body = the live data inside the box once reached; lines = the box's dialog text; {{x}} fills from bind().
const STAGES = [
  {
    id: "word",
    label: "Word",
    op: "one string",
    out: "{{len}} letters",
    title: "Word",
    body: { lines: ["{{s.word}}"] },
    lines: ["{{s.word}}", "{{len}} letters."],
  },
  {
    id: "mark",
    label: "Add markers",
    op: "wrap in < and >",
    out: "{{markedLen}} characters",
    title: "Add markers",
    body: { lines: ["{{s.marked}}"] },
    lines: ["{{s.marked}}", "{{len}} letters + 2 markers = {{markedLen}} characters."],
  },
  {
    id: "cut",
    label: "Cut pieces",
    op: "move a window",
    out: "{{count}} pieces",
    title: "Cut pieces",
    body: { lines: ["{{s.pieces}}"] },
    lines: ["{{s.pieces}}", "{{markedLen}} - {{n}} + 1 = {{count}} pieces. Without markers: {{plainCount}}."],
  },
  {
    id: "lookup",
    label: "Piece vectors",
    op: "one vector per piece",
    out: "{{count}} vectors of {{ft.dim}}",
    title: "Piece vectors",
    body: (v) => ({
      grid: v.ft.grams.map((g, i) => [g, ...v.ft.pieces[i]]),
      gridLabel: "One vector per piece",
    }),
    lines: [
      "Each piece is looked up in a table and gives {{ft.dim}} numbers.",
      "{{count}} pieces give {{count}} vectors.",
      "These numbers come from a fixed random recipe, so the same piece always gets the same vector.",
    ],
  },
  {
    id: "sum",
    label: "Add up",
    op: "sum of the vectors",
    out: "[{{f.ft.vec.0}}, {{f.ft.vec.1}}]",
    title: "Add up",
    body: (v) => ({ grid: [[v.s.word, ...v.ft.vec]], gridLabel: `Word vector of ${v.s.word}`, lines: ["{{count}} vectors added"] }),
    lines: [
      "The {{count}} piece vectors are added, number by number.",
      "Vector of {{s.word}} = [{{f.ft.vec.0}}, {{f.ft.vec.1}}].",
    ],
  },
  {
    id: "compare",
    label: "Compare",
    op: "shared over distinct",
    out: "overlap {{f.en.jaccard}}",
    title: "Compare",
    body: { lines: ["shared: {{s.shared}}"] },
    lines: [
      "{{s.word}}: {{s.pieces}}",
      "{{s.word2}}: {{s.pieces2}}",
      "Shared: {{s.shared}}",
      "{{en.shared}} shared out of {{en.union}} distinct pieces = {{f.en.jaccard}}.",
    ],
  },
  {
    id: "fresh",
    label: "New word",
    op: "cut an unseen word",
    out: "{{fresh.known}} of {{fresh.count}} seen",
    title: "New word",
    body: (v) => ({
      grid: [[v.s.fresh, ...v.ft.fresh.vec], [v.s.word2, ...v.ft.vec2]],
      gridLabel: "Vector of the new word and of the known word",
      lines: ["{{s.freshPieces}}", "cosine {{f.ft.fresh.cos}}"],
    }),
    lines: [
      "{{s.fresh}}: {{s.freshPieces}}",
      "Already seen in {{s.word}}, {{s.word2}} or {{s.word3}}: {{s.freshKnown}}",
      "Not seen before: {{s.freshNew}}",
      "Its vector is the sum of the {{fresh.count}} piece vectors: [{{f.ft.fresh.vec.0}}, {{f.ft.fresh.vec.1}}].",
      "Cosine with {{s.word2}}: {{f.ft.fresh.cos}}.",
    ],
  },
];

// Packet on each arrow = what travels along it, with live sizes.
const PACKETS = ["{{s.word}}", "{{s.marked}}", "{{count}} pieces", "{{count}} × {{ft.dim}}", "vector [{{ft.dim}}]", "piece sets"];

/** See-it figure for 2.4.5: a word to its pieces, a vector per piece, their sum, an overlap, and an unseen word; each box shows its data once its step is reached. */
export default function See245({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Subword pieces to a word vector, seven stages" />;
}
