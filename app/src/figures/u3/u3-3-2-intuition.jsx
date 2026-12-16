import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { lstmScalarRun } from "../../../../js/core/lstm.js";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Stack332 from "./u3-3-2-stack.jsx";
import "./u3-3-2-intuition.css";

// big = Shift + arrow step. h is a tanh output, so it lives in -1..1.
const INPUTS = [
  { key: "x", name: "Input $x_t$", plain: "Input", min: -3, max: 3, big: 1 },
  { key: "hPrev", name: "Old hidden state $h_{t-1}$", plain: "Old hidden state", min: -1, max: 1, big: 0.5 },
  { key: "cPrev", name: "Old cell state $C_{t-1}$", plain: "Old cell state", min: -3, max: 3, big: 1 },
];
const GATES = [
  { id: "f", name: "Forget gate $f_t$", say: "forget gate" }, // id = key in lstmScalarRun rows
  { id: "i", name: "Input gate $i_t$", say: "input gate" },
  { id: "o", name: "Output gate $o_t$", say: "output gate" },
];

const snap = (n) => Math.round(n * 10) / 10; // slider and Shift steps land on tenths
const unit = scaleLinear().domain([0, 1]).range([0, 100]);
const signed = scaleLinear().domain([-1, 1]).range([0, 100]);

const startOf = (values) => ({ x: values.x, hPrev: values.hPrev, cPrev: values.cPrev });

/** Intuition figure: edit the three inputs, watch four valves (gates by colour AND number) and the belt update. */
export function Gates332({ values }) {
  const start = startOf(values);
  const [v, setV] = useState(start);
  const [heard, setHeard] = useState(start); // inputs the live region speaks
  const now = useRef(start);

  const pa = usePointerAnnounce(() => setHeard(now.current));
  // A drag changes values every frame; the live region only speaks once the pointer is released.
  const set = (key, n) => {
    now.current = { ...now.current, [key]: n };
    setV(now.current);
    if (!pa.hold()) setHeard(now.current);
  };

  const run = (s) => lstmScalarRun(values.p, [s.x], s.hPrev, s.cPrev)[0];
  const r = run(v);
  const say = run(heard);
  const cand = signed(r.cand);

  const rows = [
    ["Old memory $C_{t-1}$", v.cPrev],
    ["Kept: $f_t * C_{t-1}$", r.fc],
    ["Written: $i_t * \\tilde{C}_t$", r.ic],
    ["New memory $C_t$ = kept + written", r.c],
    ["Squashed: tanh($C_t$)", r.tanhC],
    ["Shown: hidden state $h_t = o_t * \\tanh(C_t)$", r.h],
  ];

  return (
    <div className="u332" ref={pa.ref} role="group" aria-label="LSTM gates for chosen inputs">
      <div className="u332-controls">
        {INPUTS.map((spec) => (
          <div key={spec.key} className="u332-ctl">
            <NumberSlider
              label={<MathText text={spec.name} />}
              name={spec.plain}
              rangeName={spec.plain}
              value={v[spec.key]}
              onChange={(n) => set(spec.key, n)}
              min={spec.min}
              max={spec.max}
              step={0.1}
              snap={(n) => snap(Math.min(spec.max, Math.max(spec.min, n)))}
              keepTyped
              big={spec.big}
            />
          </div>
        ))}
      </div>

      <ul className="u332-gates" role="list" aria-label="Gate values">
        {GATES.map((g) => (
          <li key={g.id} className="u332-gate">
            <span className="u332-name">
              <MathText text={g.name} />
            </span>
            <svg className="u332-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u332-track" x="0" y="0" width="100" height="8" />
              <rect className="u332-gatefill" style={{ "--g": r[g.id] }} x="0" y="0" width={unit(r[g.id])} height="8" />
            </svg>
            <span className="u332-val">{fmt(r[g.id])}</span>
          </li>
        ))}
        <li className="u332-gate">
          <span className="u332-name">
            <MathText text="Candidate $\tilde{C}_t$" /> <span className="u332-note">not a gate, -1 to 1</span>
          </span>
          <svg className="u332-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <rect className="u332-track" x="0" y="0" width="100" height="8" />
            <rect className="u332-candfill" x={Math.min(50, cand)} y="0" width={Math.abs(cand - 50)} height="8" />
            <line className="u332-zero" x1="50" y1="0" x2="50" y2="8" />
          </svg>
          <span className="u332-val">{fmt(r.cand)}</span>
        </li>
      </ul>

      <table className="u332-belt">
        <caption className="sr-only">The belt: how the cell state is updated and shown</caption>
        <thead>
          <tr>
            <th scope="col">Along the belt</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, n]) => (
            <tr key={label}>
              <th scope="row">
                <MathText text={label} />
              </th>
              <td>{fmt(n)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="u332-hint">Drag a slider or type a number. Shift with an arrow key takes a larger step: 1 for the input and the cell state, 0.5 for the hidden state.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Input ${fmt(heard.x, 2)}, old hidden state ${fmt(heard.hPrev, 2)}, old cell state ${fmt(heard.cPrev, 2)}. ` +
          GATES.map((g) => `${g.say} ${fmt(say[g.id])}`).join(", ") +
          `, candidate ${fmt(say.cand)}. New cell state ${fmt(say.c)}, hidden state ${fmt(say.h)}.`}
      </p>
    </div>
  );
}

/** Intuition figures: the gates and belt, then the stack sizing panel. */
export default function Intuition332({ values }) {
  return (
    <div className="u332-stack">
      <Gates332 values={values} />
      <Stack332 values={values} />
    </div>
  );
}
