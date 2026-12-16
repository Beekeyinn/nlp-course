import { StageFlow } from "../StageFlow.jsx";
import { cell, raw } from "../net/layers.jsx";

const MORE = "…"; // only the first numbers of a 100-number vector are drawn

// op = what the box does (shown until its step is reached); out = its live result. body(v) = live numbers inside the box;
// lines = the box's maths for the dialog. No "${{" in template literals: it reads as interpolation.
const STAGES = [
  {
    id: "tokens",
    label: "Tokens",
    op: "split the text",
    out: "{{toy.n}} ids of {{c.size}}",
    title: "Tokens",
    body: (v) => ({ lines: v.s.words.map((w, i) => `${w} → ${v.toy.ids[i]}`) }),
    lines: ["The text {{s.context}} is split into tokens.", "A vocabulary of {{c.size}} words gives {{c.size}} possible token ids."],
  },
  {
    id: "embed",
    label: "Embedding",
    op: "pick one row each",
    out: "{{toy.n}} rows of {{dim}}",
    title: "Embedding",
    body: (v) => ({
      grid: v.s.words.map((w, i) => [w, ...v.toy.rows[i].map(raw), MORE]),
      gridLabel: `Embedding rows, first ${v.toy.shown} of ${v.dim} numbers`,
    }),
    lines: [
      String.raw`$\mathbf{e}_w = E_{w,:}$`,
      "The table E has {{c.size}} rows and {{dim}} columns.",
      "A one-hot vector holds {{c.size}} numbers, the embedding row {{dim}}: {{ratio}} times shorter.",
      "Only the first {{toy.shown}} of the {{dim}} numbers of each row are drawn.",
    ],
  },
  {
    id: "hidden",
    label: "Hidden layers",
    op: "read the vectors",
    out: "hidden vector",
    title: "Hidden layers",
    body: (v) => ({ grid: [[...v.toy.hidden.map(cell), MORE]], gridLabel: `Hidden vector, first ${v.toy.shown} numbers` }),
    lines: [
      "The layers read the {{dim}}-number vectors.",
      "They hand one hidden vector to the output layer.",
      "Here each hidden number is tanh of the two rows added together.",
    ],
  },
  {
    id: "scores",
    label: "Output scores",
    op: "one per class",
    out: "[{{logits.0}}, {{logits.1}}, {{logits.2}}]",
    title: "Output scores",
    body: (v) => ({ grid: [v.logits.map(cell)], gridLabel: "Scores, one per class" }),
    lines: [String.raw`$z$ = [{{logits.0}}, {{logits.1}}, {{logits.2}}]`, "One raw score for each of the {{classes}} classes."],
  },
  {
    id: "softmax",
    label: "Softmax",
    op: "scores to shares",
    out: "[{{f.probs.0}}, {{f.probs.1}}, {{f.probs.2}}]",
    title: "Softmax",
    body: (v) => ({ grid: [v.probs.map(cell)], gridLabel: "Shares, one per class" }),
    lines: [
      String.raw`$e^{{{logits.0}}}$ = {{f.exps.0}}, $e^{{{logits.1}}}$ = {{f.exps.1}}, $e^{{{logits.2}}}$ = {{f.exps.2}}`,
      "sum = {{f.expSum}}",
      String.raw`$p_1$ = {{f.probs.0}}, $p_2$ = {{f.probs.1}}, $p_3$ = {{f.probs.2}}`,
      "The shares add up to {{f.probSum}}.",
    ],
  },
];

// Packet on each arrow = what the next box receives.
const PACKETS = ["{{toy.n}} ids", "{{toy.n}} × [{{dim}}]", "hidden vector", "scores [{{classes}}]"];

/** See-it figure for 3.1.1: two context words from ids to embedding rows, a hidden vector, scores and softmax shares; the numbers sit inside the boxes. */
export default function See311({ step = 0, values, animate = true }) {
  return (
    <StageFlow
      stages={STAGES}
      packets={PACKETS}
      step={step}
      values={values}
      animate={animate}
      label="Deep learning for NLP: from text to softmax shares, five stages"
    />
  );
}
