import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import { showNum } from "../figureHelpers.js";

const shows = (xs) => xs.map(showNum);
const at = (v, i) => v.words[i];

// One table per step, built from the bound values only. Nothing animates, so the end state is the only state.
const STEPS = [
  (v) => ({
    caption: `One-hot vectors, one row for each of the ${v.vocabSize} words`,
    columns: v.words,
    rows: v.words.map((w, i) => ({ label: w, cells: shows(v.oneHots[i]) })),
  }),
  (v) => ({
    caption: `${at(v, 0)} times ${at(v, 1)}, position by position: the products add up to ${showNum(v.oneHotDot)}`,
    columns: v.words,
    rows: [
      { label: at(v, 0), cells: shows(v.oneHots[0]) },
      { label: at(v, 1), cells: shows(v.oneHots[1]) },
      { label: "Product", cells: shows(v.oneHots[0].map((x, j) => x * v.oneHots[1][j])) },
    ],
  }),
  (v) => ({
    caption: `Features of man and woman on ${v.names[0]} and ${v.names[1]}`,
    columns: v.names,
    rows: [
      { label: "man", cells: shows(v.man) },
      { label: "woman", cells: shows(v.woman) },
    ],
  }),
  (v) => ({
    caption: `Squared gaps ${v.sq.map(showNum).join(" + ")} = ${showNum(v.sqSum)}, square root ${fmt(v.dist)}`,
    columns: v.names,
    rows: [
      { label: "man", cells: shows(v.man) },
      { label: "woman", cells: shows(v.woman) },
      { label: "Gap", cells: shows(v.diff) },
      { label: "Gap squared", cells: shows(v.sq) },
    ],
  }),
  (v) => ({
    caption: `Dot product ${showNum(v.dotMW)}, lengths ${fmt(v.normMan)} and ${fmt(v.normWoman)}, cosine ${fmt(v.cos)}`,
    columns: v.names,
    rows: [
      { label: "man", cells: shows(v.man) },
      { label: "woman", cells: shows(v.woman) },
      { label: "Product", cells: shows(v.prod) },
    ],
  }),
  (v) => ({
    caption: "Table size: one-hot rows against dense rows",
    columns: ["Numbers per word", "Words", "Entries"],
    rows: [
      { label: "One-hot table", cells: [v.c.M, v.c.M, v.c.oneHotEntries] },
      { label: "Dense table", cells: [v.c.N, v.c.M, v.c.entries] },
    ],
    highlight: { row: 1, col: 2 },
  }),
];

/** See-it figure for 2.4.1: one live table per step, from one-hot vectors to the size of a dense table. */
export default function See241({ step = 0, values }) {
  const i = Math.min(Math.max(step, 0), STEPS.length - 1);
  const t = STEPS[i](values);
  return <Matrix caption={t.caption} columns={t.columns} rows={t.rows} highlight={t.highlight} corner="Row" />;
}
