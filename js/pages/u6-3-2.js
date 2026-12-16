// 6.3.2 Grounding and knowledge-intensive tasks: grounded answers, the checklist, citations, failure fixes, debug order, tools.
import { groundingFigure } from "../units/u6/figures/trust.js";
import { examSection, legacyTheory, mountU6 } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-3-2.js";

export const css = true;

export function mount(root, ctx) {
  mountU6(root, ctx, subject, "Grounding ties each claim to evidence the user can open. When something fails, find the stage that failed before changing the model.", [
    legacyTheory(subject, groundingFigure),
    examSection(subject),
  ]);
}
