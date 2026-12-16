import { useId, useRef, useState } from "react";
import { DASH, heatStyle } from "../heat.js";
import { add, causalMask, scoresToWeights } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../../math/Formula.jsx";
import Sum431 from "./u4-3-1-sum.jsx";
import "./u4-3-1-intuition.css";

const BLOCK = -Infinity;

const num = (x) => (x === BLOCK ? DASH : Number.isInteger(x) ? String(x) : fmt(x));
const sum = (v) => v.reduce((t, x) => t + x, 0);
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

const MODES = [
  { id: "none", label: "No mask", spoken: "no mask" },
  { id: "pad", label: "Padding mask", spoken: "padding mask" },
  { id: "causal", label: "Causal mask: no later keys", spoken: "causal mask" },
  { id: "both", label: "Padding and causal together", spoken: "padding and causal masks" },
];

// Additive n x n mask for a mode: 0 keeps a pair, -Infinity blocks it. Sums of masks stay -Infinity, so any mask can block.
function maskFor(mode, n, padAt) {
  const open = Array.from({ length: n }, () => Array(n).fill(0));
  const pad = open.map((r) => r.map((_, j) => (j === padAt ? BLOCK : 0)));
  const causal = causalMask(n);
  return { none: open, pad, causal, both: add(causal, pad) }[mode];
}

/** Intuition figure: pick a query and a mask, see which keys stay open and how the weights re-share. */
export default function Intuition431({ values }) {
  const uid = useId();
  const { S, sDk, padKey } = values;
  const n = S.length;
  const padAt = padKey - 1;
  const [pick, setPick] = useState(0);
  const [mode, setMode] = useState("pad");
  const scroller = useRef(null);
  const over = useOverflow(scroller, `${pick}-${mode}`);

  const M = maskFor(mode, n, padAt);
  const free = scoresToWeights(S, sDk);
  const run = scoresToWeights(S, sDk, { mask: M });
  const keys = Array.from({ length: n }, (_, j) => j + 1);
  const maskRow = M[pick];
  const w = run.weights[pick];
  const blockedAt = maskRow.map((m) => m === BLOCK);
  const open = keys.filter((_, j) => !blockedAt[j]);
  const shut = keys.filter((_, j) => blockedAt[j]);
  const modeName = MODES.find((m) => m.id === mode).spoken;

  const detail = [
    { name: "Raw score", cells: S[pick] },
    { name: "Scaled score", cells: free.scaled[pick] },
    { name: "Mask", cells: maskRow, hatch: true },
    { name: "Scaled + mask", cells: run.scaled[pick], hatch: true },
    { name: "Weight with no mask", cells: free.weights[pick], weight: true },
    { name: "Weight with this mask", cells: w, weight: true, hatch: true },
  ];

  const spoken = `Query ${pick + 1}, ${modeName}. Open keys: ${list(open)}. ${shut.length ? `Blocked keys: ${list(shut)}, weight 0.` : "No key is blocked."} Weights: ${w.map((x, j) => `key ${j + 1} ${num(x)}`).join(", ")}. They add up to ${fmt(sum(w))}.`;

  return (
    <div className="u431" role="group" aria-label="Mask explorer">
      <div className="u431-controls">
        <fieldset className="u431-set">
          <legend className="u431-legend-label">Query token</legend>
          <div className="u431-opts">
            {S.map((_, i) => (
              <label key={`q${i}`} className="u431-opt">
                <input type="radio" name={`${uid}-q`} checked={pick === i} onChange={() => setPick(i)} />
                <span>{`Query ${i + 1}`}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="u431-set">
          <legend className="u431-legend-label">Mask</legend>
          <div className="u431-opts">
            {MODES.map((m) => (
              <label key={m.id} className="u431-opt">
                <input type="radio" name={`${uid}-mode`} checked={mode === m.id} onChange={() => setMode(m.id)} />
                <span>{m.id === "pad" ? `Padding mask: key ${padKey} is padding` : m.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div
        ref={scroller}
        className="u431-scroll"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "Mask and weights (scrolls sideways)" } : {})}
      >
        <table className="u431-map">
          <caption>Mask: which keys each query may use</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Query</span>
              </th>
              {keys.map((k) => (
                <th key={`h${k}`} scope="col">
                  {`Key ${k}`}
                  {k === padKey ? <span className="u431-mark">pad</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {M.map((r, i) => (
              <tr key={`m${i}`}>
                <th scope="row" data-on={i === pick || undefined}>
                  {`Query ${i + 1}`}
                  {i === pick ? <span className="u431-mark">reading</span> : null}
                </th>
                {r.map((m, j) =>
                  m === BLOCK ? (
                    <td key={`c${j}`} className="u431-block" data-on={i === pick || undefined}>
                      <span className="u431-chip">{DASH}</span>
                    </td>
                  ) : (
                    <td key={`c${j}`} className="u431-num" data-on={i === pick || undefined}>
                      {num(m)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <table className="u431-map">
          <caption>{`Query ${pick + 1} against each key`}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Step</span>
              </th>
              {keys.map((k) => (
                <th key={`d${k}`} scope="col">
                  {`Key ${k}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {detail.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                {row.cells.map((x, j) => {
                  const off = row.hatch && blockedAt[j];
                  const cls = off ? "u431-block" : row.weight ? "u431-cell" : "u431-num";
                  return (
                    <td key={`v${j}`} className={cls} style={row.weight && !off ? heatStyle(x) : undefined}>
                      {off ? (
                        <>
                          <span className="u431-chip">{num(x)}</span>
                          <span className="sr-only"> (blocked)</span>
                        </>
                      ) : (
                        num(x)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="u431-key">
        <span>
          <span className="u431-swatch" aria-hidden="true" />
          Hatched: blocked pair
        </span>
        <span>
          Weight, pale = 0
          <span className="u431-ramp" aria-hidden="true" />
          deep = 1
        </span>
      </p>

      <p className="u431-total" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
      <p className="u431-hint">Pick a query and a mask, then compare the last two rows.</p>

      <Sum431 values={values} />
    </div>
  );
}
