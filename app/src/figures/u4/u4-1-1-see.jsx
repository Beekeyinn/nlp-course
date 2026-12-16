import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

// Box i = the chain after steps[i] steps. op = what the box does (shown until its step is reached; the start box is always reached, so it has none); out = its live result (plain text: Flow sub is text only).
// Dialog lines are plain quotes where they start "${{": a template literal would read "${" as interpolation.
const STAGES = [
  {
    id: "start",
    label: "Start",
    out: "signal {{f.fade.0}}",
    title: "Start",
    lines: ["The signal starts at 1 on the first token.", "$\\lambda$ = {{fast}} fades, $\\lambda$ = {{grow}} grows."],
  },
  ...[1, 2, 3, 4].map((i) => ({
    id: `after${i}`,
    label: i === 1 ? "After 1 step" : i === 2 ? "After 2 steps" : `After {{steps.${i}}} steps`,
    op: "× {{fast}} each step",
    out: `signal {{f.fade.${i}}}`,
    title: i === 1 ? "After 1 step" : i === 2 ? "After 2 steps" : `After {{steps.${i}}} steps`,
    lines: [`\${{fast}}^{{{steps.${i}}}}$ = {{f.fade.${i}}}`, `\${{grow}}^{{{steps.${i}}}}$ = {{f.rise.${i}}}`],
  })),
];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

// Packet on each arrow = how many more steps are taken between the two boxes.
const edgesFor = (steps) =>
  STAGES.slice(1).map((s, i) => {
    const more = steps[i + 1] - steps[i];
    return { id: `e${i}`, source: STAGES[i].id, target: s.id, packet: `+ ${more} ${more === 1 ? "step" : "steps"}` };
  });

/** See-it figure for 4.1.1: the signal after 0, 1, 2 and more steps; a box shows its result once its step is reached. */
export default function See411({ step = 0, values, animate = true }) {
  const nodes = useMemo(
    () =>
      STAGES.map((s, i) => ({
        id: s.id,
        label: fill(s.label, values),
        sub: fill(step >= i ? s.out : s.op, values),
        position: { x: i * (BOX_W + GAP), y: 0 },
        math: {
          title: fill(s.title, values),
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
  const edges = useMemo(() => edgesFor(values.steps), [values]);

  return <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Signal left after more and more steps of a recurrent chain" />;
}
