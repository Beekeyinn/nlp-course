// 6.3.1 Hallucination: what it is, two kinds, causes, a closed-book example, a groundedness check, detection, mitigation, impact.
import { hallucinationFacts, hallucinationFigure } from "../units/u6/figures/trust.js";
import { trainerPart } from "../units/u1/parts.js";
import { theoryPart } from "../units/u1/kit.js";
import { examSection, f2, f4, mountU6, trainerOf } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-3-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = hallucinationFacts();
  const { g } = f;
  const sup = f.supports;
  const tr = (x) => String(Number(x.toFixed(4)));
  const points = {
    4: () => [
      "Split the answer into sentences and test each against the evidence.",
      `The toy check scores the share of a sentence's content words found in the best chunk; the threshold is ${f2(g.threshold)}.`,
      `For ${g.scoredCount} sentences the scores are ${sup.map(tr).join(", ")}, so ${g.supportedCount} of ${g.scoredCount} are supported: ${g.supportedCount}/${g.scoredCount} = ${f4(f.fraction)}.`,
      "The fee sentence is flagged.",
    ],
  };
  const checks = {
    1: {
      0: () => ({ label: "Support of sentence 1 (1 number)", expected: sup[0], steps: ["Share of its content words found in the best chunk."] }),
      1: () => ({ label: "Support of sentence 2 (1 number)", expected: sup[1], steps: ["Three of its four content words appear in the chunk."] }),
      2: () => ({ label: "Support of sentence 3 (1 number)", expected: sup[2], steps: ["None of its content words appear in any chunk."] }),
      3: () => ({ label: "Fraction of sentences supported (1 number, 4 decimals)", expected: f.fraction, steps: [`${g.supportedCount} of ${g.scoredCount} reach the threshold: ${f4(f.fraction)}.`] }),
    },
  };
  mountU6(root, ctx, subject, "A hallucination is a fluent claim the evidence does not support. Spot it by checking claims against sources, and reduce it with evidence, abstention and review.", [
    theoryPart(subject, hallucinationFigure, { points }),
    examSection(subject, { checks }),
    trainerPart(trainerOf(subject)),
  ]);
}
