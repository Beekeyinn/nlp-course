import { useId, useRef, useState } from "react";
import { abstain, citationScores } from "../../../../js/core/grounding.js";
import { fmt } from "../../../../js/ui/format.js";
import { clampTo } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { scrollRegion } from "../scrollRegion.js";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u6-3-2-intuition.css";

const STEP = 0.05;
const TOP = 0.5; // slider top: above the best retrieval score of the worked questions
const snap = (n) => clampTo(Math.round(n * 20) / 20, 0, TOP); // 20 grid steps per unit keeps 0.2 exact

// A score that cannot be formed prints a reason, never a blank.
const show = (x, why) => (Number.isNaN(x) ? why : fmt(x));

function summary(t, c, asks) {
  const q = asks.map((a, i) => `Question ${i + 1}: best score ${fmt(a.best)}, ${a.best >= t ? "answer" : "abstain"}.`).join(" ");
  return `${c.correct} correct citations. Precision ${show(c.precision, "undefined")}, recall ${show(c.recall, "undefined")}, F1 ${show(c.f1, "undefined")}. Threshold ${fmt(t, 2)}. ${q}`;
}

/** Intuition figure for 6.3.2: toggle which ids are cited and which support a claim, and slide the abstain threshold. Retrieval scores are fixed. */
export default function Intuition632({ values }) {
  // No fallback data: a missing value throws to FigureBoundary.
  const { pool, ask, threshold } = values;
  if (!Array.isArray(pool) || pool.length < 1 || !Array.isArray(ask) || ask.length < 1 || !Number.isFinite(threshold)) throw new Error("6.3.2 intuition: values.pool, values.ask and values.threshold are required");
  const uid = useId();
  const start = snap(threshold);
  const [cited, setCited] = useState(() => new Set(pool.filter((p) => p.cited).map((p) => p.id)));
  const [sup, setSup] = useState(() => new Set(pool.filter((p) => p.supports).map((p) => p.id)));
  const [t, setT] = useState(start);
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const scroller = useRef(null);
  const over = useOverflow(scroller, pool.length);
  const verdictScroller = useRef(null);
  const verdictOver = useOverflow(verdictScroller, ask.length); // focusable only while it overflows

  const apply = (v) => {
    now.current = v;
    setT(v);
    if (!pa.hold()) setHeard(v);
  };
  const flip = (set, setter, id) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  };

  const c = citationScores({ cited: pool.filter((p) => cited.has(p.id)).map((p) => p.id), supporting: pool.filter((p) => sup.has(p.id)).map((p) => p.id) });
  const verdicts = ask.map((a) => abstain([a.best], t).answer);

  return (
    <div className="u632" ref={pa.ref} role="group" aria-label="Citation scores and the abstain threshold">
      <div ref={scroller} className="u632-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": "Chunk ids and their flags (scrolls sideways)" } : {})}>
        <table className="u632-table">
          <caption>Which chunk ids the answer cites and which really support a claim</caption>
          <thead>
            <tr>
              <th scope="col">Chunk</th>
              <th scope="col">Cited</th>
              <th scope="col">Supports a claim</th>
              <th scope="col">Correct citation</th>
            </tr>
          </thead>
          <tbody>
            {pool.map((p) => {
              const ok = cited.has(p.id) && sup.has(p.id);
              return (
                <tr key={p.id} className={ok ? "u632-yes" : "u632-no"}>
                  <th scope="row">{p.id}</th>
                  <td>
                    <input type="checkbox" id={`${uid}-c-${p.id}`} checked={cited.has(p.id)} onChange={() => flip(cited, setCited, p.id)} aria-label={`${p.id} is cited`} />
                  </td>
                  <td>
                    <input type="checkbox" id={`${uid}-s-${p.id}`} checked={sup.has(p.id)} onChange={() => flip(sup, setSup, p.id)} aria-label={`${p.id} supports a claim`} />
                  </td>
                  <td>{ok ? "yes" : "no"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <dl className="u632-read">
        <dt>Correct citations</dt>
        <dd>{c.correct}</dd>
        <dt>Precision</dt>
        <dd>{show(c.precision, "undefined: nothing cited")}</dd>
        <dt>Recall</dt>
        <dd>{show(c.recall, "undefined: nothing supports")}</dd>
        <dt>F1</dt>
        <dd>{show(c.f1, "undefined")}</dd>
      </dl>

      <NumberSlider label="Abstain threshold" name="Abstain threshold" value={t} onChange={apply} min={0} max={TOP} step={STEP} onStep big={0.25} snap={snap} format={(v) => fmt(v, 2)} />

      <div ref={verdictScroller} className="u632-scroll" {...scrollRegion(verdictOver, "Verdict table")}>
        <table className="u632-table">
          <caption>Best retrieval score of each question against the threshold</caption>
          <thead>
            <tr>
              <th scope="col">Question</th>
              <th scope="col">Best score</th>
              <th scope="col">Verdict</th>
            </tr>
          </thead>
          <tbody>
            {ask.map((a, i) => (
              <tr key={i} className={verdicts[i] ? "u632-yes" : "u632-no"}>
                <th scope="row">{a.question}</th>
                <td>{fmt(a.best)}</td>
                <td>{verdicts[i] ? "answer" : "abstain"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="u632-hint">Tick the boxes to change the lists. Drag the slider, type a threshold, or use the arrow keys; Shift with an arrow moves by a quarter. The retrieval scores never change.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {summary(heard, c, ask)}
      </p>
    </div>
  );
}
