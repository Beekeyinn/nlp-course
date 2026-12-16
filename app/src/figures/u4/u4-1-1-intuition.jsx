import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Path411 from "./u4-1-1-path.jsx";
import "./u4-1-1-intuition.css";

const MIN = 1;
const MAX = 60;
const BIG_STEP = 10; // Shift + arrow
const MIN_BAR = 3; // bars keep this much of the track so 1-3 steps still show; printed numbers stay exact
const EDGE = 3; // bar scale runs 10^-EDGE .. 10^EDGE around the start value 1

const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n)));
// Log scale: a factor at 0.9 and one at 1.1 both stay readable over 60 steps; centre = start signal 1.
const pos = scaleLinear().domain([-EDGE, EDGE]).range([0, 100]).clamp(true);
const centre = pos(0);
const TICKS = Array.from({ length: 2 * EDGE + 1 }, (_, i) => i - EDGE); // -3..3 = 0.001 .. 1000

const rowsFor = (steps, fast, grow) =>
  [fast, grow].map((lam) => {
    const left = lam ** steps;
    return { id: String(lam), lam, left, word: lam < 1 ? "fades" : "grows", x: pos(Math.log10(left)) };
  });

/** Fade part: drag the chain length, watch a factor below 1 fade the signal and one above 1 blow it up. */
function Fade({ values }) {
  const fast = values?.fast ?? 0.9;
  const grow = values?.grow ?? 1.1;
  const start = Number.isInteger(values?.far) ? clamp(values.far) : 50;
  const [steps, setSteps] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes steps every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setSteps(n);
    if (!pa.hold()) setHeard(n);
  };
  const rows = rowsFor(steps, fast, grow);
  const spoken = rowsFor(heard, fast, grow);

  return (
    <div className="u411" ref={pa.ref} role="group" aria-label="Signal left after a number of steps">
      <div className="u411-controls">
        <NumberSlider label="Steps in the chain" name="Steps" value={steps} onChange={apply} min={MIN} max={MAX} whole snap={clamp} big={BIG_STEP} />
      </div>

      <ul className="u411-rows">
        {rows.map((r) => (
          <li key={r.id} className="u411-row">
            <p className="u411-name">
              Factor {fmt(r.lam, 1)}
              <span className="u411-word">{r.word}</span>
            </p>
            <svg className="u411-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u411-track" x="0" y="0" width="100" height="8" />
              <rect className="u411-fill" x={r.left < 1 ? centre - Math.max(MIN_BAR, centre - r.x) : centre} y="0" width={Math.max(MIN_BAR, Math.abs(r.x - centre))} height="8" />
              <line className="u411-mid" x1={centre} x2={centre} y1="0" y2="8" />
            </svg>
            <p className="u411-val">{fmt(r.left)}</p>
          </li>
        ))}
      </ul>
      <p className="u411-scale" aria-hidden="true">
        {TICKS.map((e) => (
          <span key={e} className={e === 0 ? "u411-tick u411-tick-mid" : "u411-tick"} style={{ left: `${pos(e)}%` }}>
            {e === 0 ? "1 = start" : fmt(10 ** e, e < 0 ? -e : 0)}
          </span>
        ))}
      </p>

      <p className="u411-hint">Drag the slider or type a number of steps. Shift with an arrow key moves by {BIG_STEP}. Left of the mark means less than the start, right means more. Each tick is ten times the last.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`After ${heard} ${heard === 1 ? "step" : "steps"}. Factor ${fmt(fast, 1)} leaves ${fmt(spoken[0].left)} of the signal. Factor ${fmt(grow, 1)} gives ${fmt(spoken[1].left)} times the signal.`}
      </p>
    </div>
  );
}

/** Intuition figure: the fading signal, then the recurrent layer against the self-attention layer. */
export default function Intuition411({ values }) {
  return (
    <div className="u411-stack">
      <Fade values={values} />
      <Path411 />
    </div>
  );
}
