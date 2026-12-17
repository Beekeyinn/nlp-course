import { useMemo, useRef } from "react";
import { StageFlow } from "../StageFlow.jsx";
import { useOverflow } from "../useOverflow.js";
import ValueBars from "../u7/value-bars.jsx";
import { minusTree, signed, trim4 as show, WORD } from "../../subjects/u8-shared.js";
import { BAR_MAX, sharingGroup } from "./u8-2-3-shared.js";
import "./u8-2-3-intuition.css";

const LAST = 6;

// Table box: scrolls sideways (and takes focus) only when the table is wider than the box.
function Scroll({ label, children }) {
  const ref = useRef(null);
  const over = useOverflow(ref, label);
  return (
    <div ref={ref} className="u823-scroll" {...(over ? { tabIndex: 0, role: "group", "aria-label": `${label} (scrolls sideways)` } : {})}>
      {children}
    </div>
  );
}

// op = job before step; out = live result; lines = dialog values
const STAGES = [
  {
    id: "scores",
    label: "Scores",
    op: "run the model four times",
    out: "four scores",
    lines: ["Neither word: {{n.nb.baseline}}", "Only {{words.0}}: {{n.nb.solo.0}}", "Only {{words.1}}: {{n.nb.solo.1}}", "Both words: {{n.nb.both}}", "These scores are illustrative."],
  },
  {
    id: "first",
    label: "Order 1",
    op: "{{words.0}} then {{words.1}}",
    out: "{{n.nb.orders.0.steps.0.gain}}, {{n.nb.orders.0.steps.1.gain}}",
    lines: [
      "{{words.0}} arrives: {{n.nb.orders.0.steps.0.after}} - {{n.nb.orders.0.steps.0.before}} = {{n.nb.orders.0.steps.0.gain}}",
      "{{words.1}} arrives: {{n.nb.orders.0.steps.1.after}} - {{n.nb.orders.0.steps.1.before}} = {{n.nb.orders.0.steps.1.gain}}",
    ],
  },
  {
    id: "second",
    label: "Order 2",
    op: "{{words.1}} then {{words.0}}",
    out: "{{n.nb.orders.1.steps.0.gain}}, {{n.nb.orders.1.steps.1.gain}}",
    lines: [
      "{{words.1}} arrives: {{n.nb.orders.1.steps.0.after}} - {{n.nb.orders.1.steps.0.before}} = {{n.nb.orders.1.steps.0.gain}}",
      "{{words.0}} arrives: {{n.nb.orders.1.steps.1.after}} - {{n.nb.orders.1.steps.1.before}} = {{n.nb.orders.1.steps.1.gain}}",
    ],
  },
  {
    id: "totals",
    label: "Add gains",
    op: "total per word",
    out: "{{n.nb.gainSum.0}}, {{n.nb.gainSum.1}}",
    lines: ["{{words.0}}: {{t.nb.gain.0}} = {{n.nb.gainSum.0}}", "{{words.1}}: {{t.nb.gain.1}} = {{n.nb.gainSum.1}}"],
  },
  {
    id: "shapley",
    label: "Shapley",
    op: "divide by the orders",
    out: "{{n.nb.shap.0}}, {{n.nb.shap.1}}",
    lines: ["{{words.0}}: {{n.nb.gainSum.0}} / {{nb.orderCount}} = {{n.nb.shap.0}}", "{{words.1}}: {{n.nb.gainSum.1}} / {{nb.orderCount}} = {{n.nb.shap.1}}"],
  },
  {
    id: "sum",
    label: "Sum",
    op: "add the values",
    out: "{{n.nb.phiSum}}",
    lines: ["{{t.nb.phiAdd}} = {{n.nb.phiSum}}", "Shift: {{n.nb.both}} - {{n.nb.baseline}} = {{n.nb.shift}}"],
  },
  {
    id: "occlusion",
    label: "Occlusion",
    op: "remove one word",
    out: "{{n.nb.occ.0}}, {{n.nb.occ.1}}",
    lines: [
      "{{words.0}}: {{n.nb.both}} - {{n.nb.solo.1}} = {{n.nb.occ.0}}",
      "{{words.1}}: {{n.nb.both}} - {{n.nb.solo.0}} = {{n.nb.occ.1}}",
      "Sum: {{t.nb.occAdd}} = {{n.nb.occSum}}",
      "Shift: {{n.nb.shift}}",
    ],
  },
];

// packet = live value to next box
const PACKETS = [
  "scores {{n.nb.baseline}} to {{n.nb.both}}",
  "gains {{n.nb.orders.0.steps.0.gain}}, {{n.nb.orders.0.steps.1.gain}}",
  "gains {{n.nb.orders.1.steps.0.gain}}, {{n.nb.orders.1.steps.1.gain}}",
  "totals {{n.nb.gainSum.0}}, {{n.nb.gainSum.1}}",
  "values {{n.nb.shap.0}}, {{n.nb.shap.1}}",
  "shift {{n.nb.shift}}",
];

// step -> panel: scores, gains per order, per-word table, bars
const panelOf = (at) => (at === 0 ? 0 : at <= 2 ? 1 : at <= 4 ? 2 : 3);

const off = (on) => (on ? {} : { "data-off": "", "aria-hidden": "true" });

/** See-it 8.2.3: the worked review through both orders, the average, the sum and occlusion beside it. */
export default function See823({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const shown = useMemo(() => minusTree(values), [values]); // dialogs and boxes print a true minus
  const v = values.nb;
  const panel = panelOf(at);
  const rows = v.orders.flatMap((o, oi) => o.steps.map((s, si) => ({ oi, si, order: o.order.join(", then "), ...s })));
  const scores = [
    { label: "Neither word", value: v.baseline, text: show(v.baseline) },
    { label: `Only ${v.words[0]}`, value: v.solo[0], text: show(v.solo[0]) },
    { label: `Only ${v.words[1]}`, value: v.solo[1], text: show(v.solo[1]) },
    { label: "Both words", value: v.both, text: show(v.both) },
  ];
  const shap = sharingGroup("Shapley values", v.words, v.shap, v.shift);
  const occ = sharingGroup("Occlusion", v.words, v.occ, v.shift);

  return (
    <div className="u823-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={shown} animate={animate} label={`Shapley values and occlusion on the worked review, ${WORD[STAGES.length]} stages`} />
      {/* one grid cell holds all panels: Next never moves */}
      <div className="u823-panels">
        <div className="u823-panel" data-on={panel === 0 ? "" : undefined} aria-hidden={panel === 0 ? undefined : "true"}>
          <ValueBars groups={[{ bars: scores }]} max={1} label="Model scores of the four inputs" animate={animate} />
          <p className="u823-note">Illustrative: the scores are chosen for the demo and do not come from a real model.</p>
        </div>
        <div className="u823-panel" data-on={panel === 1 ? "" : undefined} aria-hidden={panel === 1 ? undefined : "true"}>
          <Scroll label="Gain of each word in each order of arrival">
            <table className="u823-table">
              <caption>Gain of each word in each order of arrival</caption>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Word added</th>
                  <th scope="col">Score before</th>
                  <th scope="col">Score after</th>
                  <th scope="col">Gain</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.oi}-${r.si}`} {...off(at >= r.oi + 1)}>
                    <th scope="row">{r.order}</th>
                    <td>{r.player}</td>
                    <td>{show(r.before)}</td>
                    <td>{show(r.after)}</td>
                    <td>{signed(r.gain)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
        <div className="u823-panel" data-on={panel === 2 ? "" : undefined} aria-hidden={panel === 2 ? undefined : "true"}>
          <Scroll label="Gains of each word and its Shapley value">
            <table className="u823-table">
              <caption>Gains of each word and its Shapley value</caption>
              <thead>
                <tr>
                  <th scope="col">Word</th>
                  <th scope="col">Gain in order 1</th>
                  <th scope="col">Gain in order 2</th>
                  <th scope="col" {...off(at >= 3)}>
                    Total
                  </th>
                  <th scope="col" {...off(at >= 4)}>
                    Shapley value
                  </th>
                </tr>
              </thead>
              <tbody>
                {v.words.map((w, i) => (
                  <tr key={w}>
                    <th scope="row">{w}</th>
                    <td>{signed(v.gains[i][0])}</td>
                    <td>{signed(v.gains[i][1])}</td>
                    <td {...off(at >= 3)}>{signed(v.gainSum[i])}</td>
                    <td {...off(at >= 4)}>{signed(v.shap[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
        <div className="u823-panel" data-on={panel === 3 ? "" : undefined} aria-hidden={panel === 3 ? undefined : "true"}>
          <ValueBars groups={[shap.group]} max={BAR_MAX} bracket={shap.bracket} label="Shapley values against the shift" animate={animate} />
          <div {...off(at >= 6)}>
            <ValueBars groups={[occ.group]} max={BAR_MAX} bracket={occ.bracket} label="Occlusion scores against the shift" animate={animate} />
          </div>
        </div>
      </div>
    </div>
  );
}
