import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import OutcomeTable from "./outcome-table.jsx";
import { cap, WORD } from "../../subjects/u8-shared.js";
import "./u8-1-1-intuition.css";

const LAST = 7;
const TP_MIX = 30; // percent ink on a class's true positives; Matrix lowers it if the label would fail 4.5:1
const EDGE_MIX = 12; // percent ink on the rest of its row and column

// op = what the box does (until its step is reached); out = its live result; lines = the stage's values in its dialog.
// `at` = the step that reaches the box, since the three class steps share one box.
const STAGES = [
  { id: "count", label: "Counts", at: 0, op: "count outcomes", out: "TP {{ent.tp}}, FP {{ent.fp}}, FN {{ent.fn}}", lines: ["Returned: {{entity.found}}.", "Correct: {{ent.tp}}.", "Missed: {{entity.missed}}.", "TP {{ent.tp}}, FP {{ent.fp}}, FN {{ent.fn}}."] },
  { id: "prec", label: "Precision", at: 1, op: "divide", out: "{{n.ent.precision}}", lines: ["TP = {{ent.tp}}, FP = {{ent.fp}}.", "P = {{ent.tp}} / {{ent.returned}} = {{n.ent.precision}}."] },
  { id: "rec", label: "Recall", at: 2, op: "divide", out: "{{n.ent.recall}}", lines: ["TP = {{ent.tp}}, FN = {{ent.fn}}.", "R = {{ent.tp}} / {{ent.real}} = {{n.ent.recall}}."] },
  { id: "f1", label: "F1", at: 3, op: "harmonic mean", out: "{{f.ent.f}}", lines: ["P = {{n.ent.precision}}, R = {{n.ent.recall}}.", "F1 = {{n.ent.twoPR}} / {{n.ent.sumPR}} = {{f.ent.f}}."] },
  {
    id: "cls",
    label: "Per class",
    row: 1,
    col: 0,
    at: 4,
    op: "one class at a time",
    out: "{{conf.k}} classes",
    lines: [
      "Class {{conf.cls.0.name}}: TP {{conf.cls.0.tp}}, FP {{conf.cls.0.fp}}, FN {{conf.cls.0.fn}}, F1 {{f.conf.cls.0.f}}.",
      "Class {{conf.cls.1.name}}: TP {{conf.cls.1.tp}}, FP {{conf.cls.1.fp}}, FN {{conf.cls.1.fn}}, F1 {{n.conf.cls.1.f}}.",
      "Class {{conf.cls.2.name}}: TP {{conf.cls.2.tp}}, FP {{conf.cls.2.fp}}, FN {{conf.cls.2.fn}}, F1 {{f.conf.cls.2.f}}.",
    ],
  },
  { id: "macro", label: "Macro F1", row: 1, col: 1, at: 7, op: "mean of class F1", out: "{{f.conf.macro.f}}", lines: ["Class F1: {{t.conf.f1s}}.", "Macro F1 = {{f.conf.macro.f}}.", "Accuracy = {{n.conf.accuracy}}."] },
];

// Packet on each arrow = the live values handed to the next box. The class matrix is a new input, so it starts its own group.
const edge = (id, a, b, packet) => ({ id, source: a, target: b, packet });
const EDGES = [
  edge("e0", "count", "prec", "TP {{ent.tp}}, FP {{ent.fp}}"),
  edge("e1", "prec", "rec", "TP {{ent.tp}}, FN {{ent.fn}}"),
  edge("e2", "rec", "f1", "P {{n.ent.precision}}, R {{n.ent.recall}}"),
  edge("e4", "cls", "macro", "class F1 scores"),
];
const GROUPS = [
  { id: "tagger", label: "The worked tagger", nodeIds: ["count", "prec", "rec", "f1"] },
  { id: "matrix", label: "The class matrix", nodeIds: ["cls", "macro"] },
];

// Lit boxes and arrows per step; the three class steps keep the same box lit.
const ACTIVE = { 0: ["count"], 1: ["e0", "prec"], 2: ["e1", "rec"], 3: ["e2", "f1"], 4: ["cls"], 5: ["cls"], 6: ["cls"], 7: ["e4", "macro"] };

// One tagger step: the outcome table with one cell marked, then the arithmetic with live values.
function Tagger({ mark, line, v }) {
  return (
    <div className="u811s-stack">
      <OutcomeTable caption="Tagger outcome counts: truth down the side, prediction across the top" counts={{ tp: v.ent.tp, fp: v.ent.fp, fn: v.ent.fn }} tnLabel="not counted" mark={mark ?? null} />
      <p className="u811s-line">{line}</p>
    </div>
  );
}

// One class step: the matrix with the class's row and column tinted and its true positives boxed.
function ClassStep({ k, v }) {
  const { conf } = v;
  const me = conf.cls[k];
  const names = conf.cls.map((c) => c.name);
  const role = (i, j) => (i === k && j === k ? `, true positive of class ${me.name}` : i === k ? `, false negative of class ${me.name}` : j === k ? `, false positive of class ${me.name}` : "");
  const rows = names.map((rn, i) => ({
    label: `True ${rn}`,
    cells: names.map((_, j) => (
      <span className="u811s-cell" data-tp={i === k && j === k ? "" : undefined}>
        {conf.matrix[i][j]}
        <span className="sr-only">{role(i, j)}</span>
      </span>
    )),
    fills: names.map((_, j) => (i === k && j === k ? { concept: "ink", mix: TP_MIX } : i === k || j === k ? { concept: "ink", mix: EDGE_MIX } : undefined)),
  }));
  return (
    <div className="u811s-stack">
      <div className="u811s-grid">
        <Matrix caption={`${cap(WORD[conf.k])}-class counts: true class down the side, predicted class across the top`} corner="True class" columns={names.map((x) => `Predicted ${x}`)} rows={rows} />
      </div>
      <p className="u811s-legend">Boxed: true positives. Shaded: same row and column.</p>
      <p className="u811s-line">{`Class ${me.name}: precision ${v.f.conf.cls[k].precision}, recall ${v.n.conf.cls[k].recall}, F1 ${v.f.conf.cls[k].f}.`}</p>
    </div>
  );
}

// One panel per step. Every panel is laid out in the same cell, so the cell keeps the height of the tallest.
function panels(v, animate) {
  const { ent, conf, n, f } = v;
  const bars = [
    ...conf.cls.map((c, i) => ({ label: `Class ${c.name} F1`, value: c.f, text: f.conf.cls[i].f })),
    { label: "Macro F1", value: conf.macro.f, text: f.conf.macro.f, mark: "mean" },
    { label: "Accuracy", value: conf.accuracy, text: n.conf.accuracy },
  ];
  const at = conf.cls.length; // bar index of Macro F1; Accuracy follows
  return [
    <Tagger key="count" mark="tp" v={v} line={`Returned ${v.entity.found}, right ${ent.tp}, missed ${v.entity.missed}.`} />,
    <Tagger key="prec" mark="fp" v={v} line={`P = ${ent.tp} / ${ent.returned} = ${n.ent.precision}`} />,
    <Tagger key="rec" mark="fn" v={v} line={`R = ${ent.tp} / ${ent.real} = ${n.ent.recall}`} />,
    <Tagger key="f1" v={v} line={`F1 = ${n.ent.twoPR} / ${n.ent.sumPR} = ${f.ent.f}`} />,
    <ClassStep key="a" k={0} v={v} />,
    <ClassStep key="b" k={1} v={v} />,
    <ClassStep key="c" k={2} v={v} />,
    <ValueBars key="macro" groups={[{ bars }]} bracket={{ from: at, to: at + 1, text: n.conf.gap, word: "gap" }} max={1} label="Class F1 scores, their macro mean and the accuracy" animate={animate} />,
  ];
}

/** See-it figure for 8.1.1: the worked tagger through four stages, then the three-class matrix class by class and the macro F1. */
export default function See811({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const list = panels(values, animate);
  return (
    <div className="u811s">
      <StageFlow stages={STAGES} edges={EDGES} groups={GROUPS} step={at} active={ACTIVE} values={values} animate={animate} label={`Precision, recall and F1 of the worked tagger and the macro F1 of the class matrix, ${WORD[STAGES.length]} stages`} />
      {/* One cell holds every panel, so the controls above and below never move. */}
      <div className="u811s-panels">
        {list.map((p, i) => (
          <div key={i} className="u811s-panel" data-on={i === at ? "" : undefined} aria-hidden={i === at ? undefined : "true"}>
            {p}
          </div>
        ))}
      </div>
    </div>
  );
}
