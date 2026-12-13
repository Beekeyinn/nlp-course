// 3.1.1 Deep learning for NLP: six figure states, no stepper or exam.
import { dlFigure } from "../units/u3/figures/basics.js";
import { bindSubject, mountU3, theoryPart } from "../units/u3/kit.js";
import { map111 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-1-1.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map111());
  mountU3(root, ctx, S, "Deep learning for NLP turns text into vectors, passes them through layers and ends in an output layer that fits the task. Sentences differ in length, which recurrent layers handle.", [theoryPart(S, dlFigure)]);
}
