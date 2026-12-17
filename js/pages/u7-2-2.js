// 7.2.2 Cross-lingual transfer: fine-tune on one language, test on another; gap and retention; ways to close the gap.
import { fmt } from "../ui/format.js";
import { transferFacts, transferFigure } from "../units/u7/figures/multi.js";
import { mountSubject, plain } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-2-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = transferFacts();
  const [a, b] = f.langs; // Hindi, Nepali: the order of the data
  const points = {
    2: () => [`Illustrative accuracy after English fine-tuning: ${Object.entries(f.acc).map(([n, v]) => `${n} ${fmt(v, 2)}`).join(", ")}.`, `The gaps to English are ${fmt(f.gap[a], 2)} and ${fmt(f.gap[b], 2)}.`, `${b} keeps ${fmt(f.acc[b], 2)} / ${fmt(f.src, 2)} = ${fmt(f.keep[b], 4)} of English accuracy, ${a} ${fmt(f.acc[a], 2)} / ${fmt(f.src, 2)} = ${fmt(f.keep[a], 4)}.`, "A larger gap shows a weaker transfer."],
  };
  const pitfalls = { 2: { 0: () => `A retention of ${plain(f.keep[b], 2)} is poor if English is 0.99. Quote the source score beside it.` } };
  mountSubject(root, ctx, subject, "Cross-lingual transfer fine-tunes a multilingual model on one language and applies it to another with no labels. The accuracy gap and the retention measure how well the transfer works.", [
    legacyTheory(oldTheory(subject), transferFigure, { points, pitfalls }),
  ]);
}
