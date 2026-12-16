import { useId, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import "./u6-2-1-intuition.css";

const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const vec = (v) => `[${v.map(show).join(", ")}]`;
const pct = (x) => Math.min(100, Math.max(0, x * 100)); // bar width; a negative cosine gets an empty bar, its value is printed

/** Bar with a printed value beside it; the SVG is decoration (aria-hidden). */
function Meter({ label, share, text }) {
  return (
    <div className="u621-meter">
      <span className="u621-mlabel">{label}</span>
      <svg className="u621-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <rect className="u621-track" x="0" y="0" width="100" height="8" />
        <rect className="u621-fill" x="0" y="0" width={pct(share)} height="8" />
      </svg>
      <span className="u621-val">{text}</span>
    </div>
  );
}

/** Part 1: pick a chunk, see how its cosine to the query is built. */
function Score({ values }) {
  const uid = useId();
  const { q, C, dots, norms, qNorm, cosines, order } = values;
  const [pick, setPick] = useState(0);
  const rank = order.indexOf(pick) + 1;
  return (
    <div className="u621" role="group" aria-label="Score a chunk against the query">
      <fieldset className="u621-pick">
        <legend className="u621-legend">Chunk to score</legend>
        <div className="u621-opts">
          {C.map((_, i) => (
            <label key={i} className="u621-opt">
              <input type="radio" name={`${uid}-chunk`} value={i} checked={pick === i} onChange={() => setPick(i)} />
              Chunk {i + 1}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="u621-line">
        Query <code>{vec(q)}</code> against chunk {pick + 1} <code>{vec(C[pick])}</code>
      </p>
      <p className="u621-line">
        Dot product <code>{show(dots[pick])}</code>. Lengths <code>{show(qNorm)}</code> and <code>{show(norms[pick])}</code>.
      </p>
      <Meter label="Cosine" share={cosines[pick]} text={show(cosines[pick])} />
      <p className="u621-out">
        Rank {rank} of {C.length} by cosine.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Chunk ${pick + 1}: dot product ${show(dots[pick])}, cosine ${show(cosines[pick])}, rank ${rank} of ${C.length}.`}
      </p>
    </div>
  );
}

/** Part 2: pick how many cells an IVF index probes, see scan share and recall. */
function Probe({ values }) {
  const uid = useId();
  const { toy } = values;
  const [at, setAt] = useState(0);
  const r = toy.curve[at];
  return (
    <div className="u621" role="group" aria-label="Probe fewer or more cells">
      <fieldset className="u621-pick">
        <legend className="u621-legend">Cells to probe</legend>
        <div className="u621-opts">
          {toy.curve.map((c, i) => (
            <label key={c.nprobe} className="u621-opt">
              <input type="radio" name={`${uid}-probe`} value={i} checked={at === i} onChange={() => setAt(i)} />
              {c.nprobe} {c.nprobe === 1 ? "cell" : "cells"}
            </label>
          ))}
        </div>
      </fieldset>
      <Meter label="Scanned" share={r.share} text={`${r.scanned} of ${toy.n} points`} />
      <Meter label="Recall" share={r.recall} text={`${show(r.recall)} (${r.found} of ${toy.k} true neighbours)`} />
      <p className="u621-hint">More cells probed finds more of the true neighbours and scans more points.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Probing ${r.nprobe} of ${toy.cells} cells scans ${r.scanned} of ${toy.n} points and finds ${r.found} of ${toy.k} true neighbours, recall ${show(r.recall)}.`}
      </p>
    </div>
  );
}

/** Intuition figure for 6.2.1: how a cosine is built for one chunk, then what probing fewer cells costs in recall. */
export default function Intuition621({ values }) {
  return (
    <div className="u621-stack">
      <Score values={values} />
      <Probe values={values} />
    </div>
  );
}
