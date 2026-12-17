import { Matrix } from "../Matrix.jsx";
import "./outcome-table.css";

// Cell order is the table order: row 0 = truly positive (TP, FN), row 1 = truly negative (FP, TN).
const NAMES = { tp: ["TP", "true positives"], fn: ["FN", "false negatives"], fp: ["FP", "false positives"], tn: ["TN", "true negatives"] };
const KEYS = ["tp", "fp", "fn", "tn"];
const MAX_MIX = 40; // percent ink at the biggest count: Matrix lowers it further if the label would fail 4.5:1
const isLabels = (a) => Array.isArray(a) && a.length === 2 && a.every((s) => typeof s === "string" && s !== "");

// 2 x 2 outcome counts over Matrix. Each cell prints name + count; mark = Matrix border + word. Bad props throw: FigureBoundary shows it.
// Fill = greyscale ink growing with count. Never a hue.
export default function OutcomeTable({
  caption,
  counts,
  rowLabels = ["Truly positive", "Truly negative"],
  colLabels = ["Predicted positive", "Predicted negative"],
  mark,
  tnLabel,
}) {
  if (typeof caption !== "string" || caption === "") throw new Error("OutcomeTable: caption must be a non-empty string");
  if (counts === null || typeof counts !== "object") throw new Error("OutcomeTable: counts must be an object { tp, fp, fn, tn }");
  // tnLabel stands in for the TN count, so TN needs no number then.
  for (const k of tnLabel === undefined ? KEYS : KEYS.filter((x) => x !== "tn")) {
    if (!(Number.isInteger(counts[k]) && counts[k] >= 0)) throw new Error(`OutcomeTable: counts.${k} must be a whole number of 0 or more, got ${String(counts[k])}`);
  }
  if (!isLabels(rowLabels)) throw new Error("OutcomeTable: rowLabels must be two non-empty strings");
  if (!isLabels(colLabels)) throw new Error("OutcomeTable: colLabels must be two non-empty strings");
  const marking = mark !== undefined; // null counts: the user marks, none is marked now
  if (mark === null) mark = undefined;
  if (mark !== undefined && !KEYS.includes(mark)) throw new Error(`OutcomeTable: mark must be tp, fp, fn or tn, got ${String(mark)}`);
  if (tnLabel !== undefined && (typeof tnLabel !== "string" || tnLabel === "")) throw new Error("OutcomeTable: tnLabel must be a non-empty string");

  // tnLabel swaps the TN count for words, so TN leaves the fill scale too.
  const shown = tnLabel === undefined ? KEYS : KEYS.filter((k) => k !== "tn");
  const top = Math.max(...shown.map((k) => counts[k]));
  const cell = (k) => {
    const [short, long] = NAMES[k];
    const words = k === "tn" && tnLabel !== undefined;
    return (
      <>
        {/* With a mark prop, unmarked cells reserve the chip's line (hidden, same box as Matrix's chip) so a mark never changes row height. */}
        {!marking || mark === k ? null : (
          <span className="otable-pad" aria-hidden="true">
            Marked
          </span>
        )}
        <span className="otable-cell">
          <span className="otable-name">{short}</span>{" "}
          <span className={words ? "otable-note" : "otable-count"}>{words ? tnLabel : counts[k]}</span>
          <span className="sr-only">{`, ${long}`}</span>
        </span>
      </>
    );
  };
  const fill = (k) => ({ concept: "ink", mix: k === "tn" && tnLabel !== undefined ? 0 : top === 0 ? 0 : Math.round((counts[k] / top) * MAX_MIX) });

  // [row, col] of each key in the grid.
  const AT = { tp: [0, 0], fn: [0, 1], fp: [1, 0], tn: [1, 1] };
  const rows = rowLabels.map((label, i) => {
    const ks = Object.keys(AT).filter((k) => AT[k][0] === i).sort((a, b) => AT[a][1] - AT[b][1]);
    return { label, cells: ks.map(cell), fills: ks.map(fill) };
  });

  return (
    <div className="otable">
      <Matrix caption={caption} columns={colLabels} rows={rows} highlight={mark ? { row: AT[mark][0], col: AT[mark][1] } : undefined} corner="Truth" />
    </div>
  );
}
