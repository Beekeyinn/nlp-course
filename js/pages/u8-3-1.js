// 8.3.1 Robustness and debugging: harmless against meaningful edits, the accuracy drop, behavioural tests, slices and the debug loop.
import { robustFacts, robustPitfallText, robustTheoryText } from "../units/u8/facts/robust.js";
import { robustFigure } from "../units/u8/figures/robust.js";
import { mountSubject, theoryPart } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-3-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = robustFacts();
  mountSubject(root, ctx, subject, "A robust model keeps its answer under changes that should not matter and changes it when they should. Test both, report by slice, and fix the data before the model.", [
    theoryPart(oldTheory(subject), robustFigure, { points: robustTheoryText(f), pitfalls: robustPitfallText(f) }),
  ]);
}
