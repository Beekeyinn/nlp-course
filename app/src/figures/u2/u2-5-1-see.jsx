import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const BOX_H = 88; // room for a wrapped result under the label
const GAP = 130; // fits the widest packet label centred on the arrow

// op = what the box does (shown until its step is reached); out = its live result for cat and dog (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind(). No "$" right before "{{": keep a space.
const STAGES = [
  {
    id: "vectors",
    label: "Vectors",
    op: "A and B",
    out: "cat and dog",
    title: "Vectors",
    lines: ["cat = [{{pets.cat.0}}, {{pets.cat.1}}, {{pets.cat.2}}]", "dog = [{{pets.dog.0}}, {{pets.dog.1}}, {{pets.dog.2}}]"],
  },
  {
    id: "dot",
    label: "Dot product",
    op: "A · B",
    out: "{{f.cd.dot}}",
    title: "Dot product",
    lines: ["cat · dog = {{f.cd.terms.0}} + {{f.cd.terms.1}} + {{f.cd.terms.2}} = {{f.cd.dot}}", "Each term multiplies the entries in one position."],
  },
  {
    id: "lengths",
    label: "Lengths",
    op: "|A| and |B|",
    out: "{{f.cd.na}} and {{f.cd.nb}}",
    title: "Lengths",
    lines: [
      "|cat| = √({{f.cd.sqa.0}} + {{f.cd.sqa.1}} + {{f.cd.sqa.2}}) = {{f.cd.na}}",
      "|dog| = √({{f.cd.sqb.0}} + {{f.cd.sqb.1}} + {{f.cd.sqb.2}}) = {{f.cd.nb}}",
    ],
  },
  {
    id: "divide",
    label: "Divide",
    op: "A · B ÷ lengths",
    out: "{{f.cd.dot}} ÷ {{f.cd.prod}}",
    title: "Divide",
    lines: ["{{f.cd.na}} × {{f.cd.nb}} = {{f.cd.prod}}", "{{f.cd.dot}} ÷ {{f.cd.prod}} = {{f.cd.cos}}"],
  },
  {
    id: "cosine",
    label: "Cosine",
    op: "cosine, angle",
    out: "{{f.cd.cos}}, {{cd.angle2}}°",
    title: "Cosine and angle",
    lines: [String.raw`$\cos(\text{cat},\text{dog})$ = {{f.cd.cos}}`, "angle = arccos({{f.cd.cos}}) = {{cd.angle2}} degrees"],
  },
];

// Packet on each arrow = what is handed on to the next box.
const PACKETS = ["A, B: 3 + 3", "A·B: 1 number", "A·B, |A|, |B|", "ratio: 1 number"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

const EDGES = PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet }));

/** See-it figure for 2.5.1: cosine of cat and dog in five stages; a box shows its result once its step is reached. */
export default function See251({ step = 0, values, animate = true }) {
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

  return <Flow nodes={nodes} edges={EDGES} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Cosine similarity of cat and dog, five stages" />;
}
