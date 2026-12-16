import { useId, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import "./u2-2-2-intuition.css";
import { bar } from "../figureHelpers.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);

/** Intuition figure: pick the first word of a pair, see each next word's count divided by the count of that first word. */
export default function Intuition222({ values }) {
  const uid = useId();
  const { vocab } = values.s;
  const [pick, setPick] = useState(values.startIdx);
  const word = vocab[pick];
  const total = values.tableCtx[pick];
  const counts = values.tableCounts[pick];
  const probs = values.tableProbs[pick];
  const defined = total > 0; // ctx 0: no pair starts here, 0 / 0 has no value

  const spoken = defined
    ? `${word} starts ${total} pairs. ${vocab
        .map((w, j) => (counts[j] > 0 ? `${w} ${fmt(probs[j])}` : null))
        .filter(Boolean)
        .join(", ")}. The shares add up to ${fmt(sum(probs))}.`
    : `No pair starts with ${word}, so its shares are undefined.`;

  return (
    <div className="u222" role="group" aria-label="Next-word shares after one word">
      <fieldset className="u222-pick">
        <legend className="u222-legend">First word of the pair</legend>
        <div className="u222-opts">
          {vocab.map((w, i) => (
            <label key={w} className="u222-opt">
              <input type="radio" name={`${uid}-first`} value={i} checked={pick === i} onChange={() => setPick(i)} />
              {w}
            </label>
          ))}
        </div>
      </fieldset>

      {defined ? (
        <>
          <p id={`${uid}-total`} className="u222-total">
            Pairs that start with {word}: <strong>{total}</strong>
          </p>
          <ul className="u222-bars" role="list" aria-labelledby={`${uid}-total`}>
            {vocab.map((w, j) => (
              <li key={w} className="u222-bar" data-zero={counts[j] === 0 || undefined}>
                <span className="u222-next">{w}</span>
                <svg className="u222-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u222-track" x="0" y="0" width="100" height="8" />
                  <rect className="u222-fill" x="0" y="0" width={bar(probs[j])} height="8" />
                </svg>
                <span className="u222-val">
                  {counts[j]} / {total} = {fmt(probs[j])}
                </span>
              </li>
            ))}
          </ul>
          <p className="u222-sum">
            The shares add up to <strong>{fmt(sum(probs))}</strong>.
          </p>
        </>
      ) : (
        <p className="u222-none">
          No pair starts with {word}, so there is no count to divide by.
        </p>
      )}

      <p className="u222-hint">Pick the first word. Each bar is the count of the pair divided by the count of that first word.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
    </div>
  );
}
