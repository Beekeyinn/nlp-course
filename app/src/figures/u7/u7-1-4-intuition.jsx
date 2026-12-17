import { useState } from "react";
import ValueBars from "./value-bars.jsx";
import "./u7-1-4-intuition.css";

const show = (x) => String(+x.toFixed(4)); // trimmed: 1.75, 1.25, 1

/** Intuition figure for 7.1.4: drop stop words or keep them, and watch the counts, the sentence scores and the kept sentence change. */
export default function Intuition714({ values }) {
  const [drop, setDrop] = useState(true);
  const m = drop ? values.on : values.off;
  // One scale for both modes, so a bar keeps its length when only the words change.
  const max = Math.max(...values.on.scores, ...values.off.scores);
  const bars = m.rows.map((r, i) => ({
    label: `Sentence ${i + 1}`,
    value: r.score,
    text: `${r.sum} / ${r.n} = ${show(r.score)}`,
    mark: i === m.best ? "chosen" : undefined,
  }));
  const repeated = m.repeated.map((x) => `${x.word} ${x.n}`).join(", ");
  const said = `${drop ? "Stop words dropped" : "Stop words kept"}: scores ${m.scores.map(show).join(", ")}; sentence ${m.best + 1} is chosen.`;

  return (
    <div className="u714" role="group" aria-label="Score sentences by word frequency">
      <label className="u714-opt">
        <input type="checkbox" checked={drop} onChange={(e) => setDrop(e.target.checked)} />
        Drop stop words
      </label>
      <ul className="u714-list" role="list" aria-label="Counted words of each sentence">
        {m.rows.map((r, i) => (
          <li key={i} className="u714-item">
            <span className="u714-id">{`Sentence ${i + 1}`}</span>
            <span className="u714-words">{r.counted.map((c) => `${c.word} ×${c.n}`).join(", ")}</span>
          </li>
        ))}
      </ul>
      <p className="u714-line">{repeated ? `Counted more than once: ${repeated}.` : "No word is counted more than once."}</p>
      <ValueBars groups={[{ bars }]} max={max} label="Sentence scores" animate />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}
