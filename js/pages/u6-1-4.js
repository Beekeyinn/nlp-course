// 6.1.4 In-context learning: examples change the input, never the weights; evidence, limits, window budget.
import { iclFacts, iclFigure } from "../units/u6/figures/icl.js";
import { theoryPart } from "../units/u1/kit.js";
import { examSection, grp, mountU6 } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-1-4.js";

export const css = true;

export function mount(root, ctx) {
  const B = subject.data.budget;
  const f = iclFacts();
  const points = {
    4: () => [
      "ICL is bounded by the context window.",
      `With a ${grp(B.window)}-token window, ${B.instructions} instruction tokens, a ${B.query}-token query, ${B.reserve} tokens reserved for the answer and ${B.example}-token examples, at most ${grp(f.fit)} examples fit.`,
      "Results are also sensitive to which examples are chosen and in what order, and the effect does not persist.",
    ],
  };
  mountU6(root, ctx, subject, "In-context learning adapts a model through the prompt alone. The examples live in the input for one call, so nothing is trained and nothing is kept.", [
    theoryPart(subject, iclFigure, { points }),
    examSection(subject),
  ]);
}
