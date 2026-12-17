import { useRef, useState } from "react";
import { Matrix } from "../Matrix.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { heat } from "../heat.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import { trim4 as show, WORD } from "../../subjects/u8-shared.js";
import "./u8-2-2-intuition.css";

const vec = (v) => `[${v.map(show).join(", ")}]`;
const INK = 40; // percent ink at t = 1: Matrix lowers it if the label would fail 4.5:1

/** Intuition 8.2.2: the weight on the last row moves the map, not the output; a value on the range gives its strength and shade. */
export default function Intuition822({ values }) {
  const { ne, scale, t } = values;
  const [s, setS] = useState(ne.s0);
  const [v, setV] = useState(scale.v);
  const [heard, setHeard] = useState({ s: ne.s0, v: scale.v }); // live region value
  const now = useRef({ s: ne.s0, v: scale.v });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag: speak on release.
  const apply = (next) => {
    now.current = { ...now.current, ...next };
    if (!pa.hold()) setHeard({ ...now.current });
  };

  const at = (x) => ne.sweep[Math.round(x * ne.steps)];
  const row = at(s);
  const cell = scale.rows[v - scale.lo];
  const hs = at(heard.s);
  const hv = scale.rows[heard.v - scale.lo];
  const last = ne.names[ne.names.length - 1]; // the row the slider loads
  const rest = ne.names.slice(0, -1).join(" and ");
  const saidWeight = `Weight on ${last} ${show(heard.s)}: weights ${vec(hs.w)}, output ${vec(hs.out)}.`;
  const saidValue = `Value ${heard.v}: strength t ${show(hv.t)}.`;
  const vectors = [t.ne.a, t.ne.b, t.ne.d];

  return (
    <div className="u822" ref={pa.ref} role="group" aria-label="Attention weights and colour strength">
      <div className="u822-part" role="group" aria-label={`Weight on ${last}`}>
        <NumberSlider
          label={`Weight on ${last}`}
          name={`Weight on ${last}`}
          value={s}
          onChange={(x) => {
            setS(x);
            apply({ s: x });
          }}
          min={0}
          max={1}
          step={1 / ne.steps}
          snap={(x) => Math.min(1, Math.max(0, Math.round(x * ne.steps) / ne.steps)) + 0}
          onStep
          big={0.25}
          hint={`Drag, type a weight, or use arrow keys. Shift with an arrow moves further. ${rest} share the rest equally.`}
        />
        <Matrix
          caption={`Attention weights over the ${WORD[ne.names.length]} value rows`}
          corner="Weights"
          columns={ne.names.map((name, i) => `${name} = ${vectors[i]}`)}
          rows={[{ label: "Weight", cells: row.w.map(show), fills: row.w.map((x) => ({ concept: "c-w", mix: heat(x) })) }]}
        />
        <p className="u822-line">Output: {vec(row.out)}. It does not change as the weights move.</p>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {saidWeight}
        </p>
      </div>
      <div className="u822-part" role="group" aria-label="A value on the colour scale">
        <NumberSlider
          label="Value v on the range"
          name="Value on the range"
          value={v}
          onChange={(x) => {
            setV(x);
            apply({ v: x });
          }}
          min={scale.lo}
          max={scale.hi}
          step={1}
          whole
          onStep
          big={3}
          hint="Drag, type a whole number, or use arrow keys. Shift with an arrow moves further."
        />
        <Matrix
          caption="One cell on the colour scale"
          corner="Cell"
          columns={["Value v", "Strength t"]}
          rows={[{ label: "Cell", cells: [String(v), show(cell.t)], fills: [undefined, { concept: "ink", mix: Math.round(cell.t * INK) }] }]}
        />
        <p className="u822-line">
          t = ({v} − {scale.lo}) / ({scale.hi} − {scale.lo}) = {show(cell.t)}
        </p>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {saidValue}
        </p>
      </div>
      <p className="u822-note">Illustrative: the value rows, the weights and the range are chosen for the demo.</p>
    </div>
  );
}
