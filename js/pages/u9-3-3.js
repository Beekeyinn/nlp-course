// 9.3.3 AI assistants: what sits behind the chat window, assistant against agent, helpful honest harmless, safe use, measuring.
import { rate } from "../units/u9/compute.js";
import { fmt } from "../ui/format.js";
import { asstFacts, asstFigure } from "../units/u9/figures/future.js";
import { mountSubject, theoryPart } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-3-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = asstFacts();
  const low = rate(2, 5); // a sensitive task type where 2 of 5 answers help
  const points = {
    4: () => [
      "Measure outcomes, not only fluency: task success, correctness against sources, refusal when it should refuse, and user ratings.",
      `If ${fmt(f.helpful, 0)} of ${fmt(f.total, 0)} rated answers are helpful, the helpful rate is ${fmt(f.rate, 2)}.`,
      "Break results down by task type, since an average can hide failures on rare or sensitive requests.",
    ],
  };
  const pitfalls = { 4: { 0: () => `${fmt(f.rate, 2)} helpful overall may hide ${fmt(low, 2)} on one sensitive task type. Report by task type.` } };
  mountSubject(root, ctx, subject, "An assistant is a language model wrapped in instructions, tools and memory to help one person. Keep confidential data out of public tools and judge it by outcomes, split by task type.", [theoryPart(oldTheory(subject), asstFigure, { points, pitfalls })]);
}
