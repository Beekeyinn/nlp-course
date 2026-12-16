import { useRef, useState } from "react";
import { scaleLog } from "d3-scale";
import { matmul } from "../../../../js/core/attention.js";
import { loraParams, matrixRank } from "../../../../js/core/lm.js";
import { clampInt, groupCount, showNum } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u5-1-4-intuition.css";

const R = { min: 1, max: 16, big: 4 }; // Shift + arrow steps
const D = { min: 64, max: 8192, big: 256 };
// Side box, mid-typing: digits, no leading zero, that append 0 to 5 digits can land in range. "40", "409" quiet; "63" quiet (630 legal); "9000", "0" alert.
const partialSide = (t) => {
  const s = t.trim();
  if (!/^[1-9]\d*$/.test(s)) return false;
  return [0, 1, 2, 3, 4, 5].some((k) => {
    const v = Number(s) * 10 ** k;
    return v >= D.min && v <= D.max;
  });
};
// Both bars share one log axis; the biggest frozen matrix is D.max squared, below 1e8.
const bars = scaleLog().domain([1, 1e8]).range([0, 100]).clamp(true);

// Square d by d matrix; LoRA counts from the core. rank = demo update built from the first r factors.
function model({ d, r }, demo) {
  const perMatrix = loraParams(d, d, r);
  const frozen = d * d;
  const rank = matrixRank(matmul(demo.B.map((row) => row.slice(0, r)), demo.A.slice(0, r)));
  return { perMatrix, frozen, pct: (100 * perMatrix) / frozen, rank };
}

const speak = (at, m, size) =>
  `Matrix side ${at.d}, rank ${at.r}. LoRA trains ${groupCount(m.perMatrix)} of ${groupCount(m.frozen)} numbers, ${showNum(m.pct)} percent. The ${size} by ${size} demo update has rank ${m.rank}.`;

/** Intuition figure: pick the matrix side d and the rank r; the LoRA count, its share and the demo update's rank follow. */
export default function Intuition514({ values }) {
  const { demo, single } = values; // bind always supplies both
  const size = demo.size;
  const start = { d: clampInt(single.d, D.min, D.max), r: clampInt(single.r, R.min, R.max) };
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

  const m = model(at, demo);
  return (
    <div className="u514" ref={pa.ref} role="group" aria-label="LoRA count for one square matrix">
      <div className="u514-controls">
        <NumberSlider label="Rank r" name="Rank" value={at.r} onChange={apply("r")} min={R.min} max={R.max} big={R.big} whole snap={(n) => clampInt(n, R.min, R.max)} />
        <NumberSlider label="Matrix side d (rows and columns)" name="Matrix side" value={at.d} onChange={apply("d")} min={D.min} max={D.max} big={D.big} whole snap={(n) => clampInt(n, D.min, D.max)} partial={partialSide} />
      </div>

      <ul className="u514-bars">
        {[
          { key: "frozen", name: "Frozen matrix", n: m.frozen },
          { key: "lora", name: "LoRA trains", n: m.perMatrix },
        ].map((b) => (
          <li key={b.key} className="u514-bar">
            <span className="u514-key">{b.name}</span>
            <svg className="u514-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u514-track" x="0" y="0" width="100" height="8" />
              <rect className={`u514-fill-${b.key}`} x="0" y="0" width={bars(b.n)} height="8" />
            </svg>
            <span className="u514-val">
              {groupCount(b.n)}
              <span className="u514-share">
                {showNum((100 * b.n) / m.frozen)}%<span className="sr-only"> of the frozen matrix</span>
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="u514-scale">Bar lengths are on one log scale, not in proportion. The percentage under each count is its share of the frozen matrix.</p>

      <dl className="u514-read">
        <div className="u514-row">
          <dt>Share trained</dt>
          <dd>{showNum(m.pct)}%</dd>
        </div>
        <div className="u514-row">
          <dt>
            Rank of a {size} by {size} demo update
          </dt>
          <dd>{m.rank}</dd>
        </div>
      </dl>

      <p className="u514-hint">Drag a slider or type a number. Shift with an arrow key moves by {R.big} for the rank and {D.big} for the side.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, model(heard, demo), size)}
      </p>
    </div>
  );
}
