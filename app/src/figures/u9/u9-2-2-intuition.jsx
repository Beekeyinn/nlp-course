import { useRef, useState } from "react";
import { co2Kg, trainingEnergyKwh } from "../../../../js/core/ethics.js";
import { clampInt, clampTo } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import "./u9-2-2-intuition.css";
import { cap, trim4 as plain } from "../../subjects/u9-shared.js";

const TENTHS = 10; // PUE stops per 1

// One slider per input. snap = round to stops; big = Shift + arrow step.
const FIELDS = [
  { key: "gpus", label: "GPUs", name: "GPUs", big: 8, whole: true, snap: (r) => (v) => clampInt(v, r.min, r.max), format: String },
  { key: "watts", label: "Watts per GPU", name: "Watts per GPU", big: 100, whole: true, snap: (r) => (v) => clampTo(Math.round(v / r.step) * r.step, r.min, r.max), format: String },
  { key: "hours", label: "Hours", name: "Hours", big: 24, whole: true, snap: (r) => (v) => clampInt(v, r.min, r.max), format: String },
  { key: "pue", label: "PUE", name: "PUE", big: 0.5, whole: false, snap: (r) => (v) => clampTo(Math.round(v * TENTHS) / TENTHS, r.min, r.max), format: (v) => v.toFixed(1) },
];

/** Intuition for 9.2.2: four run inputs set the energy; three grids turn it into carbon on one bar scale. */
export default function Intuition922({ values }) {
  const { run, grids, ranges } = values;
  const start = { gpus: run.gpus, watts: run.watts, hours: run.hours, pue: run.pue };
  const [at, setAt] = useState(start);
  const [heard, setHeard] = useState(start); // live region copy: held while a pointer drags
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (key) => (v) => {
    const next = { ...now.current, [key]: v };
    now.current = next;
    setAt(next);
    if (!pa.hold()) setHeard(next);
  };

  // Energy and three carbon figures of one input set, from core.
  const carbon = (s) => {
    const kwh = trainingEnergyKwh(s);
    return { kwh, co2: grids.map((g) => co2Kg(kwh, g.g)) };
  };
  const cur = carbon(at);
  const say = carbon(heard);
  const label = (g) => `${cap(g.name)} grid, ${g.g} g per kWh`;
  const bars = grids.map((g, i) => ({ label: label(g), value: cur.co2[i], text: `${plain(cur.co2[i])} kg` }));
  const speak = `${heard.gpus} GPUs, ${heard.watts} W, ${heard.hours} hours, PUE ${heard.pue.toFixed(1)}: ${plain(say.kwh)} kWh. ${grids.map((g, i) => `${cap(g.name)} ${plain(say.co2[i])} kg`).join(", ")}.`;

  return (
    <div className="u922" ref={pa.ref} role="group" aria-label="Energy and carbon of a training run, from GPUs, power, hours and PUE">
      {FIELDS.map((f, i) => {
        const r = ranges[f.key];
        const snap = f.snap(r);
        return (
          <NumberSlider
            key={f.key}
            label={f.label}
            name={f.name}
            value={at[f.key]}
            onChange={apply(f.key)}
            min={r.min}
            max={r.max}
            step={r.step}
            whole={f.whole}
            onStep
            snap={snap}
            format={f.format}
            big={f.big}
            hint={i === FIELDS.length - 1 ? "Drag, type a value, or use arrow keys. Shift with an arrow moves further." : undefined}
          />
        );
      })}
      <p className="u922-out">
        Energy: <code>{plain(cur.kwh)}</code> kWh
      </p>
      <ValueBars groups={[{ bars }]} label="Carbon of the same energy on three grids" animate />
      <p className="u922-hint">The GPU count, power, hours, PUE and the three grid figures are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak}
      </p>
    </div>
  );
}
