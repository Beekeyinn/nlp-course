import { StageFlow } from "../StageFlow.jsx";

// op = before step; out = live result; lines = dialog maths.
const STAGES = [
  {
    id: "labels",
    label: "English labels",
    op: "labelled source text",
    out: "{{scatter.byLang.English.total}} labelled vectors",
    lines: ["Source language: English.", "Labelled vectors: {{scatter.byLang.English.total}}."],
  },
  {
    id: "tune",
    label: "Fine-tune",
    op: "train on English only",
    out: "{{s.fitText}}",
    lines: ["English vectors used: {{scatter.byLang.English.total}}.", "Fitted weights: {{s.fitText}}."],
  },
  {
    id: "line",
    label: "Line",
    op: "the fitted boundary",
    out: "{{s.lineText}} = 0",
    lines: ["Line: {{s.lineText}} = 0", "Weights: {{s.fitText}}."],
  },
  {
    id: "apply",
    label: "Apply",
    op: "classify target vectors",
    out: "Hindi {{s.hindiSide}}, Nepali {{s.nepaliSide}}",
    lines: ["Hindi: {{s.hindiSide}} on the right side.", "Nepali: {{s.nepaliSide}} on the right side.", "All languages: {{scatter.right}} of {{scatter.total}}.", "{{s.missLine}}."],
  },
  {
    id: "accuracy",
    label: "Accuracy",
    op: "test in each language",
    out: "Hindi {{a.acc.Hindi}}, Nepali {{a.acc.Nepali}}",
    lines: ["English (source): {{a.src}}", "Hindi: {{a.acc.Hindi}}", "Nepali: {{a.acc.Nepali}}", "Illustrative scores for whole test sets."],
  },
  {
    id: "compare",
    label: "Gap and retention",
    op: "compare with English",
    out: "Nepali gap {{a.gap.Nepali}}, kept {{f.keep.Nepali}}",
    lines: [
      "Hindi: gap {{a.src}} − {{a.acc.Hindi}} = {{a.gap.Hindi}}",
      "Hindi: retention {{a.acc.Hindi}} / {{a.src}} = {{f.keep.Hindi}}",
      "Nepali: gap {{a.src}} − {{a.acc.Nepali}} = {{a.gap.Nepali}}",
      "Nepali: retention {{a.acc.Nepali}} / {{a.src}} = {{f.keep.Nepali}}",
    ],
  },
];

// Packet = value handed on.
const PACKETS = ["labelled vectors", "English-only model", "line", "side counts", "accuracies"];

/** See-it 7.2.2: English labels to gap and retention, six stages. */
export default function See722({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Cross-lingual transfer from English labels to gap and retention, six stages" />;
}
