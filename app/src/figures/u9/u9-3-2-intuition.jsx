import { useRef, useState } from "react";
import { stepSuccess, successCurve } from "../../../../js/core/safety.js";
import { clampInt, clampTo } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import CurvePlot from "./curve-plot.jsx";
import "./u9-3-2-intuition.css";
import { trim4 as show } from "../../subjects/u9-shared.js";

const HUNDRED = 100; // p stops per 1

/** Intuition for 9.3.2: set the success per step and the steps; the plot shows p^n falling, against a higher rate. */
export default function Intuition932({ values }) {
  const { ranges, start, ref, nMax } = values;
  const first = { p: start.p, n: start.n };
  const [at, setAt] = useState(first);
  const [heard, setHeard] = useState(first); // live region copy: held while a pointer drags
  const now = useRef(first);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (key) => (v) => {
    const next = { ...now.current, [key]: v };
    now.current = next;
    setAt(next);
    if (!pa.hold()) setHeard(next);
  };
  const snapP = (v) => clampTo(Math.round(v * HUNDRED) / HUNDRED, ranges.p.min, ranges.p.max);
  const snapN = (v) => clampInt(v, ranges.steps.min, ranges.steps.max);

  const value = stepSuccess(at.p, at.n);
  const refValue = stepSuccess(ref.p, at.n);
  const said = `Success per step ${show(heard.p)}, ${heard.n} ${heard.n === 1 ? "step" : "steps"}: ${show(stepSuccess(heard.p, heard.n))}.`;

  const curve = (p) => successCurve(p, nMax).map((y, i) => [i + 1, y]);
  const own = { name: `p = ${show(at.p)}`, points: curve(at.p) };
  const same = at.p === ref.p; // reference line hidden when equal
  const series = same ? [own] : [own, { name: `p = ${show(ref.p)}`, points: curve(ref.p) }];
  const marks = [{ series: own.name, x: at.n, y: value, text: `${at.n} ${at.n === 1 ? "step" : "steps"}: ${show(value)}` }];

  return (
    <div className="u932" ref={pa.ref} role="group" aria-label="Chance that every step of an agent run succeeds">
      <NumberSlider
        label="Success per step"
        name="Success per step"
        value={at.p}
        onChange={apply("p")}
        min={ranges.p.min}
        max={ranges.p.max}
        step={ranges.p.step}
        onStep
        snap={snapP}
        big={0.05}
        format={show}
      />
      <NumberSlider
        label="Steps"
        name="Steps"
        value={at.n}
        onChange={apply("n")}
        min={ranges.steps.min}
        max={ranges.steps.max}
        step={ranges.steps.step}
        whole
        onStep
        snap={snapN}
        big={5}
        hint="Drag, type a whole number, or use arrow keys. Shift with an arrow moves further."
      />
      <p className="u932-out">
        {`${show(at.p)} to the power ${at.n} = `}
        <code>{show(value)}</code>
      </p>
      <p className="u932-line">{`At ${show(ref.p)} per step, ${at.n} ${at.n === 1 ? "step" : "steps"} give ${show(refValue)}.`}</p>
      <CurvePlot
        series={series}
        marks={marks}
        x={{ label: "steps", min: 1, max: nMax, format: show }}
        y={{ label: "chance all succeed", min: 0, max: 1, format: show }}
        label={`Chance that every step succeeds, against the number of steps, for the chosen rate${same ? "" : " and a higher rate as a dashed line"}`}
      />
      <p className="u932-hint">The success rates are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}
