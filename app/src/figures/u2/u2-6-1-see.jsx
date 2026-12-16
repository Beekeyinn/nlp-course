import { useRef } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import "./u2-6-1-intuition.css";
import { bar } from "../figureHelpers.js";
import { scrollRegion } from "../scrollRegion.js";


// Rows in the spotlight per step: cat, then cat and dog, then milk joins for the last comparison.
const MARKED = [["cat"], ["cat", "dog"], ["cat", "dog"], ["cat", "dog", "milk"]];
const SHARED_FROM = 2; // step at which the shared columns are marked

/** See-it figure for 2.6.1: the count table, the two rows read side by side, the shared columns, then the cosines. No motion, so `animate` has nothing to switch off. */
export default function See261({ step = 0, values }) {
  const { vocab, M, window: span } = values;
  const at = Math.min(Math.max(step, 0), MARKED.length - 1);
  const marked = MARKED[at];
  const scroller = useRef(null);
  const over = useOverflow(scroller, at); // marks widen header cells per step: re-measure

  const row = (w) => M[vocab.indexOf(w)];
  const cat = row("cat");
  const dog = row("dog");
  const sharedCol = (j) => at >= SHARED_FROM && cat[j] > 0 && dog[j] > 0;
  const pairs = [
    { name: "cat and dog", cos: values.catDog },
    { name: "cat and milk", cos: values.catMilk },
  ];

  return (
    <div className="u261">
      <div
        ref={scroller}
        className="u261-scroll"
        {...scrollRegion(over, "Neighbour counts")}
      >
        <table className="u261-map">
          <caption>Neighbour counts, window {span}: one row per word, one column per neighbour</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Word</span>
              </th>
              {vocab.map((w, j) => (
                <th key={w} scope="col">
                  {w}
                  {sharedCol(j) ? <span className="u261-mark">shared</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vocab.map((w, i) => {
              const on = marked.includes(w);
              return (
                <tr key={w}>
                  <th scope="row" data-on={on || undefined}>
                    {w}
                    {on ? <span className="u261-mark">reading</span> : null}
                  </th>
                  {M[i].map((n, j) => (
                    <td key={vocab[j]} data-shared={(on && sharedCol(j) && n > 0) || undefined}>
                      {n}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {at === MARKED.length - 1 ? (
        <ul className="u261-bars u261-strip" aria-label="Cosines of the marked rows">
          {pairs.map((p) => (
            <li key={p.name} className="u261-bar">
              <span className="u261-name">{p.name}</span>
              <svg className="u261-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u261-track" x="0" y="0" width="100" height="8" />
                <rect className="u261-fill" x="0" y="0" width={bar(p.cos)} height="8" />
              </svg>
              <span className="u261-val">{fmt(p.cos)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
