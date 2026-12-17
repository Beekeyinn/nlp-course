import { useMemo, useRef } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import { MathText } from "../../math/MathText.jsx";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { Flow } from "../Flow.jsx";
import { heatStyle } from "../heat.js";
import WeightBars from "./u4-2-5-bars.jsx";
import "./u4-2-5-intuition.css";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));

// out = live result (plain text: Flow sub is text only, kept short so it fits the box); op = what the box does until its step.
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "score",
    label: "Score",
    op: "q · kⱼ",
    out: "[{{row3Scores.0}}, {{row3Scores.1}}, {{row3Scores.2}}]",
    title: "Score",
    lines: [
      String.raw`$\q{q}_3$ = [{{Q.2.0}}, {{Q.2.1}}] ({{tokens.2}})`,
      String.raw`$\q{q}_3\cdot\k{k}_1$ = {{row3Scores.0}} ({{tokens.0}})`,
      String.raw`$\q{q}_3\cdot\k{k}_2$ = {{row3Scores.1}} ({{tokens.1}})`,
      String.raw`$\q{q}_3\cdot\k{k}_3$ = {{row3Scores.2}} ({{tokens.2}})`,
    ],
  },
  {
    id: "scale",
    label: "Scale",
    op: "÷ √dₖ",
    out: "÷ {{f.sqrtDk}}",
    title: "Scale",
    lines: [
      String.raw`$\sqrt{d_k}$ = {{f.sqrtDk}}`,
      String.raw`$S/\sqrt{d_k}$ = [{{f.row3Scaled.0}}, {{f.row3Scaled.1}}, {{f.row3Scaled.2}}]`,
    ],
  },
  {
    id: "normalise",
    label: "Normalise",
    op: "row softmax",
    out: "{{row3Top}} {{f.row3TopWeight}}",
    title: "Normalise",
    lines: [
      String.raw`$\attn{a}$ = [{{f.row3Weights.0}}, {{f.row3Weights.1}}, {{f.row3Weights.2}}]`,
      "The weights add up to {{f.row3Sum}}.",
    ],
  },
  {
    id: "colour",
    label: "Colour",
    op: "pale 0, deep 1",
    out: "deepest: {{row3Top}}",
    title: "Colour",
    lines: [
      String.raw`$t$ = weight, so {{tokens.0}}: {{f.row3Weights.0}}, {{tokens.1}}: {{f.row3Weights.1}}, {{tokens.2}}: {{f.row3Weights.2}}`,
      "Deepest cell: {{row3Top}}.",
    ],
  },
  {
    id: "read",
    label: "Read",
    op: "rows, columns",
    out: "row sum {{f.row3Sum}}",
    title: "Read",
    lines: [
      "Row sums: {{f.mapRowSums.0}}, {{f.mapRowSums.1}}, {{f.mapRowSums.2}}.",
      "Column sums: {{f.mapColSums.0}}, {{f.mapColSums.1}}, {{f.mapColSums.2}}.",
    ],
  },
];

// Packet on each arrow = shape of what the next box receives.
const PACKETS = ["scores: 1 × n", "scaled: 1 × n", "weights: 1 × n", "map: n × n"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

const EDGES = PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet }));

// Strip under the pipeline: the row being built, what it holds at each step.
const STRIP = [
  { name: "Scores", cells: (v) => v.row3Scores.map(show) },
  { name: "Scaled", cells: (v) => v.row3Scaled.map(show) },
  { name: "Weights", cells: (v) => v.row3Weights.map((w) => fmt(w)) },
  { name: "Weights", cells: (v) => v.row3Weights.map((w) => fmt(w)) },
  { name: "Weights", cells: (v) => v.row3Weights.map((w) => fmt(w)) },
];

/** See-it figure for 4.2.5: score, scale, normalise, colour, read; a box shows its result once its step is reached. */
export default function See425({ step = 0, values, animate = true }) {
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

  const at = Math.min(Math.max(step, 0), STRIP.length - 1);
  // Strip widens at later steps (Sum column): re-measure per step; focusable only while it scrolls.
  const scroller = useRef(null);
  const over = useOverflow(scroller, at);
  const rowName = `Row of ${values.tokens[values.askIndex]}`;
  const coloured = at >= 3;
  const cells = STRIP[at].cells(values);
  const top = values.row3Weights.indexOf(Math.max(...values.row3Weights));

  return (
    <>
      <Flow nodes={nodes} edges={EDGES} activeIds={ACTIVE[at] ?? []} step={step} animate={animate} label="Building one row of the attention map, five stages" />
      <div
        ref={scroller}
        className="u425-scroll u425-strip"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": `${rowName} (scrolls sideways)` } : {})}
      >
        <table className="u425-map">
          <caption>{rowName}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Token</span>
              </th>
              {values.tokens.map((t) => (
                <th key={t} scope="col">
                  {t}
                </th>
              ))}
              {at === 4 ? <th scope="col">Sum</th> : null}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{STRIP[at].name}</th>
              {cells.map((c, j) => (
                <td key={values.tokens[j]} className="u425-cell" style={coloured ? heatStyle(values.row3Weights[j]) : undefined}>
                  {c}
                  {at === 3 && j === top ? <span className="u425-mark">deepest</span> : null}
                </td>
              ))}
              {at === 4 ? <td className="u425-sum">{fmt(values.row3Sum)}</td> : null}
            </tr>
          </tbody>
        </table>
      </div>
      <FigureBoundary where="above" label="Weight bars">
        <WeightBars values={values} on={at >= 2} />
      </FigureBoundary>
    </>
  );
}
