import { useId, useState } from "react";
import { mean, variance } from "../../../../js/core/attention.js";
import { batchNormColumns, layerNormRows } from "../../../../js/core/training.js";
import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import "./u4-4-1-extra.css";

// Integer data prints plain; everything computed prints 4 dp. + 0 turns -0 into 0.
const show = (n) => (Number.isInteger(n) ? String(n + 0) : fmt(n));
const stat = (a) => `mean ${show(mean(a))}, variance ${show(variance(a))}`;

const MODES = [
  { id: "layer", name: "Layer norm: each token" },
  { id: "batch", name: "Batch norm: each feature" },
];

// Rows of the batch table. Each cell reads "input to output"; the statistics sit in a column (layer) or a row (batch).
function tableFor(mode, batch) {
  const out = mode === "layer" ? layerNormRows(batch) : batchNormColumns(batch);
  const feats = batch[0].map((_, j) => `Feature ${j + 1}`);
  const body = batch.map((r, i) => ({
    label: `Token ${i + 1}`,
    cells: [...r.map((x, j) => `${show(x)} to ${fmt(out[i][j] + 0)}`), ...(mode === "layer" ? [stat(r)] : [])],
  }));
  if (mode === "batch") body.push({ label: "Statistics", cells: feats.map((_, j) => stat(batch.map((r) => r[j]))) });
  return { columns: mode === "layer" ? [...feats, "Token statistics"] : feats, rows: body };
}

const PHASE = (step, warm) => (step < warm ? "rising" : step === warm ? "peak" : "falling");

function Bar({ v, hi }) {
  const w = hi > 0 ? Math.min(100, Math.max(0, (v / hi) * 100)) : 0;
  return (
    <svg className="u441x-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect className="u441x-track" x="0" y="0" width="100" height="8" />
      <rect className="u441x-fill" x="0" y="0" width={w} height="8" />
    </svg>
  );
}

/** Extra Intuition panels for 4.4.1: layer norm against batch norm on one batch, a criteria table, and the warm-up curve. */
export default function Extra441({ values }) {
  const uid = useId();
  const [mode, setMode] = useState("layer");
  const batch = values?.batch ?? [];
  const steps = values?.lrCurveSteps ?? [];
  const rates = values?.lrCurve ?? [];
  if (batch.length === 0) return null;

  const t = tableFor(mode, batch);
  const first = mode === "layer" ? `token 1 uses ${stat(batch[0])}` : `feature 1 uses ${stat(batch.map((r) => r[0]))}`;
  const live = `${mode === "layer" ? "Layer norm" : "Batch norm"}: ${first}.`;
  const top = Math.max(0, ...rates);
  const warm = values?.trWarm ?? 0;

  const compare = [
    { label: "Numbers that share a mean", cells: ["One token's own numbers", "One feature across the batch"] },
    { label: "On the batch above", cells: [`token 1: ${stat(batch[0])}`, `feature 1: ${stat(batch.map((r) => r[0]))}`] },
    { label: "Needs a batch", cells: ["No", "Yes"] },
    { label: "Training and test", cells: ["Same computation", "Running averages at test time"] },
    { label: "Small batch or varying length", cells: ["No effect", "Noisier statistics"] },
  ];

  return (
    <>
      <div role="group" aria-labelledby={`${uid}-norm`} className="u441x">
        <p id={`${uid}-norm`} className="u441x-title">
          The same batch normalised two ways: {batch.length} tokens of {batch[0].length} numbers
        </p>
        <fieldset className="u441x-set">
          <legend className="u441x-legend">Normalise by</legend>
          <div className="u441x-opts">
            {MODES.map((m) => (
              <label key={m.id} className="u441x-opt">
                <input type="radio" name={`${uid}-mode`} checked={mode === m.id} onChange={() => setMode(m.id)} />
                {m.name}
              </label>
            ))}
          </div>
        </fieldset>
        <Matrix caption={mode === "layer" ? "Layer norm: each row has its own mean and variance" : "Batch norm: each column has its own mean and variance"} columns={t.columns} rows={t.rows} corner="Token" />
        <p className="u441x-live" aria-live="polite" aria-atomic="true">
          {live}
        </p>
      </div>

      <div role="group" aria-labelledby={`${uid}-cmp`} className="u441x">
        <p id={`${uid}-cmp`} className="u441x-title">
          Layer norm and batch norm side by side
        </p>
        <Matrix caption="Layer norm and batch norm compared" columns={["Layer norm", "Batch norm"]} rows={compare} corner="Criterion" />
      </div>

      {steps.length > 0 ? (
        <div role="group" aria-labelledby={`${uid}-lr`} className="u441x">
          <p id={`${uid}-lr`} className="u441x-title">
            Learning rate by step with {warm} warm-up steps
          </p>
          <table className="u441x-table">
            <caption className="sr-only">Learning rate at each step</caption>
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col">Learning rate</th>
                <th scope="col">Phase</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((st, i) => (
                <tr key={st}>
                  <th scope="row">{st}</th>
                  <td className="u441x-n">
                    <span className="u441x-val">{fmt(rates[i])}</span>
                    <Bar v={rates[i]} hi={top} />
                  </td>
                  <td>{PHASE(st, warm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
