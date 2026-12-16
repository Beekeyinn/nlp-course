import { useId, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { softmax } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { SPREAD } from "../../subjects/u4-2-2.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Slope422, { slopeAt } from "./u4-2-2-slope.jsx";
import "./u4-2-2-intuition.css";

const MIN = 1;
const MAX = 256;
const BIG_STEP = 10; // Shift + arrow
const KEYS = ["Key 1", "Key 2"];

const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n)));
const bar = scaleLinear().domain([0, 1]).range([0, 100]);

// q·k has variance d_k, so one raw spread is sqrt(d_k): the lead grows with d_k until scaled.
function rowsFor(dk) {
  const root = Math.sqrt(dk);
  const lead = SPREAD * root;
  return [
    { id: "raw", name: "No scaling", lead, w: softmax([lead, 0]) },
    { id: "scaled", name: "Divided by $\\sqrt{d_k}$", lead: lead / root, w: softmax([lead / root, 0]) },
  ];
}

const sayWeights = (w) => `${fmt(w[0])} and ${fmt(w[1])}`;

/** Intuition figure: drag the key size, watch softmax saturate without scaling and stay put with it. */
export default function Intuition422({ values }) {
  const uid = useId();
  const start = Number.isInteger(values?.bigDk) ? clamp(values.bigDk) : 64;
  const [dk, setDk] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes dk every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setDk(n);
    if (!pa.hold()) setHeard(n);
  };
  const rows = rowsFor(dk);
  const spoken = rowsFor(heard);

  return (
    <div className="u422" ref={pa.ref} role="group" aria-label="Softmax weights against key size">
      <div className="u422-controls">
        <NumberSlider
          label={
            <>
              Key size <MathText text="$d_k$" />
            </>
          }
          name="Key size"
          rangeName="Key size"
          value={dk}
          onChange={apply}
          min={MIN}
          max={MAX}
          whole
          snap={clamp}
          big={BIG_STEP}
        />
      </div>

      <div className="u422-rows">
        {rows.map((r) => (
          <div key={r.id} className="u422-row">
            <p id={`${uid}-${r.id}`} className="u422-name">
              <MathText text={r.name} />
              <span className="u422-gap">score gap {fmt(r.lead, 2)}</span>
            </p>
            <ul className="u422-bars" role="list" aria-labelledby={`${uid}-${r.id}`}>
              {r.w.map((w, i) => (
                <li key={KEYS[i]} className="u422-bar">
                  <span className="u422-key">{KEYS[i]}</span>
                  <svg className="u422-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <rect className="u422-track" x="0" y="0" width="100" height="8" />
                    <rect className="u422-fill" x="0" y="0" width={bar(w)} height="8" />
                  </svg>
                  <span className="u422-val">{fmt(w)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <Slope422 rows={rows} />

      <p className="u422-hint">Drag the slider or type a key size. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Key size ${heard}. With no scaling the weights are ${sayWeights(spoken[0].w)}. After dividing by the square root they are ${sayWeights(spoken[1].w)}. The slope is ${fmt(slopeAt(spoken[0].lead))} without scaling and ${fmt(slopeAt(spoken[1].lead))} with it.`}
      </p>
    </div>
  );
}
