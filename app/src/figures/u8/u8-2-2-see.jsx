import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { heat } from "../heat.js";
import { WORD } from "../../subjects/u8-shared.js";
import "./u8-2-2-intuition.css";

const LAST = 6;
const GAP = 110;
const INK = 40; // percent ink at the largest cell

// op = job before step; out = live result; lines = dialog values. Lane 0 = confusion matrix, lane 1 = attention.
const STAGES = [
  { id: "emails", label: "Emails", width: 150, op: "list the labels", out: "{{conf.total}} emails", lines: ["True: {{conf.truth}}", "Predicted: {{conf.pred}}", "The emails are illustrative."] },
  { id: "counts", label: "Counts", width: 150, op: "count each pair", out: "{{t.conf.counts}}", lines: ["Counts: {{t.conf.counts}}"] },
  {
    id: "rows",
    label: "Row shares",
    width: 150,
    op: "divide each row",
    out: "diagonal {{n.conf.rows.0.0}}, {{n.conf.rows.1.1}}",
    lines: ["Row sums: {{conf.rowSums.0}} and {{conf.rowSums.1}}", "Row shares: {{t.conf.rows}}"],
  },
  { id: "scores", label: "Scores", row: 1, col: 0, width: 150, op: "query times key", out: "{{t.att.scores}}", lines: ["Q = {{t.att.Q}}", "K = {{t.att.K}}", "Scores = {{t.att.scores}}"] },
  { id: "scale", label: "Scale", row: 1, col: 1, width: 150, op: "÷ square root", out: "÷ {{f.att.sqrtDk}}", lines: ["Key length {{att.dk}}, scale {{f.att.sqrtDk}}", "Row 1: {{t.att.scaled0}}"] },
  {
    id: "softmax",
    label: "Softmax",
    row: 1,
    col: 2,
    width: 150,
    op: "turn into shares",
    out: "{{t.att.w0}}",
    lines: ["exp({{n.att.scaled.0.0}}) = {{n.att.exps.0}}", "exp({{n.att.scaled.0.1}}) = {{n.att.exps.1}}", "Sum = {{n.att.expSum}}", "Weights = {{t.att.w0}}"],
  },
  { id: "output", label: "Output", row: 1, col: 3, width: 150, op: "weights times V", out: "{{t.att.out0}}", lines: ["V = {{t.att.Vm}}", "Output row 1 = {{t.att.out0}}", "With rounded weights: {{t.att.rounded0}}"] },
];

// Packet on each arrow = live value handed on. at = step that lights it.
const edge = (a, b, packet, at) => ({ id: `${a}-${b}`, source: a, target: b, packet, at });
const EDGES = [
  edge("emails", "counts", "label pairs", 1),
  edge("counts", "rows", "counts", 2),
  edge("scores", "scale", "scores", 4),
  edge("scale", "softmax", "scaled scores", 5),
  edge("softmax", "output", "weights", 6),
];
const GROUPS = [
  { id: "conf", label: "A confusion matrix", nodeIds: ["emails", "counts", "rows"] },
  { id: "att", label: "An attention map", nodeIds: ["scores", "scale", "softmax", "output"] },
];
const ACTIVE = [["emails"], ["emails-counts", "counts"], ["counts-rows", "rows"], ["scores"], ["scores-scale", "scale"], ["scale-softmax", "softmax"], ["softmax-output", "output"]];

// grey ink share of the largest value: never a hue
const grey = (x, max) => ({ concept: "ink", mix: max > 0 ? Math.max(0, Math.round((x / max) * INK)) : 0 });
const maxOf = (M) => Math.max(...M.flat());

// One panel per step. Each is static, so the shared cell height never changes.
function panels(v) {
  const { conf, att, n } = v;
  const heads = conf.classes.map((c) => `Predicted ${c}`);
  const trueRows = (cells, fills) => conf.classes.map((c, i) => ({ label: `True ${c}`, cells: cells[i], fills: fills?.[i] }));
  const mx = maxOf(conf.counts);
  const keys = att.tokens.map((k) => `Key: ${k}`);
  const queries = (cells, fills) => att.tokens.map((k, i) => ({ label: k, cells: cells[i], fills: fills?.[i] }));
  const best = att.weights[0].indexOf(Math.max(...att.weights[0]));
  const sc = maxOf(att.scores);
  const sd = maxOf(att.scaled);
  return [
    <ul key="emails" className="u822-pairs" role="list" aria-label="True and predicted label of each email">
      {conf.pairs.map((p, i) => (
        <li key={i} className="u822-pair">
          <span className="u822-no">{i + 1}</span>
          <span>{`true ${p.truth}, predicted ${p.pred}`}</span>
        </li>
      ))}
    </ul>,
    <Matrix key="counts" caption="Counts of true against predicted label" corner="True class" columns={heads} rows={trueRows(n.conf.counts, conf.counts.map((r) => r.map((x) => grey(x, mx))))} />,
    <div key="rows" className="u822-panel-body">
      <Matrix caption="Row shares: each row divided by its total" corner="True class" columns={heads} rows={trueRows(n.conf.rows, conf.rows.map((r) => r.map((x) => grey(x, 1))))} />
      <p className="u822-line">Each row adds up to {n.conf.rowShareSums.join(" and ")}.</p>
    </div>,
    <div key="scores" className="u822-panel-body">
      <p className="u822-line">Queries Q = {v.t.att.Q}, keys K = {v.t.att.K}, key length {att.dk}.</p>
      <Matrix caption="Scores: each query against each key" corner="Query token" columns={keys} rows={queries(n.att.scores, att.scores.map((r) => r.map((x) => grey(x, sc))))} />
    </div>,
    <Matrix key="scaled" caption="Scores divided by the square root of the key length" corner="Query token" columns={keys} rows={queries(n.att.scaled, att.scaled.map((r) => r.map((x) => grey(x, sd))))} />,
    <div key="weights" className="u822-panel-body">
      <Matrix
        caption="Attention weights after the softmax"
        corner="Query token"
        columns={keys}
        rows={queries(n.att.weights, att.weights.map((r) => r.map((x) => ({ concept: "c-w", mix: heat(x) }))))}
        highlight={{ row: 0, col: best }}
      />
      <p className="u822-line">Each row adds up to {n.att.rowSums.join(" and ")}.</p>
    </div>,
    <div key="output" className="u822-panel-body">
      <p className="u822-line">Value rows V = {v.t.att.Vm}. Output for token 1, exact: {v.t.att.out0}. With the weights rounded to four decimals first: {v.t.att.rounded0}.</p>
      <Matrix caption="Output: weights times V" corner="Query token" columns={["Dimension 1", "Dimension 2"]} rows={queries(n.att.output)} />
    </div>,
  ];
}

/** See-it figure for 8.2.2: the emails into row shares, then the tokens into an attention output, with the matrices beneath the flow. */
export default function See822({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const list = panels(values);
  return (
    <div className="u822-see">
      <StageFlow stages={STAGES} edges={EDGES} groups={GROUPS} active={ACTIVE} step={at} values={values} gap={GAP} animate={animate} label={`A confusion matrix, then an attention map, ${WORD[STAGES.length]} stages`} />
      <p className="u822-note">Illustrative: the emails and the {WORD[values.att.tokens.length]} tokens are chosen for the demo.</p>
      {/* One cell holds every panel, so the controls above and below never move. */}
      <div className="u822-panels">
        {list.map((p, i) => (
          <div key={i} className="u822-panel" data-on={i === at ? "" : undefined} aria-hidden={i === at ? undefined : "true"}>
            {p}
          </div>
        ))}
      </div>
    </div>
  );
}
