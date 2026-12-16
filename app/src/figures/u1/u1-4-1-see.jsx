import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

// Box i = one stage from sentence to intended meaning. op = what the stage does (shown until its step); out = its result (Flow sub is plain text). lines = dialog text, plain.
const STAGES = [
  {
    id: "words",
    label: "Words",
    op: "split the sentence",
    out: "{{words}} words",
    title: "Words",
    lines: ["The sentence: {{s.sentence}}.", "Its words: {{s.words}}."],
  },
  {
    id: "structure",
    label: "Structure",
    op: "find who did what",
    out: "student reads book",
    title: "Structure",
    lines: ["Reader: every student.", "Thing read: a book.", "The structure is fixed; the meaning is still open."],
  },
  {
    id: "literal",
    label: "Literal meaning",
    op: "list the readings",
    out: "{{readings}} readings",
    title: "Literal meaning",
    lines: [
      "Reading 1: all {{students}} students read the same book, {{shared}} book in all.",
      "Reading 2: each student read a different book, {{each}} books in all.",
    ],
  },
  {
    id: "context",
    label: "Context",
    op: "look at the situation",
    out: "one novel for the class",
    title: "Context",
    lines: ["The teacher handed one novel to the whole class.", "Only one of the readings fits that clue."],
  },
  {
    id: "intended",
    label: "Intended meaning",
    op: "keep the reading that fits",
    out: "{{shared}} book for all",
    title: "Intended meaning",
    lines: ["Reading 1 fits the clue.", "All {{students}} students read {{shared}} book."],
  },
];

// What travels along each arrow, one per gap between boxes.
const PACKETS = ["{{words}} words", "who did what", "{{readings}} readings", "one clue"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

/** See-it figure for 1.4.1: a sentence goes from its words to the one reading context keeps. */
export default function See141({ step = 0, values, animate = true }) {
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
                <p key={t}>{fill(t, values)}</p>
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

  return <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="From the words of a sentence to its intended meaning" />;
}
