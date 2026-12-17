import { StageFlow } from "../StageFlow.jsx";

// op = before step; out = live result; lines = dialog maths.
const STAGES = [
  {
    id: "review",
    label: "Review",
    op: "read the text",
    out: "{{s.review}}",
    lines: ["Review: {{s.review}}"],
  },
  {
    id: "tokens",
    label: "Tokens",
    op: "split into words",
    out: "{{s.tokens}}",
    lines: ["Words: {{s.tokens}}", "No weight for: {{s.unknown}}"],
  },
  {
    id: "weights",
    label: "Weights",
    op: "look up each word",
    out: "great {{s.signed.great}}, plot {{s.signed.plot}}, slow {{s.signed.slow}}",
    lines: ["great: {{s.signed.great}}", "plot: {{s.signed.plot}}", "slow: {{s.signed.slow}}", "bias b = {{n.b}}"],
  },
  {
    id: "sum",
    label: "Sum",
    op: "add the weights and b",
    out: "z = {{n.z}}",
    lines: ["z = {{n.w.great}} + {{n.w.plot}} + ({{n.w.slow}}) + {{n.b}}", "z = {{n.z}}"],
  },
  {
    id: "sigmoid",
    label: "Sigmoid",
    op: "squash to a probability",
    out: "P = {{f.p}}",
    lines: ["exp(−z) = exp(−{{n.z}}) = {{f.expNeg}}", "P(positive) = 1 / (1 + {{f.expNeg}})", "P(positive) = {{f.p}}"],
  },
  {
    id: "label",
    label: "Label",
    op: "compare with the threshold",
    out: "{{s.label}}",
    lines: ["{{f.p}} against threshold {{n.threshold}}", "Label: {{s.label}}"],
  },
];

// Packet = value handed on.
const PACKETS = ["{{s.review}}", "words {{s.known}}", "{{s.signed.great}}, {{s.signed.plot}}, {{s.signed.slow}}", "z {{n.z}}", "P {{f.p}}"];

/** See-it 7.1.1: review to label, six stages. */
export default function See711({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Sentiment of one review, six stages" />;
}
