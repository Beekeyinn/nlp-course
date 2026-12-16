import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./u6-1-1-intuition.css";

// One stage per step. op shows before the step is reached, out after; lines = the dialog maths. {{x}} fills from bind().
const GAP = 110;
const STAGES = [
  { id: "prompt", label: "Prompt", width: 150, op: "read the context", out: "{{s.ctx}}", lines: ["The context is {{s.ctx}}.", "The model must choose the next token."] },
  { id: "tokens", label: "Tokenizer", width: 150, op: "split into tokens", out: "{{s.ctxCount}} tokens", lines: ["{{s.ctxTokens}}", "{{s.ctxCount}} tokens go to the Transformer."] },
  { id: "logits", label: "Transformer", width: 150, op: "score each candidate", out: "$z$ = {{s.z}}", lines: ["One logit for each of the {{n}} candidates.", "$z$ = {{s.z}}"] },
  { id: "divide", label: "Divide by T", width: 150, op: "rescale the logits", out: "{{s.t1.scaled}}", lines: ["$T$ = {{s.t1.T}}: $z_i / T$ = {{s.t1.scaled}}", "$T$ = {{s.t05.T}}: $z_i / T$ = {{s.t05.scaled}}"] },
  { id: "softmax", label: "Softmax", width: 160, op: "exponentiate and normalise", out: "{{s.t1.probs}}", lines: ["$T$ = {{s.t1.T}}: sum = {{f.t1.sum}}, $p_i$ = {{s.t1.probs}}", "$T$ = {{s.t05.T}}: sum = {{f.t05.sum}}, $p_i$ = {{s.t05.probs}}"] },
  { id: "cut", label: "Top-k cut", width: 150, op: "drop the tail", out: "{{s.kProbs}}", lines: ["$k$ = {{k}}: keep {{s.kKeepNames}}, mass = {{f.kMass}}", "$p'_i$ = {{s.kProbs}}"] },
  { id: "pick", label: "Pick a token", width: 150, op: "choose from the kept tokens", out: "{{s.topName}}", lines: ["Greedy takes {{s.topName}}.", "Its probability after the cut is {{f.kTopProb}}."] },
  { id: "append", label: "Append", width: 150, op: "add it to the prompt", out: "{{s.ctx}} {{s.topName}}", lines: ["The new token joins the context.", "The loop starts again with a longer prompt."] },
];

// Packet on each arrow = the value that travels. at = the step that lights it.
const edge = (a, b, packet, at, extra) => ({ id: `${a}-${b}`, source: a, target: b, packet, at, ...extra });
const EDGES = [
  edge("prompt", "tokens", "text", 1),
  edge("tokens", "logits", "{{s.ctxCount}} tokens", 2),
  edge("logits", "divide", "logits", 3),
  edge("divide", "softmax", "scaled logits", 4),
  edge("softmax", "cut", "probabilities", 5),
  edge("cut", "pick", "kept tokens", 6),
  edge("pick", "append", "one token", 7),
  // Loop: the appended token feeds the next round.
  edge("append", "prompt", "longer prompt", 7, { route: "loop", fromSide: "top", toSide: "top" }),
];

const ACTIVE = [
  ["prompt"],
  ["prompt-tokens", "tokens"],
  ["tokens-logits", "logits"],
  ["logits-divide", "divide"],
  ["divide-softmax", "softmax"],
  ["softmax-cut", "cut"],
  ["cut-pick", "pick"],
  ["pick-append", "append-prompt", "append"],
];

const item = (name, value) => ({ name, value: typeof value === "number" ? String(value) : value });

// In and Out per step: strings only (bound values), so nothing is rounded twice.
function dataAt(step, v) {
  const { s, f } = v;
  return [
    { input: [item("Context", s.ctx)], output: [item("Next token", "to be chosen")] },
    { input: [item("Context", s.ctx)], output: [item("Tokens", s.ctxTokens)] },
    { input: [item("Tokens", s.ctxTokens)], output: [item("Logits", s.z)] },
    { input: [item("Logits", s.z), item("Temperature", s.t1.T)], output: [item("Scaled", s.t1.scaled)] },
    { input: [item("Scaled", s.t1.scaled)], output: [item("Probabilities", s.t1.probs), item("At lower T", s.t05.probs)] },
    { input: [item("Probabilities", s.t1.probs), item("k", String(v.k))], output: [item("Kept mass", f.kMass), item("Renormalised", s.kProbs)] },
    { input: [item("Renormalised", s.kProbs)], output: [item("Chosen", s.topName), item("Probability", f.kTopProb)] },
    { input: [item("Context", s.ctx), item("Chosen", s.topName)], output: [item("New context", `${s.ctx} ${s.topName}`)] },
  ][step];
}

/** See-it figure for 6.1.1: the worked logits through temperature, softmax, a cut and a pick, then back to the prompt. */
export default function See611({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  return (
    <div className="u611-see">
      <StageFlow stages={STAGES} edges={EDGES} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label="From prompt to the next token, then back to the prompt" />
      <div className="u611-data">
        {ACTIVE.map((_, j) => (
          <div key={j} className="u611-data-step" data-on={j === at ? "" : undefined} aria-hidden={j === at ? undefined : "true"}>
            <StepData label="Next-token generation: data at this step" {...dataAt(j, values)} />
          </div>
        ))}
      </div>
    </div>
  );
}
