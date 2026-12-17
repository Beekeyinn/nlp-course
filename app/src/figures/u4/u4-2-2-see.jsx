import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { Flow } from "../Flow.jsx";
import Mix from "./u4-2-2-mix.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

// op = what the box does (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "project",
    label: "Project",
    op: "Q, K, V",
    out: "Q, K, V",
    title: "Project",
    lines: [
      String.raw`$\q{q}$ = [{{q.0}}, {{q.1}}]`,
      String.raw`$\k{K}$ = [[{{K.0.0}}, {{K.0.1}}], [{{K.1.0}}, {{K.1.1}}]]`,
      String.raw`$\v{V}$ = [[{{V.0.0}}, {{V.0.1}}], [{{V.1.0}}, {{V.1.1}}]]`,
    ],
  },
  {
    id: "compare",
    label: "Compare",
    op: "Q·Kᵀ",
    out: "S = [{{scores.0}}, {{scores.1}}]",
    title: "Compare",
    lines: [
      String.raw`$\q{q}\cdot\k{k}_1$ = {{scores.0}}`,
      String.raw`$\q{q}\cdot\k{k}_2$ = {{scores.1}}`,
    ],
  },
  {
    id: "scale",
    label: "Scale + mask",
    op: "÷ √dₖ + M",
    out: "[{{f.scaled.0}}, {{f.scaled.1}}]",
    title: "Scale + mask",
    lines: [
      String.raw`$\sqrt{d_k}$ = {{f.sqrtDk}}`,
      String.raw`$S/\sqrt{d_k}$ = [{{f.scaled.0}}, {{f.scaled.1}}]`,
      "No key is blocked in this example, so the mask adds nothing.",
    ],
  },
  {
    id: "normalise",
    label: "Normalise",
    op: "row softmax",
    out: "[{{f.weights.0}}, {{f.weights.1}}]",
    title: "Normalise",
    lines: [
      String.raw`$\attn{A}$ = [{{f.weights.0}}, {{f.weights.1}}]`,
      "The weights add up to {{f.weightSum}}.",
    ],
  },
  {
    id: "aggregate",
    label: "Aggregate",
    op: "A·V",
    out: "[{{f.outRounded.0}}, {{f.outRounded.1}}]",
    title: "Aggregate",
    lines: [
      String.raw`$\attn{A}\v{V}$ by hand = [{{f.outRounded.0}}, {{f.outRounded.1}}]`,
      String.raw`$\attn{A}\v{V}$ exact = [{{f.out.0}}, {{f.out.1}}]`,
      String.raw`$\v{V}$: n × dᵥ, output Z: n × dᵥ`,
    ],
  },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["q = [{{q.0}}, {{q.1}}]", "S = [{{scores.0}}, {{scores.1}}]", "scaled [{{f.scaled.0}}, {{f.scaled.1}}]", "A = [{{f.weights.0}}, {{f.weights.1}}]"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));


/** See-it figure for 4.2.2: the five-stage pipeline; a box shows its result once its step is reached; the Blend strip joins at the last step. */
export default function See422({ step = 0, values, animate = true }) {
  const nodes = useMemo(
    () =>
      STAGES.map((s, i) => ({
        id: s.id,
        label: s.label,
        sub: fill(step >= i ? s.out : s.op, values),
        position: { x: i * (BOX_W + GAP), y: 0 },
        math: {
          title: s.title,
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
      <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Scaled dot-product attention, five stages" />
      {/* Blend strip on the last step (Aggregate): own boundary, so a failure leaves the flow alone. */}
      <FigureBoundary where="above" label="Weighted values">
        <Mix values={values} on={step >= STAGES.length - 1} />
      </FigureBoundary>
    </>
  );
}
