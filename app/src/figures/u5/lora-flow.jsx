import { useMemo } from "react";
import { matmul } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./lora-flow.css";

// h = W0 x + (alpha / r) B (A x). data = loraForward(...) result + { x, W0, B, A, alpha, r }; x = k x 1 column.
// 7 steps, one per box: x, frozen, A, B, scale, add, merged. All numbers from data.

const GAP = 150; // fits "compare with h: 3×1" centred on the arrow
const ROW_GAP = 56; // clears group frame head room (28) + padding (12) + air
const DEFAULT_LABEL = "LoRA forward pass: frozen lane and adapter lane merging in an add box";
const STRIP_LABEL = "LoRA forward pass: data at this step";
const STEPS = 7;

// Not showNum: that one prints float noise (2.0000000000000004) as 2.0000; here 1e-9 snaps it to 2.
const show = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x) || 0) : fmt(x, 4));
const row = (v) => `[${v.map(show).join(", ")}]`;
const flat = (M) => M.map((r) => r[0]); // column -> plain list
const mat = (M) => `[${M.map(row).join(", ")}]`;
const cells = (M) => M.map((r) => r.map(show));
const nv = (name, value) => ({ name, value });

// Pure spec: stages, edges, groups, lit ids per step, In/Out strip per step. Lane builders are separate for reuse.
function frozenLane({ W0, base, d, k }) {
  return [
    {
      id: "w0",
      label: "Frozen W₀ · x",
      col: 1,
      row: 0,
      op: "W₀ times x",
      out: `base: ${d}×1`,
      body: { lines: [`base = ${row(flat(base))}`], grid: cells(W0), gridLabel: "Frozen W₀" },
      lines: [String.raw`$W_0 x$ = ${row(flat(base))}`, String.raw`$W_0$ is ${d}×${k}, $x$ is ${k}×1, the product is ${d}×1.`],
    },
  ];
}

function adapterLane({ A, B, ax, bax, update, alpha, r, scale, d, k }) {
  return [
    {
      id: "a",
      label: "A · x",
      col: 1,
      row: 1,
      op: "A times x",
      out: `A x: ${r}×1`,
      body: { lines: [`A x = ${row(flat(ax))}`], grid: cells(A), gridLabel: "A (trainable)" },
      lines: [String.raw`$Ax$ = ${row(flat(ax))}`, String.raw`$A$ is ${r}×${k}, $x$ is ${k}×1, the product is ${r}×1.`],
    },
    {
      id: "b",
      label: "B · (A x)",
      col: 2,
      row: 1,
      op: "B times A x",
      out: `B A x: ${d}×1`,
      body: { lines: [`B A x = ${row(flat(bax))}`], grid: cells(B), gridLabel: "B (trainable)" },
      lines: [String.raw`$B(Ax)$ = ${row(flat(bax))}`, String.raw`$B$ is ${d}×${r}, $Ax$ is ${r}×1, the product is ${d}×1.`],
    },
    {
      id: "s",
      label: "Scale α / r",
      col: 3,
      row: 1,
      op: "multiply by α / r",
      out: `update: ${d}×1`,
      body: { lines: [`α / r = ${show(alpha)} / ${r} = ${show(scale)}`], grid: cells(update), gridLabel: "Update" },
      lines: [
        String.raw`$\alpha / r$ = ${show(alpha)} / ${r} = ${show(scale)}`,
        `update = ${show(scale)} · ${row(flat(bax))} = ${row(flat(update))}`,
      ],
    },
  ];
}

export function loraSpec(data) {
  const { x, W0, B, A, alpha, r, delta, merged, base, update, h, hMerged } = data;
  const [d, k] = [W0.length, x.length];
  const ax = matmul(A, x);
  const bax = matmul(B, ax);
  const scale = alpha / r;
  const ctx = { x, W0, B, A, alpha, r, base, update, ax, bax, scale, d, k };

  const head = {
    id: "x",
    label: "Input x",
    col: 0,
    row: 0,
    op: "one column",
    out: `x: ${k}×1`,
    body: { grid: cells(x), gridLabel: "Input x" },
    lines: [String.raw`$x$ = ${row(flat(x))}, a ${k}×1 column.`],
  };
  const add = {
    id: "add",
    label: "Add",
    col: 4,
    row: 0,
    op: "base plus update",
    out: `h: ${d}×1`,
    body: { lines: ["base + update"], grid: cells(h), gridLabel: "h" },
    lines: [String.raw`$h$ = base + update = ${row(flat(base))} + ${row(flat(update))} = ${row(flat(h))}`],
  };
  const mrg = {
    id: "mrg",
    label: "Merged W′ · x",
    col: 5,
    row: 0,
    op: "fold update into W₀",
    out: `W′ x: ${d}×1`,
    body: { lines: [`W′ x = ${row(flat(hMerged))}`, `h = ${row(flat(h))}`], grid: cells(merged), gridLabel: "Merged W′" },
    lines: [
      String.raw`$W'$ = $W_0$ + $\Delta W$ = ${mat(merged)}`,
      String.raw`$W'x$ = ${row(flat(hMerged))}`,
      String.raw`two lanes: $h$ = ${row(flat(h))}`,
    ],
  };
  const all = [head, ...frozenLane(ctx), ...adapterLane(ctx), add, mrg];

  // Centre each box in its lane (row 0 and row 1) so straight edges run level.
  const size = (s) => boxSize({ label: s.label, op: s.op, out: s.out, lines: s.body.lines, grid: s.body.grid });
  const rowH = [0, 1].map((n) => Math.max(...all.filter((s) => s.row === n).map((s) => size(s).h)));
  const stages = all.map((s) => ({ ...s, y: (s.row ? rowH[0] + ROW_GAP : 0) + (rowH[s.row] - size(s).h) / 2 }));

  const edge = (id, source, target, packet, extra) => ({ id, source, target, packet, ...extra });
  const edges = [
    edge("x-w0", "x", "w0", `x: ${k}×1`),
    edge("x-a", "x", "a", `x: ${k}×1`),
    edge("a-b", "a", "b", `A x: ${r}×1`),
    edge("b-s", "b", "s", `B A x: ${d}×1`),
    edge("w0-add", "w0", "add", `base: ${d}×1`),
    edge("s-add", "s", "add", `update: ${d}×1`, { fromSide: "right", toSide: "bottom" }), // enters under add, apart from the frozen edge
    edge("add-mrg", "add", "mrg", `compare with h: ${d}×1`),
  ];
  const groups = [
    { id: "frozen", label: "frozen, no gradient", nodeIds: ["w0"] },
    { id: "trainable", label: `trainable, r = ${r}`, nodeIds: ["a", "b", "s"] },
  ];
  // Lit ids per step: box + feeding edges.
  const active = [["x"], ["w0", "x-w0"], ["a", "x-a"], ["b", "a-b"], ["s", "b-s"], ["add", "w0-add", "s-add"], ["mrg", "add-mrg"]];
  const strips = [
    { input: [nv(`x (${k}×1)`, row(flat(x)))] },
    { input: [nv(`x (${k}×1)`, row(flat(x))), nv(`W₀ (${d}×${k})`, mat(W0))], output: [nv(`base = W₀ x (${d}×1)`, row(flat(base)))] },
    { input: [nv(`x (${k}×1)`, row(flat(x))), nv(`A (${r}×${k})`, mat(A))], output: [nv(`A x (${r}×1)`, row(flat(ax)))] },
    { input: [nv(`A x (${r}×1)`, row(flat(ax))), nv(`B (${d}×${r})`, mat(B))], output: [nv(`B A x (${d}×1)`, row(flat(bax)))] },
    {
      input: [nv(`B A x (${d}×1)`, row(flat(bax))), nv("α / r", `${show(alpha)} / ${r} = ${show(scale)}`)],
      output: [nv(`update (${d}×1)`, row(flat(update)))],
    },
    { input: [nv(`base (${d}×1)`, row(flat(base))), nv(`update (${d}×1)`, row(flat(update)))], output: [nv(`h (${d}×1)`, row(flat(h)))] },
    {
      input: [nv(`W₀ (${d}×${k})`, mat(W0)), nv(`ΔW = (α / r) B A (${d}×${k})`, mat(delta)), nv(`x (${k}×1)`, row(flat(x)))],
      output: [nv(`W′ = W₀ + ΔW (${d}×${k})`, mat(merged)), nv(`W′ x (${d}×1)`, row(flat(hMerged))), nv("h from the two lanes", row(flat(h)))],
    },
  ];
  return { stages, edges, groups, active, strips };
}

/** See-it figure for LoRA: frozen lane and adapter lane over one example, merged W′ at the end. */
export default function LoraFlow({ step = 0, animate = true, data, label = DEFAULT_LABEL }) {
  const spec = useMemo(() => loraSpec(data), [data]);
  const at = Math.min(Math.max(step, 0), STEPS - 1);
  return (
    <div className="lora-flow">
      <StageFlow stages={spec.stages} edges={spec.edges} groups={spec.groups} active={spec.active} step={at} gap={GAP} animate={animate} label={label} />
      <StepData label={STRIP_LABEL} {...spec.strips[at]} />
    </div>
  );
}
