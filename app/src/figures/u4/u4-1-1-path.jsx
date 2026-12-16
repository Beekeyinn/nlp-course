import { useId, useState } from "react";
import { scaleLinear } from "d3-scale";
import "./u4-1-1-path.css";

const SIZES = [4, 8, 16, 32];
const MIN_BAR = 3; // a bar of 1 still shows against 31; the printed number stays exact

/** Rows for a sentence of n tokens: a recurrent layer against a self-attention layer. */
export const pathRows = (n) => [
  { id: "steps", name: "Steps that run one after another", rnn: n, attn: 1 },
  { id: "path", name: "Longest path between two tokens", rnn: n - 1, attn: 1 },
];

/** Intuition figure part: pick the sentence length and compare the steps in a row and the path length of the two layers. */
export default function Path411() {
  const uid = useId();
  const [n, setN] = useState(SIZES[0]);
  const top = scaleLinear().domain([0, SIZES[SIZES.length - 1]]).range([0, 100]);
  const width = (x) => Math.max(MIN_BAR, top(x));

  return (
    <div className="u411p" role="group" aria-label="Recurrent layer against self-attention layer">
      <fieldset className="u411p-pick">
        <legend className="u411p-legend">Tokens in the sentence</legend>
        <div className="u411p-opts">
          {SIZES.map((k) => (
            <label key={k} className="u411p-opt">
              <input type="radio" name={`${uid}-n`} value={k} checked={n === k} onChange={() => setN(k)} />
              {k}
            </label>
          ))}
        </div>
      </fieldset>

      <ul className="u411p-rows">
        {pathRows(n).map((r) => (
          <li key={r.id} className="u411p-row">
            <p className="u411p-name">{r.name}</p>
            {[
              ["Recurrent", r.rnn],
              ["Self-attention", r.attn],
            ].map(([who, x]) => (
              <div key={who} className="u411p-bar">
                <span className="u411p-who">{who}</span>
                <svg className="u411p-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u411p-track" x="0" y="0" width="100" height="8" />
                  <rect className="u411p-fill" x="0" y="0" width={width(x)} height="8" />
                </svg>
                <span className="u411p-n">{x}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>

      <p className="u411p-pairs">
        Self-attention scores <strong className="u411p-n">{n * n}</strong> pairs: {n} tokens times {n}.
      </p>
      <p className="u411p-hint">Pick the number of tokens and read the two layers.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${n} tokens. A recurrent layer takes ${n} steps in a row and a longest path of ${n - 1}. Self-attention takes 1 step and a path of 1, and scores ${n * n} pairs.`}
      </p>
    </div>
  );
}
