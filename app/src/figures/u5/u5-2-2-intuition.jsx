import { useRef, useState } from "react";
import { visiblePairs } from "../../../../js/core/attention.js";
import { tempSoftmax } from "../../../../js/core/genai.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { bar } from "../figureHelpers.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import MaskGrid from "./mask-grid.jsx";
import "./u5-2-2-intuition.css";

// Floor 0.5: below it the small bars print 0.0000 and read as exactly zero.
const MIN = 0.5;
const MAX = 2;
const STEP = 0.1;
const BIG_STEP = 0.5; // Shift + arrow

// Tenths only: slider and box share one grid. + 0 keeps -0 out.
const snap = (n) => Math.min(MAX, Math.max(MIN, Math.round(n * 10) / 10)) + 0;
const LEGAL = Array.from({ length: Math.round((MAX - MIN) / STEP) + 1 }, (_, i) => snap(MIN + i * STEP));
const top = (v) => v.indexOf(Math.max(...v));

const speak = (t, words, probs) =>
  `Temperature ${t}. Top word ${words[top(probs)]} at ${fmt(probs[top(probs)])}. ${words.map((w, i) => `${w} ${fmt(probs[i])}`).join(", ")}.`;

/** Intuition figure: causal grid for the context, then a temperature slider over the five next-word bars (illustrative numbers). */
export default function Intuition522({ values }) {
  const { next, ctxWords } = values;
  if (!Number.isFinite(values.tempStart)) throw new Error("5.2.2 intuition: values.tempStart is missing"); // no fallback data: FigureBoundary shows the error
  const start = snap(values.tempStart);
  const [t, setT] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: the live region waits for release.
  const apply = (n) => {
    now.current = n;
    setT(n);
    if (!pa.hold()) setHeard(n);
  };

  const n = ctxWords.length;
  const probs = tempSoftmax(next.logits, t);
  const at = top(probs);

  return (
    <div className="u522" ref={pa.ref} role="group" aria-label="Causal grid and temperature">
      <div className="u522-grid">
        <MaskGrid n={n} kind="causal" target={n - 1} tokens={ctxWords} targetLabel="predicts next" caption="Which tokens each token reads" />
        <p className="u522-open">
          Open cells: <strong className="u522-num">{visiblePairs(n, "causal")}</strong> of <strong className="u522-num">{visiblePairs(n, "full")}</strong>
        </p>
      </div>

      <div className="u522-controls">
        <NumberSlider
          label="Temperature"
          name="Temperature"
          value={t}
          onChange={apply}
          min={MIN}
          max={MAX}
          step={STEP}
          onStep
          snap={snap}
          partial={(t) => LEGAL.some((g) => String(g).startsWith(t.trim()))}
          big={BIG_STEP}
        />
      </div>

      <p className="u522-cap">
        Next word after {next.context} (illustrative). Top word: <strong>{next.words[at]}</strong> at <strong className="u522-num">{fmt(probs[at])}</strong>
      </p>
      <ul className="u522-bars" role="list" aria-label="Next-word probabilities at this temperature">
        {next.words.map((w, i) => (
          <li key={w} className="u522-bar" data-top={i === at ? "" : undefined}>
            <span className="u522-key">
              {w}
              {i === at ? (
                <>
                  {" "}
                  <span className="u522-mark">top</span>
                </>
              ) : null}
            </span>
            <svg className="u522-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u522-track" x="0" y="0" width="100" height="8" />
              <rect className="u522-fill" x="0" y="0" width={bar(probs[i])} height="8" />
            </svg>
            <span className="u522-val">{fmt(probs[i])}</span>
          </li>
        ))}
      </ul>

      <p className="u522-hint">
        Drag the slider or type a temperature from {MIN} to {MAX}. Shift with an arrow key moves by {BIG_STEP}. The word other stands for all remaining words, treated as one choice.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, next.words, tempSoftmax(next.logits, heard))}
      </p>
    </div>
  );
}
