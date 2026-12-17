import { useRef } from "react";
import { Motion, m, still, useStepTransition } from "../motion.js";
import { useOverflow } from "../useOverflow.js";
import "./u4-2-2-mix.css";

// ponytail: copy of u4-2-1-mix (its test pins that DOM), not a shared WeightedMix. Adds a 2nd foot row: paper sum vs exact sum.
// Bars aria-hidden; table is the DOM twin (every number a real td).
const MIN = 0.02; // floor: small non-zero share still draws a sliver; zero stays empty

// Scale: 0 before step, else share of full length (floor unless exactly 0).
const grow = (on, x) => (on && x > 0 ? Math.max(x, MIN) : 0);

/** Blend for the one query: weight x value row, then sum, twice (paper weights, exact weights). on = Aggregate reached. */
export default function Mix({ values, on }) {
  const t = useStepTransition();
  const scroller = useRef(null);
  const over = useOverflow(scroller, on);
  const { mix, f, m: txt } = values;
  const label = "Weighted values for the query";

  // Bars: exact weights and rows; the paper-sum row shows the paper numbers (same to the eye, honest to the digit).
  const rows = [
    ...mix.exactPart.map((row, j) => ({ name: `Key ${j + 1}`, w: mix.exactWeight[j], row })),
    { name: "Sum, rounded", w: mix.weightSum, row: mix.sum, sum: true },
    { name: "Sum, exact", w: mix.exactWeightSum, row: mix.exactSum, sum: true },
  ];

  return (
    // Before step: visibility hidden, not display none: height kept, Back/Next never move.
    <div className="u422m" data-on={on || undefined}>
      <div ref={scroller} className="u422m-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": `${label} (scrolls sideways)` } : {})}>
        <table className="u422m-table">
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Key</th>
              <th scope="col">Weight, rounded to four places</th>
              <th scope="col">Value row</th>
              <th scope="col">Weight times value row</th>
            </tr>
          </thead>
          <tbody>
            {mix.weight.map((_, j) => (
              <tr key={j}>
                <th scope="row">Key {j + 1}</th>
                <td className="u422m-cell">{f.mix.weight[j]}</td>
                <td className="u422m-cell">{txt.mix.value[j]}</td>
                <td className="u422m-cell">{txt.mix.part[j]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                Sum with the weights rounded to four places, as on paper
              </th>
              <td className="u422m-cell">{txt.mix.sum}</td>
            </tr>
            <tr>
              <th scope="row" colSpan={3}>
                Sum with the exact weights
              </th>
              <td className="u422m-cell">{txt.mix.exactSum}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="u422m-bars" aria-hidden="true">
        <Motion>
          <span className="u422m-head">Weight</span>
          <span className="u422m-head">Weight times value</span>
          {rows.map(({ name, w, row, sum }) => (
            <div className="u422m-row" key={name} data-sum={sum || undefined}>
              <span className="u422m-name">{name}</span>
              <svg className="u422m-svg" viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false">
                {/* transform only (scaleX), grows from left edge. */}
                <m.rect {...still} className="u422m-fill u422m-fill-w" x="0" y="0" width="1" height="1" style={{ originX: 0 }} animate={{ scaleX: grow(on, w) }} transition={t} />
              </svg>
              <span className="u422m-vecs">
                {row.map((x, d) => (
                  <svg className="u422m-svg u422m-svg-v" viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false" key={d}>
                    <m.rect {...still} className="u422m-fill u422m-fill-v" x="0" y="0" width="1" height="1" style={{ originX: 0 }} animate={{ scaleX: grow(on, x / mix.max) }} transition={t} />
                  </svg>
                ))}
              </span>
            </div>
          ))}
        </Motion>
      </div>
    </div>
  );
}
