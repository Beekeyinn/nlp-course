import { fill } from "../../../js/shared/fill.js";
import { MathText } from "../math/MathText.jsx";

/** Every step visible; no controls. calc: text with inline maths, mono (calc) or body font (walk). */
export function WorkItOut({ workItOut, values }) {
  const walk = workItOut.kind === "walk";
  return (
    <ol className="work-steps" role="list">
      {workItOut.steps.map((s, i) => (
        <li className="work-step" key={i}>
          <span className="work-no" aria-hidden="true">{i + 1}</span>
          <div className="work-body">
            <p className="work-label"><MathText text={fill(s.label, values)} /></p>
            <p className={`work-calc ${walk ? "work-calc-text" : "work-calc-mono"}`}>
              <MathText text={fill(s.calc, values)} />
            </p>
            <p className="work-why"><MathText text={fill(s.why, values)} /></p>
          </div>
        </li>
      ))}
    </ol>
  );
}
