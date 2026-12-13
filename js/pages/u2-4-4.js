// 2.4.4 GloVe: global co-occurrence counts, distance weights and the pair weight f; the old GloVe weights problem.
import { gloveFacts, gloveFigure } from "../units/u2/figures/embed.js";
import { bullets, examPart, int, mountSubject, oldCards, plain, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-4-4.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = gloveFacts();
  const D = subject.data;
  mountSubject(root, ctx, subject, "GloVe counts how often every word occurs near every other word across the whole corpus, then fits short vectors to those counts.", [
    theoryOf(subject, gloveFigure, {
      points: bullets(subject, {
        1: { 2: () => `For ${D.text.join(" / ")} with window ${int(D.window)}, the entry for is and it is ${f.isItBy.map((x) => plain(x)).join(" + ")} = ${plain(f.isIt)}.` },
        2: { 0: () => `For the same text and window ${int(D.window)}, the entries with it are: ${f.cells.map((c) => `${c.a} ${plain(c.x)}`).join(", ")}.` },
      }),
    }),
    examPart(oldCards("pb-embeddings-11")),
  ]);
}
