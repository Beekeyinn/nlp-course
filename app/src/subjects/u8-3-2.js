// 8.3.2 binding (takes loaded text subject): raw numbers top level, display strings under values.f (4 dp),
// values.n (trimmed) and values.t (words). Every number comes from js/core.
import { fairnessGaps, groupRates, impliedFpr, tableAtThreshold, withinTolerance } from "../../../js/core/ethics.js";
import { fmtTree } from "./fmt-tree.js";
import { stops, trim4 } from "./u8-shared.js";

const tab = (t) => `TP ${t.tp}, FP ${t.fp}, FN ${t.fn}, TN ${t.tn}`;
const NAMES = {
  demographicParity: "demographic parity",
  equalOpportunity: "equal opportunity",
  equalisedOdds: "equalised odds",
  predictiveParity: "predictive parity",
  fourFifths: "the four-fifths rule",
};
const KEYS = { demographicParity: "dp", equalOpportunity: "eo", equalisedOdds: "eodds", predictiveParity: "pp", fourFifths: "ff" };
const word = (ok) => (ok === null ? "undefined" : ok ? "passes" : "fails");
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export function bind(subject) {
  const D = subject.data;
  const tol = D.tolerance;
  const rule = { fourFifths: D.fourFifths };

  // Data rule must be the core rule: ratio at the value passes, a hair below fails.
  const edge = (r) => withinTolerance({ demographicParity: 0, equalOpportunity: 0, equalisedOdds: 0, predictiveParity: 0, disparateImpact: r }, tol).fourFifths;
  if (!edge(rule.fourFifths) || edge(rule.fourFifths - 0.01)) throw new Error("u8-3-2: data.fourFifths is not the core four-fifths rule");

  // Two tables -> rates (with yes and pos counts), gaps A minus B, verdicts.
  const compare = ({ A, B }) => {
    const gaps = fairnessGaps(A, B);
    const ok = withinTolerance(gaps, tol);
    const rate = (t) => ({ ...groupRates(t), yes: t.tp + t.fp, pos: t.tp + t.fn });
    return { A, B, rA: rate(A), rB: rate(B), gaps, ok: { ...ok, fprGap: Math.abs(gaps.fprGap) <= tol }, passN: Object.keys(NAMES).filter((k) => ok[k] === true).length, criteria: Object.keys(NAMES).length };
  };
  // Words for one comparison: verdict per criterion, who passes, who fails.
  const words = (c) => {
    const keys = Object.keys(NAMES);
    return {
      A: tab(c.A),
      B: tab(c.B),
      v: Object.fromEntries(keys.map((k) => [KEYS[k], word(c.ok[k])])),
      passes: list(keys.filter((k) => c.ok[k] === true).map((k) => NAMES[k])),
      fails: list(keys.filter((k) => c.ok[k] === false).map((k) => NAMES[k])),
    };
  };

  const exam = compare(D.tables.exam);
  const variant = compare(D.tables.variant);
  const perfect = compare(D.tables.perfect);
  const loan = compare(D.exam2.loan);

  // Four-fifths Check question: ratio, and the flipped ratio a wrong option quotes.
  const ratio = compare(D.ratioPair);
  ratio.flip = ratio.rA.selection / ratio.rB.selection;

  // Compute question: equal opportunity gap of the alternative tables, and the mistake behind each wrong option.
  const alt = compare(D.alt);
  alt.whole = alt.A.tp / alt.rA.n - alt.B.tp / alt.rB.n;
  alt.flip = fairnessGaps(alt.B, alt.A).equalOpportunity;
  const keyed = { dp: alt.gaps.demographicParity, right: alt.gaps.equalOpportunity, whole: alt.whole, flipped: alt.flip };

  // Threshold slider: both groups' tables, rates and gaps at every step.
  const T = D.slider.thr;
  const rows = stops(T).map((cut) => {
    const A = tableAtThreshold(D.scored.A.scores, D.scored.A.labels, cut);
    const B = tableAtThreshold(D.scored.B.scores, D.scored.B.labels, cut);
    return { cut, ...compare({ A, B }) };
  });
  const startAt = rows.findIndex((r) => r.cut === T.start);
  if (startAt < 0) throw new Error("u8-3-2: slider.thr.start is not a slider step");
  const thr = { min: T.min, max: T.max, step: T.step, rows, startAt, start: rows[startAt] };

  // Base-rate slider: forced FPR of group B, with group A fixed at its base rate.
  const { baseA, baseB, tpr, ppv } = D.impossibility;
  const S = D.slider.base;
  const fprA = impliedFpr(baseA, tpr, ppv);
  const fprRows = stops(S).map((base) => {
    const fpr = impliedFpr(base, tpr, ppv);
    if (!(fpr >= 0 && fpr <= 1)) throw new Error(`u8-3-2: forced FPR ${fpr} at base rate ${base} is not a rate`);
    return { base, fpr, gap: fprA - fpr };
  });
  const baseAt = fprRows.findIndex((r) => r.base === baseB);
  if (baseAt < 0) throw new Error("u8-3-2: impossibility.baseB is not a base-rate slider step");
  const imp = {
    baseA,
    baseB,
    tpr,
    ppv,
    pOdds: (1 - ppv) / ppv,
    oddsA: baseA / (1 - baseA),
    oddsB: baseB / (1 - baseB),
    fprA,
    fprB: impliedFpr(baseB, tpr, ppv),
    rows: fprRows,
    min: S.min,
    max: S.max,
    step: S.step,
    startAt: baseAt,
  };

  const raw = {
    tol,
    rule,
    exam,
    variant,
    perfect,
    loan,
    ratio,
    alt,
    imp,
    thr,
    // Exam checkers: the numbers each answer box expects, in the order its label names them.
    exSelect: [exam.rA.selection, exam.rB.selection, exam.gaps.demographicParity],
    exTpr: [exam.rA.tpr, exam.rB.tpr, exam.gaps.equalOpportunity],
    exFpr: [exam.gaps.fprGap, exam.gaps.predictiveParity],
    exVariantDpEo: [variant.gaps.demographicParity, variant.gaps.equalOpportunity],
    exVariantPp: variant.gaps.predictiveParity,
    exForced: [imp.fprA, imp.fprB],
    exLoanSelect: [loan.rA.selection, loan.rB.selection, loan.gaps.demographicParity],
    exLoanTpr: [loan.rA.tpr, loan.rB.tpr, loan.gaps.equalOpportunity],
    exLoanPpRatio: [loan.gaps.predictiveParity, loan.gaps.disparateImpact],
  };

  const t = { exam: words(exam), variant: words(variant), loan: words(loan) };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { groupA: tab(alt.A), groupB: tab(alt.B) },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { groupA: "group A", groupB: "group B" },
    },
  };
}
