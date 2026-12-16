import { useState } from "react";
import { multiHead } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import "./u4-2-3-extra.css";

const show = (n) => (Number.isInteger(n) ? String(n + 0) : fmt(n));
const list = (a) => `[${a.map(show).join(", ")}]`;

/** Extra panel: two heads on a two-token input, joined, then mixed by W_O. Radios pick the query token. */
export default function Mixing423({ values }) {
  const g = values?.woInput;
  const [qi, setQi] = useState(values?.wo?.queryNumber - 1 || 0);
  if (!g) return null;
  const run = multiHead(g.X, g.heads, { Wo: g.Wo });
  const heads = run.heads.map((p) => ({ weights: p.weights[qi], scores: p.scores[qi], out: p.output[qi][0] }));
  const concat = run.concat[qi];
  const out = run.output[qi];
  return (
    <section className="u423x" role="group" aria-label="Two heads joined and mixed by the output matrix">
      <fieldset className="u423x-pick">
        <legend>Query token</legend>
        {g.X.map((_, i) => (
          <label key={i} className="u423x-radio">
            <input type="radio" name="u423x-query" checked={qi === i} onChange={() => setQi(i)} />
            Token {i + 1}
          </label>
        ))}
      </fieldset>

      <ul className="u423x-heads">
        {heads.map((h, i) => (
          <li key={i} className="u423x-head">
            <p className="u423x-name">Head {i + 1}</p>
            <ul className="u423x-weights">
              {h.weights.map((w, j) => (
                <li key={j} className="u423x-w">
                  <span className="u423x-key">Weight on token {j + 1}</span>
                  <svg className="u423x-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <rect className="u423x-track" x="0" y="0" width="100" height="8" />
                    <rect className="u423x-fill" x="0" y="0" width={Math.min(100, Math.max(0, w * 100))} height="8" />
                  </svg>
                  <span className="u423x-val">{fmt(w)}</span>
                </li>
              ))}
            </ul>
            <p className="u423x-out">
              Output <span className="u423x-num">{fmt(h.out)}</span>
            </p>
          </li>
        ))}
      </ul>

      <div className="u423x-mix">
        <p className="u423x-row">
          Joined row <span className="u423x-num">{list(concat)}</span>
        </p>
        <table className="u423x-wo">
          <caption>
            <MathText text="$W_O$" /> ({g.Wo.length} by {g.Wo[0].length})
          </caption>
          <tbody>
            {g.Wo.map((r, i) => (
              <tr key={i}>
                {r.map((x, j) => (
                  <td key={j}>{show(x)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="u423x-row">
          Layer output <span className="u423x-num">{list(out)}</span>
        </p>
      </div>
      <p className="u423x-hint">Pick the query token to see its weights, joined row and output.</p>
      <p className="sr-only" aria-live="polite">
        {`Query token ${qi + 1}. ${heads.map((h, i) => `Head ${i + 1} output ${fmt(h.out)}.`).join(" ")} Layer output ${list(out)}.`}
      </p>
    </section>
  );
}
