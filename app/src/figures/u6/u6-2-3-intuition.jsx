import { useId, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import "./u6-2-3-intuition.css";

const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const pct = (x) => Math.min(100, Math.max(0, x * 100));

/** Bar with a printed value beside it; the SVG is decoration (aria-hidden). */
function Meter({ label, share, text }) {
  return (
    <div className="u623-meter">
      <span className="u623-mlabel">{label}</span>
      <svg className="u623-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <rect className="u623-track" x="0" y="0" width="100" height="8" />
        <rect className="u623-fill" x="0" y="0" width={pct(share)} height="8" />
      </svg>
      <span className="u623-val">{text}</span>
    </div>
  );
}

/** Intuition figure for 6.2.3: pick K and how many relevant chunks exist, see recall, precision and hit rate on one ranked list. */
export default function Intuition623({ values }) {
  const uid = useId();
  const { rc, sweep } = values;
  const [K, setK] = useState(rc.K);
  const [more, setMore] = useState(false);
  const r = sweep[K - 1];
  const total = more ? rc.moreTotal : rc.total;
  const recall = more ? r.recallMore : r.recall;

  return (
    <div className="u623" role="group" aria-label="Recall and precision at K">
      <fieldset className="u623-pick">
        <legend className="u623-legend">K, the top chunks counted</legend>
        <div className="u623-opts">
          {sweep.map((s) => (
            <label key={s.K} className="u623-opt">
              <input type="radio" name={`${uid}-k`} value={s.K} checked={K === s.K} onChange={() => setK(s.K)} />
              {s.K}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="u623-pick">
        <legend className="u623-legend">Relevant chunks that exist</legend>
        <div className="u623-opts">
          {[false, true].map((m) => (
            <label key={String(m)} className="u623-opt">
              <input type="radio" name={`${uid}-total`} value={String(m)} checked={more === m} onChange={() => setMore(m)} />
              {m ? rc.moreTotal : rc.total}
            </label>
          ))}
        </div>
      </fieldset>
      <ol className="u623-list" aria-label="Ranked chunks">
        {rc.rels.map((rel, i) => (
          <li key={i} className="u623-chunk" data-in={i < K ? "" : undefined} data-rel={rel > 0 ? "" : undefined}>
            <span className="u623-id">Chunk {rc.chunkIds[i]}</span>
            <span>{rel > 0 ? "relevant" : "not relevant"}</span>
            <span>{i < K ? "in top K" : "beyond K"}</span>
          </li>
        ))}
      </ol>
      <Meter label="Recall" share={recall} text={`${show(recall)} (${r.found} of ${total})`} />
      <Meter label="Precision" share={r.precision} text={`${show(r.precision)} (${r.found} of ${r.K})`} />
      <Meter label="Hit rate" share={r.hit} text={show(r.hit)} />
      <p className="u623-hint">Recall divides by what exists, precision by K. A larger K tends to raise recall and lower precision.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Top ${K}: ${r.found} relevant, ${total} exist. Recall ${show(recall)}, precision ${show(r.precision)}, hit rate ${show(r.hit)}.`}
      </p>
    </div>
  );
}
