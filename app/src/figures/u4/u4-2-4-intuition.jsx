import { useId, useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { peCurve, peOmega, peWavelength, positionalEncoding } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Compare424 from "./u4-2-4-compare.jsx";
import "./u4-2-4-intuition.css";

const MIN = 0;
const MAX = 63; // last position drawn; peCurve gets MAX + 1 points
const BIG_STEP = 10; // Shift + arrow
const W = 400;
const H = 150;
const PAD = 10;
const R = 5.5; // dot radius
const SPREAD = 12; // gap between neighbouring dot centres: wider than a dot, so none overlap
const PADX = 26; // room for the widest offset (3 * SPREAD / 2) plus a dot at either end
const STYLES = 4; // line styles and marker shapes; more pairs reuse them
const FINE = 8; // curve samples per position: smooth fast waves; marker and dots stay on integer positions
const SHAPES = ["circle", "square", "triangle", "diamond"];

const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n)));

const sx = scaleLinear().domain([MIN, MAX]).range([PADX, W - PADX]);
const sy = scaleLinear().domain([-1, 1]).range([H - PAD, PAD]);
const pathOf = (pts) => pts.map(([p, v], k) => `${k ? "L" : "M"}${sx(p).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");

/** Marker for pair i: shape differs per pair so near-equal values stay tellable apart. Same shape in plot and table swatch. */
function Mark({ i, cx, cy, r, base }) {
  const cls = `${base} u424-f${i % STYLES}`;
  const shape = SHAPES[i % STYLES];
  if (shape === "circle") return <circle className={cls} cx={cx} cy={cy} r={r} />;
  if (shape === "square") return <rect className={cls} x={cx - r} y={cy - r} width={2 * r} height={2 * r} />;
  const pts = shape === "triangle" ? [[cx, cy - r], [cx + r, cy + r], [cx - r, cy + r]] : [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
  return <polygon className={cls} points={pts.map((q) => q.join(",")).join(" ")} />;
}

/** Intuition figure for 4.2.4: move along the positions and watch fast and slow clocks give each position its own reading. */
export default function Intuition424({ values }) {
  const uid = useId();
  const dims = Array.isArray(values?.dims) ? values.dims : [];
  const startD = dims.includes(values?.d) ? values.d : dims[0] ?? 4;
  const startPos = Number.isInteger(values?.pos) ? clamp(values.pos) : 0;
  const [d, setD] = useState(startD);
  const [pos, setPos] = useState(startPos);
  const [heard, setHeard] = useState(startPos); // position the live region speaks
  const now = useRef(startPos);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes pos every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setPos(n);
    if (!pa.hold()) setHeard(n);
  };
  // Integer samples give the dots; the drawn path samples FINE times as often from the same omega.
  const curves = useMemo(
    () =>
      Array.from({ length: d / 2 }, (_, i) => {
        const cv = peCurve(i, d, undefined, MAX + 1);
        const path = pathOf(Array.from({ length: MAX * FINE + 1 }, (_, k) => [k / FINE, Math.sin(cv.omega * (k / FINE))]));
        return { ...cv, path };
      }),
    [d],
  );
  const scroller = useRef(null);
  const over = useOverflow(scroller, d);
  const code = positionalEncoding(pos, d);
  const spoken = positionalEncoding(heard, d);
  const vec = (v) => `[${v.map((x) => fmt(x)).join(", ")}]`;

  return (
    <div className="u424" ref={pa.ref} role="group" aria-label="Position code against position">
      <div className="u424-controls">
        <NumberSlider label="Position" name="Position" value={pos} onChange={apply} min={MIN} max={MAX} whole snap={clamp} big={BIG_STEP} />
      </div>

      {dims.length > 1 ? (
        <fieldset className="u424-dims" aria-label="Model dimension">
          <legend className="u424-label">
            Model dimension <MathText text="$d_{\text{model}}$" />
          </legend>
          <div className="u424-choices">
            {dims.map((n) => (
              <label key={n} className="u424-choice">
                <input type="radio" name={`${uid}-d`} value={n} checked={d === n} onChange={() => setD(n)} />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <svg className="u424-plot" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <line className="u424-axis" x1={PAD} x2={W - PAD} y1={sy(0)} y2={sy(0)} />
        {curves.map((cv, i) => (
          <path key={`${d}-${i}`} className={`u424-line u424-p${i % STYLES}`} d={cv.path} />
        ))}
        <line className="u424-marker" x1={sx(pos)} x2={sx(pos)} y1={PAD} y2={H - PAD} />
        {/* Dots fan out sideways around the true x (offsets centred), so curves that coincide stay tellable apart; a leader links each dot back to the position. */}
        {curves.map((cv, i) => {
          const dx = (i - (curves.length - 1) / 2) * SPREAD;
          const cy = sy(cv.sin[pos][1]);
          return (
            <g key={`${d}-${i}`}>
              <line className={`u424-leader u424-l${i % STYLES}`} x1={sx(pos)} x2={sx(pos) + dx} y1={cy} y2={cy} />
              <Mark i={i} cx={sx(pos) + dx} cy={cy} r={R} base="u424-dot" />
            </g>
          );
        })}
      </svg>
      <p className="u424-hint">
        Curves: the sine of each pair over positions {MIN} to {MAX}, from -1 to 1. The vertical line marks position {pos}.
      </p>

      <div ref={scroller} className="u424-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": "Readings for each pair (scrolls sideways)" } : {})}>
        <table className="u424-table">
          <thead>
            <tr>
              <th scope="col">Pair</th>
              <th scope="col">Repeats every</th>
              <th scope="col">Angle</th>
              <th scope="col">Sine</th>
              <th scope="col">Cosine</th>
            </tr>
          </thead>
          <tbody>
            {curves.map((_, i) => (
              <tr key={`${d}-${i}`}>
                <th scope="row">
                  <svg className="u424-swatch" viewBox="0 0 28 8" aria-hidden="true" focusable="false">
                    <line className={`u424-line u424-p${i % STYLES}`} x1="2" x2="26" y1="4" y2="4" />
                    <Mark i={i} cx={14} cy={4} r={3} base="u424-dot" />
                  </svg>
                  {i}
                </th>
                <td>{fmt(peWavelength(i, d))}</td>
                <td>{fmt(pos * peOmega(i, d))}</td>
                <td>{fmt(code[2 * i])}</td>
                <td>{fmt(code[2 * i + 1])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="u424-code">
        Position code at {pos}: <span className="u424-mono">{vec(code)}</span>
      </p>

      <p className="u424-hint">Drag the slider or type a position. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Position ${heard}, model dimension ${d}. The position code is ${spoken.map((x) => fmt(x)).join(", ")}.`}
      </p>

      <Compare424 values={values} />
    </div>
  );
}
