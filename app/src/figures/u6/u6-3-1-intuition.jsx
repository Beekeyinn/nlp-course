import { useRef, useState } from "react";
import { claimSupport } from "../../../../js/core/grounding.js";
import { fmt } from "../../../../js/ui/format.js";
import { clampTo } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u6-3-1-intuition.css";

const STEP = 0.05;
const snap = (n) => clampTo(Math.round(n * 20) / 20, 0, 1); // 20 grid steps; dividing by 20 keeps 0.75 exact

// Live summary for the screen-reader region.
const speak = (t, c, rows) =>
  `Threshold ${fmt(t, 2)}. ${c.supported} of ${c.total} sentences supported, rate ${fmt(c.rate)}. ` +
  rows.map((r, i) => `Sentence ${i + 1}: support ${fmt(r.support)}, ${r.support >= t ? "supported" : "not supported"}.`).join(" ");

/** Intuition figure for 6.3.1: slide the threshold and watch which answer sentences stay supported. Support scores are fixed; only the verdicts move. */
export default function Intuition631({ values }) {
  // No fallback data: a missing value throws to FigureBoundary.
  const { ground, threshold, s } = values;
  if (!Array.isArray(ground) || ground.length < 1 || !Number.isFinite(threshold)) throw new Error("6.3.1 intuition: values.ground and values.threshold are required");
  const start = snap(threshold);
  const [t, setT] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const scroller = useRef(null);
  const over = useOverflow(scroller, ground.length);

  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const apply = (v) => {
    now.current = v;
    setT(v);
    if (!pa.hold()) setHeard(v);
  };

  const verdicts = (x) => ground.map((r) => r.support >= x);
  const c = claimSupport(verdicts(t));
  return (
    <div className="u631" ref={pa.ref} role="group" aria-label="Threshold against sentence support">
      <NumberSlider label="Threshold" name="Threshold" value={t} onChange={apply} min={0} max={1} step={STEP} onStep big={0.25} snap={snap} format={(v) => fmt(v, 2)} />

      <div ref={scroller} className="u631-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": "Sentences and their support (scrolls sideways)" } : {})}>
        <table className="u631-table">
          <caption>Each answer sentence, its support score, and whether it reaches the threshold</caption>
          <thead>
            <tr>
              <th scope="col">Sentence</th>
              <th scope="col">Support</th>
              <th scope="col">Verdict</th>
            </tr>
          </thead>
          <tbody>
            {ground.map((r, i) => {
              const ok = r.support >= t;
              return (
                <tr key={i} className={ok ? "u631-yes" : "u631-no"}>
                  <th scope="row">
                    S{i + 1}: {s.sent[i]}
                  </th>
                  <td>{fmt(r.support)}</td>
                  <td>{ok ? "supported" : "not supported"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <dl className="u631-read">
        <dt>Sentences supported</dt>
        <dd>
          {c.supported} of {c.total}
        </dd>
        <dt>Rate</dt>
        <dd>{fmt(c.rate)}</dd>
      </dl>

      <p className="u631-hint">Drag the slider, type a threshold, or use the arrow keys. Shift with an arrow moves by a quarter. The support scores never change.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, claimSupport(verdicts(heard)), ground)}
      </p>
    </div>
  );
}
