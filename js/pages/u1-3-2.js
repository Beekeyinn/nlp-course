// 1.3.2 The Viterbi algorithm: trellis theory, a data-flow of the recurrence, a column stepper, exam problems and trainer.
import { VIT_PROMPT, modelAnswerViterbi } from "../modules/preprocessing/answers.js";
import { fmt } from "../ui/format.js";
import { VITERBI_FLOW_BODIES, VITERBI_FLOW_LABELS, viterbiFacts, viterbiFlow, viterbiFlowDef, viterbiFigure, viterbiStepper, viterbiSteps } from "../units/u1/figures/viterbi.js";
import { examCards, trainerPart } from "../units/u1/parts.js";
import { mountSubject, stepPart, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-3-2.js";

export { glossary } from "../modules/preprocessing/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = viterbiFacts();
  const direct = f.longDirect === 0 ? "exactly 0" : f.longDirect.toExponential(2);
  const points = {
    4: () => [
      `Multiplying many numbers below 1 underflows: 0.1 to the power 400 is ${direct} in floating point.`,
      `Its log is ${fmt(f.longLog, 1)}.`,
      "Adding logs avoids the underflow, and the best path is the same.",
    ],
  };
  mountSubject(root, ctx, subject, "Viterbi finds the best tag chain without listing every chain: keep one best path into each tag at each word, then read the answer backwards.", [
    theoryPart(subject, viterbiFigure, {
      points,
      pitfalls: {
        0: { 0: () => `With the word jump outside the emission table, every path scores ${fmt(f.unseenProb, 4)}. Real taggers smooth the emissions.` },
        4: { 0: () => `0.1 multiplied 400 times is ${direct} on a computer, while its log is ${fmt(f.longLog, 1)}. Use log probabilities for long sentences. And ln 0 is −∞, not a number to add to.` },
      },
    }),
    stepPart("dataflow", viterbiFlow, viterbiFlowDef().steps.map((st, i) => ({ ...st, body: VITERBI_FLOW_BODIES[i] })), (_, i) => VITERBI_FLOW_LABELS[i]),
    stepPart("step", viterbiStepper, viterbiSteps()),
    examCards(["exam-viterbi", "var-preprocessing-3"]),
    trainerPart({ prompt: VIT_PROMPT, ...modelAnswerViterbi() }),
  ]);
}
