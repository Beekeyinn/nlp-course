import { useId, useLayoutEffect, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { cumProd } from "../../../../js/core/lstm.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Clip331 from "./u3-3-1-clip.jsx";
import "./u3-3-1-intuition.css";

// One field = range + number box. grid = every legal text, so a half-typed "0." is not flagged as an error.
const grid = (min, max, step, dec) =>
  Array.from({ length: Math.round((max - min) / step) + 1 }, (_, k) => String(Number((min + k * step).toFixed(dec))));
const SPEC = {
  r: { min: 0.1, max: 1.5, step: 0.01, dec: 2, big: 0.1, grid: grid(0.1, 1.5, 0.01, 2) }, // Shift + arrow moves by big
  n: { min: 1, max: 30, step: 1, dec: 0, big: 10, grid: grid(1, 30, 1, 0) },
};
const clampTo = (s, x) => Number(Math.min(s.max, Math.max(s.min, x)).toFixed(s.dec));
// Props for one field. A half-typed "0." is not flagged: partial = a start of a legal text.
const fieldProps = (s) => ({ min: s.min, max: s.max, step: s.step, big: s.big, snap: (x) => clampTo(s, x), partial: (t) => s.grid.some((g) => g.startsWith(t.trim())) });

// Chart: x = steps back, y = log10 of the gradient left. Out-of-range lines run along the edge (clamp); the printed number stays exact.
// viewBox width = measured box width, so 1 unit = 1 px: text keeps its px size at 320 and at 1280.
// PAD.r is a label gutter: line labels sit right of the plot, never over a curve.
const EXP = 6;
const W_MIN = 200;
const W_FALLBACK = 320;
const LABEL_GAP = 9; // clears the 5 px dot radius at the right edge
const PAD = { l: 46, r: 46, t: 22, b: 40 };
const heightFor = (w) => Math.min(320, Math.max(220, Math.round(w * 0.6)));
const scalesFor = (W, H) => ({
  xs: scaleLinear().domain([0, SPEC.n.max]).range([PAD.l, W - PAD.r]),
  ys: scaleLinear().domain([-EXP, EXP]).range([H - PAD.b, PAD.t]).clamp(true),
});
const TICKS_Y = [-6, -4, -2, 0, 2, 4, 6];
const TICKS_X = [0, 10, 20, 30];
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (e) => [...String(e)].map((c) => SUP[c]).join("");
const tenTo = (e) => (e === 0 ? "1" : `10${sup(e)}`);

// 4 dp is fine down to 0.001; below that two significant figures read better as 4.0 × 10⁻⁴.
function show(x) {
  if (x === 0) return "0";
  if (x >= 0.001 && x < 1e6) return fmt(x);
  const [m, e] = x.toExponential(1).split("e");
  return `${m} × 10${sup(Number(e))}`;
}

const curve = ({ xs, ys }, f) =>
  Array.from({ length: SPEC.n.max * 8 + 1 }, (_, k) => {
    const t = k / 8;
    return `${xs(t).toFixed(1)},${ys(t * Math.log10(f)).toFixed(1)}`;
  }).join(" ");

// Chart box width in px. jsdom has no layout: the stub observer reports 160, clamped to W_MIN.
function useBoxWidth(ref) {
  const [w, setW] = useState(W_FALLBACK);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    // Zero width = hidden tab panel: keep the last width.
    const ro = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setW(Math.max(W_MIN, Math.floor(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

// Same repeated multiplication the BPTT product uses; fall = first whole step strictly below the line.
function model({ r, n }, f1, threshold) {
  const exps = { rnn: n * Math.log10(r), gate: n * Math.log10(f1) };
  return {
    rnn: cumProd(Array(n).fill(r)).at(-1),
    gate: cumProd(Array(n).fill(f1)).at(-1),
    exps,
    fall: r >= 1 ? null : cumProd(Array(500).fill(r)).findIndex((p) => p < threshold),
    threshold,
  };
}
const fallText = (r, m) =>
  m.fall === null
    ? `A factor of ${fmt(r, 2)} never drops below ${m.threshold}.`
    : m.fall < 0
      ? `A factor of ${fmt(r, 2)} needs more than 500 steps to drop below ${m.threshold}.`
      : `A factor of ${fmt(r, 2)} first drops below ${m.threshold} after ${m.fall} steps.`;
// A product above 1 means the gradient grows: "keeps X of it" would read as a loss.
const rnnSays = (x) => (x > 1 ? `The plain RNN multiplies the gradient by ${show(x)}.` : `The plain RNN keeps ${show(x)} of the gradient.`);
const offNote = (e) => (Math.abs(e) <= EXP ? null : e > 0 ? "above the chart" : "below the chart");

/** Intuition figure: pick the factor and the steps back, watch a plain RNN fade or blow up while a forget gate near 1 holds on. */
function Decay331({ values }) {
  const uid = useId();
  const f1 = Number.isFinite(values?.f1) ? values.f1 : 0.9;
  const threshold = Number.isFinite(values?.threshold) ? values.threshold : 0.01;
  const start = {
    r: Number.isFinite(values?.r) ? clampTo(SPEC.r, values.r) : 0.6,
    n: Number.isInteger(values?.ns?.[1]) ? clampTo(SPEC.n, values.ns[1]) : 10,
  };
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start); // values the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const apply = (key) => (v) => {
    now.current = { ...now.current, [key]: v };
    setAt(now.current);
    if (!pa.hold()) setHeard(now.current);
  };

  const chartRef = useRef(null);
  const W = useBoxWidth(chartRef);
  const H = heightFor(W);
  const sc = scalesFor(W, H);
  const { xs, ys } = sc;
  const m = model(at, f1, threshold);
  const said = model(heard, f1, threshold);
  const lineY = ys(Math.log10(threshold));
  const rows = [
    { id: "rnn", name: `Plain RNN, factor ${fmt(at.r, 2)}`, value: m.rnn, off: offNote(m.exps.rnn) },
    { id: "gate", name: `Forget gate ${fmt(f1, 2)}`, value: m.gate, off: offNote(m.exps.gate) },
  ];

  return (
    <div className="u331" ref={pa.ref} role="group" aria-label="Gradient left against steps back">
      <div className="u331-controls">
        <NumberSlider label="Factor per step" name="Factor" value={at.r} onChange={apply("r")} {...fieldProps(SPEC.r)} rule={`a number from ${fmt(SPEC.r.min, 2)} to ${fmt(SPEC.r.max, 2)}`} />
        <NumberSlider label="Steps back" name="Steps back" value={at.n} onChange={apply("n")} {...fieldProps(SPEC.n)} />
      </div>

      <div className="u331-chart" ref={chartRef}>
        <svg className="u331-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <text className="u331-axis" x={PAD.l} y={PAD.t - 8}>
            Gradient left (log scale)
          </text>
          {TICKS_Y.map((e) => (
            <g key={e}>
              <line className={e === 0 ? "u331-start" : "u331-grid"} x1={PAD.l} x2={W - PAD.r} y1={ys(e)} y2={ys(e)} />
              <text className="u331-tick" x={PAD.l - 5} y={ys(e) + 4} textAnchor="end">
                {tenTo(e)}
              </text>
            </g>
          ))}
          {TICKS_X.map((t) => (
            <text key={t} className="u331-tick" x={xs(t)} y={H - PAD.b + 13} textAnchor="middle">
              {t}
            </text>
          ))}
          <text className="u331-axis" x={(PAD.l + W - PAD.r) / 2} y={H - 8} textAnchor="middle">
            Steps back
          </text>
          <line className="u331-line" x1={PAD.l} x2={W - PAD.r} y1={lineY} y2={lineY} />
          {/* Gutter labels: threshold block hangs below its line, start block stands above its line: the two never touch. */}
          <text className="u331-tick u331-gutter u331-gutter-line" x={W - PAD.r + LABEL_GAP} y={lineY + 11}>
            <tspan x={W - PAD.r + LABEL_GAP}>{threshold}</tspan>
            <tspan x={W - PAD.r + LABEL_GAP} dy="1.1em">
              line
            </tspan>
          </text>
          <text className="u331-tick u331-gutter u331-gutter-start" x={W - PAD.r + LABEL_GAP} y={ys(0) - 4}>
            <tspan x={W - PAD.r + LABEL_GAP} dy="-1.1em">
              start
            </tspan>
            <tspan x={W - PAD.r + LABEL_GAP} dy="1.1em">
              = 1
            </tspan>
          </text>
          <line className="u331-at" x1={xs(at.n)} x2={xs(at.n)} y1={PAD.t} y2={H - PAD.b} />
          <polyline className="u331-curve u331-curve-gate" points={curve(sc, f1)} />
          <polyline className="u331-curve u331-curve-rnn" points={curve(sc, at.r)} />
          <rect className="u331-dot-gate" x={xs(at.n) - 5} y={ys(m.exps.gate) - 5} width="10" height="10" />
          <circle className="u331-dot-rnn" cx={xs(at.n)} cy={ys(m.exps.rnn)} r="5" />
        </svg>
      </div>

      <p id={`${uid}-cap`} className="u331-fall">
        Gradient left after {at.n} {at.n === 1 ? "step" : "steps"}
      </p>
      <ul className="u331-read" aria-labelledby={`${uid}-cap`}>
        {rows.map((r) => (
          <li key={r.id} className="u331-row">
            <svg className="u331-key" viewBox="0 0 32 16" aria-hidden="true" focusable="false">
              <line className={`u331-key-line u331-key-${r.id}${r.id === "gate" ? " u331-key-dash" : ""}`} x1="2" x2="30" y1="8" y2="8" />
              {r.id === "rnn" ? <circle className="u331-key-rnn" cx="16" cy="8" r="5" /> : <rect className="u331-key-gate" x="11" y="3" width="10" height="10" />}
            </svg>
            <span>{r.name}</span>
            <span className="u331-val">{show(r.value)}</span>
            {r.off ? <span className="u331-off">({r.off}; the number is exact)</span> : null}
          </li>
        ))}
      </ul>
      <p className="u331-fall">{fallText(at.r, m)}</p>

      <p className="u331-hint">Drag a slider or type a number. Shift with an arrow key moves by {SPEC.r.big} for the factor and {SPEC.n.big} for the steps.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Factor ${fmt(heard.r, 2)}, ${heard.n} steps back. ${rnnSays(said.rnn)} The forget gate ${fmt(f1, 2)} keeps ${show(said.gate)}. ${fallText(heard.r, said)}`}
      </p>
    </div>
  );
}

/** Intuition figures: the decay chart, then the clipping panel. */
export default function Intuition331({ values }) {
  return (
    <div className="u331-stack">
      <Decay331 values={values} />
      <Clip331 values={values} />
    </div>
  );
}
