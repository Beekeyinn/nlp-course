// 7.2.1 Multilingual transformers: one model and vocabulary for many languages, balanced sampling, the capacity limit.
import { fmt } from "../ui/format.js";
import { multiFacts, multiFigure } from "../units/u7/figures/multi.js";
import { int, join, mountSubject } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-2-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = multiFacts();
  const points = {
    0: () => ["A multilingual transformer is trained on text in many languages with one shared vocabulary and one set of weights.", "The model has no language switch; it learns patterns that partly carry across languages.", `mBERT covers ${int(f.mBERT)} languages and XLM-R covers ${int(f.XLMR)}.`],
    2: () => ["English text is far larger than Nepali, and training on raw proportions would drown small languages.", "Sample language l with probability proportional to its share of the data raised to the power α, with α below 1.", `For sizes ${join(f.sizes.map(int))} the raw shares are ${f.raw.map((q) => fmt(q, 2)).join(", ")}.`, `With α = ${fmt(f.a1, 1)} they become ${f.flat.map((q) => fmt(q, 3)).join(", ")}.`],
  };
  mountSubject(root, ctx, subject, "A multilingual transformer learns many languages with one vocabulary and one set of weights. Balanced sampling keeps small languages in the mix, and a fixed capacity limits how many languages help.", [
    legacyTheory(oldTheory(subject), multiFigure, { points }),
  ]);
}
