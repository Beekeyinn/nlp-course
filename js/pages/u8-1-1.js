// 8.1.1 Accuracy, precision, recall, F1: four outcome counts, the metrics built on them, micro and macro averaging, exam and trainer.
import { prfExam, prfFacts, prfPitfallText, prfTheoryText, prfTrainerText } from "../units/u8/facts/prf.js";
import { prfFigure } from "../units/u8/figures/prf.js";
import { examFrom, examPart, mountSubject, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-1-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = prfFacts();
  mountSubject(root, ctx, subject, "Every yes-or-no metric is arithmetic on four counts. Accuracy, precision, recall and F1 each ask a different question about the same counts.", [
    theoryPart(oldTheory(subject), prfFigure, { points: prfTheoryText(f), pitfalls: prfPitfallText(f) }),
    examPart(examFrom(subject, prfExam(f))),
    trainerFrom(subject.trainer, prfTrainerText(f)),
  ]);
}
