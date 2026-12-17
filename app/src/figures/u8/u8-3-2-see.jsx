import { useMemo } from "react";
import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import OutcomeTable from "./outcome-table.jsx";
import { cap, minusTree, signed, WORD } from "../../subjects/u8-shared.js";
import "./u8-3-2-intuition.css";

const LAST = 3;

// op = what the box does; out = its live result; lines = the stage's values in its dialog.
const STAGES = [
  { id: "tables", label: "Two confusion tables", op: "count the outcomes", out: "{{exam.rA.n}} and {{exam.rB.n}} people", lines: ["Group A: {{t.exam.A}}", "Group B: {{t.exam.B}}"] },
  {
    id: "rates",
    label: "Group rates",
    op: "divide",
    out: "selection {{n.exam.rA.selection}}, {{n.exam.rB.selection}}",
    lines: [
      "Selection: {{n.exam.rA.selection}} and {{n.exam.rB.selection}}",
      "True positive rate: {{n.exam.rA.tpr}} and {{n.exam.rB.tpr}}",
      "False positive rate: {{n.exam.rA.fpr}} and {{n.exam.rB.fpr}}",
      "Precision: {{n.exam.rA.ppv}} and {{n.exam.rB.ppv}}",
    ],
  },
  {
    id: "gaps",
    label: "Gaps A minus B",
    op: "subtract",
    out: "DP {{n.exam.gaps.demographicParity}}, EO {{n.exam.gaps.equalOpportunity}}",
    lines: [
      "Demographic parity: {{n.exam.rA.selection}} - {{n.exam.rB.selection}} = {{n.exam.gaps.demographicParity}}",
      "Equal opportunity: {{n.exam.rA.tpr}} - {{n.exam.rB.tpr}} = {{n.exam.gaps.equalOpportunity}}",
      "False positive rate: {{n.exam.rA.fpr}} - {{n.exam.rB.fpr}} = {{n.exam.gaps.fprGap}}",
      "Predictive parity: {{n.exam.rA.ppv}} - {{n.exam.rB.ppv}} = {{n.exam.gaps.predictiveParity}}",
    ],
  },
  {
    id: "check",
    label: "Check tolerance",
    op: "compare each gap",
    out: "{{exam.passN}} of {{exam.criteria}} criteria pass",
    lines: [
      "Tolerance: {{n.tol}}",
      "Demographic parity {{n.exam.gaps.demographicParity}}: {{t.exam.v.dp}}",
      "Equal opportunity {{n.exam.gaps.equalOpportunity}}: {{t.exam.v.eo}}",
      "Equalised odds {{n.exam.gaps.equalisedOdds}}: {{t.exam.v.eodds}}",
      "Predictive parity {{n.exam.gaps.predictiveParity}}: {{t.exam.v.pp}}",
      "Four-fifths ratio {{n.exam.gaps.disparateImpact}}: {{t.exam.v.ff}}",
    ],
  },
];

// Packet on each arrow = what the next box receives.
const PACKETS = ["two tables", "rates per group", "gaps A minus B"];

// One panel per step. Each is static, so the shared cell height never changes.
function panels(v) {
  const { exam: e, n, t } = v;
  const bar = (label, gap) => ({ label, value: Math.abs(gap), text: signed(gap) });
  const rates = [
    ["Selection rate", "selection"],
    ["True positive rate", "tpr"],
    ["False positive rate", "fpr"],
    ["Precision", "ppv"],
  ];
  const checks = [
    ["Demographic parity", "demographicParity", "dp", `within ${n.tol}`],
    ["Equal opportunity", "equalOpportunity", "eo", `within ${n.tol}`],
    ["Equalised odds", "equalisedOdds", "eodds", `within ${n.tol}`],
    ["Predictive parity", "predictiveParity", "pp", `within ${n.tol}`],
    ["Four-fifths ratio", "disparateImpact", "ff", `at least ${n.rule.fourFifths}`],
  ];
  return [
    <div key="tables" className="u832-pair">
      <OutcomeTable caption="Group A, shading scaled within this table" counts={e.A} />
      <OutcomeTable caption="Group B, shading scaled within this table" counts={e.B} />
    </div>,
    <div key="rates">
      <Matrix
        caption="Group rates from the two tables"
        corner="Rate"
        columns={["Group A", "Group B"]}
        rows={rates.map(([label, k]) => ({ label, cells: [n.exam.rA[k], n.exam.rB[k]] }))}
      />
    </div>,
    <ValueBars
      key="gaps"
      groups={[
        {
          title: "Gap, group A minus group B (the bar shows its size)",
          bars: [
            bar("Demographic parity", e.gaps.demographicParity),
            bar("Equal opportunity", e.gaps.equalOpportunity),
            bar("False positive rate", e.gaps.fprGap),
            bar("Equalised odds, the larger of the two rate gaps", e.gaps.equalisedOdds),
            bar("Predictive parity", e.gaps.predictiveParity),
          ],
        },
      ]}
      label="Gaps between group A and group B"
    />,
    <div key="check">
      <Matrix
        caption={`Each gap against the tolerance ${n.tol}, and the ratio against ${n.rule.fourFifths}`}
        corner="Criterion"
        columns={["Value", "Limit", "Result"]}
        rows={checks.map(([label, k, w, limit]) => ({ label, cells: [n.exam.gaps[k], limit, <span key="r" className="u832-word">{cap(t.exam.v[w])}</span>] }))}
      />
    </div>,
  ];
}

/** See-it figure for 8.3.2: the worked tables through four stages, with the tables, rates, gaps and verdicts drawn beneath the flow. */
export default function See832({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const list = panels(values);
  const shown = useMemo(() => minusTree(values), [values]); // dialogs and boxes print a true minus
  return (
    <div className="u832-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={shown} animate={animate} label={`Fairness criteria from two confusion tables, ${WORD[STAGES.length]} stages`} />
      {/* One cell holds every panel, so the controls above and below never move. */}
      <div className="u832-panels">
        {list.map((p, i) => (
          <div key={i} className="u832-panel" data-on={i === at ? "" : undefined} aria-hidden={i === at ? undefined : "true"}>
            {p}
          </div>
        ))}
      </div>
    </div>
  );
}
