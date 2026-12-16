import { useId, useRef, useState } from "react";
import { heatStyle } from "../heat.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import Cache432 from "./u4-3-2-cache.jsx";
import "./u4-3-2-intuition.css";

const sum = (v) => v.reduce((t, x) => t + x, 0);
// "I", "I and like", "I, like and NLP".
const list = (a) => (a.length < 3 ? a.join(" and ") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

/** Intuition figure: pick a token, turn the causal mask on or off, and read its row of weights. */
export default function Intuition432({ values }) {
  const uid = useId();
  const { tokens, triWeights, triWeightsFree } = values;
  const [pick, setPick] = useState(values.askIndex);
  const [masked, setMasked] = useState(true);
  const scroller = useRef(null);
  const over = useOverflow(scroller, tokens.length);

  const W = masked ? triWeights : triWeightsFree;
  const row = W[pick];
  const seen = sum(row.slice(0, pick + 1));
  const future = sum(row.slice(pick + 1));
  const reads = masked ? tokens.slice(0, pick + 1) : tokens;
  const hidden = masked ? tokens.slice(pick + 1) : [];
  const readsText = list(reads);
  const hiddenText = hidden.length ? list(hidden) : "nothing";

  const spoken = `Row of ${tokens[pick]}, mask ${masked ? "on" : "off"}. Reads ${readsText}; hidden: ${hiddenText}. Weights: ${row.map((w, j) => `${tokens[j]} ${fmt(w)}`).join(", ")}. Share on itself and earlier tokens ${fmt(seen)}, on later tokens ${fmt(future)}.`;

  return (
    <div className="u432" role="group" aria-label="Causal mask reader">
      <div className="u432-controls">
        <fieldset className="u432-set">
          <legend className="u432-legend-label">Token to read</legend>
          <div className="u432-opts">
            {tokens.map((t, i) => (
              <label key={t} className="u432-opt">
                <input type="radio" name={`${uid}-tok`} checked={pick === i} onChange={() => setPick(i)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="u432-set">
          <legend className="u432-legend-label">Causal mask</legend>
          <div className="u432-opts">
            <label className="u432-opt">
              <input type="radio" name={`${uid}-mask`} checked={masked} onChange={() => setMasked(true)} />
              <span>On: no peeking ahead</span>
            </label>
            <label className="u432-opt">
              <input type="radio" name={`${uid}-mask`} checked={!masked} onChange={() => setMasked(false)} />
              <span>Off: sees the future</span>
            </label>
          </div>
        </fieldset>
      </div>

      <div
        ref={scroller}
        className="u432-scroll"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "Attention weights (scrolls sideways)" } : {})}
      >
        <table className="u432-map">
          <caption>Attention weights: each row is one token asking, each column one key</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Token</span>
              </th>
              {tokens.map((t) => (
                <th key={t} scope="col">
                  {t}
                </th>
              ))}
              <th scope="col">Sum</th>
            </tr>
          </thead>
          <tbody>
            {W.map((r, i) => (
              <tr key={tokens[i]}>
                <th scope="row" data-on={i === pick || undefined}>
                  {tokens[i]}
                  {i === pick ? <span className="u432-mark">reading</span> : null}
                </th>
                {r.map((w, j) => {
                  const blocked = masked && j > i;
                  return (
                    <td key={tokens[j]} className="u432-cell" style={heatStyle(w)} data-on={i === pick || undefined} data-blocked={blocked || undefined}>
                      {fmt(w)}
                      {blocked ? <span className="u432-mark">blocked</span> : null}
                    </td>
                  );
                })}
                <td className="u432-sum" data-on={i === pick || undefined}>
                  {fmt(sum(r))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="u432-key">
        <span>Pale = 0</span>
        <span className="u432-ramp" aria-hidden="true" />
        <span>deep = 1</span>
      </p>

      <p className="u432-context">
        {tokens[pick]} reads: {readsText}. Hidden: {hiddenText}.
      </p>

      <div className="u432-split">
        <svg className="u432-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect className="u432-past" x="0" y="0" width={seen * 100} height="8" />
          <rect className="u432-future" x={seen * 100} y="0" width={future * 100} height="8" />
          <rect className="u432-track" x="0" y="0" width="100" height="8" />
        </svg>
        <p className="u432-split-text">
          Itself and earlier tokens (solid): {fmt(seen)}. Later tokens (dashed): {fmt(future)}.
        </p>
      </div>

      <p className="u432-hint">Pick a token, then switch the mask on and off. Compare the row and its total each time.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>

      <Cache432 values={values} />
    </div>
  );
}
