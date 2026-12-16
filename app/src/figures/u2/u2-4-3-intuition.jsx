import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { sgnsGrad, softplus } from "../../../../js/core/embeddings.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-4-3-intuition.css";
import { clampTo } from "../figureHelpers.js";
import { scrollRegion } from "../scrollRegion.js";

const MIN = -3;
const MAX = 3;
const STEP = 0.1;
const BIG = 1; // Shift + arrow

// Six numbers in three fieldsets: index 0-1 centre e, 2-3 real word, 4-5 random word.
const GROUPS = [
  { id: "e", legend: "Centre vector e", from: 0 },
  { id: "pos", legend: "Real context word, label 1", from: 2 },
  { id: "neg", legend: "Random word, label 0", from: 4 },
];
const NUMBERS = ["First number", "Second number"];

const clamp = (n) => clampTo(n, MIN, MAX);
const snap = (n) => Math.round(n * 10) / 10; // slider and Shift steps land on tenths
const unit = scaleLinear().domain([0, 1]).range([0, 100]);

/**
 * One number: slider + number box, same value. onSet(index, n, speak): speak omitted = parent defers it while a pointer is down.
 */
function Control({ index, legend, name, value, onSet }) {
  const uid = useId();
  const [draft, setDraft] = useState(null); // text while typing; null = mirror value
  const valid = (t) => t.trim() !== "" && Number.isFinite(Number(t)) && Number(t) >= MIN && Number(t) <= MAX;
  const bad = draft !== null && draft.trim() !== "" && !valid(draft); // empty = mid-edit, not an error

  const onKeyDown = (e) => {
    const d = { ArrowRight: BIG, ArrowUp: BIG, ArrowLeft: -BIG, ArrowDown: -BIG }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(null);
    onSet(index, snap(clamp(value + d)), true);
  };

  return (
    <div className="u243-ctl">
      <label htmlFor={`${uid}-range`} className="u243-label">
        {name}
      </label>
      <div className="u243-pair">
        <input
          id={`${uid}-range`}
          aria-label={`${legend}, ${name.toLowerCase()}`}
          type="range"
          className="u243-range"
          min={MIN}
          max={MAX}
          step={STEP}
          value={value}
          onChange={(e) => {
            setDraft(null);
            onSet(index, snap(clamp(Number(e.target.value))));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u243-num"
          aria-label={`${legend}, ${name.toLowerCase()}, as a number`}
          min={MIN}
          max={MAX}
          step={STEP}
          value={draft ?? String(value)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            if (valid(text)) onSet(index, Number(text), true);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDraft(null)}
        />
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u243-error">
          Use a number from {MIN} to {MAX}. The figure keeps the last good value.
        </p>
      ) : null}
    </div>
  );
}

const startOf = (values) => [...values.e, ...values.uPos, ...values.uNeg];

// One real pair and one random pair; the term of each pair is its own share of the loss.
function readOut(n) {
  const r = sgnsGrad([n[0], n[1]], [n[2], n[3]], [[n[4], n[5]]]);
  return { scores: r.scores, probs: r.probs, terms: [softplus(-r.scores[0]), softplus(r.scores[1])], loss: r.loss };
}

const ROWS = [
  { id: "real", name: "Real word", goal: "label 1, want near 1" },
  { id: "random", name: "Random word", goal: "label 0, want near 0" },
];

/** Intuition figure: edit the three vectors, watch scores, probabilities and the loss answer directly. */
export default function Intuition443({ values }) {
  const start = startOf(values);
  const [v, setV] = useState(start);
  const [heard, setHeard] = useState(start); // numbers the live region speaks
  const now = useRef(start);

  const pa = usePointerAnnounce(() => setHeard(now.current));
  // A drag changes values every frame; the live region only speaks once the pointer is released.
  const set = (i, n, speak = !pa.hold()) => {
    now.current = now.current.map((x, k) => (k === i ? n : x));
    setV(now.current);
    if (speak) setHeard(now.current);
  };

  const scroller = useRef(null);
  const over = useOverflow(scroller, "u243"); // table scrolls sideways only while it overflows
  const r = readOut(v);
  const say = readOut(heard);

  return (
    <div className="u243" ref={pa.ref} role="group" aria-label="Scores, probabilities and loss for chosen vectors">
      <div className="u243-groups">
        {GROUPS.map((g) => (
          <fieldset key={g.id} className="u243-group">
            <legend className="u243-legend">{g.legend}</legend>
            {NUMBERS.map((name, j) => (
              <Control
                key={name}
                index={g.from + j}
                legend={g.legend}
                name={name}
                value={v[g.from + j]}
                onSet={set}
              />
            ))}
          </fieldset>
        ))}
      </div>

      <div
        ref={scroller}
        className="u243-scroll"
        {...scrollRegion(over, "Results table")}
      >
        <table className="u243-table">
          <caption className="sr-only">Score, probability that the pair is real, and loss term for each pair</caption>
          <thead>
            <tr>
              <th scope="col">Pair</th>
              <th scope="col">Score</th>
              <th scope="col">Probability the pair is real</th>
              <th scope="col">Loss term</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, i) => (
              <tr key={row.id}>
                <th scope="row">
                  {row.name}
                  <span className="u243-goal">{row.goal}</span>
                </th>
                <td className="u243-num-cell">{fmt(r.scores[i])}</td>
                <td>
                  <span className="u243-prob">
                    <svg className="u243-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <rect className="u243-track" x="0" y="0" width="100" height="8" />
                      <rect className="u243-fill" x="0" y="0" width={unit(r.probs[i])} height="8" />
                    </svg>
                    <span className="u243-val">{fmt(r.probs[i])}</span>
                  </span>
                </td>
                <td className="u243-num-cell">{fmt(r.terms[i])}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                Loss J, the two terms added
                <span className="u243-goal">the printed terms are rounded, so they can add up to 0.0001 more or less</span>
              </th>
              <td className="u243-num-cell u243-total">{fmt(r.loss)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="u243-hint">Drag a slider or type a number. Shift with an arrow key moves by {BIG}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Centre vector ${fmt(heard[0], 1)}, ${fmt(heard[1], 1)}. Real word ${fmt(heard[2], 1)}, ${fmt(heard[3], 1)}. Random word ${fmt(heard[4], 1)}, ${fmt(heard[5], 1)}. ` +
          `Real pair: score ${fmt(say.scores[0])}, probability ${fmt(say.probs[0])}. ` +
          `Random pair: score ${fmt(say.scores[1])}, probability ${fmt(say.probs[1])}. Loss ${fmt(say.loss)}.`}
      </p>
    </div>
  );
}
