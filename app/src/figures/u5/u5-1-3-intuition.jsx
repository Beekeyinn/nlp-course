import { useId, useRef, useState } from "react";
import { scaleLog } from "d3-scale";
import { headParams } from "../../../../js/core/foundation.js";
import { clampInt, groupCount, showNum } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u5-1-3-intuition.css";

const CLASSES = { min: 2, max: 20, big: 4 }; // Shift + arrow steps
const ROUTES = [
  { id: "head", name: "Feature extraction" },
  { id: "lora", name: "LoRA adapters" },
  { id: "full", name: "Full fine-tuning" },
];
// One log axis for all three bars; the whole checkpoint is below 1e9.
const bars = scaleLog().domain([1, 1e9]).range([0, 100]).clamp(true);
// Legal class counts: the box and slider share this grid.
const LEGAL = Array.from({ length: CLASSES.max - CLASSES.min + 1 }, (_, i) => CLASSES.min + i);

// Trained count per route for one class count. LoRA and full counts leave the head out (same convention as the bind).
// share = each route's trained count as a percent of the counted total, printed beside its log-scale bar.
function model({ route, classes }, v) {
  const head = headParams(v.dModel, classes);
  const trained = { head, lora: v.lora.total, full: v.total };
  const share = Object.fromEntries(Object.entries(trained).map(([id, n]) => [id, (100 * n) / v.total]));
  return { head, trained, share, now: trained[route], pct: share[route], frozen: route === "full" ? v.full.frozen : v.total };
}

const nameOf = (route) => ROUTES.find((r) => r.id === route).name;

function speak(at, v) {
  const m = model(at, v);
  const tail = at.route === "head" ? "." : ", which this count leaves out.";
  return `${nameOf(at.route)}, ${at.classes} classes. Trains ${groupCount(m.now)} of the ${groupCount(v.total)} counted parameters, ${showNum(m.pct)} percent. Counted parameters present but not trained: ${groupCount(m.frozen)}. The new head for ${at.classes} classes holds ${groupCount(m.head)}${tail}`;
}

/** Intuition figure for 5.1.3: pick a route and a number of classes; the trained count and its share follow. */
export default function Intuition513({ values }) {
  const uid = useId();
  const start = { route: "head", classes: clampInt(values.classes, CLASSES.min, CLASSES.max) };
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start); // what the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes the class count every frame; the live region speaks once the pointer is released.
  const commit = (next) => {
    now.current = next;
    setAt(next);
    if (!pa.hold()) setHeard(next);
  };

  const m = model(at, values);

  return (
    <div className="u513" ref={pa.ref} role="group" aria-label="Parameters trained by three transfer routes">
      <div className="u513-controls">
        <fieldset className="u513-set">
          <legend className="u513-legend">Route</legend>
          <div className="u513-opts">
            {ROUTES.map((rt) => (
              <label key={rt.id} className="u513-opt">
                <input type="radio" name={`${uid}-route`} checked={at.route === rt.id} onChange={() => commit({ ...at, route: rt.id })} />
                <span>{rt.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <NumberSlider
          label="Classes in the new task"
          name="Number of classes"
          value={at.classes}
          onChange={(v) => commit({ ...at, classes: v })}
          min={CLASSES.min}
          max={CLASSES.max}
          big={CLASSES.big}
          whole
          snap={(n) => clampInt(n, CLASSES.min, CLASSES.max)}
          partial={(t) => LEGAL.some((c) => String(c).startsWith(t.trim()))}
        />
      </div>

      <ul className="u513-bars" aria-label="Parameters trained, one bar per route">
        {ROUTES.map((rt) => (
          <li key={rt.id} className="u513-bar" data-selected={rt.id === at.route || undefined}>
            <span className="u513-key">
              {rt.name}
              {rt.id === at.route ? <span className="sr-only"> (selected route)</span> : null}
            </span>
            <svg className="u513-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u513-track" x="0" y="0" width="100" height="8" />
              <rect className="u513-fill" x="0" y="0" width={bars(m.trained[rt.id])} height="8" />
            </svg>
            <span className="u513-val">
              {groupCount(m.trained[rt.id])}
              <span className="u513-share">
                {showNum(m.share[rt.id])}%<span className="sr-only"> of the checkpoint</span>
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="u513-scale">Bar lengths are on one log scale, not in proportion. The percentage under each count is its share of the checkpoint.</p>

      <dl className="u513-read">
        <div className="u513-row">
          <dt>Parameters trained</dt>
          <dd>{groupCount(m.now)}</dd>
        </div>
        <div className="u513-row">
          <dt>Share of the checkpoint</dt>
          <dd>{showNum(m.pct)}%</dd>
        </div>
        <div className="u513-row">
          <dt>Counted parameters, present but not trained</dt>
          <dd>{groupCount(m.frozen)}</dd>
        </div>
        <div className="u513-row">
          <dt>New head for {at.classes} classes</dt>
          <dd>{groupCount(m.head)}</dd>
        </div>
      </dl>
      {at.route === "head" ? null : <p className="u513-note">This route's count leaves out the new head, which a real run trains as well.</p>}

      <p className="u513-hint">Pick a route with the buttons. Drag the slider or type a number of classes. Shift with an arrow key moves by {CLASSES.big}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, values)}
      </p>
    </div>
  );
}
