import { useRef, useState } from "react";
import { softmax } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Align412 from "./u4-1-2-align.jsx";
import Compare412 from "./u4-1-2-compare.jsx";
import "./u4-1-2-intuition.css";

const MIN = -6;
const MAX = 6;
const STEP = 0.5;
const BIG_STEP = 2; // Shift + arrow
const KEYS = ["Key 1", "Key 2"];

const snap = (n) => Math.min(MAX, Math.max(MIN, Math.round(n / STEP) * STEP));
// Key 2 keeps its toy score; key 1 sits `gap` above it.
function lookup(gap, scores, vals) {
  const s = [scores[1] + gap, scores[1]];
  const w = softmax(s);
  return { s, w, out: w[0] * vals[0] + w[1] * vals[1] };
}

/** Soft-lookup part: drag the score gap, watch the shares and the blended output move between the two values. */
function SoftLookup({ values }) {
  const { scores, vals } = values;
  const start = snap(values.gap);
  const [gap, setGap] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes gap every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setGap(n);
    if (!pa.hold()) setHeard(n);
  };
  const m = lookup(gap, scores, vals);
  const said = lookup(heard, scores, vals);

  // Position on the line between the two values: the first value at the left end.
  const span = vals[1] - vals[0] || 1;
  const at = (x) => `${((x - vals[0]) / span) * 100}%`;

  return (
    <div className="u412" ref={pa.ref} role="group" aria-label="Soft lookup against the score gap">
      <div className="u412-controls">
        <NumberSlider label="Score gap (key 1 minus key 2)" name="Score gap" value={gap} onChange={apply} min={MIN} max={MAX} step={STEP} onStep snap={snap} big={BIG_STEP} />
      </div>

      <div className="u412-box">
        <p className="u412-title">Weights on the two keys</p>
        <ul className="u412-bars">
          {m.w.map((w, i) => (
            <li key={KEYS[i]} className="u412-bar">
              <span className="u412-key">
                {KEYS[i]}
                <span className="u412-score">score {fmt(m.s[i], 1)}</span>
              </span>
              <svg className="u412-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u412-track" x="0" y="0" width="100" height="8" />
                <rect className="u412-fill" x="0" y="0" width={w * 100} height="8" />
              </svg>
              <span className="u412-val">{fmt(w)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="u412-box">
        <p className="u412-title">
          Output <strong className="u412-out">{fmt(m.out)}</strong> between the values {vals[0]} and {vals[1]}
        </p>
        <div className="u412-plot" aria-hidden="true">
          <span className="u412-lab u412-lab-up" style={{ left: at(m.out) }}>
            {fmt(m.out)}
          </span>
          <span className="u412-axis" />
          <span className="u412-pt u412-pt-v" style={{ left: at(vals[0]) }} />
          <span className="u412-pt u412-pt-v" style={{ left: at(vals[1]) }} />
          <span className="u412-pt u412-pt-out" style={{ left: at(m.out) }} />
          <span className="u412-lab u412-lab-down" style={{ left: at(vals[0]) }}>
            {vals[0]}
          </span>
          <span className="u412-lab u412-lab-down" style={{ left: at(vals[1]) }}>
            {vals[1]}
          </span>
        </div>
      </div>

      <p className="u412-hint">Drag the slider or type a score gap. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Score gap ${fmt(heard, 1)}. Weights ${fmt(said.w[0])} and ${fmt(said.w[1])}. Output ${fmt(said.out)}, between ${vals[0]} and ${vals[1]}.`}
      </p>
    </div>
  );
}

/** Intuition figure: the soft lookup, then one decoder step over a source sentence, then the scores compared. */
export default function Intuition412({ values }) {
  return (
    <div className="u412-stack">
      <SoftLookup values={values} />
      <Align412 values={values} />
      <Compare412 values={values} />
    </div>
  );
}
