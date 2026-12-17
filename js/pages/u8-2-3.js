// 8.2.3 Feature attribution: occlusion, gradient times input, LIME and Shapley values on one small review.
import { attribExam, attribFacts, attribPitfallText, attribTheoryText, attribTrainerText } from "../units/u8/facts/attrib.js";
import { attribFigure } from "../units/u8/figures/attrib.js";
import { examFrom, examPart, mountSubject, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-2-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = attribFacts();
  mountSubject(root, ctx, subject, "Feature attribution gives each word a score for one prediction. Deleting a word, following a slope, fitting a local line and averaging over orders are four ways to get it.", [
    theoryPart(oldTheory(subject), attribFigure, { points: attribTheoryText(f), pitfalls: attribPitfallText(f) }),
    examPart(examFrom(subject, attribExam(f))),
    trainerFrom(subject.trainer, attribTrainerText(f)),
  ]);
}
