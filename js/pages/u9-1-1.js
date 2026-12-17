// 9.1.1 Ethical issues in NLP and generative AI: the four risks, scenario matching, responsible use, accountability.
import { riskFigure } from "../units/u9/figures/ethics.js";
import { examFrom, mountSubject, theoryPart } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-1-1.js";

export const css = true;

export function mount(root, ctx) {
  mountSubject(root, ctx, subject, "Generative AI is helpful but not risk-free. Name the risk in a scenario, then say who checks the output and who answers for it.", [theoryPart(oldTheory(subject), riskFigure), examFrom(subject)]);
}
