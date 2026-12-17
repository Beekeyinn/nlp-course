import { Motion, m, still, useStepTransition } from "../motion.js";
import "./u4-2-5-bars.css";

// ponytail: pilot of motion lib. One strip, one job: bars grow to the weights when softmax step is reached.
// Decoration only: table above is the DOM twin (every number, real th/td), so bars are aria-hidden, no role=img (would read all twice).
const MIN = 0.02; // floor so a near-zero weight still draws a sliver; printed number stays true

/** Weight bars for one row. on = weights exist yet (step >= normalise): bars sit at 0 before, grow once, nothing loops. */
export default function WeightBars({ values, on }) {
  const t = useStepTransition();
  const { tokens, row3Weights: w, f } = values;
  return (
    // Before the step: visibility hidden, not display none, so the strip keeps its height and Back/Next below never move.
    <div className="u425-bars" aria-hidden="true" data-on={on || undefined}>
      <Motion>
        {tokens.map((name, i) => (
          <div className="u425-bar-row" key={name}>
            <span className="u425-bar-name">{name}</span>
            <svg className="u425-bar-svg" viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false">
              {/* transform only (scaleX), grows from left edge. */}
              <m.rect {...still} className="u425-bar-fill" x="0" y="0" width="1" height="1" style={{ originX: 0 }} animate={{ scaleX: on ? Math.max(w[i], MIN) : 0 }} transition={t} />
            </svg>
            <span className="u425-bar-weight">{f.row3Weights[i]}</span>
          </div>
        ))}
      </Motion>
    </div>
  );
}
