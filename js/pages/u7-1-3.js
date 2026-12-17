// 7.1.3 Machine translation: sequence to sequence, cross-attention alignment, and BLEU on one sentence pair.
import { fmt } from "../ui/format.js";
import { mtFacts, mtFigure } from "../units/u7/figures/apps.js";
import { int, mountSubject, plain } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-1-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = mtFacts();
  const [o1, o2] = f.b2.orders;
  const points = {
    3: () => ["BLEU compares the candidate with human reference translations using clipped n-gram precision and a brevity penalty (Unit 8).", `For candidate ${f.candidate} against reference ${f.reference}: P1 = ${int(o1.clipped)}/${int(o1.total)} = ${plain(o1.p)} and P2 = ${int(o2.clipped)}/${int(o2.total)} = ${plain(o2.p)}.`, `With c = r = ${int(f.b2.c)}, BLEU-2 = $\\sqrt{${plain(o1.p)} \\times ${plain(o2.p)}}$ = ${fmt(f.b2.bleu, 4)}.`],
  };
  mountSubject(root, ctx, subject, "Machine translation turns a source sentence into a target sentence, one word at a time. A transformer links the two languages with cross-attention, and BLEU scores the result by n-gram overlap.", [
    legacyTheory(oldTheory(subject), mtFigure, { points }),
  ]);
}
