import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Compare333 from "./u3-3-3-compare.jsx";
import "./u3-3-3-intuition.css";

const MIN = 0;
const MAX = 1;
const STEP = 0.01;
const BIG_STEP = 0.1; // Shift + arrow

// Hundredths only: slider and box share one grid.
const snap = (n) => Math.min(MAX, Math.max(MIN, Math.round(n * 100) / 100));
// Hidden values in -1..1; bars grow from zero.
const at = scaleLinear().domain([-1, 1]).range([0, 100]).clamp(true);
const barOf = (v) => ({ x: Math.min(at(0), at(v)), w: Math.abs(at(v) - at(0)) });

// Same blend as gruStep h.
const blend = (z, old, cand) => (1 - z) * old + z * cand;

/** Intuition figure: drag the update gate and watch the new state move between the old state and the candidate. */
export function Dial333({ values }) {
  const { hPrev, cand } = values;
  const start = snap(values.zStart);
  const [z, setZ] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: live region waits for release.
  const apply = (n) => {
    now.current = n;
    setZ(n);
    if (!pa.hold()) setHeard(n);
  };
  const keep = 1 - z;
  const h = blend(z, hPrev, cand);
  const said = blend(heard, hPrev, cand);

  const rows = [
    { id: "old", name: "Old state $h_{t-1}$", v: hPrev, cls: "u333-fill-ctx" },
    { id: "cand", name: "Candidate $\\tilde h_t$", v: cand, cls: "u333-fill-ctx" },
    { id: "new", name: "New state $h_t$", v: h, cls: "u333-fill-new" },
  ];
  const gates = [
    { id: "keep", text: "Kept from the old state, $1 - z_t$", v: keep },
    { id: "write", text: "Let in from the candidate, $z_t$", v: z },
  ];

  return (
    <div className="u333" ref={pa.ref} role="group" aria-label="The update gate blends the old state and the candidate">
      <div className="u333-controls">
        <NumberSlider
          label={
            <>
              Update gate <MathText text="$z_t$" />
            </>
          }
          name="Update gate"
          rangeName="Update gate"
          value={z}
          onChange={apply}
          min={MIN}
          max={MAX}
          step={STEP}
          onStep
          snap={snap}
          big={BIG_STEP}
        />
      </div>

      <ul className="u333-rows" role="list" aria-label="Hidden values on one scale from minus one to one">
        {rows.map((r) => {
          const b = barOf(r.v);
          return (
            <li key={r.id} className="u333-row">
              <span className="u333-name">
                <MathText text={r.name} />
              </span>
              <svg className="u333-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u333-track" x="0" y="0" width="100" height="8" />
                <rect className={r.cls} x={b.x} y="0" width={b.w} height="8" />
                <line className="u333-zero" x1={at(0)} x2={at(0)} y1="0" y2="8" />
              </svg>
              <span className="u333-val">{fmt(r.v)}</span>
            </li>
          );
        })}
      </ul>

      <ul className="u333-gates" role="list" aria-label="How the gate splits the blend">
        {gates.map((g) => (
          <li key={g.id} className="u333-gate">
            {/* Colour repeats the printed number. */}
            <span className="u333-chip" style={{ "--p": `${g.v * 100}%` }} aria-hidden="true" />
            <span>
              <MathText text={g.text} /> = <strong className="u333-val">{fmt(g.v, 2)}</strong>
            </span>
          </li>
        ))}
      </ul>

      <p className="u333-sum">
        New state = <code>{fmt(keep, 2)}</code> × <code>{fmt(hPrev)}</code> + <code>{fmt(z, 2)}</code> × <code>{fmt(cand)}</code> = <strong>{fmt(h)}</strong>
      </p>

      <p className="u333-hint">Drag the slider or type a gate value. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Update gate ${fmt(heard, 2)}. Old state ${fmt(hPrev)}, candidate ${fmt(cand)}, new state ${fmt(said)}.`}
      </p>
    </div>
  );
}

/** Intuition figures: the update-gate dial, then the comparison table. */
export default function Intuition333({ values }) {
  return (
    <div className="u333-stack">
      <Dial333 values={values} />
      <Compare333 values={values} />
    </div>
  );
}
