import { useMemo, useRef } from "react";
import { heatStyle } from "../heat.js";
import { fill } from "../../../../js/shared/fill.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";
import "./u4-3-2-intuition.css";

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow

const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const vec = (v) => `[${v.map((x) => fmt(x)).join(", ")}]`;
const differs = (a, b) => a.some((x, k) => Math.abs(x - b[k]) > 1e-9);

// out = live result (plain text: Flow sub is text only, kept short so it fits the box); op = what the box does until its step.
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "score",
    label: "Score",
    op: "Q · Kᵀ",
    out: "last row [{{triScores.2.0}}, {{triScores.2.1}}, {{triScores.2.2}}]",
    title: "Score",
    lines: [
      String.raw`$S=\q{Q}\k{K}^{\top}$, one row per token:`,
      "{{tokens.0}}: [{{triScores.0.0}}, {{triScores.0.1}}, {{triScores.0.2}}]",
      "{{tokens.1}}: [{{triScores.1.0}}, {{triScores.1.1}}, {{triScores.1.2}}]",
      "{{tokens.2}}: [{{triScores.2.0}}, {{triScores.2.1}}, {{triScores.2.2}}]",
    ],
  },
  {
    id: "scale",
    label: "Scale and mask",
    op: "÷ √dₖ, then mask",
    out: "÷ {{f.sqrtDk}}, {{blocked3}} blocked",
    title: "Scale and mask",
    lines: [
      String.raw`$\sqrt{d_k}$ = {{f.sqrtDk}}`,
      "Visible pairs: {{visible3}} of {{full3}}. Blocked pairs: {{blocked3}}.",
      String.raw`{{tokens.1}}: [{{f.triScaledFree.1.0}}, {{f.triScaledFree.1.1}}, $-\infty$]`,
      String.raw`{{tokens.0}}: [{{f.triScaledFree.0.0}}, $-\infty$, $-\infty$]`,
    ],
  },
  {
    id: "softmax",
    label: "Softmax",
    op: "row softmax",
    out: "first row [{{triWeights.0.0}}, {{triWeights.0.1}}, {{triWeights.0.2}}]",
    title: "Softmax",
    lines: [
      "{{tokens.0}}: [{{triWeights.0.0}}, {{triWeights.0.1}}, {{triWeights.0.2}}]",
      "{{tokens.1}}: [{{f.triWeights.1.0}}, {{f.triWeights.1.1}}, {{triWeights.1.2}}]",
      "{{tokens.2}}: [{{f.triWeights.2.0}}, {{f.triWeights.2.1}}, {{f.triWeights.2.2}}]",
      "Every row adds up to {{f.rowSums.0}}.",
    ],
  },
  {
    id: "blend",
    label: "Blend",
    op: "A · V",
    out: "last row [{{f.triOutput.2.0}}, {{f.triOutput.2.1}}]",
    title: "Blend",
    lines: [
      String.raw`$Z=\attn{A}\v{V}$, one row per token:`,
      "{{tokens.0}}: [{{f.triOutput.0.0}}, {{f.triOutput.0.1}}]",
      "{{tokens.1}}: [{{f.triOutput.1.0}}, {{f.triOutput.1.1}}]",
      "{{tokens.2}}: [{{f.triOutput.2.0}}, {{f.triOutput.2.1}}]",
    ],
  },
  {
    id: "edit",
    label: "Edit the future",
    op: "edit last token",
    out: "only row 3 changes",
    title: "Edit the future",
    lines: [
      "Edited token {{tokens.2}}: query and key [{{editQ3.0}}, {{editQ3.1}}], value [{{editV3.0}}, {{editV3.1}}].",
      "With the mask, row 1 stays [{{f.editedCausalOutput.0.0}}, {{f.editedCausalOutput.0.1}}] and row 2 stays [{{f.editedCausalOutput.1.0}}, {{f.editedCausalOutput.1.1}}].",
      "With the mask, row 3 becomes [{{f.editedCausalOutput.2.0}}, {{f.editedCausalOutput.2.1}}].",
      "Without the mask, row 1 becomes [{{f.editedFreeOutput.0.0}}, {{f.editedFreeOutput.0.1}}].",
    ],
  },
];

// Packet on each arrow = shape of what the next box receives.
const PACKETS = ["scores: n × n", "masked: n × n", "weights: n × n", "Z: n × dᵥ"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

const EDGES = PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet }));

// Strip under the pipeline: the grid the current step has built. cell = { text, w? (heat), blocked?, mark? }.
function grid(at, v) {
  const n = v.tokens.length;
  const rows = Array.from({ length: n }, (_, i) => i);
  if (at === 0) {
    return { caption: "Scores: query row against key column", cols: v.tokens, rows: rows.map((i) => v.triScores[i].map((x) => ({ text: show(x) }))) };
  }
  if (at === 1) {
    return {
      caption: "Scaled scores, blocked keys at minus infinity",
      cols: v.tokens,
      rows: rows.map((i) => v.triScaledFree[i].map((x, j) => (j > i ? { text: "−∞", blocked: true } : { text: fmt(x) }))),
    };
  }
  if (at === 2) {
    return {
      caption: "Attention weights: each row adds up to 1",
      cols: v.tokens,
      sum: true,
      rows: rows.map((i) => v.triWeights[i].map((w, j) => ({ text: fmt(w), w, blocked: j > i }))),
    };
  }
  if (at === 3) {
    return { caption: "Output Z: row i blends values 1 to i", cols: ["Value 1", "Value 2"], rows: rows.map((i) => v.triOutput[i].map((x) => ({ text: fmt(x) }))) };
  }
  return {
    caption: "Output rows before and after editing the last token",
    cols: ["Mask, before", "Mask, after", "No mask, before", "No mask, after"],
    rows: rows.map((i) => [
      { text: vec(v.triOutput[i]) },
      { text: vec(v.editedCausalOutput[i]), mark: differs(v.triOutput[i], v.editedCausalOutput[i]) ? "changed" : null },
      { text: vec(v.triFreeOutput[i]) },
      { text: vec(v.editedFreeOutput[i]), mark: differs(v.triFreeOutput[i], v.editedFreeOutput[i]) ? "changed" : null },
    ]),
  };
}

/** See-it figure for 4.3.2: score, scale and mask, softmax, blend, edit the future; a box shows its result once its step is reached. */
export default function See432({ step = 0, values, animate = true }) {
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
  // Strip changes shape per step: re-measure per step; focusable only while it scrolls.
  const scroller = useRef(null);
  const over = useOverflow(scroller, at);
  const g = grid(at, values);

  return (
    <>
      <Flow nodes={nodes} edges={EDGES} activeIds={ACTIVE[at] ?? []} step={step} animate={animate} label="Causal attention in five stages" />
      <div
        ref={scroller}
        className="u432-scroll u432-strip"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": `${g.caption} (scrolls sideways)` } : {})}
      >
        <table className="u432-map">
          <caption>{g.caption}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Token</span>
              </th>
              {g.cols.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
              {g.sum ? <th scope="col">Sum</th> : null}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r, i) => (
              <tr key={values.tokens[i]}>
                <th scope="row">{values.tokens[i]}</th>
                {r.map((c, j) => (
                  <td key={g.cols[j]} className="u432-cell" style={c.w === undefined ? undefined : heatStyle(c.w)} data-blocked={c.blocked || undefined}>
                    {c.text}
                    {c.mark ? <span className="u432-mark">{c.mark}</span> : null}
                  </td>
                ))}
                {g.sum ? <td className="u432-sum">{fmt(r.reduce((t, c) => t + c.w, 0))}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
