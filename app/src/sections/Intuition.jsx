import { fill } from "../../../js/shared/fill.js";
import { FigureBoundary } from "../figures/FigureBoundary.jsx";
import { MathText } from "../math/MathText.jsx";

/** Text plus optional live figure. intuition.figure (string) is an author note: never rendered. */
export function Intuition({ intuition, values, Figure }) {
  return (
    <div className="intuition-panel">
      <p className="intuition-text">
        <MathText text={fill(intuition.text, values)} />
      </p>
      {Figure ? (
        <div role="figure" aria-label="Intuition figure" className="intuition-figure">
          <FigureBoundary where="above" label="Intuition">
            <Figure values={values} />
          </FigureBoundary>
        </div>
      ) : null}
    </div>
  );
}
