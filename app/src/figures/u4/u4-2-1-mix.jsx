import { useRef } from "react";
import { Motion, m, still, useStepTransition } from "../motion.js";
import { useOverflow } from "../useOverflow.js";
import "./u4-2-1-mix.css";

// ponytail: motion strip, one job: weights scale the V rows and the scaled rows add up to the output row, on the Blend step.
// Decoration only: the table is the DOM twin (every number a real td), so bars are aria-hidden, no role=img.
const MIN = 0.02; // floor so a small non-zero share still draws a sliver; printed number stays true, zero stays empty

// Bar scale: 0 before the step, else the share of its full length (never below the floor unless exactly zero).
const grow = (on, x) => (on && x > 0 ? Math.max(x, MIN) : 0);

/** Blend for the asking token: weight x value row, row by row, then the sum. on = Blend reached: bars sit at 0 before, grow once. */
export default function Mix({ values, on }) {
  const t = useStepTransition();
  const scroller = useRef(null);
  const over = useOverflow(scroller, on);
  const { mix, f, m: txt } = values;
  const label = `Weighted values for token ${mix.token}`;

  return (
    // Before the step: visibility hidden, not display none, so the block keeps its height and Back/Next below never move.
    <div className="u421m" data-on={on || undefined}>
      <div ref={scroller} className="u421m-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": `${label} (scrolls sideways)` } : {})}>
        <table className="u421m-table">
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Weight</th>
              <th scope="col">Value row</th>
              <th scope="col">Weight times value row</th>
            </tr>
          </thead>
          <tbody>
            {mix.weight.map((_, j) => (
              <tr key={j}>
                <th scope="row">Token {j + 1}</th>
                <td className="u421m-cell">{f.mix.weight[j]}</td>
                <td className="u421m-cell">{txt.mix.value[j]}</td>
                <td className="u421m-cell">{txt.mix.part[j]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                Sum, the new vector of token {mix.token}
              </th>
              <td className="u421m-cell">{txt.mix.sum}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="u421m-bars" aria-hidden="true">
        <Motion>
          <span className="u421m-head">Weight</span>
          <span className="u421m-head">Weight times value</span>
          {[...mix.part.map((row, j) => ({ name: `Token ${j + 1}`, w: mix.weight[j], row })), { name: "Sum", w: mix.weightSum, row: mix.sum }].map(({ name, w, row }, k) => {
            const last = k === mix.part.length;
            return (
              <div className="u421m-row" key={name} data-sum={last || undefined}>
                <span className="u421m-name">{name}</span>
                <svg className="u421m-svg" viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false">
                  {/* transform only (scaleX), grows from the left edge. */}
                  <m.rect {...still} className="u421m-fill u421m-fill-w" x="0" y="0" width="1" height="1" style={{ originX: 0 }} animate={{ scaleX: grow(on, w) }} transition={t} />
                </svg>
                <span className="u421m-vecs">
                  {row.map((x, d) => (
                    <svg className="u421m-svg u421m-svg-v" viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false" key={d}>
                      <m.rect {...still} className="u421m-fill u421m-fill-v" x="0" y="0" width="1" height="1" style={{ originX: 0 }} animate={{ scaleX: grow(on, x / mix.max) }} transition={t} />
                    </svg>
                  ))}
                </span>
              </div>
            );
          })}
        </Motion>
      </div>
    </div>
  );
}
