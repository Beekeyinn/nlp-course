import { useId, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import Order421 from "./u4-2-1-order.jsx";
import "./u4-2-1-intuition.css";

const bar = scaleLinear().domain([0, 1]).range([0, 100]);
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const vec = (v) => `[${v.map(show).join(", ")}]`;

/** Asking part: pick the token that asks, see its query, each key's score and weight, and the blended new vector. */
function Asking({ values }) {
  const uid = useId();
  const { Q, K, V, scores, weights, output } = values;
  const [asker, setAsker] = useState(Math.min(1, Q.length - 1)); // starts on token 2, the one the text describes
  const w = weights[asker];

  return (
    <div className="u421" role="group" aria-label="Which tokens a token listens to">
      <fieldset className="u421-pick">
        <legend className="u421-legend">Token that asks</legend>
        <div className="u421-opts">
          {Q.map((_, i) => (
            <label key={i} className="u421-opt">
              <input type="radio" name={`${uid}-ask`} value={i} checked={asker === i} onChange={() => setAsker(i)} />
              Token {i + 1}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="u421-line">
        <span className="u421-tag u421-tag-q">Query</span> of token {asker + 1}: <code>{vec(Q[asker])}</code>
      </p>

      <ul className="u421-keys">
        {K.map((k, j) => (
          <li key={j} className="u421-key">
            <p className="u421-line">
              <span className="u421-tag u421-tag-k">Key</span> of token {j + 1}
              {j === asker ? " (itself)" : ""}: <code>{vec(k)}</code>
              <span className="u421-score">score {show(scores[asker][j])}</span>
            </p>
            <div className="u421-weight">
              <span className="u421-wlabel">Weight</span>
              <svg className="u421-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u421-track" x="0" y="0" width="100" height="8" />
                <rect className="u421-fill" x="0" y="0" width={bar(w[j])} height="8" />
              </svg>
              <span className="u421-val">{fmt(w[j])}</span>
            </div>
            <p className="u421-line">
              <span className="u421-tag u421-tag-v">Value</span> of token {j + 1}: <code>{vec(V[j])}</code>
            </p>
          </li>
        ))}
      </ul>

      <p className="u421-out">
        New vector for token {asker + 1}, the weights times the values: <code>{vec(output[asker])}</code>
      </p>

      <p className="u421-hint">
        Pick which token asks. Each weight is softmax of the scores divided by <MathText text="$\sqrt{d_k}$" />.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Token ${asker + 1} asks with the query ${vec(Q[asker])}. ${w.map((x, j) => `Weight ${fmt(x)} on token ${j + 1}`).join(". ")}. Its new vector is ${vec(output[asker])}.`}
      </p>
    </div>
  );
}

/** Intuition figure: who asks whom, then what a swap of two tokens does to the output rows. */
export default function Intuition421({ values }) {
  return (
    <div className="u421-stack">
      <Asking values={values} />
      <Order421 values={values} />
    </div>
  );
}
