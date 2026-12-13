// 8.1.1 accuracy, precision, recall, F1: numbers and the prose that quotes them. Pure (no DOM); math from core/evaluation.js.
import { arithmeticMean, confusionStats, fBeta, prf } from "../../../core/evaluation.js";
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { subject } from "../text/u8-1-1.js";

export const D = subject.data;
const f4 = (x) => fmt(x, 4);

export function prfFacts() {
  const { found, correct, missed } = D.entity;
  const [tp, fp, fn] = [correct, found - correct, missed];
  const imb = D.imbalance;
  const spam = prf(0, 0, imb.positives); // filter flags nothing: TP = 0, FP = 0, FN = all spam
  return {
    tp,
    fp,
    fn,
    found,
    ent: prf(tp, fp, fn),
    imb: { ...imb, tn: imb.n - imb.positives, accuracy: (imb.n - imb.positives) / imb.n, precision: spam.precision, recall: spam.recall },
    harm: { ...D.harmonic, f: fBeta(D.harmonic.p, D.harmonic.r), mean: arithmeticMean([D.harmonic.p, D.harmonic.r]) },
    conf: confusionStats(D.confusion.matrix),
    M: D.confusion.matrix,
  };
}

/** Theory points with live numbers: item index -> () => string[]. */
export function prfTheoryText(f) {
  const { ent, imb, harm } = f;
  return {
    0: () => [
      "For a yes-or-no task every item lands in one of four cells: true positive (TP), false positive (FP), false negative (FN) or true negative (TN).",
      "All the metrics below are arithmetic on these counts.",
      `A tagger that returns ${int(f.found)} entities, ${int(f.tp)} of them right, and misses ${int(f.fn)} real ones has TP = ${int(f.tp)}, FP = ${int(f.fp)}, FN = ${int(f.fn)}.`,
    ],
    1: () => [
      "Accuracy is the share of all items judged correctly.",
      "It is simple but hides imbalance.",
      `If only ${int(imb.positives)} of ${int(imb.n)} messages are spam and a filter says not-spam every time, its accuracy is ${plain(imb.accuracy, 2)} while it finds no spam at all.`,
    ],
    2: () => [
      "Precision asks how much of what the system returned is right; recall asks how much of what existed the system found.",
      `For the tagger, precision is ${int(f.tp)} of ${int(f.found)} returned = ${plain(ent.precision)} and recall is ${int(f.tp)} of ${int(f.tp + f.fn)} real entities = ${plain(ent.recall)}.`,
      "FP hurts precision; FN hurts recall.",
    ],
    3: () => [
      `F1 is the harmonic mean of precision and recall, 2 × ${plain(ent.precision)} × ${plain(ent.recall)} / ${plain(ent.precision + ent.recall)} = ${f4(ent.f)} here.`,
      `The harmonic mean is pulled toward the smaller value: P = ${plain(harm.p)} with R = ${plain(harm.r)} gives F1 = ${f4(harm.f)}, not the plain mean ${plain(harm.mean)}.`,
      "F-beta weights recall more when beta is above 1.",
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function prfPitfallText(f) {
  const { imb, harm } = f;
  return {
    0: { 0: () => `A missed entity is a false negative, not a false positive. The ${int(f.tp)} correct entities are TP, not the ${int(f.found)} returned.` },
    1: { 0: () => `A filter that never flags spam scores ${plain(imb.accuracy, 2)} on a ${plain(imb.positives / imb.n * 100)} percent spam set. Report precision and recall for the rare class.` },
    3: { 0: () => `The harmonic mean punishes lopsided pairs. P = ${plain(harm.p)} and R = ${plain(harm.r)} give F1 = ${f4(harm.f)}, not ${plain(harm.mean)}.` },
  };
}

/** Exam overrides: [item][part] = { answer, check? }, same order as subject.exam. */
export function prfExam(f) {
  const { ent, harm, conf, M } = f;
  const cls = conf.classes;
  const trace = M.reduce((s, r, i) => s + r[i], 0);
  const col = (j) => M.map((r) => r[j]).filter((_, i) => i !== j);
  const row = (i) => M[i].filter((_, j) => j !== i);
  const names = D.confusion.classes;
  return [
    [
      { answer: `TP = ${int(f.tp)} (correct returned entities), FP = ${int(f.found)} - ${int(f.tp)} = ${int(f.fp)} (returned but wrong), FN = ${int(f.fn)} (real entities missed).`, check: { label: "TP, FP, FN (3 numbers)", expected: [f.tp, f.fp, f.fn] } },
      { answer: `Precision = ${int(f.tp)} / (${int(f.tp)} + ${int(f.fp)}) = ${plain(ent.precision)}. Recall = ${int(f.tp)} / (${int(f.tp)} + ${int(f.fn)}) = ${plain(ent.recall)}.`, check: { label: "Precision and recall (2 numbers)", expected: [ent.precision, ent.recall] } },
      {
        answer: `F1 = 2 × ${plain(ent.precision)} × ${plain(ent.recall)} / (${plain(ent.precision)} + ${plain(ent.recall)}) = ${plain(2 * ent.precision * ent.recall)} / ${plain(ent.precision + ent.recall)} = ${f4(ent.f)}. The harmonic mean is pulled toward the smaller of P and R, so a system cannot hide a very low recall behind a high precision: P = ${plain(harm.p)} and R = ${plain(harm.r)} give ${f4(harm.f)}, while the plain mean would give ${plain(harm.mean)}.`,
        check: { label: "F1", expected: ent.f },
      },
    ],
    [
      { answer: `Correct = ${M.map((r, i) => r[i]).join(" + ")} = ${int(trace)} of ${int(conf.total)}, so accuracy = ${plain(conf.accuracy)}. With one label per item micro precision = micro recall = micro F1 = accuracy = ${plain(conf.micro.f)}.`, check: { label: "Accuracy and micro F1 (2 numbers)", expected: [conf.accuracy, conf.micro.f] } },
      {
        answer: `TP = ${int(cls[0].tp)}. FP = ${col(0).join(" + ")} = ${int(cls[0].fp)} (column ${names[0]} minus the diagonal), FN = ${row(0).join(" + ")} = ${int(cls[0].fn)} (row ${names[0]} minus the diagonal). Precision = ${int(cls[0].tp)}/${int(cls[0].tp + cls[0].fp)} = ${f4(cls[0].precision)}, recall = ${int(cls[0].tp)}/${int(cls[0].tp + cls[0].fn)} = ${plain(cls[0].recall)}.`,
        check: { label: `Precision and recall of class ${names[0]} (2 numbers)`, expected: [cls[0].precision, cls[0].recall] },
      },
      {
        answer: `Class F1 scores are ${cls.map((c, i) => `${plain(c.f)} (${names[i]})`).join(", ")}, so macro F1 = (${cls.map((c) => plain(c.f)).join(" + ")}) / ${int(cls.length)} = ${f4(conf.macro.f)}. It is lower because class C, the weakest, counts as much as class A in the macro mean, while accuracy is dominated by the larger classes.`,
        check: { label: "Macro F1", expected: conf.macro.f },
      },
    ],
  ];
}

export function prfTrainerText(f) {
  const { ent, harm } = f;
  return {
    2: () => `Accuracy hides imbalance: a system that never finds a rare class can still look accurate. Precision exposes false alarms and recall exposes misses. F1 uses the harmonic mean because it is pulled toward the smaller value: P = ${plain(harm.p)} with R = ${plain(harm.r)} gives ${f4(harm.f)}, not the plain mean ${plain(harm.mean)}. Beta moves weight to recall (above 1) or precision (below 1). With several classes, micro pools counts and macro averages class scores.`,
    3: () => `TP = ${int(f.tp)}, FP = ${int(f.fp)}, FN = ${int(f.fn)}. P = ${int(f.tp)}/${int(f.tp + f.fp)} = ${plain(ent.precision)}, R = ${int(f.tp)}/${int(f.tp + f.fn)} = ${plain(ent.recall)}, F1 = 2 × ${plain(ent.precision)} × ${plain(ent.recall)} / (${plain(ent.precision)} + ${plain(ent.recall)}) = ${f4(ent.f)}.`,
  };
}
