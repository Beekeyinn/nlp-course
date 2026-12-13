// 3.4.1 Sequence modelling and sequence-to-sequence learning: task shapes, sentence probability, cross-entropy stepper, exam.
import { seqFacts } from "../units/u3/calc.js";
import { seqFigure, seqSteps } from "../units/u3/figures/seq.js";
import { bindSubject, check, examAll, mountU3, rowsStepPart, theoryPart } from "../units/u3/kit.js";
import { map341 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-4-1.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map341());
  const { ce } = seqFacts();
  const checks = {
    0: {
      1: check("The sentence probability (1 number)", ce.product, ["Multiply the three probabilities."]),
      2: check("The summed cross-entropy loss (1 number)", ce.sum, ["Loss of each token is −ln p; add the three."]),
      3: check("The mean loss per token (1 number)", ce.mean, ["Divide the sum by the number of tokens."]),
    },
  };
  mountU3(root, ctx, S, "A sequence model scores a sentence as a product of word probabilities and is trained by cross-entropy. When input and output lengths differ, a sequence-to-sequence model reads first and writes after.", [
    theoryPart(S, seqFigure),
    rowsStepPart(seqSteps()),
    examAll(S, checks),
  ]);
}
