import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { Flow } from "../Flow.jsx";
import Mix from "./u4-2-1-mix.jsx";

const BOX_W = 160;
const BOX_H = 88; // room for a wrapped result under the label
const GAP = 130; // fits the widest packet label centred on the arrow

// op = what the box does (shown until its step is reached); out = its live result for token 2 (plain text: Flow sub is text only).
// lines = the box's maths for the dialog, whole matrices; {{x}} fills from bind().
const STAGES = [
  {
    id: "project",
    label: "Project",
    op: "Q, K, V",
    out: "q₂ = [{{Q.1.0}}, {{Q.1.1}}]",
    lines: [
      String.raw`$\q{Q}=XW_q$ = {{m.Q}}`,
      String.raw`$\k{K}=XW_k$ = {{m.K}}`,
      String.raw`$\v{V}=XW_v$ = {{m.V}}`,
      "Row i belongs to token i.",
    ],
  },
  {
    id: "compare",
    label: "Compare",
    op: "Q·Kᵀ",
    out: "row 2: [{{scores.1.0}}, {{scores.1.1}}]",
    lines: [String.raw`$\q{Q}\k{K}^\top$ = {{m.scores}}`, "Entry (i, j) is query i dotted with key j."],
  },
  {
    id: "scale",
    label: "Scale",
    op: "÷ √dₖ",
    out: "row 2: [{{f.scaled.1.0}}, {{f.scaled.1.1}}]",
    lines: [String.raw`$\sqrt{d_k}$ = {{f.sqrtDk}}`, String.raw`$S/\sqrt{d_k}$ = {{m.scaled}}`],
  },
  {
    id: "normalise",
    label: "Normalise",
    op: "row softmax",
    out: "row 2: [{{f.weights.1.0}}, {{f.weights.1.1}}]",
    lines: [String.raw`$\attn{A}$ = {{m.weights}}`, "The rows add up to {{f.weightSums.0}} and {{f.weightSums.1}}."],
  },
  {
    id: "blend",
    label: "Blend",
    op: "A·V",
    out: "row 2: [{{f.output.1.0}}, {{f.output.1.1}}]",
    lines: [String.raw`$Z=\attn{A}\v{V}$ = {{m.output}}`, "Output Z: n × dᵥ, one new vector per token."],
  },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["q₂ = [{{Q.1.0}}, {{Q.1.1}}]", "S₂ = [{{scores.1.0}}, {{scores.1.1}}]", "scaled [{{f.scaled.1.0}}, {{f.scaled.1.1}}]", "A₂ = [{{f.weights.1.0}}, {{f.weights.1.1}}]"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));


/** See-it figure for 4.2.1: the five stages of self-attention; a box shows token 2's result once its step is reached. */
export default function See421({ step = 0, values, animate = true }) {
  const nodes = useMemo(
    () =>
      STAGES.map((s, i) => ({
        id: s.id,
        label: s.label,
        sub: fill(step >= i ? s.out : s.op, values),
        width: BOX_W,
        height: BOX_H,
        position: { x: i * (BOX_W + GAP), y: 0 },
        math: {
          title: s.label,
          content: (
            <div>
              {s.lines.map((t) => (
                <p key={t}>
                  <MathText text={fill(t, values)} />
                </p>
              ))}
            </div>
          ),
        },
      })),
    [step, values],
  );

  const edges = useMemo(
    () => PACKETS.map((p, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet: fill(p, values) })),
    [values],
  );

  return (
    <>
      <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Self-attention, five stages (boxes show the result for token 2)" />
      <FigureBoundary where="above" label="Weighted values">
        <Mix values={values} on={step >= STAGES.length - 1} />
      </FigureBoundary>
    </>
  );
}
