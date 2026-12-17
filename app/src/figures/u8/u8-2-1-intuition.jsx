import { useId, useState } from "react";
import ValueBars from "../u7/value-bars.jsx";
import { trim4 as show } from "../../subjects/u8-shared.js";
import "./u8-2-1-intuition.css";


/** 8.2.1 Intuition: pick a word, see removed and alone probabilities with both drops. */
export default function Intuition821({ values }) {
  const name = useId();
  const [at, setAt] = useState(values.topIndex);
  const w = values.words[at];
  const full = values.del.full;
  const quoted = `“${w.word}”`;
  const said = `${w.word}: removing it leaves ${show(w.without)}, comprehensiveness ${show(w.comprehensiveness)}; keeping only it leaves ${show(w.only)}, sufficiency ${show(w.sufficiency)}.`;
  const bar = (label, v) => ({ label, value: v, text: show(v) });

  return (
    <div className="u821" role="group" aria-label="Test a word the explainer names">
      <p className="u821-line">
        The explainer names <strong>{values.top}</strong>. Pick a word to test.
      </p>
      <fieldset className="u821-pick">
        <legend>Word to test</legend>
        {values.review.map((word, i) => (
          <label key={i} className="u821-opt">
            <input type="radio" name={name} checked={i === at} onChange={() => setAt(i)} />
            <span>{word}</span>
          </label>
        ))}
      </fieldset>
      {/* max 1 both pairs: same prob, same bar */}
      <ValueBars
        groups={[{ bars: [bar("Full review", full), bar(`Without ${quoted}`, w.without)] }]}
        max={1}
        bracket={{ from: 0, to: 1, text: show(w.comprehensiveness), word: "comprehensiveness" }}
        label="Probability of negative with the word removed"
        animate
      />
      <ValueBars
        groups={[{ bars: [bar("Full review", full), bar(`Only ${quoted}`, w.only)] }]}
        max={1}
        bracket={{ from: 0, to: 1, text: show(w.sufficiency), word: "sufficiency" }}
        label="Probability of negative with only the word kept"
        animate
      />
      <p className="u821-note">Illustrative: the probabilities are chosen for the demo and do not come from a real model.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}
