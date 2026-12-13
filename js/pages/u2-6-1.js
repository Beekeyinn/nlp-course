// 2.6.1 The distributional hypothesis: five states of one figure (shared company, neighbour rows, fingerprint); cosines of the neighbour rows computed from the two sentences.
import { distFacts, distFigure } from "../units/u2/figures/cosine.js";
import { bullets, f4, mountSubject, plain, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-6-1.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = distFacts();
  const rowText = (w) => f.row(w).flatMap((n, i) => (n ? [`${f.vocab[i]} ${plain(n)}`] : [])).join(", ");
  const same = f.row("cat").every((n, i) => n === f.row("dog")[i]);
  mountSubject(root, ctx, subject, "A word is known by the company it keeps: words used in the same contexts end up with similar meanings, and counting the company gives a vector.", [
    theoryOf(subject, distFigure, {
      points: bullets(subject, {
        1: {
          1: () => `Counting neighbours within one word, the rows for cat and dog are ${same ? "the same" : "close"}, [${rowText("cat")}]${same ? "" : ` and [${rowText("dog")}]`}, so their cosine is ${plain(f.catDog)}.`,
          2: () => `cat and milk share only drinks, so their cosine is ${f4(f.catMilk)}.`,
        },
      }),
    }),
  ]);
}
