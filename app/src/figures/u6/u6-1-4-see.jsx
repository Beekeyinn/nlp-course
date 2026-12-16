import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./u6-1-4-intuition.css";

// One stage per box. op shows before the step is reached, out after; lines = the dialog maths. {{x}} fills from bind().
const GAP = 110;
const STAGES = [
  {
    id: "demos",
    label: "Examples",
    width: 150,
    op: "put in the prompt",
    out: "{{k}} examples",
    lines: ["{{k}} examples of {{example}} tokens each: {{exTotal}} tokens.", "Labels: {{s.demoLabels}}."],
  },
  {
    id: "pattern",
    label: "Pattern",
    width: 150,
    op: "show the task",
    out: "labels and format",
    lines: ["Labels in the {{k}} examples: {{s.demoLabels}}."],
  },
  {
    id: "query",
    label: "New query",
    width: 150,
    op: "add the input",
    out: "{{few}} tokens in all",
    lines: ["Query: {{query}} tokens.", "Instructions {{instr}} + examples {{exTotal}} + query {{query}} = {{few}}."],
  },
  {
    id: "model",
    label: "Frozen model",
    width: 150,
    op: "read the prompt",
    out: "no weight update",
    lines: ["Weights updated: 0. Input: {{few}} tokens, {{extra}} longer than with no examples."],
  },
  {
    id: "output",
    label: "Toy output",
    width: 170,
    op: "next-token chances",
    out: "Negative {{f.p4.2}}",
    lines: ["With {{k}} examples: Negative {{f.p4.2}}, rambling {{f.p4.3}}.", "With none: Negative {{f.p0.2}}, rambling {{f.p0.3}}."],
  },
];

// Packet on each arrow = the value that travels. at = the step that lights it.
const edge = (a, b, packet, at, extra) => ({ id: `${a}-${b}`, source: a, target: b, packet, at, ...extra });
const EDGES = [
  edge("demos", "pattern", "{{s.demoLabels}}", 1),
  edge("pattern", "query", "same format", 2),
  edge("query", "model", "{{few}} tokens", 3),
  edge("model", "output", "next token", 4),
  // The effect ends with the call: send the examples again to get it back.
  edge("output", "demos", "send again", 5, { route: "loop", fromSide: "top", toSide: "top" }),
];

const ACTIVE = [["demos"], ["demos-pattern", "pattern"], ["pattern-query", "query"], ["query-model", "model"], ["model-output", "output"], ["output-demos", "demos"]];

const item = (name, value) => ({ name, value: typeof value === "number" ? String(value) : value });

// In and Out per step: strings only (bound values), so nothing is rounded twice.
function dataAt(step, v) {
  const { s, f } = v;
  return [
    { input: [item("Examples", v.k), item("Tokens each", v.example)], output: [item("Example tokens", v.exTotal)] },
    { input: [item("Labels", s.demoLabels)], output: [item("Label set and format", "shown")] },
    { input: [item("Instructions", v.instr), item("Examples", v.exTotal), item("Query", v.query)], output: [item("Prompt tokens", v.few)] },
    { input: [item("Prompt tokens", v.few)], output: [item("Weights", "unchanged")] },
    { input: [item("Prompt", `${v.few} tokens`)], output: [item("Negative", f.p4[2]), item("Rambling", f.p4[3])] },
    { input: [item("Next call", "no examples")], output: [item("Negative", f.p0[2]), item("Extra tokens per call", v.extra)] },
  ][step];
}

/** See-it figure for 6.1.4: examples, pattern, query, frozen model, toy output; the loop is the call that has to carry them again. */
export default function See614({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  return (
    <div className="u614-see">
      <StageFlow stages={STAGES} edges={EDGES} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label="In-context learning: examples, pattern, query, a frozen model and its output" />
      <div className="u614-data">
        {ACTIVE.map((_, j) => (
          <div key={j} className="u614-data-step" data-on={j === at ? "" : undefined} aria-hidden={j === at ? undefined : "true"}>
            <StepData label="In-context learning: data at this step" {...dataAt(j, values)} />
          </div>
        ))}
      </div>
    </div>
  );
}
