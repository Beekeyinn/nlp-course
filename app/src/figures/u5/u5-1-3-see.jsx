import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./u5-1-3-intuition.css";

const GAP = 160; // fits "trained: 108,375,552" beside the arrow
const ROW_GAP = 56; // clears group frame head room (28) + padding (12) + air
const LABEL = "Three transfer routes on one checkpoint, then a decision walk";

// Frozen and trained counts of one route as a 2-row grid; the trained row is framed.
const split = (frozen, trained, gridLabel) => (v) => ({ grid: [["frozen", frozen(v)], ["trained", trained(v)]], hi: { row: 1 }, gridLabel });

// Stage: lane 0..2 = the three routes (top aligned), no lane = centred between them. at = step that reaches it.
// op shows before the step, out after; body = in-box content (fn of values); lines = dialog maths.
const STAGES = [
  {
    id: "ckpt",
    col: 0,
    at: 0,
    width: 190,
    label: "BERT-base checkpoint",
    op: "pretrained, ready to adapt",
    out: "{{c.total}} counted",
    body: (v) => ({ lines: [`${v.layers} layers, width ${v.dModel}`] }),
    lines: ["Counted: {{c.total}} parameters in {{layers}} layers of width {{dModel}}.", "Published: about {{s.pubTotal}}."],
  },
  {
    id: "fe",
    lane: 0,
    col: 1,
    at: 1,
    label: "Feature extraction",
    op: "freeze it, add a head",
    out: "trains {{c.head.params}}",
    body: split((v) => v.c.total, (v) => v.c.head.params, "Feature extraction: frozen and trained parameters"),
    lines: ["Head: {{dModel}} × {{classes}} weights plus {{classes}} biases = {{c.head.params}} parameters.", "The {{c.total}} counted checkpoint parameters are present but not trained."],
  },
  {
    id: "lora",
    lane: 1,
    col: 1,
    at: 2,
    label: "LoRA adapters",
    op: "freeze it, add adapters",
    out: "trains {{c.lora.total}}",
    body: split((v) => v.c.total, (v) => v.c.lora.total, "LoRA: frozen and trained parameters"),
    lines: ["Adapters: {{layers}} layers × {{targets}} matrices × {{c.lora.perMatrix}} = {{c.lora.total}} parameters.", "The {{c.total}} counted checkpoint parameters are present but not trained."],
  },
  {
    id: "full",
    lane: 2,
    col: 1,
    at: 3,
    label: "Full fine-tuning",
    op: "unfreeze every weight",
    out: "trains all weights",
    body: split((v) => v.c.full.frozen, (v) => v.c.total, "Full fine-tuning: frozen and trained parameters"),
    lines: ["Every weight is trained, including the {{c.total}} counted parameters.", "Nothing is frozen."],
  },
  {
    id: "cmp",
    col: 2,
    at: 4,
    label: "Share trained",
    op: "trained over checkpoint",
    out: "three shares",
    body: (v) => ({
      grid: [["head only", `${v.f.head.pct}%`], ["LoRA", `${v.f.lora.pct}%`], ["all weights", `${v.f.full.pct}%`]],
      gridLabel: "Share of the checkpoint trained, per route",
    }),
    lines: ["Each trained count is divided by the checkpoint's {{c.total}} counted parameters.", "Feature extraction: {{f.head.pct}} percent.", "LoRA: {{f.lora.pct}} percent.", "Full fine-tuning: {{f.full.pct}} percent."],
  },
  {
    id: "scen",
    col: 3,
    at: 5,
    label: "Scenario",
    op: "inputs to the walk",
    out: "inputs read",
    body: (v) => ({ grid: [["resources", v.s.resources], ["memory", v.s.memory], ["task variants", v.s.tasks]], gridLabel: "Scenario: resources, memory, task variants" }),
    lines: ["Resources: {{s.resources}}.", "Memory: {{s.memory}}.", "Task variants: {{s.tasks}}."],
  },
  {
    id: "q1",
    col: 4,
    at: 6,
    width: 210,
    label: "Question 1",
    op: "the first question",
    out: "answer: {{s.q1}}",
    body: { lines: ["Most adaptation, and the resources for it?"] },
    lines: ["Question: is the most adaptation wanted, with the resources to afford it?", "Scenario resources: {{s.resources}}.", "Answer: {{s.q1}}."],
  },
  {
    id: "q2",
    col: 5,
    at: 7,
    width: 210,
    label: "Question 2",
    op: "the second question",
    out: "answer: {{s.q2}}",
    body: { lines: ["Memory tight, or many task variants?"] },
    lines: ["Question: is memory tight, or are there many task variants?", "Scenario memory: {{s.memory}}. Scenario task variants: {{s.tasks}}.", "Answer: {{s.q2}}."],
  },
  {
    id: "pick",
    col: 6,
    at: 8,
    label: "Route picked",
    op: "scenario to route",
    out: "{{s.pick}}",
    body: (v) => ({ grid: [["trains", v.c.pick.count], ["share", `${v.f.pick.pct}%`]], gridLabel: "Route picked: parameters trained and share" }),
    lines: ["Route for this scenario: {{s.pick}}.", "It trains {{c.pick.count}} parameters, {{f.pick.pct}} percent of the {{c.total}} counted."],
  },
];

// Packet on each arrow = the count or answer that travels.
const edge = (a, b, packet) => ({ id: `${a}-${b}`, source: a, target: b, packet });
const EDGES = [
  edge("ckpt", "fe", "{{c.total}} frozen"),
  edge("ckpt", "lora", "{{c.total}} frozen"),
  edge("ckpt", "full", "all weights to train"),
  edge("fe", "cmp", "trained: {{c.head.params}}"),
  edge("lora", "cmp", "trained: {{c.lora.total}}"),
  edge("full", "cmp", "trained: {{c.total}}"),
  edge("cmp", "scen", "routes and counts"),
  edge("scen", "q1", "scenario"),
  edge("q1", "q2", "answer: {{s.q1}}"),
  edge("q2", "pick", "answer: {{s.q2}}"),
];

const GROUPS = [{ id: "routes", label: "three routes, one checkpoint", nodeIds: ["fe", "lora", "full"] }];

// Ids lit at each step: the box and the arrows into it. Nine steps = nine captions.
const ACTIVE = [
  ["ckpt"],
  ["ckpt-fe", "fe"],
  ["ckpt-lora", "lora"],
  ["ckpt-full", "full"],
  ["fe-cmp", "lora-cmp", "full-cmp", "cmp"],
  ["cmp-scen", "scen"],
  ["scen-q1", "q1"],
  ["q1-q2", "q2"],
  ["q2-pick", "pick"],
];

// Real size of a stage, as StageFlow draws it, so lanes and centred boxes line up.
function sizeOf(s, v) {
  const b = typeof s.body === "function" ? s.body(v) : s.body;
  return boxSize({
    label: s.label,
    op: fill(s.op, v),
    out: fill(s.out, v),
    lines: b?.lines?.map((l) => fill(l, v)),
    grid: b?.grid,
    width: s.width,
  });
}

// y per stage: lane boxes stacked from the top, every other box centred on the stack.
function place(v) {
  const sizes = STAGES.map((s) => sizeOf(s, v));
  const h = [0, 1, 2].map((n) => sizes[STAGES.findIndex((s) => s.lane === n)].h);
  const top = [0, h[0] + ROW_GAP, h[0] + h[1] + 2 * ROW_GAP];
  const total = h[0] + h[1] + h[2] + 2 * ROW_GAP;
  return STAGES.map((s, i) => ({ ...s, y: s.lane === undefined ? (total - sizes[i].h) / 2 : top[s.lane] }));
}

const item = (name, value) => ({ name, value: String(value) });

// In and Out strip per step: strings only, so nothing is rounded twice.
function dataAt(step, v) {
  const { c, f, s } = v;
  return [
    { input: [item("Layers", v.layers), item("Width", v.dModel)], output: [item("Parameters counted", c.total), item("Published, about", s.pubTotal)] },
    {
      input: [item("Checkpoint, frozen", c.total), item("Width", v.dModel), item("Classes", v.classes)],
      output: [item("Head: width × classes + classes", `${v.dModel} × ${v.classes} + ${v.classes} = ${c.head.params}`)],
    },
    {
      input: [item("Checkpoint, frozen", c.total), item("Rank", v.r), item("Matrices per layer", v.targets), item("Layers", v.layers)],
      output: [item("Adapter parameters, one matrix", c.lora.perMatrix), item("Adapter parameters trained", c.lora.total)],
    },
    { input: [item("Checkpoint", c.total)], output: [item("Frozen", c.full.frozen), item("Trained", c.total)] },
    {
      input: [item("Feature extraction trained", c.head.params), item("LoRA trained", c.lora.total), item("Full fine-tuning trained", c.total)],
      output: [item("Feature extraction share", `${f.head.pct} percent`), item("LoRA share", `${f.lora.pct} percent`), item("Full fine-tuning share", `${f.full.pct} percent`)],
    },
    { input: [item("Resources", s.resources), item("Memory", s.memory), item("Task variants", s.tasks)] },
    { input: [item("Resources", s.resources)], output: [item("Question 1", s.q1)] },
    { input: [item("Memory", s.memory), item("Task variants", s.tasks)], output: [item("Question 2", s.q2)] },
    {
      input: [item("Question 1", s.q1), item("Question 2", s.q2)],
      output: [item("Route picked", s.pick), item("Parameters trained", c.pick.count), item("Share of the checkpoint", `${f.pick.pct} percent`)],
    },
  ][step];
}

/** See-it figure for 5.1.3: three routes on one checkpoint with frozen and trained counts, then a decision walk for one scenario. */
export default function See513({ step = 0, values, animate = true }) {
  const stages = useMemo(() => place(values), [values]);
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  return (
    <div className="u513-see">
      <StageFlow stages={stages} edges={EDGES} groups={GROUPS} active={ACTIVE} step={step} values={values} gap={GAP} animate={animate} label={LABEL} />
      <StepData label={`${LABEL}: data at this step`} {...dataAt(at, values)} />
    </div>
  );
}
