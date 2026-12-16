import { useId, useRef, useState } from "react";
import { clipByNorm, clipByValue } from "../../../../js/core/clipping.js";
import { showNum } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-3-1-clip.css";

// Plane runs -R..R on both axes; 20 px per unit in a 240 px viewBox.
const R = 6;
const SIZE = 240;
const MID = SIZE / 2;
const U = MID / R;
const px = (v) => MID + v * U;
const py = (v) => MID - v * U;
// Every legal text at one decimal, so a half-typed "-" or "2." is not flagged.
const grid = (min, max) => Array.from({ length: Math.round((max - min) * 10) + 1 }, (_, k) => String(Number((min + k / 10).toFixed(1))));
const SPEC = {
  g: { min: -R, max: R, big: 1, grid: grid(-R, R) },
  tau: { min: 0.5, max: R, big: 1, grid: grid(0.5, R) },
};
const snapTo = (s) => (x) => Number(Math.min(s.max, Math.max(s.min, x)).toFixed(1));
const partialOf = (s) => (t) => s.grid.some((g) => g.startsWith(t.trim()));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const vec = (v) => `[${v.map(showNum).join(", ")}]`;
const len = (v) => Math.sqrt(v.reduce((t, x) => t + x * x, 0));

function summary(at) {
  const r = clipByNorm([at.g1, at.g2], at.tau);
  return r.didClip
    ? `Gradient ${vec([at.g1, at.g2])} has length ${showNum(r.norm)}, above the threshold ${showNum(at.tau)}. Scale ${showNum(r.scale)}, clipped gradient ${vec(r.clipped)}.`
    : `Gradient ${vec([at.g1, at.g2])} has length ${showNum(r.norm)}, not above the threshold ${showNum(at.tau)}. It is left as it is.`;
}

/** Clipping panel: pick a gradient and a threshold, watch the arrow pulled back to the circle along its own line. */
export default function Clip331({ values }) {
  const uid = useId();
  const g = values?.clip?.g ?? [3, 4];
  const start = { g1: num(g[0], 3), g2: num(g[1], 4), tau: num(values?.clip?.tau, 1) };
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start);
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (key) => (v) => {
    now.current = { ...now.current, [key]: v };
    setAt(now.current);
    if (!pa.hold()) setHeard(now.current);
  };

  const raw = [at.g1, at.g2];
  const r = clipByNorm(raw, at.tau);
  const byValue = clipByValue(raw, at.tau);
  const rows = [
    { id: "g", name: "Gradient g", value: vec(raw), note: `length ${showNum(r.norm)}` },
    { id: "scale", name: "Scale, τ over length", value: r.didClip ? showNum(r.scale) : "1", note: r.didClip ? "clipped" : "not clipped" },
    { id: "clip", name: "Clipped gradient", value: vec(r.clipped), note: `length ${showNum(len(r.clipped))}` },
    { id: "value", name: "Cutting each entry instead", value: vec(byValue), note: "direction changes" },
  ];

  return (
    <div className="u331c" ref={pa.ref} role="group" aria-label="Clipping a gradient to a threshold">
      <div className="u331c-controls">
        <NumberSlider label="Gradient, first entry" name="First entry" value={at.g1} onChange={apply("g1")} min={SPEC.g.min} max={SPEC.g.max} big={SPEC.g.big} step={0.5} snap={snapTo(SPEC.g)} partial={partialOf(SPEC.g)} rule={`a number from ${SPEC.g.min} to ${SPEC.g.max}`} />
        <NumberSlider label="Gradient, second entry" name="Second entry" value={at.g2} onChange={apply("g2")} min={SPEC.g.min} max={SPEC.g.max} big={SPEC.g.big} step={0.5} snap={snapTo(SPEC.g)} partial={partialOf(SPEC.g)} rule={`a number from ${SPEC.g.min} to ${SPEC.g.max}`} />
        <NumberSlider label="Threshold τ" name="Threshold" value={at.tau} onChange={apply("tau")} min={SPEC.tau.min} max={SPEC.tau.max} big={SPEC.tau.big} step={0.5} snap={snapTo(SPEC.tau)} partial={partialOf(SPEC.tau)} rule={`a number from ${SPEC.tau.min} to ${SPEC.tau.max}`} />
      </div>

      <div className="u331c-plane">
        <svg className="u331c-svg" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" focusable="false">
          <line className="u331c-axis" x1={0} x2={SIZE} y1={MID} y2={MID} />
          <line className="u331c-axis" x1={MID} x2={MID} y1={0} y2={SIZE} />
          <circle className="u331c-circle" cx={MID} cy={MID} r={at.tau * U} />
          <line className="u331c-raw" x1={MID} y1={MID} x2={px(at.g1)} y2={py(at.g2)} />
          <circle className="u331c-raw-dot" cx={px(at.g1)} cy={py(at.g2)} r="5" />
          <line className="u331c-clip" x1={MID} y1={MID} x2={px(r.clipped[0])} y2={py(r.clipped[1])} />
          <circle className="u331c-clip-dot" cx={px(r.clipped[0])} cy={py(r.clipped[1])} r="5" />
          <rect className="u331c-value-dot" x={px(byValue[0]) - 4} y={py(byValue[1]) - 4} width="8" height="8" />
        </svg>
        <ul className="u331c-key" aria-label="Key">
          <li>
            <svg viewBox="0 0 32 12" aria-hidden="true" focusable="false">
              <line className="u331c-raw" x1="2" x2="30" y1="6" y2="6" />
              <circle className="u331c-raw-dot" cx="16" cy="6" r="4" />
            </svg>
            Gradient (dashed, open dot)
          </li>
          <li>
            <svg viewBox="0 0 32 12" aria-hidden="true" focusable="false">
              <line className="u331c-clip" x1="2" x2="30" y1="6" y2="6" />
              <circle className="u331c-clip-dot" cx="16" cy="6" r="4" />
            </svg>
            Clipped gradient (solid, filled dot)
          </li>
          <li>
            <svg viewBox="0 0 32 12" aria-hidden="true" focusable="false">
              <circle className="u331c-circle" cx="16" cy="6" r="5" />
            </svg>
            Circle of radius τ
          </li>
          <li>
            <svg viewBox="0 0 32 12" aria-hidden="true" focusable="false">
              <rect className="u331c-value-dot" x="12" y="2" width="8" height="8" />
            </svg>
            Each entry cut to τ (square)
          </li>
        </ul>
      </div>

      <p id={`${uid}-cap`} className="u331c-cap">
        Readings
      </p>
      <ul className="u331c-read" aria-labelledby={`${uid}-cap`}>
        {rows.map((row) => (
          <li key={row.id} className="u331c-row">
            <span>{row.name}</span>
            <span className="u331c-val">{row.value}</span>
            <span className="u331c-note">{row.note}</span>
          </li>
        ))}
      </ul>

      <p className="u331c-hint">Drag a slider or type a number. Shift with an arrow key moves by {SPEC.g.big}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {summary(heard)}
      </p>
    </div>
  );
}
