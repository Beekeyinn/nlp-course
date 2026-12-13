// 8.3.2 figures: two confusion tables, selection rates, hit and false-alarm rates, the verdict panel, forced FPR, a perfect model, a model card, a decision card; data flow of a group comparison.
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { D, compare, fairFacts } from "../facts/fair.js";
import { bar, box, chip, edge, flowFigure, math, numIn, packet, stageFigure } from "./stage.js";

const d2 = (x) => fmt(x, 2);
const f4 = (x) => fmt(x, 4);
const gap = (x) => `${x < 0 ? "-" : ""}${fmt(Math.abs(x), 4)}`;
const LEGEND = [
  { t: "correct decision", cls: "is-match" },
  { t: "error", cls: "is-miss" },
];

const tableGrid = (id, name, t) => ({
  id,
  caption: `Group ${name}`,
  head: ["", "Predicted yes", "Predicted no"],
  rows: [
    ["Truly qualified", { t: int(t.tp), sub: "TP", cls: "is-match" }, { t: int(t.fn), sub: "FN", cls: "is-miss" }],
    ["Not qualified", { t: int(t.fp), sub: "FP", cls: "is-miss" }, { t: int(t.tn), sub: "TN", cls: "is-match" }],
  ],
});

const VERDICT_LEGEND = [
  { t: "criterion holds", cls: "is-match" },
  { t: "criterion fails", cls: "is-miss" },
];

const verdict = (ok) => ({ t: ok === null ? "undefined" : ok ? "holds" : "fails", cls: ok ? "is-match" : "is-miss" });

function states() {
  const { exam: e, perfect: p, imp } = fairFacts();
  const ratio = e.gaps.disparateImpact;
  return [
    { legend: LEGEND, rows: [{ grid: tableGrid("ga", "A", e.a) }, { grid: tableGrid("gb", "B", e.b) }] },
    {
      rows: [
        { bars: [bar("Selection rate, group A", e.ra.selection, { d: 2 }), bar("Selection rate, group B", e.rb.selection, { d: 2 }), bar("Gap A - B", e.gaps.demographicParity, { d: 2, cls: "is-out" })] },
        { bars: [bar("Ratio B / A", ratio, { d: 2, ticks: [{ at: 0.8, label: "0.8 line" }] })] },
      ],
      note: `Selection = (TP + FP) / n: A ${d2(e.ra.selection)}, B ${d2(e.rb.selection)}. Ratio = B / A; the tick is at 0.8.`,
    },
    {
      rows: [
        { label: "Among the truly qualified: found (TPR)", bars: [bar("TPR, group A", e.ra.tpr, { d: 2 }), bar("TPR, group B", e.rb.tpr, { d: 2 }), bar("Gap A - B", e.gaps.equalOpportunity, { d: 2, cls: "is-out" })] },
        { label: "Among the not qualified: wrongly flagged (FPR)", bars: [bar("FPR, group A", e.ra.fpr, { d: 4 }), bar("FPR, group B", e.rb.fpr, { d: 4 }), bar("Gap A - B", e.gaps.fprGap, { d: 4, cls: "is-out" })] },
      ],
    },
    {
      legend: VERDICT_LEGEND,
      rows: [
        { bars: [bar("PPV, group A", e.ra.ppv, { d: 2 }), bar("PPV, group B", e.rb.ppv, { d: 2 })] },
        {
          grid: {
            id: "verdict",
            caption: `Each gap against a tolerance of ${plain(e.tol)}`,
            head: ["Criterion", "Gap A - B", "Verdict"],
            rows: [
              ["Demographic parity", gap(e.gaps.demographicParity), verdict(e.ok.demographicParity)],
              ["Equal opportunity", gap(e.gaps.equalOpportunity), verdict(e.ok.equalOpportunity)],
              ["Equalised odds", gap(e.gaps.equalisedOdds), verdict(e.ok.equalisedOdds)],
              ["Predictive parity", gap(e.gaps.predictiveParity), verdict(e.ok.predictiveParity)],
            ],
          },
        },
      ],
    },
    {
      rows: [
        { label: `TPR = PPV = ${plain(imp.tpr)}`, chips: [chip(`base rate ${plain(imp.baseA)}`, "is-cand", "group A", "bA"), chip(`base rate ${plain(imp.baseB)}`, "is-ref", "group B", "bB")] },
        { bars: [bar(`Forced FPR, base rate ${plain(imp.baseA)}`, imp.fprA, { d: 4 }), bar(`Forced FPR, base rate ${plain(imp.baseB)}`, imp.fprB, { d: 4 })] },
      ],
    },
    {
      rows: [
        { label: "No errors at all", bars: [bar("Base rate, group A", p.ra.base, { d: 2 }), bar("Base rate, group B", p.rb.base, { d: 2 })] },
        { bars: [bar("Selection rate, group A", p.ra.selection, { d: 2 }), bar("Selection rate, group B", p.rb.selection, { d: 2 }), bar("Gap A - B", p.gaps.demographicParity, { d: 2, cls: "is-out" })] },
      ],
      note: `Selection gap A - B = ${d2(p.gaps.demographicParity)}; base-rate gap A - B = ${d2(p.ra.base - p.rb.base)}.`,
    },
    {
      rows: [
        {
          grid: {
            id: "docs",
            caption: "What each document records",
            head: ["Document", "Contents"],
            rows: [
              ["Model card", "intended use, training data, metrics by group, known limits"],
              ["Datasheet", "how the data set was collected and for whom"],
              ["Accountability line", "who is answerable for publishing the output"],
            ],
          },
        },
      ],
    },
    {
      rows: [
        {
          grid: {
            id: "pick",
            caption: "Pick the metric that matches the harm",
            head: ["Harm", "Metric to watch"],
            rows: [
              ["A qualified person is missed", "equal opportunity (TPR gap)"],
              ["A person is wrongly flagged", "false positive rate gap"],
              ["Access to the positive outcome", "demographic parity"],
              ["A yes cannot be trusted", "predictive parity"],
            ],
          },
        },
        { label: "No single number shows", chips: [chip("biased labels", "is-miss", "", "n1"), chip("tiny groups", "is-miss", "", "n2"), chip("people in several groups", "is-miss", "", "n3")] },
      ],
    },
  ];
}

export const fairFigure = stageFigure(states);

// ---- data flow: two tables to a verdict per criterion (editable counts) ----
export const FAIR_FLOW_LABELS = D.flow.map((x) => x.label);

const FIELDS = [["A", "tp"], ["A", "fp"], ["A", "fn"], ["A", "tn"], ["B", "tp"], ["B", "fp"], ["B", "fn"], ["B", "tn"]];
const key = (g, k) => `${g}_${k}`;
const tables = (s) => ({ a: { tp: s.A_tp, fp: s.A_fp, fn: s.A_fn, tn: s.A_tn }, b: { tp: s.B_tp, fp: s.B_fp, fn: s.B_fn, tn: s.B_tn } });
const run = (s) => compare(tables(s).a, tables(s).b, s.tol);

export function fairFlowSpec() {
  const boxes = [
    box("tab", "Two confusion tables", 0, 0, (s) => math(T`TP,\ FP,\ FN,\ TN`, "the four outcome counts, once per group.", { "group A": `TP ${s.A_tp}, FP ${s.A_fp}, FN ${s.A_fn}, TN ${s.A_tn}`, "group B": `TP ${s.B_tp}, FP ${s.B_fp}, FN ${s.B_fn}, TN ${s.B_tn}` })),
    box("rate", "Group rates", 1, 0, (s) => {
      const r = run(s);
      return math(T`\text{sel}=\tfrac{TP+FP}{n},\ \text{TPR}=\tfrac{TP}{TP+FN},\ \text{FPR}=\tfrac{FP}{FP+TN},\ \text{PPV}=\tfrac{TP}{TP+FP}`, "each rate divides by the group it asks about.", { "selection A, B": `${f4(r.ra.selection)}, ${f4(r.rb.selection)}`, "TPR A, B": `${f4(r.ra.tpr)}, ${f4(r.rb.tpr)}`, "FPR A, B": `${f4(r.ra.fpr)}, ${f4(r.rb.fpr)}`, "PPV A, B": `${f4(r.ra.ppv)}, ${f4(r.rb.ppv)}` });
    }),
    box("gap", "Gaps A minus B", 2, 0, (s) => {
      const r = run(s);
      return math(T`\Delta=\text{rate}_A-\text{rate}_B`, "subtract group B's rate from group A's, so the sign says who is ahead.", { "demographic parity": r.gaps.demographicParity, "equal opportunity": r.gaps.equalOpportunity, "FPR gap": r.gaps.fprGap, "predictive parity": r.gaps.predictiveParity });
    }),
    box("tol", "Check tolerance", 3, 0, (s) => {
      const r = run(s);
      const v = (x) => (x === null ? "undefined" : x ? "holds" : "fails");
      return math(T`|\Delta|\le\varepsilon,\qquad \tfrac{\min(s_A,s_B)}{\max(s_A,s_B)}\ge 0.8`, "a criterion holds when its gap is within the tolerance; the four-fifths test uses the ratio.", { tolerance: s.tol, "demographic parity": v(r.ok.demographicParity), "equal opportunity": v(r.ok.equalOpportunity), "equalised odds": v(r.ok.equalisedOdds), "predictive parity": v(r.ok.predictiveParity), "four-fifths": v(r.ok.fourFifths) });
    }),
  ];
  const edges = [edge("tab", "rate", () => "8 counts"), edge("rate", "gap", () => "4 rates x 2"), edge("gap", "tol", () => "4 gaps")];
  const steps = (s) => {
    const r = run(s);
    return [
      { caption: D.flow[0].caption, active: ["tab"], packets: [packet("tab>rate", D.flow[0].packet)], values: { "group A": `TP ${s.A_tp}, FP ${s.A_fp}, FN ${s.A_fn}, TN ${s.A_tn}`, "group B": `TP ${s.B_tp}, FP ${s.B_fp}, FN ${s.B_fn}, TN ${s.B_tn}` } },
      { caption: D.flow[1].caption, active: ["rate"], packets: [packet("rate>gap", D.flow[1].packet)], values: { "selection A, B": `${f4(r.ra.selection)}, ${f4(r.rb.selection)}`, "TPR A, B": `${f4(r.ra.tpr)}, ${f4(r.rb.tpr)}` } },
      { caption: D.flow[2].caption, active: ["gap"], packets: [packet("gap>tol", D.flow[2].packet)], values: { "demographic parity": r.gaps.demographicParity, "equal opportunity": r.gaps.equalOpportunity, "predictive parity": r.gaps.predictiveParity } },
      { caption: D.flow[3].caption, active: ["tol"], packets: [], values: { tolerance: s.tol, "four-fifths ratio": r.gaps.disparateImpact } },
    ];
  };
  const fields = FIELDS.map(([g, k]) => numIn(`${g}: ${k.toUpperCase()}`, key(g, k), { min: 0, step: 1, integer: true })).concat(numIn("Tolerance", "tol", { min: 0, max: 1, step: 0.01 }));
  const initial = () => {
    const t = D.tables.exam;
    return { A_tp: t.A.tp, A_fp: t.A.fp, A_fn: t.A.fn, A_tn: t.A.tn, B_tp: t.B.tp, B_fp: t.B.fp, B_fn: t.B.fn, B_tn: t.B.tn, tol: D.tolerance };
  };
  return { initial, fields, spec: { boxes, edges, steps } };
}

export const fairFlow = flowFigure(fairFlowSpec());
