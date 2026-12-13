// 4.3.3 Cross-attention: decoder queries read encoder keys and values; a rectangular map, no causal mask on the source.
import { card } from "../modules/attention/exam.js";
import { problems } from "../modules/attention/problems.js";
import { c433 } from "../units/u4/calc.js";
import { crossFigure, crossPicture } from "../units/u4/figures/cross.js";
import { bindSubject, examSection, mountSubject, oldCard, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-3-3.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c433(ex);
  const [cw, dw] = [c.chatWeights, c.dortWeights];
  const S = bindSubject(subject, {
    "[0.0501, 0.8482, 0.1017]": cw,
    "[0, 2.8284, 0.7071]": c.chatScaled,
    "[0, 4, 1]": c.chatScores,
    "[1.6964, 0.2535]": c.chatContext,
    "[0.5760, 0.1400, 0.2840]": dw,
    "[1.4142, 0, 0.7071]": c.dortScaled,
    "[2, 0, 1]": c.dortScores,
    "[0.2801, 1.1440]": c.dortContext,
    "0.0501": cw[0],
    "0.8482": cw[1],
    "0.1017": cw[2],
    "0.5760": dw[0],
    "0.1400": dw[1],
    "0.2840": dw[2],
  });
  const steps = stepsOf(S, c, (i) => crossPicture(i, c, ex));
  const checks = {
    "0.1": { label: "Scores, then scaled scores (6 numbers)", expected: [...c.chatScores, ...c.chatScaled] },
    "0.2": { label: "Attention weights, then the context vector (5 numbers)", expected: [...cw, ...c.chatContext] },
    "1.0": { label: "Scores of dort (3 numbers)", expected: c.dortScores },
    "1.1": { label: "Attention weights of dort (3 numbers)", expected: dw },
    "1.2": { label: "Context vector of dort (2 numbers)", expected: c.dortContext },
  };
  mountSubject(root, ctx, S, "Cross-attention reads another sequence: queries come from the decoder, keys and values from the encoder output. The weight table is rectangular and needs no causal mask.", [
    theoryPart(S, crossFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks, cards: [oldCard(card, problems, "pb-attention-03")] }),
    trainerFrom(S),
  ]);
}
