import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { Flow } from "../Flow.jsx";
import { Matrix } from "../Matrix.jsx";
import "./u2-3-3-intuition.css"; // shared stylesheet: .u233-see

const BOX_W = 160;
const GAP = 130; // fits the widest packet label centred on the arrow
const DOC3 = 3; // table row of Doc 3 (row 0 is the query)

// op = what the box does (shown until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "query",
    label: "Vectorise",
    op: "{{s.queryText}}",
    out: "{{f.qAi}} and {{f.qAmazing}}",
    title: "Vectorise the query",
    lines: [
      "The query {{s.queryText}} has {{queryLen}} words, so each has TF {{f.queryTf}}.",
      "AI: {{f.queryTf}} · {{f.idfAi}} = {{f.qAi}}",
      "amazing: {{f.queryTf}} · {{f.idfAmazing}} = {{f.qAmazing}}",
      "Every other word has weight 0.",
    ],
  },
  {
    id: "dot",
    label: "Dot product",
    op: "multiply, add",
    out: "{{f.dot3}}",
    title: "Dot product with Doc 3",
    lines: [
      String.raw`$q\cdot d_3$ = {{f.qAi}}·{{f.d3Ai}} + {{f.qAmazing}}·{{f.d3Amazing}} = {{f.dot3}}`,
      "Every other product is 0.",
    ],
  },
  {
    id: "lengths",
    label: "Lengths",
    op: "of q and Doc 3",
    out: "{{f.normQ}} and {{f.norm3}}",
    title: "Lengths",
    lines: [String.raw`$\lVert q\rVert$ = {{f.normQ}}`, String.raw`$\lVert d_3\rVert$ = {{f.norm3}}`],
  },
  {
    id: "cosine",
    label: "Cosine",
    op: "divide",
    out: "{{f.cos3}}",
    title: "Cosine with Doc 3",
    lines: [String.raw`$\cos(q,d_3)$ = {{f.dot3}} / ({{f.normQ}} · {{f.norm3}}) = {{f.cos3}}`],
  },
  {
    id: "others",
    label: "Other documents",
    op: "same steps",
    out: "{{f.scores.1}} and {{f.scores.0}}",
    title: "Other documents",
    lines: ["Doc 2 shares only AI: cosine {{f.scores.1}}", "Doc 1 shares no word: cosine {{f.scores.0}}"],
  },
  {
    id: "rank",
    label: "Rank",
    op: "sort",
    out: "{{s.rank}}",
    title: "Rank",
    lines: ["Highest cosine first: {{s.rank}}"],
  },
];

// Packet on each arrow = what the next box receives.
const PACKETS = ["q: {{vocabSize}} weights", "q·d₃: 1 value", "2 lengths", "cosine: 1 value", "scores: {{docsN}} values"];

// Box i and the arrow into it light at step i.
const ACTIVE = STAGES.map((s, i) => (i === 0 ? [s.id] : [`e${i - 1}`, s.id]));

/** Cosine column: Doc 3 from step 3, the other two from step 4; "not yet" before. Row 0 is the query. */
const cosCell = (values, step, row) => {
  if (row === 0) return "n/a";
  const doc = row - 1;
  const reached = doc === 2 ? step >= 3 : step >= 4;
  return reached ? values.f.scores[doc] : "not yet";
};

/** See-it figure for 2.3.3: the ranking pipeline above the weights table; a box shows its result once its step is reached. */
export default function See233({ step = 0, values, animate = true }) {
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
    () => PACKETS.map((packet, i) => ({ id: `e${i}`, source: STAGES[i].id, target: STAGES[i + 1].id, packet: fill(packet, values) })),
    [values],
  );

  const ranked = step >= 5;
  const columns = [...values.s.words, "Cosine with the query", ...(ranked ? ["Rank"] : [])];
  const rows = [
    { label: "Query", weights: values.f.queryRow },
    ...values.f.docRows.map((w, d) => ({ label: `Doc ${d + 1}`, weights: w })),
  ].map((r, row) => ({
    label: r.label,
    cells: [...r.weights, cosCell(values, step, row), ...(ranked ? [row === 0 ? "n/a" : String(values.places[row - 1])] : [])],
  }));

  return (
    <div className="u233-see">
      <Flow nodes={nodes} edges={edges} activeIds={ACTIVE[step] ?? []} step={step} animate={animate} label="Ranking documents by cosine, six stages" />
      <Matrix
        caption="TF-IDF weights of the query and the three documents"
        corner="Vector"
        columns={columns}
        rows={rows}
        highlight={step === 3 ? { row: DOC3, col: values.s.words.length } : undefined}
      />
    </div>
  );
}
