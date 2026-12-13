// 8.3.2 fairness: group rates, gaps and the prose that quotes them. Pure (no DOM); math from core/ethics.js.
import { fairnessGaps, groupRates, impliedFpr, withinTolerance } from "../../../core/ethics.js";
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { subject } from "../text/u8-3-2.js";

export const D = subject.data;
const d2 = (x) => fmt(x, 2);
const f4 = (x) => fmt(x, 4);
const tab = (t) => `TP ${int(t.tp)}, FP ${int(t.fp)}, FN ${int(t.fn)}, TN ${int(t.tn)}`;

/** Rates, gaps and tolerance verdicts for any pair of confusion tables. */
export const compare = (a, b, tol = D.tolerance) => {
  const gaps = fairnessGaps(a, b);
  return { a, b, ra: groupRates(a), rb: groupRates(b), gaps, ok: withinTolerance(gaps, tol), tol };
};

export function fairFacts() {
  const t = D.tables;
  const { baseA, baseB, tpr, ppv } = D.impossibility;
  return {
    exam: compare(t.exam.A, t.exam.B),
    variant: compare(t.variant.A, t.variant.B),
    perfect: compare(t.perfect.A, t.perfect.B),
    imp: { baseA, baseB, tpr, ppv, fprA: impliedFpr(baseA, tpr, ppv), fprB: impliedFpr(baseB, tpr, ppv) },
  };
}

/** Theory points with live numbers: item index -> () => string[]. */
export function fairTheoryText(f) {
  const { exam: e, perfect: p, imp } = f;
  return {
    1: () => [
      "Selection rate is the share of a group getting a yes.",
      `Group A (${tab(e.a)}): ${d2(e.ra.selection)}. Group B (${tab(e.b)}): ${d2(e.rb.selection)}.`,
      `The parity gap is ${d2(e.ra.selection)} - ${d2(e.rb.selection)} = ${d2(e.gaps.demographicParity)}.`,
      `The ratio ${d2(e.rb.selection)} / ${d2(e.ra.selection)} = ${d2(e.gaps.disparateImpact)} is below the four-fifths rule of thumb, 0.8.`,
    ],
    2: () => [
      "Equal opportunity compares true positive rates: among people who truly qualify, are both groups found equally often?",
      `A: ${int(e.a.tp)}/${int(e.a.tp + e.a.fn)} = ${d2(e.ra.tpr)}; B: ${int(e.b.tp)}/${int(e.b.tp + e.b.fn)} = ${d2(e.rb.tpr)}; the gap is ${d2(e.gaps.equalOpportunity)}.`,
      `Equalised odds also compares false positive rates: A: ${int(e.a.fp)}/${int(e.a.fp + e.a.tn)} = ${d2(e.ra.fpr)}; B: ${int(e.b.fp)}/${int(e.b.fp + e.b.tn)} = ${f4(e.rb.fpr)}; the gap is ${f4(e.gaps.fprGap)}.`,
      `The larger gap, ${d2(e.gaps.equalisedOdds)}, sets the equalised-odds gap.`,
    ],
    3: () => [
      "Predictive parity compares precision, the share of positive decisions that are right.",
      `A: ${int(e.a.tp)}/${int(e.a.tp + e.a.fp)} = ${d2(e.ra.ppv)}; B: ${int(e.b.tp)}/${int(e.b.tp + e.b.fp)} = ${d2(e.rb.ppv)}. The gap is ${plain(e.gaps.predictiveParity, 4)}.`,
      "So here predictive parity holds exactly while demographic parity, equal opportunity and equalised odds all fail.",
      "Different criteria can disagree about the same model.",
    ],
    4: () => [
      "Base rates p differ between groups.",
      "If TPR and PPV are equal across groups, the FPR is forced.",
      `With TPR = PPV = ${plain(imp.tpr)}, a base rate of ${plain(imp.baseA)} forces FPR ${f4(imp.fprA)} and ${plain(imp.baseB)} forces ${d2(imp.fprB)}.`,
      "Equal PPV, TPR and FPR cannot all hold unless the classifier is perfect or the base rates match.",
    ],
    5: () => [
      "Suppose a classifier makes no errors.",
      `If ${int(p.a.tp)} of ${int(p.ra.n)} people in group A are truly positive and ${int(p.b.tp)} of ${int(p.rb.n)} in group B, selection rates are ${d2(p.ra.selection)} and ${d2(p.rb.selection)}.`,
      `So demographic parity fails by ${d2(p.gaps.demographicParity)} even though every decision is correct.`,
      "The gap comes from the groups, not from model error.",
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function fairPitfallText(f) {
  const { exam: e, perfect: p } = f;
  return {
    0: { 0: () => `Swapping the groups turns ${d2(e.gaps.demographicParity)} into -${d2(e.gaps.demographicParity)}. Always state which group is first.` },
    1: { 0: () => `${d2(e.gaps.demographicParity)} is a difference; ${d2(e.gaps.disparateImpact)} is a ratio. Do not compare a difference with the 0.8 four-fifths threshold.` },
    3: { 0: () => `In the example the predictive parity gap is ${plain(e.gaps.predictiveParity)}, yet the equal opportunity gap is ${d2(e.gaps.equalOpportunity)} and the FPR gap ${f4(e.gaps.fprGap)}.` },
    5: { 0: () => `With no errors at all the gap is still ${d2(p.gaps.demographicParity)} when base rates are ${d2(p.ra.base)} and ${d2(p.rb.base)}.` },
  };
}

/** Exam overrides: [item][part] = { answer, check? }, same order as subject.exam. */
export function fairExam(f) {
  const { exam: e, variant: v, imp } = f;
  const sel = (c) => `Selection A = ${int(c.a.tp + c.a.fp)} / ${int(c.ra.n)} = ${d2(c.ra.selection)}, selection B = ${int(c.b.tp + c.b.fp)} / ${int(c.rb.n)} = ${d2(c.rb.selection)}`;
  return [
    [
      { answer: `Selection A = (${int(e.a.tp)} + ${int(e.a.fp)}) / ${int(e.ra.n)} = ${d2(e.ra.selection)}. Selection B = (${int(e.b.tp)} + ${int(e.b.fp)}) / ${int(e.rb.n)} = ${d2(e.rb.selection)}. DP difference = ${d2(e.ra.selection)} - ${d2(e.rb.selection)} = ${d2(e.gaps.demographicParity)}.`, check: { label: "Selection rate A, selection rate B, DP difference (3 numbers)", expected: [e.ra.selection, e.rb.selection, e.gaps.demographicParity], tol: 0.005, steps: ["Selection rate = (TP + FP) / group size.", "Subtract B from A."] } },
      { answer: `TPR A = ${int(e.a.tp)} / (${int(e.a.tp)} + ${int(e.a.fn)}) = ${d2(e.ra.tpr)}. TPR B = ${int(e.b.tp)} / (${int(e.b.tp)} + ${int(e.b.fn)}) = ${d2(e.rb.tpr)}. Equal opportunity gap = ${d2(e.gaps.equalOpportunity)}.`, check: { label: "TPR A, TPR B, equal opportunity gap (3 numbers)", expected: [e.ra.tpr, e.rb.tpr, e.gaps.equalOpportunity], tol: 0.005, steps: ["TPR = TP / (TP + FN): only the truly positive count."] } },
      { answer: `FPR A = ${int(e.a.fp)} / (${int(e.a.fp)} + ${int(e.a.tn)}) = ${d2(e.ra.fpr)}. FPR B = ${int(e.b.fp)} / (${int(e.b.fp)} + ${int(e.b.tn)}) = ${f4(e.rb.fpr)}. FPR gap = ${f4(e.gaps.fprGap)}. PPV A = ${int(e.a.tp)} / ${int(e.a.tp + e.a.fp)} = ${d2(e.ra.ppv)} and PPV B = ${int(e.b.tp)} / ${int(e.b.tp + e.b.fp)} = ${d2(e.rb.ppv)}, so the predictive parity difference is ${plain(e.gaps.predictiveParity)}.`, check: { label: "FPR gap and predictive parity difference (2 numbers)", expected: [e.gaps.fprGap, e.gaps.predictiveParity], tol: 0.005, steps: ["FPR = FP / (FP + TN): only the truly negative count.", "PPV = TP / (TP + FP)."] } },
      { answer: `Only predictive parity (gap ${plain(e.gaps.predictiveParity)}). Demographic parity (${d2(e.gaps.demographicParity)}), equal opportunity (${d2(e.gaps.equalOpportunity)}) and equalised odds (${d2(e.gaps.equalisedOdds)}) fail.` },
    ],
    [
      { answer: `${sel(v)}, so DP = ${d2(v.gaps.demographicParity)}. TPR A = ${int(v.a.tp)} / ${int(v.a.tp + v.a.fn)} = ${d2(v.ra.tpr)}, TPR B = ${int(v.b.tp)} / ${int(v.b.tp + v.b.fn)} = ${d2(v.rb.tpr)}, so the equal opportunity gap = ${d2(v.gaps.equalOpportunity)}.`, check: { label: "DP difference and equal opportunity gap (2 numbers)", expected: [v.gaps.demographicParity, v.gaps.equalOpportunity], tol: 0.005, steps: ["Selection = (TP + FP) / n for each group.", "TPR = TP / (TP + FN) for each group."] } },
      { answer: `PPV A = ${int(v.a.tp)} / ${int(v.a.tp + v.a.fp)} = ${f4(v.ra.ppv)}. PPV B = ${int(v.b.tp)} / ${int(v.b.tp + v.b.fp)} = ${d2(v.rb.ppv)}. Difference = ${f4(v.gaps.predictiveParity)}.`, check: { label: "Predictive parity difference", expected: v.gaps.predictiveParity, tol: 0.005 } },
      { answer: `Demographic parity ignores the true labels and compares only how often each group gets a yes. Equal opportunity looks only at truly positive people. The groups here have different base rates (${d2(v.ra.base)} and ${d2(v.rb.base)}), so a gap in selection (${d2(v.gaps.demographicParity)}) can be larger than a gap in hit rate (${d2(v.gaps.equalOpportunity)}), and equalising one does not equalise the other.` },
    ],
    [
      { answer: `FPR = p / (1 - p) × (1 - PPV) / PPV × TPR. For p = ${plain(imp.baseA)}: ${f4(imp.baseA / (1 - imp.baseA))} × ${plain((1 - imp.ppv) / imp.ppv)} × ${plain(imp.tpr)} = ${f4(imp.fprA)}. For p = ${plain(imp.baseB)}: ${plain(imp.baseB / (1 - imp.baseB))} × ${plain((1 - imp.ppv) / imp.ppv)} × ${plain(imp.tpr)} = ${d2(imp.fprB)}.`, check: { label: "Forced FPR for each group (2 numbers)", expected: [imp.fprA, imp.fprB], tol: 0.002, steps: ["FPR = p / (1 - p) × (1 - PPV) / PPV × TPR."] } },
      { answer: `The false positive rates differ (${f4(imp.fprA)} against ${d2(imp.fprB)}), so equalised odds cannot hold together with equal TPR and PPV when base rates differ. Only a perfect classifier or equal base rates avoids this, so a criterion must be chosen.` },
    ],
  ];
}

export function fairTrainerText(f) {
  const { exam: e } = f;
  return {
    3: () => `Selection A = ${d2(e.ra.selection)}, B = ${d2(e.rb.selection)}, so DP = ${d2(e.gaps.demographicParity)}. TPR A = ${int(e.a.tp)}/${int(e.a.tp + e.a.fn)} = ${d2(e.ra.tpr)}, B = ${int(e.b.tp)}/${int(e.b.tp + e.b.fn)} = ${d2(e.rb.tpr)}, so EO = ${d2(e.gaps.equalOpportunity)}. PPV is ${d2(e.ra.ppv)} for both, so predictive parity holds while the other two fail.`,
  };
}
