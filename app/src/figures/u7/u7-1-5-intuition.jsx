import { useEffect, useId, useRef, useState } from "react";
import { jointGoalAccuracy, slotAccuracy } from "../../../../js/core/applications.js";
import { scrollRegion } from "../scrollRegion.js";
import { useOverflow } from "../useOverflow.js";
import ValueBars from "./value-bars.jsx";
import "./u7-1-5-intuition.css";

const show = (x) => String(+x.toFixed(4));
const count = (row) => row.filter(Boolean).length;

// One state: both scores of the grid, from js/core.
function model(grid, slots) {
  const correct = grid.map(count);
  const right = correct.reduce((s, c) => s + c, 0);
  return { correct, right, cells: grid.length * slots, full: correct.filter((c) => c === slots).length, slot: slotAccuracy(correct, slots), joint: jointGoalAccuracy(correct, slots) };
}

const speak = (m, turns, lead) => `${lead}Slot accuracy ${m.right} of ${m.cells}, ${show(m.slot)}. Joint goal accuracy ${m.full} of ${turns} turns, ${show(m.joint)}.`;

/** Intuition figure for 7.1.5: flip slots right or wrong and watch slot accuracy and joint goal accuracy move. */
export default function Intuition715({ values }) {
  const { slots, grid: start, slotNames } = values;
  if (!Array.isArray(start) || start.length < 1 || !Array.isArray(slotNames) || slotNames.length !== slots) throw new Error("7.1.5 intuition: values.grid and values.slotNames (one name per slot) are required");
  const uid = useId();
  const [grid, setGrid] = useState(start);
  const [heard, setHeard] = useState(() => speak(model(start, slots), start.length, ""));
  const [say, setSay] = useState(null); // { text }: second step of a clear-then-set announcement, so identical text is read again
  const scroller = useRef(null);
  const over = useOverflow(scroller, grid.length);

  const m = model(grid, slots);
  const turns = grid.length;

  // Clear in the handler, set after that commit: the same sentence (a second Reset) is announced again.
  useEffect(() => {
    if (say) setHeard(say.text);
  }, [say]);

  const apply = (next, lead) => {
    setGrid(next);
    setHeard("");
    setSay({ text: speak(model(next, slots), turns, lead) });
  };
  const flip = (t, j) => {
    const next = grid.map((row, i) => (i === t ? row.map((v, k) => (k === j ? !v : v)) : row));
    apply(next, `Turn ${t + 1}, ${slotNames[j]} is now ${next[t][j] ? "right" : "wrong"}. `);
  };

  return (
    <div className="u715" role="group" aria-label="Slots right in each turn, with slot accuracy and joint goal accuracy">
      <div ref={scroller} className="u715-scroll" {...scrollRegion(over, "Slot grid")}>
        <table className="u715-table">
          <caption>Slots right in each turn (an illustrative arrangement)</caption>
          <thead>
            <tr>
              <th scope="col">Turn</th>
              {slotNames.map((n) => (
                <th key={n} scope="col">
                  {n}
                </th>
              ))}
              <th scope="col">All slots right</th>
            </tr>
          </thead>
          <tbody>
            {grid.map((row, t) => {
              const full = count(row) === slots;
              return (
                <tr key={t} className={full ? "u715-yes" : "u715-no"}>
                  <th scope="row">Turn {t + 1}</th>
                  {row.map((on, j) => (
                    <td key={j}>
                      <label className="u715-cell">
                        <input type="checkbox" id={`${uid}-${t}-${j}`} checked={on} onChange={() => flip(t, j)} />
                        <span className="u715-name">{`${slotNames[j]}, turn ${t + 1}`}</span>
                        <span className="u715-state" aria-hidden="true">
                          {on ? "right" : "wrong"}
                        </span>
                      </label>
                    </td>
                  ))}
                  <td>{full ? "yes" : "no"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ValueBars
        label="Slot accuracy and joint goal accuracy"
        max={1}
        groups={[
          {
            bars: [
              { label: "Slot accuracy", value: m.slot, text: `${m.right} / ${m.cells} = ${show(m.slot)}` },
              { label: "Joint goal accuracy", value: m.joint, text: `${m.full} / ${turns} = ${show(m.joint)}` },
            ],
          },
        ]}
      />

      <p className="u715-hint">Tick a box to make a slot right, clear it to make it wrong. Each box is one slot in one turn.</p>
      <button type="button" className="ctl u715-reset" onClick={() => apply(start, "Grid reset. ")}>
        Reset to the worked grid
      </button>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {heard}
      </p>
    </div>
  );
}
