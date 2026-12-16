import { useId, useRef, useState } from "react";
import { heatStyle } from "../heat.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import Compare433 from "./u4-3-3-compare.jsx";
import "./u4-3-3-intuition.css";

const EPS = 1e-9;

const sum = (v) => v.reduce((t, x) => t + x, 0);
const vec = (v) => `[${v.map((x) => fmt(x)).join(", ")}]`;

/** Intuition figure: pick a decoder word and read which source words it reads. */
export default function Intuition433({ values }) {
  const uid = useId();
  const { decoder, source, mapWeights: W, mapContext: C, mapRowSums, mapColSums, rows, cols } = values;
  const [pick, setPick] = useState(0);
  const scroller = useRef(null);
  const over = useOverflow(scroller, cols);

  const line = W[pick];
  const maxW = Math.max(...line);
  // Every cell tied at the maximum is "most".
  const isMost = line.map((w) => Math.abs(w - maxW) < EPS);
  const mostNames = source.filter((_, j) => isMost[j]);
  const largest = `${mostNames.join(" and ")}${mostNames.length > 1 ? " (tied)" : ""}`;
  const total = mapRowSums[pick];

  // Row split into stacked segments on a 0..100 bar (a row adds up to 1).
  let at = 0;
  const segs = line.map((w) => {
    const seg = { x: at * 100, w: w * 100 };
    at += w;
    return seg;
  });

  const spoken = `Row of ${decoder[pick]}, how it reads the source: ${line.map((w, j) => `${source[j]} ${fmt(w)}`).join(", ")}. Largest: ${largest}. Total ${fmt(total)}. Context ${vec(C[pick])}.`;

  return (
    <div className="u433" role="group" aria-label="Cross-attention reader">
      <fieldset className="u433-set">
        <legend className="u433-legend-label">Decoder word to read</legend>
        <div className="u433-opts">
          {decoder.map((t, i) => (
            <label key={t} className="u433-opt">
              <input type="radio" name={`${uid}-dec`} checked={pick === i} onChange={() => setPick(i)} />
              <span>{t}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <p className="u433-shape">
        Table: {rows} decoder rows by {cols} source columns
      </p>

      <div
        ref={scroller}
        className="u433-scroll"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "Cross-attention weights (scrolls sideways)" } : {})}
      >
        <table className="u433-map">
          <caption>Cross-attention weights: each row is one decoder word, each column one source word</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Decoder word</span>
              </th>
              {source.map((t) => (
                <th key={t} scope="col">
                  {t}
                </th>
              ))}
              <th scope="col">Sum</th>
            </tr>
          </thead>
          <tbody>
            {W.map((r, i) => (
              <tr key={decoder[i]}>
                <th scope="row" data-on={i === pick || undefined}>
                  {decoder[i]}
                  {i === pick ? <span className="u433-mark">reading</span> : null}
                </th>
                {r.map((w, j) => {
                  const on = i === pick;
                  return (
                    <td key={source[j]} className="u433-cell" style={heatStyle(w)} data-on={on || undefined}>
                      {fmt(w)}
                      {on && isMost[j] ? <span className="u433-mark">most</span> : null}
                    </td>
                  );
                })}
                <td className="u433-sum" data-on={i === pick || undefined}>
                  {fmt(mapRowSums[i])}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Sum</th>
              {mapColSums.map((s, j) => (
                <td key={source[j]} className="u433-sum">
                  {fmt(s)}
                </td>
              ))}
              <td className="u433-sum">{fmt(sum(mapRowSums))}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="u433-key">
        <span>Pale = 0</span>
        <span className="u433-ramp" aria-hidden="true" />
        <span>deep = 1</span>
      </p>

      <div className="u433-total">
        <svg className="u433-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect className="u433-track" x="0" y="0" width="100" height="8" />
          {line.map((_, k) => (
            <rect key={source[k]} className="u433-seg" x={segs[k].x} y="0" width={segs[k].w} height="8" />
          ))}
        </svg>
        <p className="u433-total-text">
          {decoder[pick]} splits its reading: {line.map((w, j) => `${source[j]} ${fmt(w)}`).join(", ")}.
        </p>
        <p className="u433-total-text">
          Context of {decoder[pick]} = weights × values = {vec(C[pick])}
        </p>
      </div>

      <p className="u433-hint">Pick a decoder word and read its row and the total of the row.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>

      <Compare433 values={values} />
    </div>
  );
}
