import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import OutcomeTable from "./outcome-table.jsx";
import { cap, snapTo, trim4 as show, WORD } from "../../subjects/u8-shared.js";
import "./u8-1-1-intuition.css";

const sayRow = (r) =>
  `Threshold ${show(r.t)}: TP ${r.tp}, FP ${r.fp}, FN ${r.fn}, TN ${r.tn}. Precision ${show(r.precision)}, recall ${show(r.recall)}, F1 ${show(r.f)}, accuracy ${show(r.accuracy)}.`;

/** Intuition figure for 8.1.1: slide the threshold over ten scored messages and watch the counts and scores move. */
export default function Intuition811({ values }) {
  const { thr } = values;
  const { min, max, step, rows, items } = thr;
  const start = rows[thr.start].t;
  const [t, setT] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Slider and typed values land on a step, so every value maps to one row.
  const snap = snapTo(min, max, step);
  const at = (v) => rows[Math.round((v - min) / step)];
  const r = at(t);
  const total = r.tp + r.fp + r.fn + r.tn;

  const bars = [
    { label: "Precision", value: r.precision, text: r.flagged === 0 ? "0 (nothing flagged)" : `${r.tp}/${r.flagged} = ${show(r.precision)}` },
    { label: "Recall", value: r.recall, text: `${r.tp}/${r.tp + r.fn} = ${show(r.recall)}` },
    { label: "F1", value: r.f, text: show(r.f) },
    { label: "Accuracy", value: r.accuracy, text: `${r.tp + r.tn}/${total} = ${show(r.accuracy)}` },
  ];

  return (
    <div className="u811" ref={pa.ref} role="group" aria-label="Move the threshold of a spam filter">
      <p className="u811-note">
        <strong>Illustrative scores.</strong> {cap(WORD[items.length])} messages with a made-up filter score each. A message is flagged when its score reaches the threshold.
      </p>
      <NumberSlider
        label="Threshold"
        name="Threshold"
        value={t}
        onChange={(v) => {
          const next = snap(v);
          setT(next);
          now.current = next;
          if (!pa.hold()) setHeard(next);
        }}
        min={min}
        max={max}
        step={step}
        snap={snap}
        onStep
        format={(v) => v.toFixed(1)}
        big={0.2}
        hint={`Drag, type a value in steps of ${show(step)}, or use arrow keys. Shift with an arrow moves further.`}
      />
      <OutcomeTable
        caption={`Outcome counts at threshold ${show(r.t)}`}
        counts={{ tp: r.tp, fp: r.fp, fn: r.fn, tn: r.tn }}
        rowLabels={["Truly spam", "Truly not spam"]}
        colLabels={["Flagged", "Not flagged"]}
      />
      <ValueBars groups={[{ bars }]} max={1} label="Precision, recall, F1 and accuracy at this threshold" animate />
      <table className="u811-items">
        <caption>{`The ${WORD[items.length]} messages, by score`}</caption>
        <thead>
          <tr>
            <th scope="col">Score</th>
            <th scope="col">Truth</th>
            <th scope="col">Filter</th>
            <th scope="col">Outcome</th>
          </tr>
        </thead>
        <tbody>
          {items.map((m, i) => {
            const out = r.outcomes[i];
            return (
              <tr key={i}>
                <td>{m.score.toFixed(2)}</td>
                <td>{m.spam ? "spam" : "not spam"}</td>
                <td>{out === "TP" || out === "FP" ? "flagged" : "not flagged"}</td>
                <td className="u811-out">{out}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {sayRow(at(heard))}
      </p>
    </div>
  );
}
