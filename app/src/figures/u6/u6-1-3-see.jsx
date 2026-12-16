import { fill } from "../../../../js/shared/fill.js";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./u6-1-3-intuition.css";

// One stage per step. op shows before the step is reached, out after; lines = the dialog maths. {{x}} fills from bind().
// Text sizes are fixed by every state, so the controls below never move.
const GAP = 110;
const STAGES = [
  {
    id: "question",
    label: "Question",
    width: 150,
    op: "read the problem",
    out: "{{lab.batches}} batches, {{lab.failed}} fail",
    lines: ["{{lab.batches}} batches of {{lab.perBatch}} samples; {{lab.failed}} fail quality control.", "How many samples are usable?"],
  },
  {
    id: "total",
    label: "Step 1: total",
    width: 150,
    op: "multiply",
    out: "{{lab.total}}",
    lines: ["{{lab.batches}} × {{lab.perBatch}} = {{lab.total}}", "Carried to step 2: {{lab.total}}."],
  },
  {
    id: "usable",
    label: "Step 2: subtract",
    width: 150,
    op: "subtract the failures",
    out: "{{lab.usable}}",
    lines: ["{{lab.total}} − {{lab.failed}} = {{lab.usable}}", "Step 1 gave {{lab.total}}, so {{lab.total}} samples enter step 2."],
  },
  {
    id: "answer",
    label: "Final answer",
    width: 150,
    op: "mark the number",
    out: "{{lab.usable}} samples",
    lines: ["Final answer: {{lab.usable}} samples."],
  },
  {
    id: "chains",
    label: "Sample {{n}} chains",
    width: 150,
    op: "ask again",
    out: "{{s.votes}}",
    lines: ["The same question gives {{n}} chains that end with {{s.votes}}."],
  },
  {
    id: "vote",
    label: "Count votes",
    width: 150,
    op: "tally the answers",
    out: "{{s.tally}}",
    lines: ["Tally: {{s.tally}}."],
  },
  {
    id: "winner",
    label: "Majority answer",
    width: 170,
    op: "most votes wins",
    out: "{{vote.winner}}, share {{vote.share}}",
    lines: ["{{vote.winner}} has {{vote.votes}} of {{n}} votes: share {{vote.share}}.", "At chance {{p}} per chain, the majority is right with chance {{f.pMajority}}."],
  },
];

// Packet on each arrow = the value that travels. at = the step that lights it.
const edge = (a, b, packet, at, extra) => ({ id: `${a}-${b}`, source: a, target: b, packet, at, ...extra });
const EDGES = [
  edge("question", "total", "{{lab.perBatch}} and {{lab.batches}}", 1),
  edge("total", "usable", "total {{lab.total}}", 2),
  edge("usable", "answer", "{{lab.usable}}", 3),
  edge("answer", "chains", "same question", 4),
  edge("chains", "vote", "{{n}} answers", 5),
  edge("vote", "winner", "{{vote.winner}} × {{vote.votes}}", 6),
  // Repeat frame: the whole chain runs again for every sampled chain.
  edge("answer", "question", "once per chain", 4, { route: "loop", fromSide: "top", toSide: "top" }),
];

const ACTIVE = [
  ["question"],
  ["question-total", "total"],
  ["total-usable", "usable"],
  ["usable-answer", "answer"],
  ["answer-chains", "answer-question", "chains"],
  ["chains-vote", "vote"],
  ["vote-winner", "winner"],
];

const item = (name, value) => ({ name, value: typeof value === "number" ? String(value) : value });

// In and Out per step: strings only (bound values), so nothing is rounded twice.
function dataAt(step, v) {
  const { lab, vote, n, s, f } = v;
  const reads = [item("Batches", lab.batches), item("Samples per batch", lab.perBatch), item("Failed", lab.failed)];
  return [
    { input: reads, output: [item("Question", "how many are usable?")] },
    { input: [item("Batches", lab.batches), item("Samples per batch", lab.perBatch)], output: [item("Total", lab.total)] },
    { input: [item("Total", lab.total), item("Failed", lab.failed)], output: [item("Usable", lab.usable)] },
    { input: [item("Usable", lab.usable)], output: [item("Final answer", `${lab.usable} samples`)] },
    { input: [item("Question", "same prompt"), item("Chains", n)], output: [item("Answers", s.votes)] },
    { input: [item("Answers", s.votes)], output: [item("Tally", s.tally)] },
    { input: [item("Tally", s.tally), item("Chance one chain is right", v.p)], output: [item("Majority answer", vote.winner), item("Share", vote.share), item("Chance the majority is right", f.pMajority)] },
  ][step];
}

/** See-it figure for 6.1.3: one chain step by step, then the vote over several chains. */
export default function See613({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  // Labels carry {{n}}: fill here so StageFlow's own fill sees final text.
  const stages = STAGES.map((st) => ({ ...st, label: fill(st.label, values) }));
  return (
    <div className="u613-see">
      <StageFlow stages={stages} edges={EDGES} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label="One reasoning chain, then a vote over several chains" />
      <div className="u613-data">
        {ACTIVE.map((_, k) => (
          <div key={k} className="u613-data-step" data-on={k === at ? "" : undefined} aria-hidden={k === at ? undefined : "true"}>
            <StepData label="One reasoning chain and the vote: data at this step" {...dataAt(k, values)} />
          </div>
        ))}
      </div>
    </div>
  );
}
