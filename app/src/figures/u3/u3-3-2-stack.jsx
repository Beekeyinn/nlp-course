import { useId, useRef, useState } from "react";
import { lstmParams } from "../../../../js/core/lstm.js";
import { stackedLstmParams } from "../../../../js/core/lstm-variants.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-3-2-stack.css";

const SPEC = {
  nx: { min: 1, max: 10, big: 5 },
  nh: { min: 1, max: 8, big: 4 },
  layers: { min: 1, max: 4, big: 1 },
};
const grid = (s) => Array.from({ length: s.max - s.min + 1 }, (_, k) => String(s.min + k));
// Whole numbers only; a half-typed text that starts a legal one is not flagged.
const fieldProps = (s) => ({
  min: s.min,
  max: s.max,
  step: 1,
  big: s.big,
  whole: true,
  snap: (x) => Math.min(s.max, Math.max(s.min, Math.round(x))),
  partial: (t) => grid(s).some((g) => g.startsWith(t.trim())),
});
const whole = (v, s, fallback) => (Number.isInteger(v) && v >= s.min && v <= s.max ? v : fallback);

function summary(at) {
  const r = stackedLstmParams({ ...at, bidirectional: at.bi });
  const layers = r.perLayer.map((n, l) => `layer ${l + 1} ${n} numbers`).join(", ");
  return `Input size ${at.nx}, hidden size ${at.nh}, ${at.layers} ${at.layers === 1 ? "layer" : "layers"}, ${at.bi ? "bidirectional" : "one direction"}. ${layers}. Total ${r.total}, output size ${r.outSize}.`;
}

/** Layer-count panel: size the stack and read each layer's input size, parameters and the output width. */
export default function Stack332({ values }) {
  const uid = useId();
  const start = {
    nx: whole(values?.stack?.nx, SPEC.nx, 4),
    nh: whole(values?.stack?.nh, SPEC.nh, 3),
    layers: whole(values?.stack?.layers, SPEC.layers, 2),
    bi: false,
  };
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start);
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (key) => (v) => {
    now.current = { ...now.current, [key]: v };
    setAt(now.current);
    if (!pa.hold()) setHeard(now.current);
  };

  const dirs = at.bi ? 2 : 1;
  const total = stackedLstmParams({ ...at, bidirectional: at.bi });
  const layers = Array.from({ length: at.layers }, (_, l) => {
    const nin = l === 0 ? at.nx : at.nh * dirs;
    return { l, nin, each: lstmParams(at.nh, nin, 1), all: total.perLayer[l] };
  });

  return (
    <div className="u332s" ref={pa.ref} role="group" aria-label="Sizing a stacked LSTM">
      <div className="u332s-controls">
        <NumberSlider label="Input size" name="Input size" value={at.nx} onChange={apply("nx")} {...fieldProps(SPEC.nx)} />
        <NumberSlider label="Hidden size" name="Hidden size" value={at.nh} onChange={apply("nh")} {...fieldProps(SPEC.nh)} />
        <NumberSlider label="Layers" name="Layers" value={at.layers} onChange={apply("layers")} {...fieldProps(SPEC.layers)} />
        <label className="u332s-check">
          <input type="checkbox" checked={at.bi} onChange={(e) => apply("bi")(e.target.checked)} />
          Bidirectional
        </label>
      </div>

      <p id={`${uid}-cap`} className="u332s-cap">
        Layers, bottom to top
      </p>
      <ol className="u332s-layers" aria-labelledby={`${uid}-cap`}>
        {layers.map((ly) => (
          <li key={ly.l} className="u332s-layer">
            <span className="u332s-name">Layer {ly.l + 1}</span>
            <span className="u332s-boxes">
              {Array.from({ length: dirs }, (_, d) => (
                <span key={d} className="u332s-box">
                  {at.bi ? (d === 0 ? "Forward: " : "Backward: ") : ""}
                  reads {ly.nin}, makes {at.nh}
                </span>
              ))}
            </span>
            <span className="u332s-val">{ly.all}</span>
          </li>
        ))}
      </ol>
      <dl className="u332s-total">
        <div>
          <dt>Total parameters</dt>
          <dd className="u332s-val">{total.total}</dd>
        </div>
        <div>
          <dt>Output size per position</dt>
          <dd className="u332s-val">{total.outSize}</dd>
        </div>
      </dl>

      <p className="u332s-hint">Drag a slider or type a whole number. Shift with an arrow key moves by {SPEC.nx.big} for the input size, {SPEC.nh.big} for the hidden size and {SPEC.layers.big} for the layers.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {summary(heard)}
      </p>
    </div>
  );
}
