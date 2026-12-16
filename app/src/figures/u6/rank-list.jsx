import { useId, useRef } from "react";
import { fmtAny } from "../../../../js/ui/format.js";
import { scrollRegion } from "../scrollRegion.js";
import { useOverflow } from "../useOverflow.js";
import "./rank-list.css";

// Optional DCG columns. Values come from dcgTerms via bind: gain = 2^rel - 1, discount = log2(rank + 1), term = gain / discount.
const COLS = {
  gain: "Gain",
  discount: "Discount",
  term: "Term",
};

// Whole numbers plain, others 4 dp (same rule as StepData).
const fmt = (v) => (Number.isInteger(v) ? String(v) : fmtAny(v, 4));
const ok = (v) => typeof v === "number" && Number.isFinite(v);

// Ranked results as a real table. Static: no stages, no motion, so R71 stepping is done by the page through `show`
// (add "gain", then "discount", then "term" to reveal columns one by one).
// rows = in rank order, rows[0] = rank 1. K = cut: rows 1..K count, rest do not.
// Cut shown 3 ways, never hue: status word per row, thick dashed border, and the text "top K ends here".
// Gain/discount/term printed only for rows inside K (dcgTerms(rels, K) gives no more); rows beyond print "not counted".
// Bad props throw: FigureBoundary shows it.
export default function RankList({ rows, K, show = [], label = "Ranked results" }) {
  const scroller = useRef(null);
  const cueId = useId();
  const over = useOverflow(scroller, `${rows?.length}${K}${Array.isArray(show) ? show.join() : ""}`); // show is checked below; join only when it is an array

  if (!Array.isArray(rows) || rows.length < 1) throw new Error("RankList: rows must be a non-empty array");
  if (!Number.isInteger(K) || K < 1 || K > rows.length) {
    throw new Error(`RankList: K must be a whole number from 1 to ${rows.length}, got ${String(K)}`);
  }
  if (!Array.isArray(show)) throw new Error("RankList: show must be an array");
  for (const s of show) if (!(s in COLS)) throw new Error(`RankList: show entry must be gain, discount or term, got ${String(s)}`);
  rows.forEach((r, i) => {
    const at = `RankList: rows[${i}]`;
    if (r === null || typeof r !== "object") throw new Error(`${at} must be an object`);
    if (r.id === undefined || r.id === null || r.id === "") throw new Error(`${at}.id is missing`);
    if (!ok(r.score)) throw new Error(`${at}.score must be a finite number, got ${String(r.score)}`);
    if (!ok(r.rel)) throw new Error(`${at}.rel must be a finite number, got ${String(r.rel)}`);
    if (i < K) for (const s of show) if (!ok(r[s])) throw new Error(`${at}.${s} must be a finite number, got ${String(r[s])}`);
  });

  // Header cells then body cells share this width: the cut row spans every column.
  const span = 5 + show.length;

  return (
    <div className="rlist-wrap">
      <div
        ref={scroller}
        className="rlist-scroll"
        {...(over ? { ...scrollRegion(over, label), "aria-describedby": cueId } : {})}
      >
        <table className="rlist">
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Result</th>
              <th scope="col">Score</th>
              <th scope="col">Relevance</th>
              <th scope="col">Position</th>
              {show.map((s) => (
                <th key={s} scope="col">
                  {COLS[s]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const inK = i < K;
              return [
                <tr key={`r${i}`} data-in-k={inK ? "" : undefined} data-beyond={inK ? undefined : ""}>
                  <th scope="row" className="rlist-rank">
                    {i + 1}
                  </th>
                  <td className="rlist-id">{String(r.id)}</td>
                  <td className="rlist-score">{fmt(r.score)}</td>
                  <td className="rlist-rel">{fmt(r.rel)}</td>
                  <td className="rlist-status">{inK ? "in top K" : "beyond K"}</td>
                  {show.map((s) =>
                    inK ? (
                      <td key={s} className={`rlist-${s}`}>
                        {fmt(r[s])}
                      </td>
                    ) : (
                      <td key={s} className="rlist-skip">
                        not counted
                      </td>
                    ),
                  )}
                </tr>,
                i === K - 1 ? (
                  <tr key="cut" className="rlist-cut">
                    <td colSpan={span}>
                      <span className="rlist-cut-text">top K ends here</span>
                    </td>
                  </tr>
                ) : null,
              ];
            })}
          </tbody>
        </table>
      </div>
      {over ? (
        <p id={cueId} className="rlist-cue">
          The table scrolls sideways.
        </p>
      ) : null}
      {/* Totals in words: the cut is also drawn, this is the spoken form. */}
      <p className="sr-only">{`${rows.length} results. Top K is the first ${K}; the other ${rows.length - K} are not counted.`}</p>
    </div>
  );
}
