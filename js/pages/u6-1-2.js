// 6.1.2 Zero-shot and few-shot prompting: prompt anatomy, the two prompt forms, the token budget (Step), exam and trainer.
import { promptFacts, promptFigure, tokenSteps } from "../units/u6/figures/prompting.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { trainerPart } from "../units/u1/parts.js";
import { stepPart } from "../units/u1/kit.js";
import { examSection, f4, grp, legacyTheory, mountU6, trainerOf } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-1-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = promptFacts();
  const T = subject.data.tokens;
  const [z, two, four] = [f.z, f.two, f.four]; // [Positive, Neutral, Negative, rambling]
  const points = {
    5: () => [
      "Every example uses context tokens and money on every call.",
      `With instructions ${T.instructions} tokens, each example ${T.example} and the query ${T.query}, zero-shot uses ${T.instructions} + ${T.query} = ${f.zero} tokens.`,
      `${T.k} examples use ${T.instructions} + ${T.k} × ${T.example} + ${T.query} = ${f.few} tokens, ${f.ratio} times as many.`,
      "Pick 2 to 5 good, varied examples.",
    ],
    7: () => [
      `In this toy model for the review ${subject.data.toy.query}, zero-shot gives Negative ${f4(z[2])} but rambling text ${f4(z[3])}.`,
      `With 2 examples, Negative is ${f4(two[2])} and rambling drops to ${f4(two[3])}; with 4 it is ${f4(four[2])} and ${f4(four[3])}.`,
      "The examples mainly teach the answer format.",
      "The distribution is hand-made, not measured: read only the direction of change.",
    ],
  };
  const checks = {
    1: {
      0: () => ({ label: "Tokens: zero-shot, then 4 examples (2 numbers)", expected: [f.zero, f.few], steps: [`${T.instructions} + ${T.query} = ${f.zero}.`, `${T.instructions} + ${T.k} × ${T.example} + ${T.query} = ${f.few}.`] }),
      1: () => ({ label: "Factor by which the prompt grows (1 number)", expected: f.ratio, steps: [`${f.few} / ${f.zero} = ${f.ratio}.`] }),
      2: () => ({ label: "Largest number of examples that fits (1 number)", expected: f.fit, steps: [`${grp(T.window)} − ${T.instructions} − ${T.query} − ${T.reserve} = ${grp(T.window - T.instructions - T.query - T.reserve)} tokens.`, `Divide by ${T.example} and round down: ${f.fit}.`] }),
    },
  };
  mountU6(root, ctx, subject, "A prompt steers a frozen model: instructions and examples change what it conditions on. Start with the lightest form that works, and watch what each example costs.", [
    legacyTheory(subject, promptFigure, { points }),
    stepPart("step", steppedFigure(tokenSteps), tokenSteps()),
    examSection(subject, { checks }),
    trainerPart(trainerOf(subject)),
  ]);
}
