import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { angleDeg, cosine, dot, norm } from "../../../../js/core/embeddings.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-5-1-intuition.css";
import { clampTo, showNum } from "../figureHelpers.js";
import { scrollRegion } from "../scrollRegion.js";
import { FigureBoundary } from "../FigureBoundary.jsx";
import Rotate3D from "../three/Rotate3D.jsx";

const ANGLE = { min: 0, max: 180, step: 1, big: 10 };
const STRETCH = { min: 0.5, max: 2, step: 0.1, big: 0.5 };
const W = 400;
const PADX = 30; // room for a tip label beyond the longest B
const PADT = 30;
const PADB = 28; // room under the axis for the A label
const TIP = 5.5; // tip marker radius
const ARC = 30; // angle arc radius, px

const round1 = (n) => Math.round(n * 10) / 10;
const wholeAngle = (t) => t.trim() !== "" && Number.isInteger(Number(t)) && Number(t) >= ANGLE.min && Number(t) <= ANGLE.max;
// Stretch accepts one decimal only, matching the slider step.
const oneDecimal = (t) => t.trim() !== "" && Number.isFinite(Number(t)) && Math.abs(Number(t) * 10 - Math.round(Number(t) * 10)) < 1e-9 && Number(t) >= STRETCH.min && Number(t) <= STRETCH.max;
const clamp = (n, { min, max }) => clampTo(n, min, max);

/**
 * Slider + number box for one value. Draft keeps what is typed; a bad entry shows an alert and leaves the figure on the last good value.
 * Empty box = mid-edit: no alert, last good value kept. onChange(n, speak): speak omitted = parent defers it while a pointer is down.
 */
function Control({ label, spec, value, valid, parse, error, onChange, suffix }) {
  const uid = useId();
  const [draft, setDraft] = useState(null); // text while typing; null = mirror value
  const bad = draft !== null && draft.trim() !== "" && !valid(draft);
  const onKeyDown = (e) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!e.shiftKey || dir === undefined) return;
    e.preventDefault();
    setDraft(null);
    onChange(parse(clamp(value + dir * spec.big, spec)), true);
  };
  return (
    <div className="u251-control">
      <div className="u251-controls">
        <label htmlFor={`${uid}-range`} className="u251-label">
          {label}
        </label>
        <input
          id={`${uid}-range`}
          type="range"
          className="u251-range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={value}
          onChange={(e) => {
            setDraft(null);
            onChange(parse(Number(e.target.value)));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u251-num"
          aria-label={`${label} as a number`}
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={draft ?? String(value)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            if (valid(text)) onChange(parse(Number(text)), true);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDraft(null)}
        />
        <span className="u251-suffix" aria-hidden="true">
          {suffix}
        </span>
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u251-error">
          {error} The figure keeps the last good value.
        </p>
      ) : null}
    </div>
  );
}

const vec3 = (v) => `[${v.join(", ")}]`; // raw entries read as the worked example prints them: 0.4, not 0.4000

// Flat twin of the 3D view: same words, numbers, cosines. Scrolls inside its own named box when narrow.
function Flat3D({ rows }) {
  const box = useRef(null);
  const over = useOverflow(box, rows);
  return (
    <div ref={box} className="u251-3d-scroll" {...scrollRegion(over, "Cat, dog and car")}>
      <table className="u251-3d-table">
        <caption className="sr-only">Cat, dog and car as 3-number vectors</caption>
        <thead>
          <tr>
            <th scope="col">Word</th>
            <th scope="col">Numbers</th>
            <th scope="col">Cosine with cat</th>
            <th scope="col">Angle with cat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.word}>
              <th scope="row">{r.word}</th>
              <td>{r.nums}</td>
              <td>{r.cos}</td>
              <td>{r.deg} degrees</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 3D pilot: cat, dog, car from the origin. Concept colours are reserved, so identity rides on labels + legend, not hue.
function Space3D({ values }) {
  const { cat, dog, car } = values.pets;
  const extent = Math.max(1, Math.ceil(Math.max(...[cat, dog, car].flat().map(Math.abs)))); // axes reach +-extent
  const rows = [
    { word: "cat", nums: vec3(cat), cos: fmt(cosine(cat, cat)), deg: showNum(angleDeg(cat, cat)) }, // the reference: same vector
    { word: "dog", nums: vec3(dog), cos: values.f.cd.cos, deg: values.cd.angle2 },
    { word: "car", nums: vec3(car), cos: values.f.cc.cos, deg: values.cc.angle2 },
  ];
  return (
    <div className="u251-3d">
      <Rotate3D
        hosted
        label="Cat, dog and car in 3-number space"
        caption="Turn the space to see which arrows point the same way."
        describe={`The cosine of cat and dog is ${showNum(values.cd.cos)}, an angle of ${values.cd.angle2} degrees. The cosine of cat and car is ${showNum(values.cc.cos)}, an angle of ${values.cc.angle2} degrees.`}
        axes={{ x: "entry 1", y: "entry 2", z: "entry 3" }}
        extent={extent}
        vectors={[
          { id: "cat", label: "cat", to: cat, value: rows[0].nums, colour: "--accent" },
          { id: "dog", label: "dog", to: dog, value: rows[1].nums, colour: "--ink" },
          { id: "car", label: "car", to: car, value: rows[2].nums, colour: "--ink-muted" },
        ]}
        fallback={<Flat3D rows={rows} />}
      />
    </div>
  );
}

/** Intuition figure for 2.5.1: A stays put, B turns and stretches; the cosine follows the angle only. */
function Plot2D({ values }) {
  const A = values.small.p;
  const q = values.small.q;
  const startAngle = clamp(Math.round(values.pq.angle), ANGLE);
  const baseLen = norm(q); // B's length at stretch 1: the worked example's q
  const [angle, setAngle] = useState(startAngle);
  const [stretch, setStretch] = useState(1);
  const [heard, setHeard] = useState({ angle: startAngle, stretch: 1 }); // what the live region speaks
  const now = useRef({ angle: startAngle, stretch: 1 });

  const pa = usePointerAnnounce(() => setHeard(now.current));
  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const apply = (key, set) => (n, speak = !pa.hold()) => {
    now.current = { ...now.current, [key]: n };
    set(n);
    if (speak) setHeard(now.current);
  };

  const read = (ang, k) => {
    const len = baseLen * k;
    const rad = (ang * Math.PI) / 180;
    const B = [len * Math.cos(rad), len * Math.sin(rad)];
    return { B, dotAB: dot(A, B), na: norm(A), nb: norm(B), cos: cosine(A, B), deg: angleDeg(A, B) };
  };
  const now2 = read(angle, stretch);
  const said = read(heard.angle, heard.stretch);

  // Equal scale on both axes so drawn angles are true; the range fits the longest B (stretch max) and A.
  const reach = Math.max(norm(A), baseLen * STRETCH.max);
  const sx = scaleLinear().domain([-reach, reach]).range([PADX, W - PADX]);
  const half = W / 2 - PADX;
  const sy = scaleLinear().domain([0, reach]).range([PADT + half, PADT]);
  const H = PADT + half + PADB;
  const ox = sx(0);
  const oy = sy(0);
  const tipA = [sx(A[0]), sy(A[1])];
  const tipB = [sx(now2.B[0]), sy(now2.B[1])];
  const rad = (Math.min(angle, 179.9) * Math.PI) / 180; // a half circle is ambiguous for the arc command
  const arcEnd = [ox + ARC * Math.cos(rad), oy - ARC * Math.sin(rad)];
  const mid = [ox + (ARC + 14) * Math.cos(rad / 2), oy - (ARC + 14) * Math.sin(rad / 2)];
  // B's label sits beyond its tip; A's sits under its tip, since B never dips below the axis and the two never collide.
  const dxB = tipB[0] - ox;
  const dyB = tipB[1] - oy;
  const lenB = Math.hypot(dxB, dyB) || 1;
  const labB = [tipB[0] + (dxB / lenB) * 16, tipB[1] + (dyB / lenB) * 16];
  const labA = [tipA[0], tipA[1] + 18];

  const meterX = scaleLinear().domain([-1, 1]).range([16, W - 16]);
  const vec = (v) => `[${v.map((x) => fmt(x)).join(", ")}]`;

  const scroller = useRef(null);
  const over = useOverflow(scroller, angle);

  return (
    <div className="u251" ref={pa.ref} role="group" aria-label="Angle and cosine of two vectors">
      <Control
        label="Angle between A and B"
        spec={ANGLE}
        value={angle}
        valid={wholeAngle}
        parse={Math.round}
        error={`Use a whole number from ${ANGLE.min} to ${ANGLE.max}.`}
        onChange={apply("angle", setAngle)}
        suffix="degrees"
      />
      <Control
        label="Stretch of B"
        spec={STRETCH}
        value={stretch}
        valid={oneDecimal}
        parse={round1}
        error={`Use a number from ${STRETCH.min} to ${STRETCH.max} with one decimal.`}
        onChange={apply("stretch", setStretch)}
        suffix="times"
      />

      <svg className="u251-plot" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <line className="u251-axis" x1={PADX / 2} x2={W - PADX / 2} y1={oy} y2={oy} />
        {/* B first, A on top: at angle 0 the solid A stays visible over the dashed B. */}
        <line className="u251-b" x1={ox} y1={oy} x2={tipB[0]} y2={tipB[1]} />
        <line className="u251-a" x1={ox} y1={oy} x2={tipA[0]} y2={tipA[1]} />
        {angle > 0 ? <path className="u251-arc" d={`M${ox + ARC},${oy} A${ARC},${ARC} 0 0 0 ${arcEnd[0].toFixed(2)},${arcEnd[1].toFixed(2)}`} /> : null}
        {angle > 0 ? (
          <text className="u251-deg" x={mid[0]} y={mid[1]} textAnchor="middle" dominantBaseline="middle">
            {angle}°
          </text>
        ) : null}
        <rect className="u251-tipb" x={tipB[0] - TIP} y={tipB[1] - TIP} width={2 * TIP} height={2 * TIP} />
        <circle className="u251-tipa" cx={tipA[0]} cy={tipA[1]} r={TIP} />
        <text className="u251-tag" x={labA[0]} y={labA[1]} textAnchor="middle" dominantBaseline="middle">
          A
        </text>
        <text className="u251-tag" x={labB[0]} y={labB[1]} textAnchor="middle" dominantBaseline="middle">
          B
        </text>
      </svg>

      <svg className="u251-meter" viewBox={`0 0 ${W} 44`} aria-hidden="true" focusable="false">
        <line className="u251-axis" x1={meterX(-1)} x2={meterX(1)} y1="14" y2="14" />
        {[-1, 0, 1].map((t) => (
          <g key={t}>
            <line className="u251-axis" x1={meterX(t)} x2={meterX(t)} y1="8" y2="20" />
            <text className="u251-tick" x={meterX(t)} y="38" textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        <polygon className="u251-needle" points={`${meterX(now2.cos)},4 ${meterX(now2.cos) + 7},14 ${meterX(now2.cos)},24 ${meterX(now2.cos) - 7},14`} />
      </svg>
      <p className="u251-hint">The meter marks the cosine from -1 on the left to 1 on the right.</p>

      <div ref={scroller} className="u251-scroll" {...scrollRegion(over, "Readings")}>
        <table className="u251-table">
          <caption className="sr-only">Live readings for A and B</caption>
          <thead>
            <tr>
              <th scope="col">Quantity</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Vector A</th>
              <td>{vec(A)}</td>
            </tr>
            <tr>
              <th scope="row">Vector B</th>
              <td>{vec(now2.B)}</td>
            </tr>
            <tr>
              <th scope="row">Dot product</th>
              <td>{fmt(now2.dotAB)}</td>
            </tr>
            <tr>
              <th scope="row">Length of A</th>
              <td>{fmt(now2.na)}</td>
            </tr>
            <tr>
              <th scope="row">Length of B</th>
              <td>{fmt(now2.nb)}</td>
            </tr>
            <tr>
              <th scope="row">Cosine</th>
              <td>{fmt(now2.cos)}</td>
            </tr>
            <tr>
              <th scope="row">Angle</th>
              <td>{fmt(now2.deg)} degrees</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="u251-hint">Drag a slider or type a value. Shift with an arrow key moves by {ANGLE.big} degrees or {STRETCH.big} times.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Angle ${heard.angle} degrees, stretch ${heard.stretch} times. B is ${vec(said.B)}. Dot product ${fmt(said.dotAB)}, cosine ${fmt(said.cos)}.`}
      </p>
    </div>
  );
}

// 2D plot first (its live region stays the first polite one), 3D pilot after it, outside .u251.
// Own boundary: a failed 3D chunk leaves the working plot.
export default function Intuition251({ values }) {
  return (
    <>
      <Plot2D values={values} />
      <FigureBoundary where="above" label="3D view">
        <Space3D values={values} />
      </FigureBoundary>
    </>
  );
}
