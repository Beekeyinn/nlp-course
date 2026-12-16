import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

// op = what the box counts (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "steps",
    label: "Steps",
    op: "recurrent vs attention",
    out: "{{nShort}} against 1",
    title: "Sequential steps and path length",
    lines: [
      "Recurrent: {{nShort}} sequential steps, longest path {{pathShort}}.",
      "Attention: 1 step, longest path 1.",
    ],
  },
  {
    id: "attn",
    label: "Attention cost",
    op: "n²d",
    out: "{{c.attnShort}}",
    title: "Cost of attention",
    lines: ["$n^2 d$ = {{nShort}}·{{nShort}}·{{d}} = {{c.attnShort}}", "{{c.pairsShort}} pair scores, each built from {{d}} numbers."],
  },
  {
    id: "rec",
    label: "Recurrent cost",
    op: "nd²",
    out: "{{c.recShort}}",
    title: "Cost of recurrence",
    lines: ["$n d^2$ = {{nShort}}·{{d}}·{{d}} = {{c.recShort}}", "{{c.attnShort}} is less than {{c.recShort}}; compare n with d."],
  },
  {
    id: "long",
    label: "Longer input",
    op: "n = {{nLong}}",
    out: "attention ×{{ratioLong}}",
    title: "Cost at the longer length",
    lines: [
      "$n^2 d$ = {{nLong}}·{{nLong}}·{{d}} = {{c.attnLong}}",
      "$n d^2$ = {{nLong}}·{{d}}·{{d}} = {{c.recLong}}",
      "{{c.attnLong}} / {{c.recLong}} = {{ratioLong}}",
    ],
  },
  {
    id: "mem",
    label: "Score memory",
    op: "n²·h·b",
    out: "{{f.scoreGiBBig}} GiB",
    title: "Memory of the score tables",
    lines: [
      "$n^2 h b$ = {{memN}}·{{memN}}·{{memHeads}}·{{memBytes}} = {{c.scoreBytesBig}} bytes = {{f.scoreGiBBig}} GiB",
      "Doubling n gives {{c.scoreBytesBigDoubled}} bytes = {{f.scoreGiBBigDoubled}} GiB.",
    ],
  },
];

// Packet on each arrow = the sizes carried to the next count.
const PACKETS = ["n, d", "n, d", "n = {{nLong}}", "n, h, b"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

/** See-it figure for 4.4.3: steps, then the two costs, the longer input and the score memory; a box shows its result once its step is reached. */
export default function See443({ step = 0, values, animate = true }) {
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

  return <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Counting steps, operations and memory for recurrence and attention, five stages" />;
}
