import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import TokenMatch from "./token-match.jsx";
import "./u7-1-2-see.css";

// op = box job until its step; out = live result after. lines = dialog maths. {{x}} fills from bind().
const GAP = 110;
const STAGES = [
  { id: "read", label: "Read", width: 150, op: "split into tokens", out: "{{nTokens}} tokens", lines: ["Question: {{s.question}}", "Passage: {{s.passage}}"] },
  { id: "start", label: "Start scores", width: 150, op: "score each token", out: "best {{peak.start.token}}, {{n.peak.start.score}}", lines: ["Start scores: {{m.starts}}"] },
  { id: "end", label: "End scores", width: 150, op: "score each token", out: "best {{peak.end.token}}, {{n.peak.end.score}}", lines: ["End scores: {{m.ends}}"] },
  {
    id: "legal",
    label: "Legal pairs",
    op: "start at or before end",
    out: "{{legalCount}} of {{pairCount}}",
    body: (v) => ({ grid: v.m.grid, hi: { row: v.best.i, col: v.best.j }, gridLabel: "Span scores, start token by end token; n/a means the start is after the end" }),
  },
  {
    id: "best",
    label: "Best span",
    width: 170,
    op: "largest sum",
    out: "{{s.bestSpan}}, {{n.best.score}}",
    lines: ["{{pair.a}} to {{pair.a}}: {{n.pair.as}} + {{n.pair.ae}} = {{n.pair.aa}}", "{{pair.a}} to {{pair.b}}: {{n.pair.as}} + {{n.pair.be}} = {{n.pair.ab}}", "{{pair.b}} to {{pair.b}}: {{n.pair.bs}} + {{n.pair.be}} = {{n.pair.bb}}"],
  },
  { id: "words", label: "Normalise", row: 1, col: 0, width: 150, op: "lowercase both answers", out: "{{s.predNorm}} and {{s.goldNorm}}", lines: ["Prediction: {{s.pred}} becomes {{s.predNorm}}.", "Gold: {{s.gold}} becomes {{s.goldNorm}}."] },
  { id: "overlap", label: "Overlap", row: 1, col: 1, width: 150, op: "count shared words", out: "{{match.common}} shared", lines: ["Shared words: {{match.common}} of {{match.predLen}} predicted and {{match.goldLen}} gold."] },
  {
    id: "score",
    label: "Score",
    row: 1,
    col: 2,
    width: 170,
    op: "P, R, F1, EM",
    out: "F1 {{n.match.f1}}, EM {{match.em}}",
    lines: ["P = {{match.common}} / {{match.predLen}} = {{n.match.precision}}", "R = {{match.common}} / {{match.goldLen}} = {{n.match.recall}}", "F1 = {{n.match.f1}}; EM = {{match.em}}"],
  },
];

// Packet on each arrow = live value handed on. at = step that lights it.
const edge = (a, b, packet, at) => ({ id: `${a}-${b}`, source: a, target: b, packet, at });
const EDGES = [
  edge("read", "start", "{{nTokens}} tokens", 1),
  edge("start", "end", "start scores", 2),
  edge("end", "legal", "end scores", 3),
  edge("legal", "best", "{{legalCount}} legal pairs", 4),
  edge("words", "overlap", "{{match.predLen}} and {{match.goldLen}} words", 6),
  edge("overlap", "score", "{{match.common}} shared", 7),
];

// Badges name the two lanes: the span is one question, the guess a separate marking example.
const GROUPS = [
  { id: "span", label: "Choosing a span", nodeIds: ["read", "start", "end", "legal", "best"] },
  { id: "guess", label: "A separate guess", nodeIds: ["words", "overlap", "score"] },
];

const ACTIVE = [["read"], ["read-start", "start"], ["start-end", "end"], ["end-legal", "legal"], ["legal-best", "best"], ["words"], ["words-overlap", "overlap"], ["overlap-score", "score"]];

const item = (name, value) => ({ name, value: typeof value === "number" ? String(value) : value });

// In and Out per step: strings from bind, nothing rounded twice.
function dataAt(step, v) {
  const { s, n, match } = v;
  return [
    { input: [item("Question", s.question), item("Passage", s.passage)], output: [item("Tokens", v.nTokens)] },
    { input: [item("Start scores", v.m.starts)], output: [item("Best start", `${v.peak.start.token} (${n.peak.start.score})`)] },
    { input: [item("End scores", v.m.ends)], output: [item("Best end", `${v.peak.end.token} (${n.peak.end.score})`)] },
    { input: [item("Pairs", v.pairCount)], output: [item("Legal pairs", v.legalCount), item("Not allowed", v.illegalCount)] },
    { input: [item("Legal pairs", v.legalCount)], output: [item("Best span", s.bestSpan), item("Score", n.best.score)] },
    { input: [item("Prediction", s.pred), item("Gold", s.gold)], output: [item("Prediction words", s.predNorm), item("Gold words", s.goldNorm)] },
    { input: [item("Prediction words", s.predNorm), item("Gold words", s.goldNorm)], output: [item("Shared words", match.common)] },
    { input: [item("Shared words", match.common), item("Predicted", match.predLen), item("Gold", match.goldLen)], output: [item("Precision", n.match.precision), item("Recall", n.match.recall), item("F1", n.match.f1), item("Exact match", match.em)] },
  ][step];
}

/** See-it figure for 7.1.2: pick a span from scores, then mark a guess against the gold answer. */
export default function See712({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const { worked, match } = values;
  return (
    <div className="u712-see">
      <StageFlow stages={STAGES} edges={EDGES} groups={GROUPS} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label="Question answering: scoring a span, then marking a guess" />
      {/* Sizer: every step's strip (and the overlap from step 6) shares one cell, so height never changes. */}
      <div className="u712-data">
        {ACTIVE.map((_, j) => (
          <div key={j} className="u712-data-step" data-on={j === at ? "" : undefined} aria-hidden={j === at ? undefined : "true"}>
            <StepData label="Question answering: data at this step" {...dataAt(j, values)} />
            {j >= 6 ? (
              <TokenMatch
                label="Overlap of the prediction and the gold answer"
                rows={[
                  { role: "prediction", tokens: worked.pred },
                  { role: "gold", tokens: worked.gold },
                ]}
                matches={worked.matches}
                counts={{ matched: match.common, top: match.predLen, bottom: match.goldLen }}
                ratios={j >= 7 ? [{ label: "Precision", value: match.precision }, { label: "Recall", value: match.recall }, { label: "F1", value: match.f1 }, { label: "Exact match", value: match.em }] : []}
                matchLabel="Shared words"
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
