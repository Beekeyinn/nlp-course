import { useId, useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { layerNorm, mean, variance } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Extra441 from "./u4-4-1-extra.jsx";
import "./u4-4-1-intuition.css";

const MIN = 0;
const MAX = 4;
const BIG_STEP = 2; // Shift + arrow
const START = 1; // strength one = the worked example

// + 0 turns -0 into 0 so nothing prints "-0".
const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n))) + 0;
// Integer data (input, scaled output, sum) prints plain; computed statistics and the normalised row always print 4 dp, so an exact 0 never sits beside 4-dp values.
const show = (n) => (Number.isInteger(n) ? String(n + 0) : fmt(n));
const list = (a) => `[${a.map(show).join(", ")}]`;
const list4 = (a) => `[${a.map((n) => fmt(n)).join(", ")}]`;

// One setting k: sub-layer output times k, added to x, then layer norm (core).
function run(x, sub, k) {
  const scaled = sub.map((s) => s * k);
  const z = x.map((v, i) => v + scaled[i]);
  const out = layerNorm(z);
  return { scaled, z, m: mean(z), v: variance(z), out, om: mean(out), ov: variance(out) };
}

const speak = (x, sub, k) => {
  const r = run(x, sub, k);
  return `Sub-layer strength ${k}. Sum ${list(r.z)}, mean ${fmt(r.m)}, variance ${fmt(r.v)}. After Norm ${list4(r.out)}, mean ${fmt(r.om)}, variance ${fmt(r.ov)}.`;
};

// Bar from the zero line to v on a shared scale. Direction (left or right of the line) carries the sign, not colour.
const bar = (v, lo, hi) => {
  const s = scaleLinear().domain([lo, hi]).range([0, 100]).clamp(true);
  const [a, b] = [s(0), s(v)];
  return { x: Math.min(a, b), w: Math.abs(b - a), zero: a };
};

function Bar({ v, lo, hi, tone }) {
  const b = bar(v, lo, hi);
  return (
    <svg className="u441-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect className="u441-track" x="0" y="0" width="100" height="8" />
      <rect className={`u441-fill u441-fill-${tone}`} x={b.x} y="0" width={b.w} height="8" />
      <line className="u441-zero" x1={b.zero} x2={b.zero} y1="0" y2="8" />
    </svg>
  );
}

/** Intuition figure: strength slider; the sum moves, the normalised result keeps mean zero and variance one. */
export default function Intuition441({ values }) {
  const uid = useId();
  const x = values?.lnX ?? [];
  const sub = values?.lnSub ?? [];
  const [k, setK] = useState(START);
  const [heard, setHeard] = useState(START); // value the live region speaks
  const now = useRef(START);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const scroller = useRef(null);
  const over = useOverflow(scroller, `${x.length}-${k}`);

  // A drag changes k every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setK(n);
    if (!pa.hold()) setHeard(n);
  };
  // Bar scales span every setting the slider can reach, so the bars move when k moves.
  const reach = useMemo(() => {
    const sums = [];
    const outs = [];
    for (let s = MIN; s <= MAX; s += 1) {
      const r = run(x, sub, s);
      sums.push(...r.z);
      outs.push(...r.out.map(Math.abs));
    }
    return { zLo: Math.min(0, ...sums), zHi: Math.max(0, ...sums), oLim: Math.max(0, ...outs) };
  }, [x, sub]);

  if (x.length === 0) return null;

  const r = run(x, sub, k);
  return (
    <div className="u441" ref={pa.ref} role="group" aria-label="Add and Norm on one token">
      <div className="u441-controls">
        <NumberSlider label="Sub-layer strength" name="Sub-layer strength" value={k} onChange={apply} min={MIN} max={MAX} whole snap={clamp} big={BIG_STEP} />
      </div>

      {/* Heading sits outside the scroller so it wraps at the figure width; a table caption would span the wide table. */}
      <p id={`${uid}-cap`} className="u441-caption">
        One token: the sub-layer output is scaled, added to the input, then normalised
      </p>
      <div ref={scroller} className="u441-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": "Add and Norm table (scrolls sideways)" } : {})}>
        <table className="u441-table" aria-labelledby={`${uid}-cap`}>
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Input</th>
              <th scope="col">Sub-layer output × {k}</th>
              <th scope="col">Sum</th>
              <th scope="col">After Norm</th>
            </tr>
          </thead>
          <tbody>
            {x.map((v, i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                <td className="u441-n">{show(v)}</td>
                <td className="u441-n">{show(r.scaled[i])}</td>
                <td className="u441-n">
                  <span className="u441-val">{show(r.z[i])}</span>
                  <Bar v={r.z[i]} lo={reach.zLo} hi={reach.zHi} tone="sum" />
                </td>
                <td className="u441-n">
                  <span className="u441-val">{fmt(r.out[i])}</span>
                  <Bar v={r.out[i]} lo={-reach.oLim} hi={reach.oLim} tone="norm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="u441-stat">
        Sum: mean <span className="u441-num-out">{fmt(r.m)}</span>, variance <span className="u441-num-out">{fmt(r.v)}</span>
      </p>
      <p className="u441-stat">
        After Norm: mean <span className="u441-num-out">{fmt(r.om)}</span>, variance <span className="u441-num-out">{fmt(r.ov)}</span>
      </p>

      <p className="u441-hint">Drag the slider or type a whole number. Strength {START} is the worked example. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(x, sub, heard)}
      </p>

      <Extra441 values={values} />
    </div>
  );
}
