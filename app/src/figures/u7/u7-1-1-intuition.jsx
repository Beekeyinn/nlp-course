import { useId, useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "./value-bars.jsx";
import "./u7-1-1-intuition.css";

const BIG = 10; // Shift + arrow step
const W = 160; // svg units
const H = 80;

/** Sigmoid, point, threshold line. Decoration: numbers printed beside. */
function Curve({ curve, z, p, threshold }) {
  const z0 = curve[0].z;
  const z1 = curve.at(-1).z;
  const X = (v) => ((v - z0) / (z1 - z0)) * W;
  const Y = (v) => H - v * H;
  const line = curve.map((c) => `${X(c.z).toFixed(1)},${Y(c.p).toFixed(1)}`).join(" ");
  return (
    <svg className="u711-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <line className="u711-axis" x1={X(0)} x2={X(0)} y1="0" y2={H} />
      <line className="u711-thr" x1="0" x2={W} y1={Y(threshold)} y2={Y(threshold)} />
      <polyline className="u711-curve" points={line} />
      <line className="u711-guide" x1={X(z)} x2={X(z)} y1={Y(p)} y2={H} />
      <circle className="u711-pt" cx={X(z)} cy={Y(p)} r="4" />
    </svg>
  );
}

/** Part 1: word toggles -> z, point, label. */
function Words({ values }) {
  const uid = useId();
  const { names, combos, curve, threshold, f, s } = values;
  const [mask, setMask] = useState(2 ** names.length - 1);
  const c = combos[mask];
  const toggle = (i) => setMask((m) => m ^ (1 << i));
  const said = `Words present: ${s.comboWords[mask]}. z is ${s.comboSums[mask]}. P(positive) is ${f.combos[mask].p}. Label ${c.label}.`;
  return (
    <div className="u711" role="group" aria-label="Choose the words present in a review">
      <fieldset className="u711-pick">
        <legend className="u711-legend">Words in the review</legend>
        <div className="u711-opts">
          {names.map((name, i) => (
            <label key={name} className="u711-opt">
              <input type="checkbox" name={`${uid}-${name}`} checked={c.on[i]} onChange={() => toggle(i)} />
              {name} <span className="u711-w">{s.signed[name]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="u711-line">
        z = <code>{s.comboSums[mask]}</code>
      </p>
      <Curve curve={curve} z={c.z} p={c.p} threshold={threshold} />
      <p className="u711-line">
        P(positive) = <code>{f.combos[mask].p}</code>, threshold <code>{values.n.threshold}</code>
      </p>
      <p className="u711-out">
        Label: {c.label}
        {c.tie ? " (P equals the threshold)" : ""}
      </p>
      <p className="u711-hint">The dashed line is the threshold, the curve is the sigmoid and the dot is this review.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}

/** Part 2: always-positive model; slider -> accuracy, negative recall. */
function Baseline({ values }) {
  const { shares, imb } = values;
  const lo = shares[0].positive;
  const hi = shares.at(-1).positive;
  const start = Math.min(hi, Math.max(lo, imb.positive));
  const [pos, setPos] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: speak on release.
  const apply = (v) => {
    now.current = v;
    setPos(v);
    if (!pa.hold()) setHeard(v);
  };
  const at = (k) => ({ n: values.n.shares[k - lo], f: values.f.shares[k - lo], raw: shares[k - lo] });
  const cur = at(pos);
  const say = at(heard);
  return (
    <div className="u711" ref={pa.ref} role="group" aria-label="A model that always says positive, on reviews with a chosen share of positives">
      <NumberSlider
        label={`Positive reviews out of ${imb.n}`}
        name="Positive reviews"
        value={pos}
        onChange={apply}
        min={lo}
        max={hi}
        whole
        big={BIG}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <ValueBars
        label="Accuracy and negative recall of a model that always says positive"
        max={1}
        groups={[
          {
            bars: [
              { label: "Accuracy", value: cur.raw.accuracy, text: cur.n.accuracy },
              { label: "Negative recall", value: cur.raw.negativeRecall, text: cur.n.negativeRecall },
            ],
          },
        ]}
      />
      <p className="u711-out">
        It finds {cur.n.found} of the {cur.n.negative} negative {cur.raw.negative === 1 ? "review" : "reviews"}.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${say.n.positive} positive and ${say.n.negative} negative ${say.raw.negative === 1 ? "review" : "reviews"}: accuracy ${say.n.accuracy}, negative recall ${say.n.negativeRecall}, ${say.n.found} of ${say.n.negative} negatives found.`}
      </p>
    </div>
  );
}

/** Intuition 7.1.1: words set score and label; share sets accuracy vs recall. */
export default function Intuition711({ values }) {
  return (
    <div className="u711-stack">
      <Words values={values} />
      <Baseline values={values} />
    </div>
  );
}
