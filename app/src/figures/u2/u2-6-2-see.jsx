import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow
const LANE = 110; // second lane sits below the first

// Two independent lanes: senses (row 0) and idiom (row 1). op = what the box does until its step; out = live result.
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "senses",
    lane: 0,
    col: 0,
    label: "Senses",
    op: "2 vectors",
    out: "cos {{senseCos}}",
    title: "Senses",
    lines: [
      "finance = [{{finance.0}}, {{finance.1}}, {{finance.2}}, {{finance.3}}]",
      "river = [{{river.0}}, {{river.1}}, {{river.2}}, {{river.3}}]",
      String.raw`$\cos$(finance, river) = {{senseCos}}`,
    ],
  },
  {
    id: "blend",
    lane: 0,
    col: 1,
    label: "Blend",
    op: "one vector",
    out: "cos {{f.blendFin}} to each",
    title: "Blend",
    lines: [
      "{{share}} · finance + {{rest}} · river = [{{blend.0}}, {{blend.1}}, {{blend.2}}, {{blend.3}}]",
      String.raw`$\cos$(blend, finance) = {{f.blendFin}}`,
      String.raw`$\cos$(blend, river) = {{f.blendRiv}}`,
    ],
  },
  {
    id: "neighbours",
    lane: 0,
    col: 2,
    label: "Neighbours",
    op: "5 words",
    out: "{{s.nearest}} first, {{f.nearTop}}",
    title: "Neighbours",
    lines: [
      String.raw`$\cos$(blend, river) = {{f.near.river}}`,
      String.raw`$\cos$(blend, loan) = {{f.near.loan}}`,
      String.raw`$\cos$(blend, shore) = {{f.near.shore}}`,
      String.raw`$\cos$(blend, money) = {{f.near.money}}`,
      String.raw`$\cos$(blend, tree) = {{f.near.tree}}`,
    ],
  },
  {
    id: "average",
    lane: 1,
    col: 0,
    label: "Average",
    op: "{{s.part0}} + {{s.part1}}",
    out: "mean of {{s.part0}}, {{s.part1}}",
    title: "Average",
    lines: ["({{s.part0}} + {{s.part1}}) / 2 = [{{idiomMean.0}}, {{idiomMean.1}}, {{idiomMean.2}}, {{idiomMean.3}}, {{idiomMean.4}}, {{idiomMean.5}}]"],
  },
  {
    id: "compare",
    lane: 1,
    col: 1,
    label: "Compare",
    op: "mean vs {{s.meaning}}",
    out: "cos {{idiomDie}} with {{s.meaning}}",
    title: "Compare",
    lines: [String.raw`$\cos$(mean, {{s.meaning}}) = {{idiomDie}}`, String.raw`$\cos$(mean, {{s.part0}}) = {{f.idiomKick}}`],
  },
];

// Packet on each arrow = shape of what is handed on (rows x features).
const EDGES = [
  { id: "e0", source: "senses", target: "blend", packet: "2 × 4 numbers" },
  { id: "e1", source: "blend", target: "neighbours", packet: "1 × 4 numbers" },
  { id: "e2", source: "average", target: "compare", packet: "1 × 6 numbers" },
];

// One step per box; a box with an incoming arrow lights it too.
const ACTIVE = [["senses"], ["e0", "blend"], ["e1", "neighbours"], ["average"], ["e2", "compare"]];

/** See-it figure for 2.6.2: the sense blend, then the idiom mean; a box shows its result once its step is reached. */
export default function See262({ step = 0, values, animate = true }) {
  const nodes = useMemo(
    () =>
      STAGES.map((s, i) => ({
        id: s.id,
        label: s.label,
        sub: fill(step >= i ? s.out : s.op, values),
        position: { x: s.col * (BOX_W + GAP), y: s.lane * LANE },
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

  return <Flow nodes={nodes} edges={EDGES} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="One static vector for two senses, then the mean of an idiom" />;
}
