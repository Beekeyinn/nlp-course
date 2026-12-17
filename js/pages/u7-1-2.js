// 7.1.2 Question answering: extractive spans, exact match and token F1, answering from retrieved context.
import { fmt } from "../ui/format.js";
import { qaFacts, qaFigure } from "../units/u7/figures/apps.js";
import { int, mountSubject, plain } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-1-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = qaFacts();
  const { best, starts, ends, tokens, match: m } = f;
  const points = {
    1: () => ["A model reads question and passage together and scores each token as a possible start and end.", "The answer is the span with the best sum of start and end score.", `In ${tokens.join(" ")}, token ${tokens[best.i]} has start score ${fmt(starts[best.i], 1)} and ${tokens[best.j]} has end score ${fmt(ends[best.j], 1)}.`, `The span ${f.span} scores ${fmt(starts[best.i], 1)} + ${fmt(ends[best.j], 1)} = ${fmt(best.score, 1)}.`],
    2: () => ["Exact match (EM) is 1 only if the predicted string equals a gold answer after normalising case and punctuation.", "Token F1 gives partial credit for overlapping words.", `Gold ${f.gold}, prediction ${f.pred}: precision ${int(m.common)}/${int(m.predLen)} = ${plain(m.precision)} and recall ${int(m.common)}/${int(m.goldLen)} = ${plain(m.recall)}.`, `F1 = 2 × ${plain(m.precision)} × ${plain(m.recall)} / ${plain(m.precision + m.recall)} = ${fmt(m.f1, 4)}, while EM = ${int(m.em)}.`],
  };
  const pitfalls = { 2: { 0: () => `${f.pred} and ${f.gold} are both right in practice but EM scores the first ${int(m.em)}. Report token F1 as well.` } };
  mountSubject(root, ctx, subject, "A question answering system finds or writes an answer. An extractive reader scores spans of a passage; exact match is strict and token F1 gives partial credit; answers must be checked against their source.", [
    legacyTheory(oldTheory(subject), qaFigure, { points, pitfalls }),
  ]);
}
