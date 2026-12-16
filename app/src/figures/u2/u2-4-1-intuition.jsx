import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { cosine, euclidean } from "../../../../js/core/embeddings.js";
import { fmt } from "../../../../js/ui/format.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-4-1-intuition.css";
import { clampInt, wholeIn as wholeInRange } from "../figureHelpers.js";

const MIN = 1;
const MAX = 9; // feature scale of the text: 1 to 9
const AXIS = 10; // plot axes run a little past the scale so end points stay inside
const BIG_STEP = 2; // Shift + arrow
const W = 300;
const H = 234;
const LEFT = 40;
const RIGHT = 16;
const TOP = 30; // room above the top tick for the vertical axis name
const BOTTOM = 36;
const FALLBACK_NAMES = ["Gender", "Age"];

const clamp = (n) => clampInt(n, MIN, MAX);
const wholeIn = (text) => wholeInRange(text, MIN, MAX);

const sx = scaleLinear().domain([0, AXIS]).range([LEFT, W - RIGHT]);
const sy = scaleLinear().domain([0, AXIS]).range([H - BOTTOM, TOP]);

/** Marker: circle = man, square = woman, so the pair stays apart without colour and when they coincide. */
function Mark({ who, cx, cy, small }) {
  const r = small ? 5 : who === "man" ? 5.5 : 8;
  return who === "man" ? (
    <circle className="u241-man" cx={cx} cy={cy} r={r} />
  ) : (
    <rect className="u241-woman" x={cx - r} y={cy - r} width={2 * r} height={2 * r} />
  );
}

/** Intuition figure for 2.4.1: set woman's two features, compare the fixed one-hot reading with the live dense one. */
export default function Intuition241({ values }) {
  const uid = useId();
  const names = Array.isArray(values?.names) && values.names.length === 2 ? values.names : FALLBACK_NAMES;
  const man = values.man;
  const start = values.woman.map(clamp);
  const [vec, setVec] = useState(start);
  const [drafts, setDrafts] = useState([null, null]); // text in a number box while typing; null = mirror the feature
  const [heard, setHeard] = useState(start); // features the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes a feature every frame; the live region only speaks once the pointer is released.
  const apply = (i, n, speak) => {
    const next = now.current.map((s, j) => (j === i ? n : s));
    now.current = next;
    setVec(next);
    if (speak) setHeard(next);
  };
  const setDraft = (i, text) => setDrafts((d) => d.map((x, j) => (j === i ? text : x)));
  const reset = () => {
    now.current = start;
    setVec(start);
    setDrafts([null, null]);
    setHeard(start);
  };
  const onKeyDown = (i) => (e) => {
    const d = { ArrowRight: BIG_STEP, ArrowUp: BIG_STEP, ArrowLeft: -BIG_STEP, ArrowDown: -BIG_STEP }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(i, null);
    apply(i, clamp(vec[i] + d), true);
  };

  const dense = { cos: cosine(man, vec), dist: euclidean(man, vec) };
  const spoken = { cos: cosine(man, heard), dist: euclidean(man, heard) };
  const mx = sx(man[0]);
  const my = sy(man[1]);
  const wx = sx(vec[0]);
  const wy = sy(vec[1]);
  // Labels flip to the left of a point near the right edge; woman's sits below, man's above, so a close pair stays readable.
  const anchor = (x) => (x > W / 2 ? { textAnchor: "end", dx: -11 } : { textAnchor: "start", dx: 11 });

  return (
    <div className="u241" ref={pa.ref} role="group" aria-label="Man and woman as one-hot and dense vectors">
      <fieldset className="u241-controls">
        <legend className="u241-legend">Features of woman</legend>
        {vec.map((s, i) => {
          const draft = drafts[i];
          const bad = draft !== null && draft.trim() !== "" && !wholeIn(draft); // empty = mid-edit, not an error
          return (
            <div key={names[i]} className="u241-field">
              <label htmlFor={`${uid}-r${i}`} className="u241-label">
                {names[i]} of woman
              </label>
              <input
                id={`${uid}-r${i}`}
                type="range"
                className="u241-range"
                min={MIN}
                max={MAX}
                step={1}
                value={s}
                onChange={(e) => {
                  setDraft(i, null);
                  apply(i, clamp(Number(e.target.value)), !pa.hold());
                }}
                onKeyDown={onKeyDown(i)}
              />
              <input
                type="number"
                className="u241-num"
                aria-label={`${names[i]} of woman as a number`}
                min={MIN}
                max={MAX}
                step={1}
                value={draft ?? String(s)}
                aria-invalid={bad || undefined}
                aria-describedby={bad ? `${uid}-e${i}` : undefined}
                onChange={(e) => {
                  const text = e.target.value;
                  setDraft(i, text);
                  if (wholeIn(text)) apply(i, Number(text), true);
                }}
                onKeyDown={onKeyDown(i)}
                onBlur={() => setDraft(i, null)}
              />
              {bad ? (
                <p id={`${uid}-e${i}`} role="alert" className="u241-error">
                  Use a whole number from {MIN} to {MAX}. The figure keeps the last good value.
                </p>
              ) : null}
            </div>
          );
        })}
      </fieldset>

      <svg className="u241-plot" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <line className="u241-axis" x1={sx(0)} x2={sx(AXIS)} y1={sy(0)} y2={sy(0)} />
        <line className="u241-axis" x1={sx(0)} x2={sx(0)} y1={sy(0)} y2={sy(AXIS)} />
        {[0, 5, 10].map((t) => (
          <g key={t}>
            <text className="u241-tick" x={sx(t)} y={sy(0) + 14} textAnchor="middle">
              {t}
            </text>
            <text className="u241-tick" x={sx(0) - 6} y={sy(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        <text className="u241-axis-name" x={(sx(0) + sx(AXIS)) / 2} y={H - 6} textAnchor="middle">
          {names[0]}
        </text>
        <text className="u241-axis-name" x={sx(0) + 4} y={16} textAnchor="start">
          {names[1]}
        </text>
        <line className="u241-link" x1={mx} y1={my} x2={wx} y2={wy} />
        <Mark who="woman" cx={wx} cy={wy} />
        <Mark who="man" cx={mx} cy={my} />
        <text className="u241-point" x={wx} y={wy + 20} textAnchor={anchor(wx).textAnchor} dx={anchor(wx).dx}>
          woman
        </text>
        <text className="u241-point" x={mx} y={my - 12} textAnchor={anchor(mx).textAnchor} dx={anchor(mx).dx}>
          man
        </text>
      </svg>

      <table className="u241-table">
        <caption className="u241-caption">Features</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Word</span>
            </th>
            <th scope="col">{names[0]}</th>
            <th scope="col">{names[1]}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              <svg className="u241-swatch" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <Mark who="man" cx={8} cy={8} small />
              </svg>
              man
            </th>
            <td className="u241-n">{man[0]}</td>
            <td className="u241-n">{man[1]}</td>
          </tr>
          <tr>
            <th scope="row">
              <svg className="u241-swatch" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <Mark who="woman" cx={8} cy={8} small />
              </svg>
              woman
            </th>
            <td className="u241-n">{vec[0]}</td>
            <td className="u241-n">{vec[1]}</td>
          </tr>
        </tbody>
      </table>

      <table className="u241-table">
        <caption className="u241-caption">Man and woman, two readings</caption>
        <thead>
          <tr>
            <th scope="col">Vectors</th>
            <th scope="col">Cosine</th>
            <th scope="col">Distance</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">One-hot, any two different words</th>
            <td className="u241-n">{fmt(values.oneHotCos)}</td>
            <td className="u241-n">{fmt(values.oneHotDist)}</td>
          </tr>
          <tr>
            <th scope="row">Dense, the features above</th>
            <td className="u241-n">{fmt(dense.cos)}</td>
            <td className="u241-n">{fmt(dense.dist)}</td>
          </tr>
        </tbody>
      </table>

      <div className="u241-actions">
        <button type="button" className="u241-reset" onClick={reset}>
          Reset to the example
        </button>
      </div>
      <p className="u241-hint">Drag a slider or type a number. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Woman has ${names[0]} ${heard[0]} and ${names[1]} ${heard[1]}. Dense cosine ${fmt(spoken.cos)}, distance ${fmt(spoken.dist)}. One-hot cosine stays ${fmt(values.oneHotCos)}, distance ${fmt(values.oneHotDist)}.`}
      </p>
    </div>
  );
}
