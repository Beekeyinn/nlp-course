import { useId, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import Terms322 from "./u3-2-2-terms.jsx";
import "./u3-2-2-intuition.css";

const MODES = [
  { id: "all", name: "Add every step", key: "allSteps" },
  { id: "last", name: "Last step only", key: "onlyLast" },
];

const sub = (n) => String.fromCharCode(0x2080 + n); // unicode subscript digit

/** Intuition figure: one term per time step; add every step or only the last and compare the update. */
export default function Intuition322({ values }) {
  const uid = useId();
  const { terms, h0, loss, p, eta } = values;
  const [mode, setMode] = useState("all");
  const on = MODES.find((x) => x.id === mode);
  const res = values[on.key];

  // Bars share one scale so a small term looks small.
  const bar = scaleLinear().domain([0, Math.max(...terms.map(Math.abs))]).range([0, 100]);

  return (
    <div className="u322" role="group" aria-label="Weight gradient as a sum over time steps">
      <fieldset className="u322-pick">
        <legend className="u322-legend">Steps added into the gradient</legend>
        <div className="u322-opts">
          {MODES.map((x) => (
            <label key={x.id} className="u322-opt">
              <input type="radio" name={`${uid}-mode`} value={x.id} checked={mode === x.id} onChange={() => setMode(x.id)} />
              {x.name}
            </label>
          ))}
        </div>
      </fieldset>

      <ul className="u322-rows">
        {terms.map((t, i) => {
          const k = i + 1;
          const counted = mode === "all" || k === terms.length;
          return (
            <li key={k} className="u322-row">
              <p className="u322-head">
                <span className="u322-step">Step {k}</span>
                <span className="u322-expr">
                  δ{sub(k)} × h{sub(k - 1)}
                  {k === 1 ? ` (h${sub(0)} = ${h0})` : ""}
                </span>
                <span className="u322-state">{counted ? "added" : "left out"}</span>
              </p>
              <div className="u322-bar">
                <svg className="u322-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u322-track" x="0" y="0" width="100" height="8" />
                  <rect className={counted ? "u322-fill" : "u322-skip"} x="0" y="0" width={bar(Math.abs(t))} height="8" />
                </svg>
                <span className="u322-val">{fmt(t)}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <dl className="u322-out">
        <div className="u322-line">
          <dt>Weight gradient</dt>
          <dd>{fmt(res.gW)}</dd>
        </div>
        <div className="u322-line">
          <dt>Recurrent weight after one update</dt>
          <dd>
            {p.whh} − {eta} × ({fmt(res.gW)}) = {fmt(res.next)}
          </dd>
        </div>
        <div className="u322-line">
          <dt>Loss before and after</dt>
          <dd>
            {fmt(loss)} to {fmt(res.lossAfter)}
          </dd>
        </div>
      </dl>

      <Terms322 values={values} />

      <p className="u322-hint">Switch between adding every step and keeping only the last one. Only the recurrent weight changes in the update.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${on.name}. Weight gradient ${fmt(res.gW)}. The recurrent weight becomes ${fmt(res.next)}. The loss goes from ${fmt(loss)} to ${fmt(res.lossAfter)}.`}
      </p>
    </div>
  );
}
