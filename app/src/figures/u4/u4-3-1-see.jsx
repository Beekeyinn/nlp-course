import { useMemo, useRef } from "react";
import { DASH, heatStyle } from "../heat.js";
import { fill } from "../../../../js/shared/fill.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";
import "./u4-3-1-intuition.css";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow
const num = (x) => (Number.isInteger(x) ? String(x) : fmt(x));

// out = live result (plain text: Flow sub is text only, kept short); op = what the box does until its step.
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "score",
    label: "Score",
    op: "q · kⱼ",
    out: "S = [{{rowScores.0}}, {{rowScores.1}}, {{rowScores.2}}]",
    title: "Score",
    lines: [
      String.raw`$S$ = [{{rowScores.0}}, {{rowScores.1}}, {{rowScores.2}}]`,
      "Key {{padKey}} is a padding token, but it still gets a score.",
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
      String.raw`$S/\sqrt{d_k}$ = [{{f.rowScaled.0}}, {{f.rowScaled.1}}, {{f.rowScaled.2}}]`,
    ],
  },
  {
    id: "mask",
    label: "Add mask",
    op: "+ M",
    out: "M = [{{maskText}}]",
    title: "Add mask",
    lines: [
      String.raw`$\mask{M}$ = $[{{maskTex}}]$`,
      String.raw`$S/\sqrt{d_k}+\mask{M}$ = $[{{scaledMaskTex}}]$`,
    ],
  },
  {
    id: "softmax",
    label: "Softmax",
    op: "row softmax",
    out: "[{{f.rowMasked.0}}, {{f.rowMasked.1}}, {{f.rowMasked.2}}]",
    title: "Softmax",
    lines: [
      String.raw`$\attn{a}$ = [{{f.rowMasked.0}}, {{f.rowMasked.1}}, {{f.rowMasked.2}}]`,
      "The blocked weight is exactly 0, and the weights add up to 1.",
    ],
  },
  {
    id: "compare",
    label: "Compare",
    op: "with and without",
    out: "key {{padKey}}: {{f.padFreeWeight}} → 0",
    title: "Compare",
    lines: [
      "No mask: [{{f.rowFree.0}}, {{f.rowFree.1}}, {{f.rowFree.2}}]",
      "With the mask: [{{f.rowMasked.0}}, {{f.rowMasked.1}}, {{f.rowMasked.2}}]",
      "Key {{padKey}} would take {{f.padFreeWeight}} of the attention.",
    ],
  },
];

// Packet on each arrow = shape of what the next box receives.
const PACKETS = ["scores: 1 × n", "scaled: 1 × n", "scaled + M: 1 × n", "weights: 1 × n"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

const EDGES = PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet }));

// Strip under the pipeline: the row being built, what it holds at each step. Blocked cells are hatched and print their value.
function rowsAt(at, v) {
  const off = v.padFlags.map((f) => f === 1);
  const mk = (name, arr, o = {}) => ({
    name,
    cells: arr.map((x, j) => ({
      text: o.dash && off[j] ? DASH : num(x),
      hatch: Boolean(o.hatch) && off[j],
      heat: o.heat ? x : null,
    })),
  });
  return [
    [mk("Raw scores", v.rowScores)],
    [mk("Scaled scores", v.rowScaled)],
    [mk("Scaled + mask", v.rowScaled, { dash: true, hatch: true })],
    [mk("Weights", v.rowMasked, { hatch: true, heat: true })],
    [mk("No mask", v.rowFree, { heat: true }), mk("With mask", v.rowMasked, { hatch: true, heat: true })],
  ][at];
}

/** See-it figure for 4.3.1: score, scale, add mask, softmax, compare; a box shows its result once its step is reached. */
export default function See431({ step = 0, values, animate = true }) {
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

  const at = Math.min(Math.max(step, 0), STAGES.length - 1);
  // Strip rows change per step: re-measure; focusable only while it scrolls sideways.
  const scroller = useRef(null);
  const over = useOverflow(scroller, at);
  const rows = rowsAt(at, values);
  const keys = values.rowScores.map((_, j) => j + 1);

  return (
    <>
      <Flow nodes={nodes} edges={EDGES} activeIds={ACTIVE[at] ?? []} step={step} animate={animate} label="Masked attention for one query, five stages" />
      <div
        ref={scroller}
        className="u431-scroll u431-strip"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "One query against the keys (scrolls sideways)" } : {})}
      >
        <table className="u431-map">
          <caption>{`One query against ${values.n} keys`}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Row</span>
              </th>
              {keys.map((k) => (
                <th key={`k${k}`} scope="col">
                  {`Key ${k}`}
                  {k === values.padKey ? <span className="u431-mark">pad</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                {r.cells.map((c, j) => (
                  <td
                    key={`c${j}`}
                    className={c.hatch ? "u431-block" : c.heat != null ? "u431-cell" : "u431-num"}
                    style={c.heat != null && !c.hatch ? heatStyle(c.heat) : undefined}
                  >
                    {c.hatch ? (
                      <>
                        <span className="u431-chip">{c.text}</span>
                        <span className="sr-only"> (blocked)</span>
                      </>
                    ) : (
                      c.text
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
