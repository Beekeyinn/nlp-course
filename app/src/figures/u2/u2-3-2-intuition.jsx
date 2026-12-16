import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { idf } from "../../../../js/core/tfidf.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-3-2-intuition.css";
import { clampInt, wholeIn as wholeInRange } from "../figureHelpers.js";

const MIN = 1;
const BIG_STEP = 5; // Shift + arrow

// Whole number in [MIN, max] from a draft string; empty or fractional text is not one.
const wholeIn = (text, max) => wholeInRange(text, MIN, max);

const SQ = 16; // slot width of one document square in the strip
const DOC_STRIP_H = 14;

/** Intuition figure: slide how many of N documents contain a word, watch IDF and TF-IDF fall to 0 at DF = N. */
export default function Intuition232({ values }) {
  const uid = useId();
  const N = values.slider.N;
  const { tf, count, len } = values.chg;
  const start = values.slider.df;
  const [df, setDf] = useState(start);
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror df
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const clamp = (n) => clampInt(n, MIN, N);
  const apply = (n) => {
    now.current = n;
    setDf(n);
    if (!pa.hold()) setHeard(n);
  };
  const onKeyDown = (e) => {
    const step = { ArrowRight: BIG_STEP, ArrowUp: BIG_STEP, ArrowLeft: -BIG_STEP, ArrowDown: -BIG_STEP }[e.key];
    if (!e.shiftKey || step === undefined) return;
    e.preventDefault();
    setDraft(null);
    apply(clamp(df + step));
  };

  // Core IDF for one word: log10(N / DF). TF stays fixed (one word in a short document).
  const read = (n) => {
    const i = idf([n], N)[0];
    return { idf: i, w: tf * i, every: n === N };
  };
  const cur = read(df);
  const said = read(heard);
  const top = Math.max(1, Math.log10(N)); // IDF at DF = 1 is log10(N): the bars share this scale
  const bar = scaleLinear().domain([0, top]).range([0, 100]);
  const bad = draft !== null && draft.trim() !== "" && !wholeIn(draft, N); // empty = mid-edit, not an error

  const bars = [
    { id: "tf", name: "TF", value: tf, kind: "factor" },
    { id: "idf", name: "IDF", value: cur.idf, kind: "factor" },
    { id: "w", name: "TF-IDF", value: cur.w, kind: "product" },
  ];

  return (
    <div className="u232" ref={pa.ref} role="group" aria-label="TF-IDF against document frequency">
      <div className="u232-controls">
        <label htmlFor={`${uid}-range`} className="u232-label">
          Documents that contain the word (<MathText text="$\mathrm{DF}$" />)
        </label>
        <input
          id={`${uid}-range`}
          type="range"
          aria-label="Documents that contain the word" // plain name: visible label has maths, MathML leaks into name
          className="u232-range"
          min={MIN}
          max={N}
          step={1}
          value={df}
          onChange={(e) => {
            setDraft(null);
            apply(clamp(Number(e.target.value)));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u232-num"
          aria-label="Document frequency as a number"
          min={MIN}
          max={N}
          step={1}
          value={draft ?? String(df)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            if (wholeIn(text, N)) apply(Number(text));
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDraft(null)}
        />
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u232-error">
          Use a whole number from {MIN} to {N}. The figure keeps the last good value.
        </p>
      ) : null}

      <div className="u232-panel">
        <p className="u232-line">
          The word occurs {count} time in a {len}-word document, so its TF is {fmt(tf)}. It is in {df} of {N} documents.
        </p>
        {/* Filled square = contains the word; hollow square = does not. The sentence above says the same. */}
        <svg className="u232-docs" viewBox={`0 0 ${N * SQ} ${DOC_STRIP_H}`} aria-hidden="true" focusable="false">
          {Array.from({ length: N }, (_, k) => (
            <rect key={k} className={k < df ? "u232-in" : "u232-out"} x={k * SQ + 1} y="1" width={SQ - 4} height={DOC_STRIP_H - 2} />
          ))}
        </svg>
        <p className="u232-key">
          <span className="u232-swatch u232-swatch-in" aria-hidden="true" /> contains the word
          <span className="u232-swatch u232-swatch-out" aria-hidden="true" /> does not
        </p>

        <ul className="u232-bars" role="list" aria-label="TF, IDF and their product">
          {bars.map((b) => (
            <li key={b.id} className="u232-bar">
              <span className="u232-name">{b.name}</span>
              <svg className="u232-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u232-track" x="0" y="0" width="100" height="8" />
                <rect className="u232-fill" data-kind={b.kind} x="0" y="0" width={bar(b.value)} height="8" />
              </svg>
              <span className="u232-val">{fmt(b.value)}</span>
            </li>
          ))}
        </ul>

        <p className="u232-sum">
          TF-IDF = {fmt(tf)} × {fmt(cur.idf)} = {fmt(cur.w)}
        </p>
        {cur.every ? (
          <p className="u232-flat">
            The word is in every document, so IDF and TF-IDF are 0 however common it is here.
          </p>
        ) : null}
      </div>

      <p className="u232-hint">Drag the slider or type a document frequency. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`In ${heard} of ${N} documents. TF ${fmt(tf)}, IDF ${fmt(said.idf)}, TF-IDF ${fmt(said.w)}.${said.every ? " The word is in every document, so the score is 0." : ""}`}
      </p>
    </div>
  );
}
