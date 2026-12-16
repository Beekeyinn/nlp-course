import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

// op = what the box does (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "score",
    label: "Score",
    op: "q · k per key",
    out: "s = [{{scores.0}}, {{scores.1}}]",
    title: "Score",
    lines: [String.raw`$s_1$ = {{scores.0}}`, String.raw`$s_2$ = {{scores.1}}`],
  },
  {
    id: "exp",
    label: "Exponentiate",
    op: "eˢ for each score",
    out: "[{{f.exps.0}}, {{f.exps.1}}]",
    title: "Exponentiate",
    lines: [
      String.raw`$e^{{{scores.0}}}$ = {{f.exps.0}}`,
      String.raw`$e^{{{scores.1}}}$ = {{f.exps.1}}`,
      "sum = {{f.expSum}}",
    ],
  },
  {
    id: "normalise",
    label: "Normalise",
    op: "divide by the sum",
    out: "[{{f.weights.0}}, {{f.weights.1}}]",
    title: "Normalise",
    lines: [
      String.raw`$\attn{a}_1$ = {{f.exps.0}} / {{f.expSum}} = {{f.weights.0}}`,
      String.raw`$\attn{a}_2$ = {{f.exps.1}} / {{f.expSum}} = {{f.weights.1}}`,
      "The weights add up to {{f.weightSum}}.",
    ],
  },
  {
    id: "blend",
    label: "Blend",
    op: "weights · values",
    out: "{{f.output}}",
    title: "Blend",
    lines: [
      String.raw`$\v{v}_1$ = {{vals.0}}   $\v{v}_2$ = {{vals.1}}`,
      "{{f.weights.0}}·{{vals.0}} + {{f.weights.1}}·{{vals.1}} = {{f.output}}",
    ],
  },
];

// Packet on each arrow = what is handed to the next box (n keys).
const PACKETS = ["s: n scores", "eˢ: n terms", "a: n shares"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

const EDGES = PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet }));

/** See-it figure for 4.1.2: score, exponentiate, normalise, blend; a box shows its result once its step is reached. */
export default function See412({ step = 0, values, animate = true }) {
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

  return <Flow nodes={nodes} edges={EDGES} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Soft lookup, four stages" />;
}
