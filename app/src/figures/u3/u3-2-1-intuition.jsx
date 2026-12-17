import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import { rnnRun } from "../../subjects/u3-2-1.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import Compare321 from "./u3-2-1-compare.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-2-1-intuition.css";

const BIG_STEP = 1; // Shift + arrow
const STEP = 0.1;

// Three inputs, then the recurrent weight; order = vals order.
const CONTROLS = [
  { name: "Input 1", tex: "$x_1$", min: -3, max: 3 },
  { name: "Input 2", tex: "$x_2$", min: -3, max: 3 },
  { name: "Input 3", tex: "$x_3$", min: -3, max: 3 },
  { name: "Recurrent weight", tex: "$w_{hh}$", min: -2, max: 2 },
];

// Hidden state lives in (-1, 1): bar grows from the centre line.
const pos = scaleLinear().domain([-1, 1]).range([0, 100]);
const centre = pos(0);

const round2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, c) => round2(Math.min(c.max, Math.max(c.min, n)));

const runFor = (vals, p) => rnnRun({ whh: vals[3], wxh: p.wxh, b: p.b }, vals.slice(0, 3), p.h0);
const say = (vals, p) => {
  const r = runFor(vals, p);
  const w = runFor([0, vals[1], vals[2], vals[3]], p);
  return `Inputs ${vals[0]}, ${vals[1]}, ${vals[2]} and recurrent weight ${vals[3]} give the memories ${fmt(r[0].h)}, ${fmt(r[1].h)} and ${fmt(r[2].h)}. The first input changes the third memory by ${fmt(Math.abs(r[2].h - w[2].h))}.`;
};

/** Intuition figure: edit three inputs and the recurrent weight, watch the memory chain and what the first input still does to step 3. */
export default function Intuition321({ values }) {
  const p = { wxh: values?.wxh ?? 1, b: values?.b ?? 0, h0: values?.h0 ?? 0 };
  const start = (() => {
    const xs = Array.isArray(values?.xs) && values.xs.length === 3 ? values.xs : [1, 0.5, -1];
    return xs.map((x, i) => clamp(x, CONTROLS[i])).concat(clamp(values?.whh ?? 0.5, CONTROLS[3]));
  })();
  const [vals, setVals] = useState(start);
  const [heard, setHeard] = useState(start); // snapshot the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const apply = (i, n) => {
    const next = vals.map((v, k) => (k === i ? n : v));
    now.current = next;
    setVals(next);
    if (!pa.hold()) setHeard(next);
  };
  const run = runFor(vals, p);
  const without = runFor([0, vals[1], vals[2], vals[3]], p); // same run with x1 set to 0
  return (
    <div className="u321" ref={pa.ref} role="group" aria-label="Recurrent chain of three steps">
      <fieldset className="u321-controls">
        <legend>Inputs and recurrent weight</legend>
        {CONTROLS.map((c, i) => (
          <NumberSlider
            key={c.name}
            label={
              <>
                {c.name} <MathText text={c.tex} />
              </>
            }
            name={c.name}
            rangeName={c.name}
            value={vals[i]}
            onChange={(n) => apply(i, n)}
            min={c.min}
            max={c.max}
            step={STEP}
            snap={(n) => clamp(n, c)}
            big={BIG_STEP}
            named
          />
        ))}
      </fieldset>

      <ol className="u321-chain">
        {run.map((s, t) => (
          <li key={t} className="u321-cell">
            <p className="u321-title">Step {t + 1}</p>
            <dl className="u321-vals">
              <div>
                <dt>
                  Input <MathText text={`$x_${t + 1}$`} />
                </dt>
                <dd>{fmt(s.x)}</dd>
              </div>
              <div>
                <dt>
                  Old memory <MathText text={`$h_${t}$`} />
                </dt>
                <dd>{fmt(s.hPrev)}</dd>
              </div>
              <div>
                <dt>
                  Sum before tanh <MathText text={`$z_${t + 1}$`} />
                </dt>
                <dd>{fmt(s.a)}</dd>
              </div>
              <div>
                <dt>
                  New memory <MathText text={`$h_${t + 1}$`} />
                </dt>
                <dd>{fmt(s.h)}</dd>
              </div>
            </dl>
            <svg className="u321-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u321-track" x="0" y="0" width="100" height="8" />
              <rect className="u321-fill" x={Math.min(centre, pos(s.h))} y="0" width={Math.abs(pos(s.h) - centre)} height="8" />
              <line className="u321-mid" x1={centre} x2={centre} y1="0" y2="8" />
            </svg>
          </li>
        ))}
      </ol>

      <p className="u321-memory">
        <MathText text="If $x_1$ were 0, $h_3$ would be" /> {fmt(without[2].h)}. <MathText text="So $x_1$ changes $h_3$ by" /> {fmt(Math.abs(run[2].h - without[2].h))}.
      </p>

      {values?.window ? <Compare321 values={values} /> : null}

      <p className="u321-hint">
        Drag a slider or type a number. Shift with an arrow key moves by {BIG_STEP}. Each bar runs from -1 on the left to 1 on the right, with 0 in the middle. Set the recurrent weight to 0 and the first input stops reaching step 3.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(heard, p)}
      </p>
    </div>
  );
}
