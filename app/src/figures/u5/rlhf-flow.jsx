import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { boxSize } from "../Flow.jsx";
import { showNum } from "../figureHelpers.js";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./fam-shared.css"; // .fam: Flow, gap, strip

// RLHF See-it (5.3.2): one pair, six stages. answers[0] chosen, [1] rejected.
// Objective reward = answers[0].reward. Procedure only.

export const RLHF_STEPS = 6; // steps 0..5, one per stage in the order above
const GAP = 112; // fits "gap: 1.5000" and "KL: 0.2500" centred on the arrow
const ROW_GAP = 48; // air between rows; diagonals + packet labels need it
const LIFT = 40; // loop and skip arcs clear row boxes + label

const dollar = (s) => String(s).replace(/\$/g, "\\$"); // dialog goes through MathText: literal $ escaped

// Bad data throws like fill(): never print an em dash or "undefined".
// R69: whole number plain ("2"), else 4 dp ("1.5000"). Same rule as Check optionText (showNum).
const num = (v, name) => {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`RlhfFlow: ${name} must be a finite number`);
  return showNum(v);
};
const str = (v, name) => {
  if (typeof v !== "string" || v.trim() === "") throw new Error(`RlhfFlow: ${name} must be a non-empty string`);
  return v;
};

/** Display strings for fill(). Root = plain (box text); q = $-escaped (dialog maths). */
function toValues(d) {
  const [a, b] = d.answers;
  const prompt = str(d.prompt, "prompt");
  const t0 = str(a?.text, "answers[0].text");
  const t1 = str(b?.text, "answers[1].text");
  return {
    prompt,
    a0: t0,
    a1: t1,
    q: { prompt: dollar(prompt), a0: dollar(t0), a1: dollar(t1) },
    rA: num(a.reward, "answers[0].reward"),
    rB: num(b.reward, "answers[1].reward"),
    gap: num(d.gap, "gap"),
    p: num(d.pPrefer, "pPrefer"),
    loss: num(d.loss, "loss"),
    beta: num(d.beta, "beta"),
    kl: num(d.kl, "kl"),
    objective: num(d.objective, "objective"),
  };
}

// Stage = {id,label,col,row,width,at,out?,lines (box),dialog (maths)}. y filled in by place().
const SPEC = [
  {
    id: "policy",
    label: "Supervised policy",
    col: 0,
    row: 1,
    width: 200,
    at: 0,
    lines: ["prompt: {{prompt}}"],
    dialog: ["Prompt: {{q.prompt}}", "Both answers below are sampled from this policy."],
  },
  {
    id: "ans-a",
    label: "Sampled answer A",
    col: 1,
    row: 0,
    width: 200,
    at: 1,
    lines: ["{{a0}}"],
    dialog: ["Answer A: {{q.a0}}"],
  },
  {
    id: "ans-b",
    label: "Sampled answer B",
    col: 1,
    row: 2,
    width: 200,
    at: 1,
    lines: ["{{a1}}"],
    dialog: ["Answer B: {{q.a1}}"],
  },
  {
    id: "pick",
    label: "Human pick",
    col: 2,
    row: 1,
    width: 190,
    at: 2,
    lines: ["chosen: answer A", "rejected: answer B"],
    dialog: ["Chosen: answer A, {{q.a0}}", "Rejected: answer B, {{q.a1}}"],
  },
  {
    id: "reward",
    label: "Reward model",
    col: 3,
    row: 1,
    width: 190,
    at: 3,
    lines: ["A: {{rA}}", "B: {{rB}}", "gap A − B: {{gap}}"],
    dialog: ["Score of answer A: {{rA}}", "Score of answer B: {{rB}}", String.raw`Gap $r_A - r_B$ = {{rA}} − {{rB}} = {{gap}}`],
  },
  {
    id: "loss",
    label: "Preference loss",
    col: 4,
    row: 1,
    width: 200,
    at: 4,
    lines: ["P(A over B): {{p}}", "loss: {{loss}}"],
    dialog: [
      String.raw`$P = \sigma(r_A - r_B)$ = σ({{gap}}) = {{p}}`,
      String.raw`$L = -\ln P$ = −ln {{p}} = {{loss}}`,
    ],
  },
  {
    id: "update",
    label: "Policy update",
    col: 5,
    row: 1,
    width: 230,
    at: 5,
    lines: ["reward r: {{rA}}", "β × KL: {{beta}} × {{kl}}", "objective: {{objective}}"],
    dialog: [
      "Reward of answer A from the reward model: r = {{rA}}",
      "KL from the reference copy: {{kl}}, weight β = {{beta}}",
      String.raw`$J = r - \beta\,\mathrm{KL}$ = {{rA}} − {{beta}} × {{kl}} = {{objective}}`,
    ],
  },
  {
    id: "ref",
    label: "Reference copy",
    col: 0,
    row: 2,
    width: 200,
    at: 0,
    out: "kept fixed",
    lines: [],
    dialog: ["Copy of the supervised policy, kept fixed.", "The update measures KL = {{kl}} against this copy."],
  },
];

const EDGES = [
  { id: "copy", source: "policy", target: "ref", fromSide: "bottom", toSide: "top", packet: "frozen copy" },
  { id: "s1", source: "policy", target: "ans-a", packet: "sample 1" },
  { id: "s2", source: "policy", target: "ans-b", packet: "sample 2" },
  { id: "a-pick", source: "ans-a", target: "pick", packet: "A: chosen" },
  { id: "b-pick", source: "ans-b", target: "pick", packet: "B: rejected" },
  { id: "pick-rm", source: "pick", target: "reward", packet: "pair A, B" },
  { id: "rm-loss", source: "reward", target: "loss", packet: "gap: {{gap}}" },
  { id: "loss-up", source: "loss", target: "update", packet: "reward r: {{rA}}" },
  // KL arrives from the frozen copy: dashed arc under the row, over every box between.
  { id: "kl", source: "ref", target: "update", route: "skip", fromSide: "bottom", toSide: "bottom", lift: LIFT, packet: "KL: {{kl}}" },
  // Updated policy goes back to the start: rounded arc over the row.
  { id: "loop", source: "update", target: "policy", route: "loop", fromSide: "top", toSide: "top", lift: LIFT, packet: "update: objective {{objective}}" },
];

// Lit ids per step. Step 0 also lights the copy (made once, at the start); step 5 lights the KL source.
const ACTIVE = [
  ["policy", "ref", "copy"],
  ["ans-a", "ans-b", "s1", "s2"],
  ["pick", "a-pick", "b-pick"],
  ["reward", "pick-rm"],
  ["loss", "rm-loss"],
  ["update", "ref", "loss-up", "kl", "loop"],
];

// Real box size (same inputs Flow uses) so rows can centre their boxes on one line.
const sizeOf = (s, v) => boxSize({ label: s.label, out: s.out && fill(s.out, v), lines: s.lines.map((l) => fill(l, v)), width: s.width });

/** Spec -> StageFlow stages: body = box lines, lines = dialog maths, y centres each box in its row. */
function place(v) {
  const sizes = SPEC.map((s) => sizeOf(s, v));
  const rowH = new Map();
  SPEC.forEach((s, i) => rowH.set(s.row, Math.max(rowH.get(s.row) ?? 0, sizes[i].h)));
  const top = new Map();
  let at = 0;
  for (const r of [...rowH.keys()].sort((a, b) => a - b)) {
    top.set(r, at);
    at += rowH.get(r) + ROW_GAP;
  }
  return SPEC.map((s, i) => ({
    id: s.id,
    label: s.label,
    col: s.col,
    row: s.row,
    width: s.width,
    at: s.at,
    out: s.out,
    y: top.get(s.row) + (rowH.get(s.row) - sizes[i].h) / 2,
    body: s.lines.length ? { lines: s.lines } : undefined,
    lines: s.dialog,
  }));
}

// In/Out strip per step. Numbers pre-shown via showNum(): StepData passes strings through, raw numbers would get 4 dp.
// Data already validated by toValues (useMemo runs first), so showNum() sees finite numbers.
const ioOf = (raw) => {
  const d = { ...raw, gap: showNum(raw.gap), pPrefer: showNum(raw.pPrefer), loss: showNum(raw.loss), beta: showNum(raw.beta), kl: showNum(raw.kl), objective: showNum(raw.objective) };
  const [a, b] = raw.answers.map((x) => ({ ...x, reward: showNum(x.reward) }));
  return [
    { input: [{ name: "prompt", value: d.prompt }], output: [{ name: "reference copy", value: "kept fixed" }] },
    { input: [{ name: "prompt", value: d.prompt }], output: [{ name: "answer A", value: a.text }, { name: "answer B", value: b.text }] },
    { input: [{ name: "answer A", value: a.text }, { name: "answer B", value: b.text }], output: [{ name: "chosen", value: "answer A" }, { name: "rejected", value: "answer B" }] },
    { input: [{ name: "chosen", value: "answer A" }, { name: "rejected", value: "answer B" }], output: [{ name: "score A", value: a.reward }, { name: "score B", value: b.reward }, { name: "gap", value: d.gap }] },
    { input: [{ name: "gap", value: d.gap }], output: [{ name: "P(A over B)", value: d.pPrefer }, { name: "loss", value: d.loss }] },
    { input: [{ name: "reward r", value: a.reward }, { name: "KL", value: d.kl }, { name: "β", value: d.beta }], output: [{ name: "objective", value: d.objective }] },
  ];
};

/** RLHF figure: step 0..5 (see ACTIVE). Throws on malformed data: FigureBoundary shows the error. */
export default function RlhfFlow({ step = 0, animate = true, data, label = "RLHF: sampled answers, human pick, reward model, policy update with a KL penalty" }) {
  if (!data || !Array.isArray(data.answers) || data.answers.length !== 2) throw new Error("RlhfFlow: data.answers needs two answers");
  const values = useMemo(() => toValues(data), [data]);
  const stages = useMemo(() => place(values), [values]);
  // Out of range steps stick to the last stage; Flow lights from ACTIVE only for 0..5.
  const now = Math.min(Math.max(Math.trunc(step) || 0, 0), RLHF_STEPS - 1);
  const io = ioOf(data)[now];
  return (
    <div className="fam">
      <StageFlow stages={stages} edges={EDGES} active={ACTIVE} step={now} values={values} gap={GAP} rowGap={ROW_GAP} animate={animate} label={label} />
      <StepData label="RLHF: data at this step" input={io.input} output={io.output} />
    </div>
  );
}
