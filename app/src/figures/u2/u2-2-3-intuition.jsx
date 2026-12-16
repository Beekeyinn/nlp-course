import { useId, useRef, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { K_MAX, K_STEP } from "../../subjects/u2-2-3.js";
import { MathText } from "../../math/MathText.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-2-3-intuition.css";
import { bar } from "../figureHelpers.js";

const BIG_STEP = 0.25; // Shift + arrow

// Whole grid steps only: bar rows are precomputed per step, so 0.07 has no row to show.
const clamp = (n) => Number(Math.min(K_MAX, Math.max(0, Math.round(n / K_STEP) * K_STEP)).toFixed(2));
const onGrid = (text) => {
  if (text.trim() === "" || !Number.isFinite(Number(text))) return false;
  const n = Number(text);
  return n >= 0 && n <= K_MAX && Math.abs(n / K_STEP - Math.round(n / K_STEP)) < 1e-9;
};
const at = (k) => Math.round(k / K_STEP);

const sayRow = (names, row) => names.map((w, i) => `${w} ${fmt(row[i])}`).join(", ");

/** Intuition figure: drag k, watch the never-seen words gain and the seen words shrink. */
export default function Intuition223({ values }) {
  const uid = useId();
  const { vocab: names, history } = values.s;
  const { rows, unseen } = values.grid;
  const counts = values.pairCounts;
  const start = clamp(values.kSmall);
  const [k, setK] = useState(start);
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror k
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes k every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setK(n);
    if (!pa.hold()) setHeard(n);
  };
  const onKeyDown = (e) => {
    const d = { ArrowRight: BIG_STEP, ArrowUp: BIG_STEP, ArrowLeft: -BIG_STEP, ArrowDown: -BIG_STEP }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(null);
    apply(clamp(k + d));
  };

  const row = rows[at(k)];
  const mle = rows[0];
  const spokenRow = rows[at(heard)];
  const bad = draft !== null && draft.trim() !== "" && !onGrid(draft); // empty = mid-edit, not an error

  return (
    <div className="u223" ref={pa.ref} role="group" aria-label="Smoothed probabilities against the amount k">
      <div className="u223-controls">
        <label htmlFor={`${uid}-range`} className="u223-label">
          Amount added to each count, <MathText text="$k$" />
        </label>
        <input
          id={`${uid}-range`}
          type="range"
          aria-label="Amount added to each count, k" // plain name: visible label has maths, MathML leaks into name
          className="u223-range"
          min={0}
          max={K_MAX}
          step={K_STEP}
          value={k}
          onChange={(e) => {
            setDraft(null);
            apply(clamp(Number(e.target.value)));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u223-num"
          aria-label="Amount k as a number"
          min={0}
          max={K_MAX}
          step={K_STEP}
          value={draft ?? String(k)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            if (onGrid(text)) apply(clamp(Number(text)));
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDraft(null)}
        />
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u223-error">
          Use a number from 0 to {K_MAX} in steps of {K_STEP}. The figure keeps the last good value.
        </p>
      ) : null}

      <div className="u223-panel">
        <p id={`${uid}-name`} className="u223-name">
          Next word after {history}, k = {fmt(k, 2)}
        </p>
        <ul className="u223-bars" role="list" aria-labelledby={`${uid}-name`}>
          {names.map((w, i) => (
            <li key={w} className="u223-bar">
              <span className="u223-word">
                {w}
                <span className="u223-seen">{counts[i] > 0 ? `seen ${counts[i]}×` : "never seen"}</span>
              </span>
              <svg className="u223-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u223-track" x="0" y="0" width="100" height="8" />
                <rect className="u223-fill" x="0" y="0" width={bar(row[i])} height="8" />
                <line className="u223-tick" x1={bar(mle[i])} x2={bar(mle[i])} y1="0" y2="8" />
              </svg>
              <span className="u223-vals">
                <span>{fmt(row[i])}</span>
                <span className="u223-was">no smoothing {fmt(mle[i])}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="u223-sums">
          <span>Row sum {fmt(row.reduce((t, x) => t + x, 0))}</span>
          <span>Given to never-seen words {fmt(unseen[at(k)])}</span>
        </p>
      </div>

      <p className="u223-hint">Drag the slider or type a value. The tick on each bar marks the unsmoothed probability. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`k ${fmt(heard, 2)}. Probability of the next word after ${history}: ${sayRow(names, spokenRow)}. Given to never-seen words: ${fmt(unseen[at(heard)])}.`}
      </p>
    </div>
  );
}
