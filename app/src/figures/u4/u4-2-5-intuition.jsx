import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import { heatStyle } from "../heat.js";
import Scale425 from "./u4-2-5-scale.jsx";
import "./u4-2-5-intuition.css";

const EPS = 1e-9;

const sum = (v) => v.reduce((t, x) => t + x, 0);

/** Intuition figure: pick a token and read its row (or its column) of the attention map. */
export default function Intuition425({ values }) {
  const uid = useId();
  const { tokens, mapWeights: W } = values;
  const [pick, setPick] = useState(values.askIndex);
  const [axis, setAxis] = useState("row"); // "row" | "col"
  const scroller = useRef(null);
  const over = useOverflow(scroller, tokens.length);

  const rowSums = W.map(sum);
  const colSums = tokens.map((_, j) => sum(W.map((r) => r[j])));
  const isRow = axis === "row";
  const line = isRow ? W[pick] : W.map((r) => r[pick]);
  const total = sum(line);
  // Every cell tied at the maximum is "most" (the column of "it" ties dog and barked).
  const maxW = Math.max(...line);
  const isMost = line.map((w) => Math.abs(w - maxW) < EPS);
  const mostNames = tokens.filter((_, k) => isMost[k]);
  const largest = `${mostNames.join(" and ")}${mostNames.length > 1 ? " (tied)" : ""}`;
  const isOne = Math.abs(total - 1) < EPS;

  // Bar domain always reaches past the mark at 1, so a column over 1 still fits.
  const top = Math.max(1, ...rowSums, ...colSums);
  const x = scaleLinear().domain([0, top]).range([0, 100]);
  let at = 0;
  const segs = line.map((w) => {
    const seg = { x: x(at), w: x(w) };
    at += w;
    return seg;
  });

  const verdict = isOne ? "it adds up to 1, like every row" : "not 1: only rows are normalised";
  const spoken = isRow
    ? `Row of ${tokens[pick]}, how it splits its attention: ${line.map((w, j) => `${tokens[j]} ${fmt(w)}`).join(", ")}. Largest: ${largest}. Total ${fmt(total)}, ${verdict}.`
    : `Column of ${tokens[pick]}, the attention it receives: ${line.map((w, i) => `from ${tokens[i]} ${fmt(w)}`).join(", ")}. Largest: ${largest}. Total ${fmt(total)}, ${verdict}.`;
  const reach = isOne ? "reaches" : total > 1 ? "passes" : "stops short of";

  return (
    <div className="u425" role="group" aria-label="Attention map reader">
      <div className="u425-controls">
        <fieldset className="u425-set">
          <legend className="u425-legend-label">Token to read</legend>
          <div className="u425-opts">
            {tokens.map((t, i) => (
              <label key={t} className="u425-opt">
                <input type="radio" name={`${uid}-tok`} checked={pick === i} onChange={() => setPick(i)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="u425-set">
          <legend className="u425-legend-label">Read along</legend>
          <div className="u425-opts">
            <label className="u425-opt">
              <input type="radio" name={`${uid}-axis`} checked={isRow} onChange={() => setAxis("row")} />
              <span>The row: where it looks</span>
            </label>
            <label className="u425-opt">
              <input type="radio" name={`${uid}-axis`} checked={!isRow} onChange={() => setAxis("col")} />
              <span>The column: who looks at it</span>
            </label>
          </div>
        </fieldset>
      </div>

      <div
        ref={scroller}
        className="u425-scroll"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "Attention map (scrolls sideways)" } : {})}
      >
        <table className="u425-map">
          <caption>Attention map: each row is one asking token, each column one answering token</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Token</span>
              </th>
              {tokens.map((t, j) => (
                <th key={t} scope="col" data-on={(!isRow && j === pick) || undefined}>
                  {t}
                  {!isRow && j === pick ? <span className="u425-mark">reading</span> : null}
                </th>
              ))}
              <th scope="col">Sum</th>
            </tr>
          </thead>
          <tbody>
            {W.map((r, i) => (
              <tr key={tokens[i]}>
                <th scope="row" data-on={(isRow && i === pick) || undefined}>
                  {tokens[i]}
                  {isRow && i === pick ? <span className="u425-mark">reading</span> : null}
                </th>
                {r.map((w, j) => {
                  const on = isRow ? i === pick : j === pick;
                  const big = on && isMost[isRow ? j : i];
                  return (
                    <td key={tokens[j]} className="u425-cell" style={heatStyle(w)} data-on={on || undefined}>
                      {fmt(w)}
                      {big ? <span className="u425-mark">most</span> : null}
                    </td>
                  );
                })}
                <td className="u425-sum" data-on={(isRow && i === pick) || undefined}>
                  {fmt(rowSums[i])}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Sum</th>
              {colSums.map((s, j) => (
                <td key={tokens[j]} className="u425-sum" data-on={(!isRow && j === pick) || undefined}>
                  {fmt(s)}
                </td>
              ))}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="u425-key">
        <span>Pale = 0</span>
        <span className="u425-ramp" aria-hidden="true" />
        <span>deep = 1</span>
      </p>

      <div className="u425-total">
        <svg className="u425-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect className="u425-track" x="0" y="0" width="100" height="8" />
          {segs.map((s, k) => (
            <rect key={tokens[k]} className="u425-seg" x={s.x} y="0" width={s.w} height="8" />
          ))}
          <line className="u425-one" x1={x(1)} x2={x(1)} y1="0" y2="8" />
        </svg>
        <p className="u425-total-text">
          Total {fmt(total)}: the bar {reach} the mark at 1.
        </p>
      </div>

      <p className="u425-hint">Pick a token, then switch between its row and its column. Read the total of each.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>

      <Scale425 values={values} />
    </div>
  );
}
