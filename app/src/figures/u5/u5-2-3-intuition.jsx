import { useId, useRef, useState } from "react";
import { layerNorm, mean } from "../../../../js/core/attention.js";
import { rms, rmsNorm, rope } from "../../../../js/core/lm.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u5-2-3-intuition.css";

const NUM = { min: -9, max: 9, big: 3 }; // each of the two numbers; Shift + arrow moves by big
const POS = { min: 0, max: 12, big: 3 }; // position; at unit frequency the angle in radians equals it

// + 0 turns -0 into 0 so nothing prints "-0".
const clamp = (n, { min, max }) => Math.min(max, Math.max(min, Math.round(n))) + 0;
const show = (n) => (Number.isInteger(n) ? String(n + 0) : fmt(n));
const list = (v) => `[${v.map(show).join(", ")}]`;
const length = (v) => Math.hypot(...v);
// No fallback data: a missing start value throws to FigureBoundary.
const whole = (n, lim, name) => {
  if (!Number.isInteger(n)) throw new Error(`5.2.3 intuition: values.${name} must be an integer`);
  return clamp(n, lim);
};

const rowsOf = (x) =>
  [
    { id: "in", name: "Input", v: x },
    { id: "rms", name: "After RMSNorm", v: rmsNorm(x) },
    { id: "ln", name: "After LayerNorm", v: layerNorm(x) },
  ].map((r) => ({ ...r, mean: mean(r.v), size: rms(r.v, 0) })); // eps 0: a zero vector reads 0, not 0.0010

const say = ({ a, b, pos }, pair) => {
  const x = [a, b];
  return `Numbers ${a} and ${b}. RMSNorm gives ${list(rmsNorm(x))}. LayerNorm gives ${list(layerNorm(x))}. At position ${pos} the pair ${list(pair)} turns to ${list(rope(pair, pos))}.`;
};

/** Intuition figure for 5.2.3: two numbers through RMSNorm and LayerNorm side by side, and a pair turned by RoPE. */
export default function Intuition523({ values }) {
  const uid = useId();
  const pair = values.ropePair;
  if (!Array.isArray(pair) || pair.length !== 2) throw new Error("5.2.3 intuition: values.ropePair must be a pair");
  const first = {
    a: whole(values.rmsX?.[0], NUM, "rmsX[0]"),
    b: whole(values.rmsX?.[1], NUM, "rmsX[1]"),
    pos: whole(values.ropePos, POS, "ropePos"),
  };
  const [st, setSt] = useState(first);
  const [heard, setHeard] = useState(first); // state the live region speaks
  const latest = useRef(first);
  const pa = usePointerAnnounce(() => setHeard(latest.current));
  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const set = (key) => (n) => {
    latest.current = { ...latest.current, [key]: n };
    setSt(latest.current);
    if (!pa.hold()) setHeard(latest.current);
  };

  const { a, b, pos } = st;
  const rows = rowsOf([a, b]);
  const turned = rope(pair, pos);
  const scroller = useRef(null);
  const over = useOverflow(scroller, 0);

  return (
    <div className="u523" ref={pa.ref} role="group" aria-label="RMSNorm, LayerNorm and RoPE on small examples">
      <div className="u523-block" role="group" aria-labelledby={`${uid}-norm`}>
        <p className="u523-title" id={`${uid}-norm`}>
          Normalise two numbers
        </p>
        <div className="u523-controls">
          <NumberSlider label="First number" name="First number" value={a} onChange={set("a")} min={NUM.min} max={NUM.max} whole snap={(n) => clamp(n, NUM)} partial={(t) => t.trim() === "-"} big={NUM.big} />
          <NumberSlider label="Second number" name="Second number" value={b} onChange={set("b")} min={NUM.min} max={NUM.max} whole snap={(n) => clamp(n, NUM)} partial={(t) => t.trim() === "-"} big={NUM.big} />
        </div>
        <div ref={scroller} className="u523-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": "Normalised numbers (scrolls sideways)" } : {})}>
          <table className="u523-table">
            <caption>The same two numbers, rescaled two ways</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Row</span>
                </th>
                <th scope="col">First</th>
                <th scope="col">Second</th>
                <th scope="col">Mean</th>
                <th scope="col">Root mean square</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{r.name}</th>
                  <td>{show(r.v[0])}</td>
                  <td>{show(r.v[1])}</td>
                  <td>{fmt(r.mean)}</td>
                  <td>{fmt(r.size)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="u523-block" role="group" aria-labelledby={`${uid}-turn`}>
        <p className="u523-title" id={`${uid}-turn`}>
          Turn a pair with RoPE
        </p>
        <div className="u523-controls">
          <NumberSlider label="Position" name="Position" value={pos} onChange={set("pos")} min={POS.min} max={POS.max} whole snap={(n) => clamp(n, POS)} big={POS.big} />
        </div>
        <div className="u523-turn">
          <svg className="u523-plot" viewBox="-1.6 -1.6 3.2 3.2" aria-hidden="true" focusable="false">
            <line className="u523-axis" x1="-1.5" x2="1.5" y1="0" y2="0" />
            <line className="u523-axis" x1="0" x2="0" y1="-1.5" y2="1.5" />
            <circle className="u523-ring" cx="0" cy="0" r="1" />
            <line className="u523-given" x1="0" y1="0" x2={pair[0]} y2={-pair[1]} />
            <circle className="u523-tip-given" cx={pair[0]} cy={-pair[1]} r="0.09" />
            <line className="u523-turned" x1="0" y1="0" x2={turned[0]} y2={-turned[1]} />
            <circle className="u523-tip-turned" cx={turned[0]} cy={-turned[1]} r="0.09" />
          </svg>
          <div className="u523-side">
            <dl className="u523-facts">
              <dt>Angle</dt>
              <dd>
                {pos} {pos === 1 ? "radian" : "radians"}
              </dd>
              <dt>Pair as given</dt>
              <dd>{list(pair)}</dd>
              <dt>Pair after RoPE</dt>
              <dd>{list(turned)}</dd>
              <dt>Length before</dt>
              <dd>{fmt(length(pair))}</dd>
              <dt>Length after</dt>
              <dd>{fmt(length(turned))}</dd>
            </dl>
            <ul className="u523-legend" aria-label="Drawing key">
              <li>
                <svg className="u523-swatch" viewBox="0 0 28 8" aria-hidden="true" focusable="false">
                  <line className="u523-given" x1="2" x2="20" y1="4" y2="4" />
                  <circle className="u523-tip-given" cx="24" cy="4" r="3" />
                </svg>
                Pair as given
              </li>
              <li>
                <svg className="u523-swatch" viewBox="0 0 28 8" aria-hidden="true" focusable="false">
                  <line className="u523-turned" x1="2" x2="20" y1="4" y2="4" />
                  <circle className="u523-tip-turned" cx="24" cy="4" r="3" />
                </svg>
                After RoPE
              </li>
            </ul>
          </div>
        </div>
      </div>

      <p className="u523-hint">Drag a slider or type a number. Shift with an arrow key moves by {NUM.big} for the numbers and {POS.big} for the position.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(heard, pair)}
      </p>
    </div>
  );
}
