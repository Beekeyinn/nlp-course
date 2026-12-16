import { useMemo } from "react";
import { fmtVec } from "../../../../js/ui/format.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./u5-3-3-intuition.css";

const NONE = {}; // StageFlow values: every string below is final, no {{ }}.
const LANE_GAP = 40;
const ARROW = [150, 110]; // room per lane for the widest packet label ("D = 140,000,000,000")
// Ids lit per step: steps 1 to 3 the scaling lane, steps 4 to 8 the routing lane.
const ACTIVE = [["n"], ["n-d", "d"], ["d-c", "c"], ["logits"], ["logits-soft", "soft"], ["soft-top", "top"], ["top-renorm", "renorm"], ["renorm-mix", "mix"]];

const item = (name, value) => ({ name, value });
const sizeOf = (s) => boxSize({ label: s.label, op: s.op, out: s.out, lines: s.body?.lines, grid: s.body?.grid, digits: s.body?.digits, width: s.width });

// Stages with final strings (v = bound values). lane 0 scaling, lane 1 routing; at = step that reaches the box.
function build(v) {
  const { c, s, f, experts, topK, base } = v;
  const nos = Array.from({ length: experts }, (_, i) => String(i + 1));
  const kept = v.chosenNo.map((no) => `expert ${no}`);
  const sci = (m, e) => `$ ${m} \\times ${base}^{${e}}$`;
  const raw = [
    { id: "n", lane: 0, label: "Parameters N", op: "choose the model size", out: `N = ${c.N}`, width: 210, lines: [`N = ${c.N} parameters`, sci(s.Nmant, v.Nexp)] },
    {
      id: "d",
      lane: 0,
      label: "Training tokens D",
      op: `${v.tokensPerParam} tokens per parameter`,
      out: `D = ${c.D}`,
      width: 210,
      lines: [`D = ${v.tokensPerParam} × N = ${v.tokensPerParam} × ${c.N} = ${c.D} tokens`, sci(s.Dmant, v.Dexp)],
    },
    {
      id: "c",
      lane: 0,
      label: "Training operations C",
      op: `${v.opsPerToken} × N × D`,
      out: `C = ${s.Csup}`,
      width: 210,
      lines: [
        `C = ${v.opsPerToken} × N × D`,
        `${v.opsPerToken} × ${s.Nmant} × ${s.Dmant} = ${s.prodMant}, and ${v.Nexp} + ${v.Dexp} = ${v.expSum}`,
        `$ ${s.prodMant} \\times ${base}^{${v.expSum}} = ${s.Cmant} \\times ${base}^{${v.Cexp}}$`,
      ],
    },
    {
      id: "logits",
      lane: 1,
      label: "Router scores",
      op: "one score per expert",
      out: `scores: 1×${experts}`,
      body: { grid: [nos, v.scores], digits: 1, gridLabel: "Expert number, then router score" },
      lines: [`${experts} experts`, `Scores: ${s.scores} (illustrative numbers)`],
    },
    {
      id: "soft",
      lane: 1,
      label: "Softmax",
      op: "scores to probabilities",
      out: `probabilities: 1×${experts}`,
      body: { grid: [nos, v.probs], gridLabel: "Expert number, then probability" },
      lines: [`Probabilities: ${s.probs}`],
    },
    {
      id: "top",
      lane: 1,
      label: "Top-k pick",
      op: `keep the ${topK} largest`,
      out: `chosen: 1×${topK}`,
      body: { grid: [kept, f.chosenProbs], gridLabel: "Chosen expert, then its probability" },
      lines: [`Top ${topK}: ${kept.map((k, i) => `${k} = ${f.chosenProbs[i]}`).join(", ")}`],
    },
    {
      id: "renorm",
      lane: 1,
      label: "Renormalise",
      op: "divide by their sum",
      out: `weights: 1×${topK}`,
      body: { grid: [kept, f.weights], gridLabel: "Chosen expert, then its weight" },
      lines: [`Sum = ${f.chosenProbs.join(" + ")} = ${f.keptSum}`, ...f.weights.map((w, i) => `${f.chosenProbs[i]} / ${f.keptSum} = ${w}`)],
    },
    {
      id: "mix",
      lane: 1,
      label: "Expert mix",
      op: "weighted sum of expert outputs",
      out: `${topK} of ${experts} experts ran`,
      body: { lines: [...kept.map((k, i) => `${f.weights[i]} × ${k}`), `share run: ${s.sharePct}%`] },
      lines: [`Output = ${kept.map((k, i) => `${f.weights[i]} × ${k}`).join(" + ")}`, `${topK} of ${experts} experts ran: ${s.sharePct}% of the expert weights`, `All ${experts} experts stay in memory`],
    },
  ].map((st, i) => ({ ...st, at: i }));

  // Each lane runs left to right on its own centre line, so every straight edge is level.
  const sizes = raw.map(sizeOf);
  const laneH = [0, 1].map((l) => Math.max(...raw.flatMap((st, i) => (st.lane === l ? [sizes[i].h] : []))));
  const top = [0, laneH[0] + LANE_GAP];
  const cursor = [0, 0];
  const stages = raw.map((st, i) => {
    const x = cursor[st.lane];
    cursor[st.lane] += sizes[i].w + ARROW[st.lane];
    return { ...st, x, y: top[st.lane] + (laneH[st.lane] - sizes[i].h) / 2 };
  });

  const e = (a, b, packet) => ({ id: `${a}-${b}`, source: a, target: b, packet });
  const edges = [
    e("n", "d", `N = ${c.N}`),
    e("d", "c", `D = ${c.D}`),
    e("logits", "soft", `scores: 1×${experts}`),
    e("soft", "top", `probs: 1×${experts}`),
    e("top", "renorm", `chosen: 1×${topK}`),
    e("renorm", "mix", `weights: 1×${topK}`),
  ];

  const chosen = kept.map((k, i) => `${k} (${f.chosenProbs[i]})`).join(", ");
  const weights = fmtVec(v.weights);
  const data = [
    { input: [item("Model size", `${c.N} parameters`)], output: [item("N", c.N)] },
    { input: [item("N", c.N), item("Tokens per parameter", String(v.tokensPerParam))], output: [item("D", c.D)] },
    { input: [item("N", c.N), item("D", c.D)], output: [item("C", s.Cwords)] },
    { input: [item("Experts", String(experts))], output: [item("Scores", s.scores)] },
    { input: [item("Scores", s.scores)], output: [item("Probabilities", s.probs)] },
    { input: [item("Probabilities", s.probs)], output: [item("Chosen", chosen)] },
    { input: [item("Chosen", chosen), item("Sum", f.keptSum)], output: [item("Weights", weights)] },
    {
      input: [item("Weights", weights)],
      output: [item("Experts that ran", `${topK} of ${experts}`), item("Share of expert weights", `${s.sharePct}%`), item("Experts in memory", `${experts} of ${experts}`)],
    },
  ];
  return { stages, edges, data };
}

/** See-it figure for 5.3.3: scaling lane (N, D, C) above a routing lane (scores, softmax, top-k, renormalise, mix), one stage per step. */
export default function See533({ step = 0, values, animate = true }) {
  const built = useMemo(() => build(values), [values]);
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const label = "Scaling lane and expert routing lane";
  return (
    <div className="u533-see">
      <StageFlow stages={built.stages} edges={built.edges} active={ACTIVE} step={at} values={NONE} animate={animate} label={label} />
      <StepData label={`${label}: data at this step`} {...built.data[at]} />
    </div>
  );
}
