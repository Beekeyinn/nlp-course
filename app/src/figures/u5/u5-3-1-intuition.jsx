import { useId, useState } from "react";
import { maskedNll } from "../../../../js/core/foundation.js";
import { fmt } from "../../../../js/ui/format.js";
import "./u5-3-1-intuition.css";

const SIDES = [
  ["instruction", "Instruction side"],
  ["response", "Response side"],
];

// Live summary for the screen-reader region. No token ticked: say why there is no mean.
const speak = (count, n, sum, mean) =>
  count === 0 ? "No token is in the loss, so there is no mean." : `${count} of ${n} tokens in the loss. Sum ${fmt(sum)}. Mean ${fmt(mean)}.`;

/** Intuition figure for 5.3.1: tick which toy tokens are in the loss; the sum and mean answer at once. */
export default function Intuition531({ values }) {
  const uid = useId();
  const { rows } = values;
  const usual = rows.map((r) => r.mask === 1);
  const [on, setOn] = useState(usual);

  // mean is NaN at count 0: never printed, the readout branches on count.
  const { sum, count, mean } = maskedNll(
    rows.map((r) => r.p),
    on.map((b) => (b ? 1 : 0)),
  );
  const flip = (k) => setOn((prev) => prev.map((b, i) => (i === k ? !b : b)));

  return (
    <div className="u531" role="group" aria-label="Choose which tokens count in the loss">
      <div className="u531-presets">
        <button type="button" className="u531-btn" onClick={() => setOn(usual)}>
          Response tokens only
        </button>
        <button type="button" className="u531-btn" onClick={() => setOn(rows.map(() => true))}>
          All tokens
        </button>
      </div>

      <fieldset className="u531-set">
        <legend className="u531-legend">Tokens in the loss</legend>
        {SIDES.map(([side, title]) => (
          <div key={side} className="u531-side" role="group" aria-labelledby={`${uid}-${side}`}>
            <p className="u531-side-title" id={`${uid}-${side}`}>
              {title}
            </p>
            <ul className="u531-chips" role="list">
              {rows.map((r, i) =>
                r.side === side ? (
                  <li key={i}>
                    <label className="u531-chip">
                      <input type="checkbox" checked={on[i]} onChange={() => flip(i)} />
                      <span className="u531-word">{r.word}</span>
                      <span className="u531-num">p {fmt(r.p)}</span>
                      <span className="u531-num">loss {fmt(r.loss)}</span>
                    </label>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        ))}
      </fieldset>

      <dl className="u531-read">
        <dt>Tokens in the loss</dt>
        <dd className="u531-num">
          {count} of {rows.length}
        </dd>
        <dt>Sum of their losses</dt>
        <dd className="u531-num">{fmt(sum)}</dd>
        <dt>Mean loss</dt>
        <dd className="u531-num">{count === 0 ? "not defined" : fmt(mean)}</dd>
      </dl>
      {count === 0 ? <p className="u531-note">Tick at least one token: a mean over no tokens is not defined.</p> : null}

      <p className="u531-hint">Tick or untick a token with the keyboard or a tap. The probabilities are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(count, rows.length, sum, mean)}
      </p>
    </div>
  );
}
