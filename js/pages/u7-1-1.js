// 7.1.1 Text classification and sentiment: a linear score squashed by a sigmoid, and why accuracy alone misleads.
import { fmt } from "../ui/format.js";
import { classFacts, classFigure, sumText } from "../units/u7/figures/apps.js";
import { int, join, mountSubject, plain } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-1-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = classFacts();
  const label = f.p >= 0.5 ? "positive" : "negative";
  const weights = join(f.words.map(([w, v]) => `${w} ${v < 0 ? "−" : "+"}${fmt(Math.abs(v), 1)}`));
  const points = {
    2: () => [`Let the weights be ${weights}, with bias ${plain(subject.data.linear.bias)}.`, `A review with all three words has z = ${sumText(f.words)} = ${fmt(f.z, 1)}.`, `The sigmoid gives P(positive) = 1 / (1 + e to the power −${fmt(f.z, 1)}) = ${fmt(f.p, 4)}, so the label is ${label}.`],
    3: () => ["Sentiment data is often imbalanced, so accuracy alone misleads.", `A model that always says positive scores ${fmt(f.base.accuracy, 2)} when ${int((f.positive / f.base.n) * 100)} percent of reviews are positive.`, "Report precision, recall and F1 per class, then macro-average across classes; the formulas are in Unit 8."],
  };
  mountSubject(root, ctx, subject, "A classifier reads a whole text and returns one label. Sentiment is the best-known case: a linear score is squashed to a probability, and accuracy alone can hide a missed class.", [
    legacyTheory(oldTheory(subject), classFigure, { points }),
  ]);
}
