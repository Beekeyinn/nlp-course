import { useId, useState } from "react";
import "./u1-1-1-intuition.css";

/** Intuition figure for 1.1.1: pick an ambiguity level, read one string two ways. */
export default function Intuition111({ values }) {
  const uid = useId();
  const levels = values.amb;
  const [at, setAt] = useState(0);
  const cur = levels[at];

  return (
    <div className="u111" role="group" aria-label="One string, two readings">
      <fieldset className="u111-levels">
        <legend>Level of ambiguity</legend>
        {levels.map((l, i) => (
          <label key={l.level} className="u111-pick">
            <input type="radio" name={`${uid}-level`} checked={i === at} onChange={() => setAt(i)} />
            <span>{l.level}</span>
          </label>
        ))}
      </fieldset>

      <p className="u111-string">
        <span className="u111-tag">One string</span>
        <span className="u111-text">{cur.text}</span>
      </p>
      <ol className="u111-readings" aria-label={`Two readings of the ${cur.level.toLowerCase()} example`}>
        <li className="u111-reading">
          <span className="u111-tag">Reading 1</span>
          <p>{cur.a}</p>
        </li>
        <li className="u111-reading">
          <span className="u111-tag">Reading 2</span>
          <p>{cur.b}</p>
        </li>
      </ol>

      <p className="u111-hint">Choose a level. Arrow keys move between levels.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${cur.level} ambiguity. The string "${cur.text}" has two readings. Reading 1: ${cur.a}. Reading 2: ${cur.b}.`}
      </p>
    </div>
  );
}
