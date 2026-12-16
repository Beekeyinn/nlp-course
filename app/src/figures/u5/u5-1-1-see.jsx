import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./u5-1-1-intuition.css";

const GAP = 140; // fits "θ0: 108,375,552" beside the arrow
const ROW_GAP = 80; // frames of the two rows (28 above, 12 below) stay clear of each other
const LOOP_LIFT = 52; // loop arc clears the group frame, which sits 28 above the boxes

// Row 0 pretraining, row 1 fine-tuning. Fine-tuning starts under the checkpoint (col 3), so the hand-over edge is vertical.
// Stage: op shows before the step, out after; body.lines sit in the box; lines = the dialog maths. Greek and × are plain text here, never TeX in a box.
const SPEC = [
  {
    id: "corpus",
    row: 0,
    col: 0,
    width: 200,
    label: "Pretraining: text",
    op: "unlabelled text",
    out: "{{nTok}} tokens",
    body: { lines: ["{{s.sentence}}"] },
    lines: ["Pretraining text carries no labels: {{s.sentence}}", "It has {{nTok}} tokens."],
  },
  {
    id: "tok",
    row: 0,
    col: 1,
    width: 230,
    label: "Pretraining: tokenise",
    op: "text to ids",
    out: "ids: 1×{{nTok}}",
    body: { lines: ["{{s.masked}}", "ids: {{s.maskedIds}}", "target id: {{hiddenId}}"] },
    lines: ["Ids from the toy word list: {{s.maskedIds}}", "Word {{hiddenNo}}, {{s.hidden}}, is hidden; its id, {{hiddenId}}, is the target."],
  },
  {
    id: "pre",
    row: 0,
    col: 2,
    width: 230,
    label: "Pretraining: one step",
    op: "predict the hidden word",
    out: "loss {{f.lossHidden}}",
    body: { lines: ["toy bigram, both neighbours", "p({{s.hidden}}) = {{f.pHidden}}", "loss = −ln p = {{f.lossHidden}}"] },
    lines: [
      "The toy bigram scores each word from its left and right neighbours.",
      "Probability of {{s.hidden}}: {{f.pHidden}}",
      String.raw`$-\ln$ {{f.pHidden}} = {{f.lossHidden}}`,
      "Pretraining repeats this on the next batch of text and updates the weights.",
    ],
  },
  {
    id: "ckpt",
    row: 0,
    col: 3,
    width: 200,
    label: "Pretraining: checkpoint",
    op: "save the weights",
    out: "θ0 saved",
    body: { lines: ["θ0: {{c.total}} numbers", "BERT-base, by the count"] },
    lines: ["The checkpoint stores the weights; for BERT-base the main matrices hold {{c.total}} numbers by the count.", "The toy bigram does not produce this size; it comes from the counting formula."],
  },
  {
    id: "load",
    row: 1,
    col: 3,
    width: 200,
    label: "Fine-tuning: load",
    op: "copy θ0",
    out: "start at θ0",
    body: { lines: ["every loaded weight starts at its pretrained value"] },
    lines: ["Fine-tuning loads the checkpoint, so no weight starts from a random number."],
  },
  {
    id: "ftok",
    row: 1,
    col: 4,
    width: 230,
    label: "Fine-tuning: tokenise",
    op: "same word list",
    out: "ids: 1×{{fineN}}",
    body: { lines: ["{{s.fineText}}", "ids: {{s.fineIds}}", "label: {{s.fineLabel}}"] },
    lines: ["Same word list as pretraining: {{s.fineText}} becomes ids {{s.fineIds}}.", "Label: {{s.fineLabel}}."],
  },
  {
    id: "head",
    row: 1,
    col: 5,
    width: 210,
    label: "Fine-tuning: add head",
    op: "add a task head",
    out: "{{headN}} new numbers",
    body: { lines: ["{{dModel}}×{{classes}} weights", "+ {{classes}} biases", "new numbers: {{headN}}"] },
    lines: [String.raw`Head weights: $d \times C$ = {{dModel}} × {{classes}}; biases: {{classes}}.`, "New numbers: {{headN}}."],
  },
  {
    id: "train",
    row: 1,
    col: 6,
    width: 210,
    label: "Fine-tuning: train",
    op: "one gradient step",
    out: "θ moved by {{s.wChange}}",
    body: { lines: ["θ before: {{s.w}}", "gradient: {{s.grad}}", "rate: {{s.lr}}", "θ after: {{s.wNew}}"] },
    lines: [
      String.raw`$\theta \leftarrow \theta - \eta\,g$`,
      "{{s.w}} − {{s.lr}} × {{s.grad}} = {{s.wNew}}",
      "Change: {{s.wChange}}, which is {{f.pctChange}}% of the weight.",
    ],
  },
  {
    id: "eval",
    row: 1,
    col: 7,
    width: 210,
    label: "Fine-tuning: evaluate, save",
    op: "held-out set",
    out: "saved",
    body: { lines: ["labelled examples held out of training", "backbone: {{c.total}}", "head: {{headN}}"] },
    lines: ["The tuned model is scored on labelled examples held out of training, then saved.", "Backbone: {{c.total}} numbers. Head: {{headN}} numbers."],
  },
];

// Packet on each arrow = shape or value that travels.
const EDGES = [
  { id: "corpus-tok", source: "corpus", target: "tok", packet: "text: 1×{{nTok}}" },
  { id: "tok-pre", source: "tok", target: "pre", packet: "ids: 1×{{nTok}}" },
  // Training repeats: the next batch goes through the same step.
  { id: "pre-loop", source: "pre", target: "pre", route: "loop", fromSide: "top", toSide: "top", lift: LOOP_LIFT, packet: "next batch" },
  { id: "pre-ckpt", source: "pre", target: "ckpt", packet: "weights θ0" },
  { id: "ckpt-load", source: "ckpt", target: "load", fromSide: "bottom", toSide: "top", packet: "θ0: {{c.total}}" },
  { id: "load-ftok", source: "load", target: "ftok", packet: "weights θ0" },
  { id: "ftok-head", source: "ftok", target: "head", packet: "ids: 1×{{fineN}}" },
  { id: "head-train", source: "head", target: "train", packet: "head: {{dModel}}×{{classes}}" },
  { id: "train-eval", source: "train", target: "eval", packet: "weights θ1" },
];

// Ids lit at each step: the box and the arrow into it (the loop with the pretraining step).
const ACTIVE = [
  ["corpus"],
  ["corpus-tok", "tok"],
  ["tok-pre", "pre", "pre-loop"],
  ["pre-ckpt", "ckpt"],
  ["ckpt-load", "load"],
  ["load-ftok", "ftok"],
  ["ftok-head", "head"],
  ["head-train", "train"],
  ["train-eval", "eval"],
];

const GROUPS = [
  { id: "g-pre", label: "Pretraining, once", nodeIds: ["corpus", "tok", "pre", "ckpt"] },
  { id: "g-ft", label: "Fine-tuning, per task", nodeIds: ["load", "ftok", "head", "train", "eval"] },
];

// Real size of a stage, as StageFlow draws it, so each row centres its boxes on one line.
const sizeOf = (s, v) => boxSize({ label: s.label, op: fill(s.op, v), out: fill(s.out, v), lines: s.body.lines.map((l) => fill(l, v)), width: s.width });

function place(v) {
  const sizes = SPEC.map((s) => sizeOf(s, v));
  const rowH = [0, 1].map((r) => Math.max(...SPEC.flatMap((s, i) => (s.row === r ? [sizes[i].h] : []))));
  const top = [0, rowH[0] + ROW_GAP];
  return SPEC.map((s, i) => ({ ...s, at: i, y: top[s.row] + (rowH[s.row] - sizes[i].h) / 2 }));
}

const item = (name, value) => ({ name, value });

// In and Out strip per step: strings only (bound values), so nothing is rounded twice.
function dataAt(v) {
  const { s, f, c } = v;
  const no = (n) => String(n);
  return [
    { input: [item("Text", s.sentence)], output: [item("Tokens", no(v.nTok))] },
    { input: [item("Text", s.sentence)], output: [item("Ids", s.maskedIds), item("Target id", no(v.hiddenId))] },
    { input: [item("Ids", s.maskedIds)], output: [item(`p(${s.hidden})`, f.pHidden), item("Loss", f.lossHidden)] },
    { input: [item("Weights θ0", "after the loop")], output: [item("Checkpoint θ0", `${c.total} numbers`), item("Size", "by the count, not from the toy")] },
    { input: [item("Checkpoint θ0", `${c.total} numbers`)], output: [item("Weights", "start at θ0")] },
    { input: [item("Text", s.fineText)], output: [item("Ids", s.fineIds), item("Label", s.fineLabel)] },
    { input: [item("Model width", no(v.dModel)), item("Classes", no(v.classes))], output: [item("New head numbers", no(v.headN))] },
    { input: [item("θ", s.w), item("Gradient", s.grad), item("Rate", s.lr)], output: [item("θ after", s.wNew), item("Change", s.wChange)] },
    { input: [item("Backbone numbers", c.total), item("Head numbers", no(v.headN))], output: [item("Saved", "tuned model with its head")] },
  ];
}

/** See-it figure for 5.1.1: pretraining chain with its loop, a checkpoint, then the five fine-tuning steps, 9 steps in all. */
export default function See511({ step = 0, values, animate = true }) {
  const stages = useMemo(() => place(values), [values]);
  const data = useMemo(() => dataAt(values), [values]);
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const label = "Pretraining, then fine-tuning, as nine stages";
  return (
    <div className="u511-see">
      <StageFlow stages={stages} edges={EDGES} active={ACTIVE} groups={GROUPS} step={step} values={values} gap={GAP} animate={animate} label={label} />
      <StepData label={`${label}: data at this step`} {...data[at]} />
    </div>
  );
}
