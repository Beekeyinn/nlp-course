import { scaleLinear } from "d3-scale";
import { softmax, softmaxGapCurve } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import "./u4-2-2-slope.css";

const MAX_GAP = 16; // the widest raw gap the key-size slider can reach: sqrt(256)
const PEAK = 0.25; // a(1-a) is largest at a = 1/2
const W = 200;
const H = 70;
const PAD = 8;

const x = scaleLinear().domain([0, MAX_GAP]).range([PAD, W - PAD]);
const y = scaleLinear().domain([0, PEAK]).range([H - PAD, PAD]);
const CURVE = softmaxGapCurve(MAX_GAP).grad.map(([g, s]) => `${x(g).toFixed(2)},${y(s).toFixed(2)}`).join(" ");

/** Slope a(1-a) of the first weight when the score gap is `gap`. */
export const slopeAt = (gap) => {
  const a = softmax([gap, 0])[0];
  return a * (1 - a);
};

/** Intuition figure part: the slope curve with one marker per row (no scaling, scaled); the numbers are printed. */
export default function Slope422({ rows }) {
  const pts = rows.map((r) => ({ ...r, slope: slopeAt(r.lead) }));
  return (
    <div className="u422s" role="group" aria-label="Slope of the weight">
      <p className="u422s-title">Slope of the first weight, a(1-a), against the score gap</p>
      <svg className="u422s-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <line className="u422s-axis" x1={PAD} x2={W - PAD} y1={H - PAD} y2={H - PAD} />
        <polyline className="u422s-curve" points={CURVE} />
        {pts.map((p, i) =>
          i === 0 ? (
            <circle key={p.id} className="u422s-dot" cx={x(Math.min(p.lead, MAX_GAP))} cy={y(p.slope)} r="5" />
          ) : (
            <rect key={p.id} className="u422s-dot" x={x(Math.min(p.lead, MAX_GAP)) - 4.5} y={y(p.slope) - 4.5} width="9" height="9" transform={`rotate(45 ${x(Math.min(p.lead, MAX_GAP))} ${y(p.slope)})`} />
          ),
        )}
      </svg>
      <ul className="u422s-list">
        {pts.map((p, i) => (
          <li key={p.id} className="u422s-item">
            <span className="u422s-mark" aria-hidden="true">{i === 0 ? "●" : "◆"}</span>
            <span>
              <MathText text={p.name} />: score gap {fmt(p.lead, 2)}, slope <strong className="u422s-n">{fmt(p.slope)}</strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
