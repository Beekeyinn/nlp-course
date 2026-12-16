import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { sigmoid } from "../../../../js/core/lstm.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-1-2-intuition.css";

const LO = -4;
const HI = 4;
const STEP = 0.5;
const BIG_STEP = 2; // Shift + arrow

// Whole steps of 0.5 only: slider and box then always agree. + 0 turns -0 into 0.
const clamp = (n) => Math.min(HI, Math.max(LO, Math.round(n / STEP) * STEP)) + 0;

// Plot frame: z from -4 to 4. Curves sampled 16 per unit so the bend is smooth.
const W = 160;
const H = 100;
const PAD = 8;
const Z_LO = -4;
const Z_HI = 4;
const px = scaleLinear().domain([Z_LO, Z_HI]).range([PAD, W - PAD]).clamp(true);

const PLOTS = [
  { id: "tanh", name: "tanh", note: "output between -1 and 1", fn: Math.tanh, lo: -1.15, hi: 1.15, marks: [-1, 0, 1] },
  { id: "sigmoid", name: "sigmoid", note: "output between 0 and 1", fn: sigmoid, lo: -0.15, hi: 1.15, marks: [0, 1] },
].map((p) => {
  const py = scaleLinear().domain([p.lo, p.hi]).range([H - PAD, PAD]);
  const pts = Array.from({ length: (Z_HI - Z_LO) * 16 + 1 }, (_, i) => {
    const z = Z_LO + i / 16;
    return `${px(z).toFixed(2)},${py(p.fn(z)).toFixed(2)}`;
  });
  return { ...p, py, path: `M${pts.join("L")}` };
});

function Plot({ p, z }) {
  const out = p.fn(z);
  const cx = px(z);
  const cy = p.py(out);
  const zero = p.py(0);
  return (
    <figure className="u312-plot">
      <figcaption className="u312-plot-name">
        {p.name}
        <span className="u312-note">{p.note}</span>
      </figcaption>
      <svg className="u312-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        {p.marks.map((m) => (
          <line key={m} className="u312-mark" x1={PAD} x2={W - PAD} y1={p.py(m)} y2={p.py(m)} />
        ))}
        <line className="u312-axis" x1={px(0)} x2={px(0)} y1={PAD} y2={H - PAD} />
        <path className="u312-curve" d={p.path} />
        <line className="u312-guide" x1={cx} x2={cx} y1={zero} y2={cy} />
        <line className="u312-guide" x1={px(0)} x2={cx} y1={cy} y2={cy} />
        <circle className="u312-dot" cx={cx} cy={cy} r="4" />
      </svg>
      <p className="u312-out">
        {p.name}(z) = <span className="u312-num">{fmt(out)}</span>
      </p>
    </figure>
  );
}

const show = (n) => String(n + 0);

/** Intuition figure: drag the two inputs of one neuron, watch tanh and sigmoid bend the sum into a bounded output. */
export default function Intuition312({ values }) {
  const w = values?.nw;
  const start = values?.nx;
  const [xs, setXs] = useState(start ?? [0, 0]);
  const [heard, setHeard] = useState(start ?? [0, 0]); // inputs the live region speaks
  const now = useRef(xs);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes the inputs every frame; the live region only speaks once the pointer is released.
  const ctl = {
    apply: (i, n) => {
      now.current = now.current.map((v, j) => (j === i ? n : v));
      setXs(now.current);
      if (!pa.hold()) setHeard(now.current);
    },
  };

  if (!w || !start) return null;
  const b = values.nb;
  const zOf = (v) => w.reduce((t, wi, i) => t + wi * v[i], 0) + b;
  const z = zOf(xs);
  const zSaid = zOf(heard);

  return (
    <div className="u312" ref={pa.ref} role="group" aria-label="One neuron: inputs, sum and activation">
      <div className="u312-controls">
        {["Input 1", "Input 2"].map((name, i) => (
          <NumberSlider key={name} label={name} name={name} value={xs[i]} onChange={(n) => ctl.apply(i, n)} min={LO} max={HI} step={STEP} onStep snap={clamp} big={BIG_STEP} />
        ))}
      </div>

      <p className="u312-sum">
        z = {show(w[0])} × {show(xs[0])} + ({show(w[1])}) × {show(xs[1])} + {show(b)} = <span className="u312-num">{fmt(z)}</span>
      </p>

      <div className="u312-plots">
        {PLOTS.map((p) => (
          <Plot key={p.id} p={p} z={z} />
        ))}
      </div>

      <div className="u312-fold">
        <p className="u312-fold-title">Without the bend, two layers fold into one</p>
        <dl className="u312-list">
          <div>
            <dt>Two linear layers, W₂(W₁x)</dt>
            <dd className="u312-num">{fmt(values.twoLayers)}</dd>
          </div>
          <div>
            <dt>One layer, the product W₂W₁ applied to x</dt>
            <dd className="u312-num">{fmt(values.oneLayer)}</dd>
          </div>
          <div>
            <dt>Tanh between the two layers</dt>
            <dd className="u312-num">{fmt(values.withTanh)}</dd>
          </div>
        </dl>
      </div>

      <p className="u312-hint">
        Drag a slider or type a number from {LO} to {HI}. The start values are the worked example. Shift with an arrow key moves by {BIG_STEP}.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Input 1 is ${show(heard[0])}, input 2 is ${show(heard[1])}. The sum z is ${fmt(zSaid)}. Tanh gives ${fmt(Math.tanh(zSaid))} and sigmoid gives ${fmt(sigmoid(zSaid))}.`}
      </p>
    </div>
  );
}
