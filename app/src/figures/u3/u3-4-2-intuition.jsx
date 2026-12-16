import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Beam342 from "./u3-4-2-beam.jsx";
import "./u3-4-2-intuition.css";

const NH = { min: 1, max: 16, big: 4 }; // hidden size; Shift + arrow moves by big
const TOKENS = { min: 1, max: 100, big: 10 };

const clamp = (n, { min, max }) => Math.min(max, Math.max(min, Math.round(n)));

const sayState = ({ nh, m }) => {
  const ctx = 2 * nh;
  return `Input of ${m} tokens, hidden size ${nh}. The context vector has ${nh} + ${nh} = ${ctx} numbers, so each context number stands for ${fmt(m / ctx, 2)} tokens.`;
};

/** Intuition figure: change the hidden size and the input length; the context vector depends only on the hidden size. */
export function Context342({ values }) {
  const start = {
    nh: Number.isInteger(values?.nh) ? clamp(values.nh, NH) : 4,
    m: Number.isInteger(values?.longInput) ? clamp(values.longInput, TOKENS) : 50,
  };
  const [st, setSt] = useState(start);
  const [heard, setHeard] = useState(start); // state the live region speaks
  const latest = useRef(start);

  const pa = usePointerAnnounce(() => setHeard(latest.current));
  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const set = (key) => (n) => {
    latest.current = { ...latest.current, [key]: n };
    setSt(latest.current);
    if (!pa.hold()) setHeard(latest.current);
  };

  const { nh, m } = st;
  const ctx = 2 * nh;
  const x = scaleLinear().domain([0, Math.max(m, ctx)]).range([0, 100]); // both bars on one scale
  const bars = [
    { id: "in", name: "Input length", count: m, unit: "tokens" },
    { id: "ctx", name: "Context vector", count: ctx, unit: "numbers" },
  ];
  const slots = (n) => Array.from({ length: n }, (_, i) => i);

  return (
    <div className="u342" ref={pa.ref} role="group" aria-label="Context vector size against input length">
      <div className="u342-controls">
        <NumberSlider label="Hidden size" name="Hidden size" value={nh} onChange={set("nh")} min={NH.min} max={NH.max} whole snap={(n) => clamp(n, NH)} big={NH.big} />
        <NumberSlider label="Input tokens" name="Input tokens" value={m} onChange={set("m")} min={TOKENS.min} max={TOKENS.max} whole snap={(n) => clamp(n, TOKENS)} big={TOKENS.big} />
      </div>

      <div className="u342-box">
        <ul className="u342-bars" role="list" aria-label="Sizes drawn on one scale">
          {bars.map((b) => (
            <li key={b.id} className="u342-bar">
              <span className="u342-name">{b.name}</span>
              <svg className="u342-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u342-track" x="0" y="0" width="100" height="8" />
                <rect className={`u342-fill u342-fill-${b.id}`} x="0" y="0" width={x(b.count)} height="8" />
              </svg>
              <span className="u342-val">
                {b.count} {b.unit}
              </span>
            </li>
          ))}
        </ul>

        <div className="u342-slots">
          <p className="u342-slotname">
            Hidden state <MathText text="$h_m$" />: {nh} {nh === 1 ? "number" : "numbers"}
          </p>
          <div className="u342-row" aria-hidden="true">
            {slots(nh).map((i) => (
              <span key={i} className="u342-slot u342-slot-h" />
            ))}
          </div>
          <p className="u342-slotname">
            Cell state <MathText text="$c_m$" />: {nh} {nh === 1 ? "number" : "numbers"}
          </p>
          <div className="u342-row" aria-hidden="true">
            {slots(nh).map((i) => (
              <span key={i} className="u342-slot u342-slot-c" />
            ))}
          </div>
        </div>
      </div>

      <p className="u342-sum">
        Context numbers: {nh} + {nh} = {ctx}. Tokens per context number: {fmt(m / ctx, 2)}.
      </p>
      <p className="u342-hint">Drag a slider or type a number. Shift with an arrow key moves by {NH.big} for hidden size and {TOKENS.big} for tokens.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {sayState(heard)}
      </p>
    </div>
  );
}

/** Intuition figures: the context-size panel, then the greedy and beam panel. */
export default function Intuition342({ values }) {
  return (
    <div className="u342-stack">
      <Context342 values={values} />
      <Beam342 values={values} />
    </div>
  );
}
