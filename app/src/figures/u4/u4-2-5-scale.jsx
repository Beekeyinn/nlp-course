import { useId, useState } from "react";
import { dataDomain, valueToT } from "../../../../js/core/heatmaps.js";
import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import { heat } from "../heat.js";
import "./u4-2-5-scale.css";

const show = (n) => (Number.isInteger(n) ? String(n + 0) : fmt(n));

/** Extra panel: one row of values coloured on a fixed scale and on a scale fitted to the row. Radios pick the row. */
export default function Scale425({ values }) {
  const uid = useId();
  const [pick, setPick] = useState(0);
  const { tokens, row3Weights: att, corr } = values ?? {};
  if (!tokens || !att || !corr) return null;
  const sets = [
    { name: "Attention row", labels: tokens, vals: att, lo: 0, hi: 1, scale: "0 to 1" },
    { name: "Correlation row", labels: corr.row.map((_, i) => `Pair ${i + 1}`), vals: corr.row, lo: corr.lo, hi: corr.hi, scale: `${corr.lo} to ${corr.hi}` },
  ];
  const s = sets[pick];
  const [fitLo, fitHi] = dataDomain([s.vals]);
  const fixed = s.vals.map((v) => valueToT(v, [s.lo, s.hi]).t);
  const fit = s.vals.map((v) => valueToT(v, [fitLo, fitHi]).t);
  const fills = (ts) => ts.map((t) => ({ concept: "c-w", mix: heat(t) }));
  const rows = [
    { label: "Value", cells: s.vals.map(show) },
    { label: `Fixed scale ${s.scale}: t`, cells: fixed.map((t) => fmt(t)), fills: fills(fixed) },
    { label: `Fitted scale ${show(fitLo)} to ${show(fitHi)}: t`, cells: fit.map((t) => fmt(t)), fills: fills(fit) },
  ];
  return (
    <section className="u425s" role="group" aria-label="One row on two colour scales">
      <fieldset className="u425s-pick">
        <legend>Row to colour</legend>
        {sets.map((d, i) => (
          <label key={d.name} className="u425s-radio">
            <input type="radio" name={`${uid}-set`} checked={pick === i} onChange={() => setPick(i)} />
            {d.name}
          </label>
        ))}
      </fieldset>
      <Matrix caption={`${s.name} on two scales`} corner="Scale" columns={s.labels} rows={rows} />
      <p className="u425s-hint">Pick a row. A deeper purple means a larger t; the numbers stay printed.</p>
      <p className="sr-only" aria-live="polite">
        {`${s.name}. Fixed scale t: ${fixed.map((t) => fmt(t)).join(", ")}. Fitted scale t: ${fit.map((t) => fmt(t)).join(", ")}.`}
      </p>
    </section>
  );
}
