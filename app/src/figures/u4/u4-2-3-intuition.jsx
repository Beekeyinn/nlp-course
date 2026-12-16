import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { multiHeadScalar } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Mixing423 from "./u4-2-3-extra.jsx";
import "./u4-2-3-intuition.css";

const MIN = -9;
const MAX = 9;
const BIG_STEP = 3; // Shift + arrow
const FALLBACK_X = 3;

// + 0 turns -0 into 0 so nothing prints "-0".
const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n))) + 0;
const show = (n) => (Number.isInteger(n) ? String(n + 0) : fmt(n));
const list = (a) => `[${a.map(show).join(", ")}]`;

const speak = (x, run) =>
  `x is ${x}. ${run.heads.map((h, i) => `Head ${i + 1}: score ${show(h.score)}, weight ${show(h.weight)}, output ${show(h.output)}.`).join(" ")} Joined output ${list(run.concat)}.`;

/** Intuition figure: x slider; scores move, one-token weights stay 1. */
export default function Intuition423({ values }) {
  const heads = values?.heads ?? [];
  const start = Number.isInteger(values?.x) ? clamp(values.x) : FALLBACK_X;
  const [x, setX] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes x every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setX(n);
    if (!pa.hold()) setHeard(n);
  };
  const run = multiHeadScalar(x, heads);
  // Score bar spans the largest score x can reach, so it moves with x while the weight bar does not.
  const top = Math.max(1, ...heads.map((h) => Math.abs(h.wq * h.wk) * MAX * MAX));
  const scoreBar = scaleLinear().domain([0, top]).range([0, 100]).clamp(true);
  const weightBar = scaleLinear().domain([0, 1]).range([0, 100]).clamp(true);
  return (
    <div className="u423" ref={pa.ref} role="group" aria-label="Two scalar heads and one token">
      <div className="u423-controls">
        <NumberSlider
          label={
            <>
              Token <MathText text="$x$" />
            </>
          }
          name="Token x"
          value={x}
          onChange={apply}
          min={MIN}
          max={MAX}
          whole
          snap={clamp}
          partial={(t) => t.trim() === "-"} // a half-typed negative, not an error
          big={BIG_STEP}
        />
      </div>

      <ul className="u423-heads">
        {run.heads.map((h, i) => (
          <li key={i} className="u423-head">
            <p className="u423-name">
              Head {i + 1}
              <span className="u423-w">
                <MathText text={`$W_Q$ ${heads[i].wq}, $W_K$ ${heads[i].wk}, $W_V$ ${heads[i].wv}`} />
              </span>
            </p>
            <ul className="u423-tiles">
              <li className="u423-tile u423-tile-q">q = {show(h.q)}</li>
              <li className="u423-tile u423-tile-k">k = {show(h.k)}</li>
              <li className="u423-tile u423-tile-v">v = {show(h.v)}</li>
            </ul>
            <ul className="u423-bars">
              <li className="u423-bar">
                <span className="u423-key">Score</span>
                <svg className="u423-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u423-track" x="0" y="0" width="100" height="8" />
                  <rect className="u423-fill-score" x="0" y="0" width={scoreBar(Math.abs(h.score))} height="8" />
                </svg>
                <span className="u423-val">{show(h.score)}</span>
              </li>
              <li className="u423-bar">
                <span className="u423-key">Weight</span>
                <svg className="u423-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u423-track" x="0" y="0" width="100" height="8" />
                  <rect className="u423-fill-weight" x="0" y="0" width={weightBar(h.weight)} height="8" />
                </svg>
                <span className="u423-val">{show(h.weight)}</span>
              </li>
              <li className="u423-bar">
                <span className="u423-key">Output</span>
                <span className="u423-out">{show(h.output)}</span>
              </li>
            </ul>
          </li>
        ))}
      </ul>

      <p className="u423-join">
        Joined output <span className="u423-joined">{list(run.concat)}</span>
      </p>

      <p className="u423-hint">Drag the slider or type a token. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, multiHeadScalar(heard, heads))}
      </p>

      <Mixing423 values={values} />
    </div>
  );
}
