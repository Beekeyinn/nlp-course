import { useRef, useState } from "react";
import { clampTo } from "../figureHelpers.js";
import { Matrix } from "../Matrix.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import CurvePlot from "./curve-plot.jsx";
import "./u9-1-3-intuition.css";
import { trim4 as show } from "../../subjects/u9-shared.js";

const BIG = 0.25; // Shift + arrow step

/** Two checkboxes widen the age band and cut the postcode; the table, group sizes and k follow. */
function Groups({ values }) {
  const [age, setAge] = useState(false);
  const [post, setPost] = useState(false);
  const c = values.combos[(age ? 1 : 0) + (post ? 2 : 0)];
  const words = values.t.countWord;
  const Words = words[0].toUpperCase() + words.slice(1);
  const said = `${age ? `Age bands widened to ${values.wideAge}` : "Age bands as given"}, ${post ? `postcodes cut to ${values.wideCode}` : "postcodes as given"}: groups ${c.text}, k = ${c.k}.`;
  const rows = c.rows.map((r) => ({ label: r.id, cells: [r.age, r.post, r.sizeText] }));

  return (
    <div className="u913" role="group" aria-label={`Group the ${words} records by age band and postcode`}>
      <fieldset className="u913-pick">
        <legend className="u913-legend">Widen the columns</legend>
        <div className="u913-opts">
          <label className="u913-opt">
            <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
            {`Widen the age band (${values.ageFrom.join(" and ")} become ${values.wideAge})`}
          </label>
          <label className="u913-opt">
            <input type="checkbox" checked={post} onChange={(e) => setPost(e.target.checked)} />
            {`Cut the postcode (${values.postFrom.join(" and ")} become ${values.wideCode})`}
          </label>
        </div>
      </fieldset>
      <Matrix caption={`${Words} illustrative records and the size of each group`} corner="Record" columns={["Age band", "Postcode", "Group size"]} rows={rows} />
      <p className="u913-out">{`Groups: ${c.text}. k = ${c.k}${c.tied ? "; all groups equal" : ""}.`}</p>
      <p className="u913-hint">{`The ${words} records are illustrative, not real people.`}</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}

/** ε slider: the Laplace density for the chosen ε, solid, against ε = 1, dashed. */
export function Noise({ values }) {
  const { curve } = values;
  const { min, max, step } = curve.slider;
  const snap = (v) => clampTo(Math.round((v - min) / step) * step + min, min, max);
  const start = curve.stops[curve.start].eps;
  const [eps, setEps] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const at = (e) => curve.stops[Math.round((e - min) / step)];

  // Drag: speak on release.
  const apply = (v) => {
    now.current = v;
    setEps(v);
    if (!pa.hold()) setHeard(v);
  };
  const cur = at(eps);
  const ref = curve.stops[curve.ref];
  const spoken = at(heard);
  const same = cur === ref;
  const series = [{ name: `ε = ${show(cur.eps)}`, points: cur.points }];
  if (!same) series.push({ name: `ε = ${show(ref.eps)}`, points: ref.points });
  const marks = [{ series: series[0].name, x: 0, y: cur.peak, text: `peak ${show(cur.peak)}` }];

  return (
    <div className="u913" ref={pa.ref} role="group" aria-label="Noise added to a count query for a chosen privacy budget">
      <NumberSlider
        label="Privacy budget ε"
        name="Privacy budget"
        value={eps}
        onChange={apply}
        min={min}
        max={max}
        step={step}
        onStep
        snap={snap}
        big={BIG}
        format={show}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <p className="u913-out">
        <code>{cur.text}</code>
      </p>
      <CurvePlot
        series={series}
        marks={marks}
        x={{ label: "noise added to the count", min: curve.x.min, max: curve.x.max, format: show }}
        y={{ label: "density", min: 0, max: curve.yMax, format: show }}
        label={same ? "Density of the Laplace noise for the chosen ε, which is ε = 1" : "Density of the Laplace noise for the chosen ε, against ε = 1 as a dashed line"}
      />
      <p className="u913-hint">The count query and the ε values are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`ε = ${show(spoken.eps)}: scale ${show(spoken.scale)}, peak density ${show(spoken.peak)}.`}
      </p>
    </div>
  );
}

/** Intuition figure for 9.1.3: widen the columns and watch k; slide ε and watch the noise. */
export default function Intuition913({ values }) {
  return (
    <div className="u913-stack">
      <Groups values={values} />
      <Noise values={values} />
    </div>
  );
}
