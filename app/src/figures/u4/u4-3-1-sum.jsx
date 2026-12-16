import { add, causalMask } from "../../../../js/core/attention.js";
import { DASH } from "../heat.js";
import "./u4-3-1-sum.css";

const BLOCK = -Infinity;

/** One additive mask as a small table: 0 keeps a pair, minus infinity blocks it (hatched and printed). */
function Grid({ title, mask }) {
  const allowed = mask.flat().filter((x) => x === 0).length;
  return (
    <div className="u431s-grid">
      <table className="u431s-table">
        <caption>
          {title}: {allowed} of {mask.length * mask.length} pairs open
        </caption>
        <thead>
          <tr>
            <th scope="col">Query</th>
            {mask[0].map((_, j) => (
              <th key={j} scope="col">
                Key {j + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {mask.map((r, i) => (
            <tr key={i}>
              <th scope="row">Query {i + 1}</th>
              {r.map((x, j) => (
                <td key={j} className={x === BLOCK ? "u431s-off" : "u431s-open"}>
                  <span className="u431s-chip">{x === BLOCK ? DASH : String(x)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Extra panel: the causal mask plus the padding mask is the combined mask, entry by entry. */
export default function Sum431({ values }) {
  const { n, padFlags } = values ?? {};
  if (!Number.isInteger(n) || !Array.isArray(padFlags) || padFlags.length !== n) return null;
  const causal = causalMask(n);
  const pad = causal.map(() => padFlags.map((f) => (f ? BLOCK : 0)));
  const both = add(causal, pad);
  return (
    <section className="u431s" role="group" aria-label="Causal mask plus padding mask">
      <Grid title="Causal" mask={causal} />
      <span className="u431s-op" aria-hidden="true">+</span>
      <Grid title="Padding" mask={pad} />
      <span className="u431s-op" aria-hidden="true">=</span>
      <Grid title="Combined" mask={both} />
    </section>
  );
}
