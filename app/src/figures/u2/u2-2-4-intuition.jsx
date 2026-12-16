import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { perplexity } from "../../../../js/core/ngram.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-2-4-intuition.css";
import { showNum } from "../figureHelpers.js";

const SPEC = { min: 0, max: 1, step: 0.01, big: 0.1 }; // Shift + arrow moves by big
const WORDS = ["Word 1", "Word 2", "Word 3"];
const FALLBACK = [0.5, 0.25, 0.5];

// 3 dp kills float noise from stepping (0.1 + 0.2).
const clamp = (n) => Math.min(SPEC.max, Math.max(SPEC.min, Math.round(n * 1000) / 1000));
const validIn = (text) => text.trim() !== "" && Number.isFinite(Number(text)) && Number(text) >= SPEC.min && Number(text) <= SPEC.max;

// Whole numbers print plain ("2 choices"), the rest at 4 dp; same rule as values.f.
// Infinity never reaches the page as a number: it is the word.
const num = (x) => (Number.isFinite(x) ? showNum(x) : "infinite");
const small = (x) => (x === 0 || x >= 1e-4 ? showNum(x) : x.toExponential(2)); // 4 dp would print 0.0000

/**
 * Range + number box for one probability. onValue(n, speak): speak omitted = parent defers it while a pointer is down.
 */
function Field({ label, value, onValue }) {
  const uid = useId();
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror value
  const bad = draft !== null && draft.trim() !== "" && !validIn(draft); // empty = mid-edit, not an error

  const onKeyDown = (e) => {
    const d = { ArrowRight: SPEC.big, ArrowUp: SPEC.big, ArrowLeft: -SPEC.big, ArrowDown: -SPEC.big }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(null);
    onValue(clamp(value + d), true);
  };

  return (
    <div className="u224-field">
      <label htmlFor={`${uid}-range`} className="u224-label">
        {label} probability
      </label>
      <input
        id={`${uid}-range`}
        type="range"
        className="u224-range"
        min={SPEC.min}
        max={SPEC.max}
        step={SPEC.step}
        value={value}
        onChange={(e) => {
          setDraft(null);
          onValue(clamp(Number(e.target.value)));
        }}
        onKeyDown={onKeyDown}
      />
      <input
        type="number"
        className="u224-num"
        aria-label={`${label} probability as a number`}
        min={SPEC.min}
        max={SPEC.max}
        step="any"
        value={draft ?? String(value)}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? `${uid}-err` : undefined}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          if (validIn(text)) onValue(clamp(Number(text)), true);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setDraft(null)}
      />
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u224-error">
          Use a number from {SPEC.min} to {SPEC.max}. The figure keeps the last good value.
        </p>
      ) : null}
    </div>
  );
}

// One state -> everything shown and spoken, so the visual and the live region cannot disagree.
function read(probs) {
  const zero = probs.includes(0);
  const choices = probs.map((p) => (p > 0 ? 1 / p : Infinity));
  return { pp: perplexity(probs), product: probs.reduce((a, b) => a * b, 1), choices, zero };
}

const sayState = (probs) => {
  const r = read(probs);
  return `Probabilities ${probs.join(", ")}. Product ${small(r.product)}. Perplexity ${num(r.pp)}.`;
};

/** Intuition figure: edit three word probabilities; perplexity is the geometric mean of the choices they stand for. */
export default function Intuition224({ values }) {
  const start = Array.isArray(values?.probs) && values.probs.length === WORDS.length ? values.probs.map(clamp) : FALLBACK;
  const [probs, setProbs] = useState(start);
  const [heard, setHeard] = useState(start); // state the live region speaks
  const latest = useRef(start);

  const pa = usePointerAnnounce(() => setHeard(latest.current));
  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const set = (i) => (n, speak = !pa.hold()) => {
    latest.current = latest.current.map((p, j) => (j === i ? n : p));
    setProbs(latest.current);
    if (speak) setHeard(latest.current);
  };

  const r = read(probs);
  const finite = [...r.choices, r.pp].filter(Number.isFinite);
  const x = scaleLinear().domain([0, Math.max(1, ...finite)]).range([0, 100]); // choices and PP on one scale
  const width = (v) => (Number.isFinite(v) ? x(v) : 100); // an infinite bar fills the track
  const rows = [
    ...probs.map((p, i) => ({ id: `w${i}`, name: WORDS[i], v: r.choices[i], text: `${num(r.choices[i])} choices` })),
    { id: "pp", name: "Perplexity", v: r.pp, text: num(r.pp) },
  ];

  return (
    <div className="u224" ref={pa.ref} role="group" aria-label="Perplexity of three word probabilities">
      <div className="u224-controls">
        {WORDS.map((w, i) => (
          <Field key={w} label={w} value={probs[i]} onValue={set(i)} />
        ))}
      </div>

      <div className="u224-box">
        <ul className="u224-bars" role="list" aria-label="Choices per word and perplexity, one scale">
          {rows.map((row) => (
            <li key={row.id} className="u224-bar">
              <span className="u224-name">{row.name}</span>
              <svg className="u224-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u224-track" x="0" y="0" width="100" height="8" />
                <rect className={row.id === "pp" ? "u224-fill u224-fill-pp" : "u224-fill"} x="0" y="0" width={width(row.v)} height="8" />
              </svg>
              <span className="u224-val">{row.text}</span>
            </li>
          ))}
        </ul>

        <p className="u224-chain">
          {probs.join(" × ")} = {small(r.product)}
        </p>
        <p className="u224-chain">
          <MathText text="$\mathrm{PP}$" /> = {small(r.product)} to the power −1/{probs.length} = {num(r.pp)}
        </p>
      </div>

      <p className="u224-sum">
        {r.zero
          ? "A zero probability makes the product 0, so the perplexity is infinite: no finite number of choices fits this sentence."
          : `The model is about as unsure as choosing between ${fmt(r.pp, 2)} equally likely words at each step.`}
      </p>
      <p className="u224-hint">Drag a slider or type a number. Shift with an arrow key moves by {SPEC.big}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {sayState(heard)}
      </p>
    </div>
  );
}
