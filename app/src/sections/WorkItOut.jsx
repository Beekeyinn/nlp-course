import { fill } from "../../../js/shared/fill.js";
import { useRef } from "react";
import { useOverflow } from "../figures/useOverflow.js";
import { Formula } from "../math/Formula.jsx";
import { MathText } from "../math/MathText.jsx";
import "./check.css";

// Calc strip: brackets and "= value" never split; a group wider than the strip scrolls it, and a scrolling strip takes focus.
function CalcLine({ className, text }) {
  const ref = useRef(null);
  const over = useOverflow(ref, text);
  return (
    <p ref={ref} className={className} {...(over ? { tabIndex: 0, role: "group", "aria-label": "Calculation (scrolls sideways)" } : {})}>
      <MathText text={text} glue />
    </p>
  );
}

// All steps visible, no controls. question: before ol, so listitem counts hold.
// step.ask optional (several-part steps): first in the body, above the label.
// step.formula + inWords optional: rule, "In words:", then calc.
export function WorkItOut({ workItOut, values }) {
  const walk = workItOut.kind === "walk";
  return (
    <>
      {workItOut.question ? (
        <div className="work-question">
          <p className="check-tag">Question</p>
          <p className="work-question-text">
            <MathText text={fill(workItOut.question, values)} />
          </p>
        </div>
      ) : null}
      <ol className="work-steps" role="list">
        {workItOut.steps.map((s, i) => (
          <li className="work-step" key={i}>
            <span className="work-no" aria-hidden="true">{i + 1}</span>
            <div className="work-body">
              {s.ask ? <p className="work-ask"><MathText text={fill(s.ask, values)} /></p> : null}
              <p className="work-label"><MathText text={fill(s.label, values)} /></p>
              {s.formula ? (
                <Formula
                  tex={fill(s.formula, values)}
                  inWords={s.inWords ? fill(s.inWords, values) : ""}
                />
              ) : null}
              <CalcLine className={`work-calc ${walk ? "work-calc-text" : "work-calc-mono"}`} text={fill(s.calc, values)} />
              <p className="work-why"><MathText text={fill(s.why, values)} /></p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
