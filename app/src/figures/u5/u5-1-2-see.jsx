import { useMemo } from "react";
import { visiblePairs } from "../../../../js/core/attention.js";
import { fill } from "../../../../js/shared/fill.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import MaskGrid from "./mask-grid.jsx";
import "./u5-1-2-intuition.css";

const GAP = 140; // fits "context: 1×2" beside the arrow
const ROW_GAP = 40;
const READ_STEP = 2; // the target row is framed when the lanes read

// Stage: row 0 masked lane, row 1 next-word lane, mid = shared box centred between them.
// op shows before the step, out after; body.lines sit in the box; lines = the dialog maths.
const STAGES = [
  {
    id: "sent",
    mid: true,
    col: 0,
    at: 0,
    width: 190,
    label: "Sentence",
    op: "choose the word to predict",
    out: "word {{hiddenNo}} is {{s.truth}}",
    body: { lines: ["{{s.sentence}}"] },
    lines: ["Sentence: {{s.sentence}}", "Word {{hiddenNo}} of {{nExam}} is {{s.truth}}."],
  },
  {
    id: "hideM",
    row: 0,
    col: 1,
    at: 1,
    width: 210,
    label: "Masked: hide",
    op: "replace word {{hiddenNo}}",
    out: "word {{hiddenNo}} is [MASK]",
    body: { lines: ["{{s.masked}}"] },
    lines: ["View: {{s.masked}}", "Every other word stays."],
  },
  {
    id: "readM",
    row: 0,
    col: 2,
    at: 2,
    width: 190,
    label: "Masked: read",
    op: "both sides",
    out: "reads {{s.left}}, {{s.right}}",
    lines: ["Left word: {{s.left}}.", "Right word: {{s.right}}.", "The full mask lets this row read all {{nExam}} words; the toy model uses these two."],
  },
  {
    id: "probM",
    row: 0,
    col: 3,
    at: 3,
    width: 170,
    label: "Masked: probability",
    op: "p of the true word",
    out: "p = {{f.pMLM}}",
    lines: [
      String.raw`Each candidate word $w$ scores $p(w \mid \text{{{s.left}}})\,p(\text{{{s.right}}} \mid w)$, divided by the sum over every word.`,
      "True word {{s.truth}}: p = {{f.pMLM}}.",
    ],
  },
  {
    id: "lossM",
    row: 0,
    col: 4,
    at: 4,
    width: 170,
    label: "Masked: loss",
    op: "minus ln p",
    out: "loss = {{f.lossMLM}}",
    lines: [String.raw`$-\ln$ {{f.pMLM}} = {{f.lossMLM}}`],
  },
  {
    id: "hideA",
    row: 1,
    col: 1,
    at: 1,
    width: 210,
    label: "Next word: cut",
    op: "keep the words before it",
    out: "predict word {{hiddenNo}}",
    body: { lines: ["{{s.cut}}"] },
    lines: ["View: {{s.cut}}", "Only the words before word {{hiddenNo}} are kept; the word itself is what is predicted."],
  },
  {
    id: "readA",
    row: 1,
    col: 2,
    at: 2,
    width: 190,
    label: "Next word: read",
    op: "left side only",
    out: "reads {{s.left}}",
    lines: ["Left word: {{s.left}}.", "Nothing to the right is available.", "The causal mask hides every word after the one being read; the toy model uses the left word."],
  },
  {
    id: "probA",
    row: 1,
    col: 3,
    at: 3,
    width: 170,
    label: "Next word: probability",
    op: "p of the true word",
    out: "p = {{f.pAR}}",
    lines: [String.raw`Each candidate word $w$ scores $p(w \mid \text{{{s.left}}})$.`, "True word {{s.truth}}: p = {{f.pAR}}."],
  },
  {
    id: "lossA",
    row: 1,
    col: 4,
    at: 4,
    width: 170,
    label: "Next word: loss",
    op: "minus ln p",
    out: "loss = {{f.lossAR}}",
    lines: [String.raw`$-\ln$ {{f.pAR}} = {{f.lossAR}}`],
  },
  {
    id: "cmp",
    mid: true,
    col: 5,
    at: 5,
    width: 190,
    label: "Compare",
    op: "next word minus masked",
    out: "{{f.lossGap}} higher",
    body: { lines: ["{{f.lossAR}} − {{f.lossMLM}}"] },
    lines: ["{{f.lossAR}} − {{f.lossMLM}} = {{f.lossGap}}"],
  },
];

// Packet on each arrow = shape or value that travels. at = step that lights it.
const edge = (a, b, packet, at) => ({ id: `${a}-${b}`, source: a, target: b, packet, at });
const EDGES = [
  edge("sent", "hideM", "words: 1×{{nExam}}", 1),
  edge("hideM", "readM", "view: 1×{{nExam}}", 2),
  edge("readM", "probM", "context: 1×{{ctxM}}", 3),
  edge("probM", "lossM", "p = {{f.pMLM}}", 4),
  edge("lossM", "cmp", "loss = {{f.lossMLM}}", 5),
  edge("sent", "hideA", "words: 1×{{nExam}}", 1),
  edge("hideA", "readA", "view: 1×{{leftCount}}", 2),
  edge("readA", "probA", "context: 1×{{ctxA}}", 3),
  edge("probA", "lossA", "p = {{f.pAR}}", 4),
  edge("lossA", "cmp", "loss = {{f.lossAR}}", 5),
];

// Ids lit at each step: the boxes of that column and the arrows into them.
const ACTIVE = [
  ["sent"],
  ["sent-hideM", "sent-hideA", "hideM", "hideA"],
  ["hideM-readM", "hideA-readA", "readM", "readA"],
  ["readM-probM", "readA-probA", "probM", "probA"],
  ["probM-lossM", "probA-lossA", "lossM", "lossA"],
  ["lossM-cmp", "lossA-cmp", "cmp"],
];

// Real size of a stage, as StageFlow draws it, so rows and shared boxes centre exactly.
const sizeOf = (s, v) =>
  boxSize({ label: s.label, op: fill(s.op, v), out: fill(s.out, v), lines: s.body?.lines?.map((l) => fill(l, v)), width: s.width });

// y per stage: each lane box is centred in its lane, shared boxes between the lanes.
function place(v) {
  const sizes = STAGES.map((s) => sizeOf(s, v));
  const rowH = [0, 1].map((r) => Math.max(...STAGES.flatMap((s, i) => (s.row === r ? [sizes[i].h] : []))));
  const top = [0, rowH[0] + ROW_GAP];
  const total = rowH[0] + ROW_GAP + rowH[1];
  return STAGES.map((s, i) => ({ ...s, y: s.mid ? (total - sizes[i].h) / 2 : top[s.row] + (rowH[s.row] - sizes[i].h) / 2 }));
}

const item = (name, value) => ({ name, value });

// In and Out strip per step: strings only (bound values), so nothing is rounded twice.
function dataAt(step, v) {
  const { s, f } = v;
  const reads = [item("Masked lane reads", `${s.left}, ${s.right}`), item("Next-word lane reads", s.left)];
  const views = [item("Masked lane", s.masked), item("Next-word lane", s.cut)];
  const p = [item("Masked lane p", f.pMLM), item("Next-word lane p", f.pAR)];
  const loss = [item("Masked lane loss", f.lossMLM), item("Next-word lane loss", f.lossAR)];
  return [
    { input: [item("Sentence", s.sentence)], output: [item("Hidden word", `word ${v.hiddenNo}, ${s.truth}`)] },
    { input: [item("Sentence", s.sentence)], output: views },
    { input: views, output: reads },
    { input: reads, output: p },
    { input: p, output: loss },
    { input: loss, output: [item("Next word minus masked", f.lossGap)] },
  ][step];
}

/** See-it figure for 5.1.2: masked and next-word lanes over one sentence, then the two masks. */
export default function See512({ step = 0, values, animate = true }) {
  const stages = useMemo(() => place(values), [values]);
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const { s } = values;
  const n = s.tokens.length;
  const t = values.hiddenNo - 1;
  const reading = at >= READ_STEP;
  const [full, causal] = [visiblePairs(n, "full"), visiblePairs(n, "causal")];

  return (
    <div className="u512-see">
      <StageFlow stages={stages} edges={EDGES} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label="Masked and next-word lanes over one sentence" />
      {/* Controls sit below, so nothing above them may change height with the step:
          flow boxes are sized once from every state (op/out, all body lines);
          grids mount at step 0 with the target row held (mark word in layout, hidden, frame is shadow only);
          every step's data strip shares one cell, only the current one is seen or read.
          Mark words stay short (one line in the 5.5rem name column): every table row keeps one height. */}
      <div className="u512-grids">
        <MaskGrid n={n} kind="full" tokens={s.names} target={t} held={!reading} targetLabel="hidden word" caption={`Full mask: ${full} pairs read each other`} />
        <MaskGrid
          n={n}
          kind="causal"
          tokens={s.names}
          target={t > 0 ? t - 1 : undefined}
          held={!reading}
          targetLabel={`predicts ${t + 1}`}
          caption={`Causal mask: ${causal} pairs read each other`}
        />
      </div>
      <div className="u512-data">
        {ACTIVE.map((_, k) => (
          <div key={k} className="u512-data-step" data-on={k === at ? "" : undefined} aria-hidden={k === at ? undefined : "true"}>
            <StepData label="Masked and next-word lanes: data at this step" {...dataAt(k, values)} />
          </div>
        ))}
      </div>
    </div>
  );
}
