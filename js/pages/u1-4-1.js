// 1.4.1 Semantics and pragmatics: one diagram per beat; the implicature beat has a cancel button.
import { semanticsFigure } from "../units/u1/figures/semantics.js";
import { mountSubject, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-4-1.js";

export const css = true;

export function mount(root, ctx) {
  mountSubject(root, ctx, subject, "Semantics is what the words mean. Pragmatics is what the speaker means by saying them here and now. Many exam answers lose marks by mixing the two.", [theoryPart(subject, semanticsFigure)]);
}
