import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";

// Header row of the vocabulary, then the rows that stage shows. Cells are strings already (counts plain, shares 4 dp).
const grid = (v, rows) => ({ grid: [["word", ...v.s.vocab], ...rows], gridLabel: "Word counts after the history" });
const words = (v) => Object.keys(v.count);

// op = what the box does (shown until its step); out = its live result; body = the live data inside the box once reached.
const STAGES = [
  {
    id: "count",
    label: "Count",
    op: "pairs after the history",
    out: "{{C}} pairs start with {{s.history}}",
    title: "Count",
    body: (v) => grid(v, [["count", ...words(v).map((w) => String(v.count[w]))]]),
    lines: ["Each pair that starts with {{s.history}} adds 1 to its second word.", "{{C}} pairs in all."],
  },
  {
    id: "plus",
    label: "Add 1",
    op: "+1 on every count",
    out: "every count + 1",
    title: "Add 1",
    body: (v) =>
      grid(v, [
        ["count", ...words(v).map((w) => String(v.count[w]))],
        ["+ 1", ...words(v).map((w) => String(v.plusOne[w]))],
      ]),
    lines: ["The zero counts get 1 too, so no pair is impossible."],
  },
  {
    id: "total",
    label: "Total + V",
    op: "history count + V",
    out: "{{C}} + {{V}} = {{total}}",
    title: "Total + V",
    body: { lines: ["{{C}} + {{V}} = {{total}}", "the new counts add to {{total}}"] },
    lines: ["Each of the {{V}} words gained 1, so the history count {{C}} grows by {{V}}.", "{{C}} + {{V}} = {{total}}."],
  },
  {
    id: "divide",
    label: "Divide",
    op: "new count / total",
    out: "unseen word: {{f.lap.ai}}",
    title: "Divide",
    body: (v) =>
      grid(v, [
        ["count + 1", ...words(v).map((w) => String(v.plusOne[w]))],
        ["÷ " + v.total, ...words(v).map((w) => v.f.lap[w])],
      ]),
    lines: ["Each new count is divided by {{total}}.", "The word never seen after {{s.history}} gets {{f.lap.ai}}, not 0."],
  },
  {
    id: "sum",
    label: "Row sum",
    op: "add the shares",
    out: "sum = {{f.rowSum}}",
    title: "Row sum",
    body: (v) => grid(v, [["share", ...words(v).map((w) => v.f.lap[w])]]),
    lines: ["The shares add up to {{f.rowSum}}.", "A row that does not add to 1 means V or the counts are wrong."],
  },
];

// Packet on each arrow = what travels along it, with live sizes (V words).
const PACKETS = ["counts [1 × {{V}}]", "counts + 1 [1 × {{V}}]", "total {{total}}", "shares [1 × {{V}}]"];

/** See-it figure for 2.2.3: five stages (count, add 1, total + V, divide, row sum); the row table below is the data strip. */
export default function See223({ step = 0, values, animate = true }) {
  const { vocab, history } = values.s;
  const words2 = Object.keys(values.count); // token keys, same order as s.vocab
  const ai = values.focus; // column of the never-seen word the story is about
  const { total } = values;

  const rows = [{ label: "Count", cells: words2.map((w) => String(values.count[w])) }];
  if (step >= 1) rows.push({ label: "Count + 1", cells: words2.map((w) => String(values.plusOne[w])) });
  if (step >= 3) rows.push({ label: "Probability", cells: words2.map((w) => `${values.plusOne[w]} / ${total} = ${values.f.lap[w]}`) });

  const caption =
    step >= 2
      ? `Counts after the history ${history}: total ${values.C} + ${values.V} = ${total}`
      : `Counts after the history ${history}`;

  return (
    <div>
      <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Laplace smoothing of one row, five stages" />
      <Matrix
        caption={caption}
        corner="Measure"
        columns={vocab}
        rows={rows}
        highlight={step >= 3 ? { row: rows.length - 1, col: ai } : undefined}
      />
      {step >= 4 ? <p>Row sum: {values.f.rowSum}</p> : null}
    </div>
  );
}
