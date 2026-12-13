// 2.4.5 FastText: a character 3-gram window with and without boundary markers, shared pieces and unseen words; the old FastText n-gram problem.
import { ftFacts, ftFigure } from "../units/u2/figures/embed.js";
import { bullets, examPart, int, mountSubject, oldCards, plain, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-4-5.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = ftFacts();
  const D = subject.data;
  const [pl, pd, wh] = D.words;
  mountSubject(root, ctx, subject, "FastText builds a word's vector from the vectors of its character pieces, so related word forms share parts and a new word still gets a vector.", [
    theoryOf(subject, ftFigure, {
      points: bullets(subject, {
        0: { 1: () => `Without markers, ${pl} is cut into ${f.plain.join(", ")}.` },
        1: {
          1: () => `With n = ${int(D.n)}, ${pl} gives ${int(f.marked.length)} pieces: ${f.marked.join(", ")}.`,
          2: () => `${wh} gives ${int(f.whereMarked.length)}: ${f.whereMarked.join(", ")}.`,
        },
        2: {
          0: () => `${pl} and ${pd} share ${f.en.shared.join(", ")}: ${int(f.en.shared.length)} of ${int(f.en.union)} distinct pieces, a Jaccard overlap of ${plain(f.en.jaccard)}.`,
          2: () => `The same applies to Nepali word forms: the code points of ${D.nepali[0]} and ${D.nepali[1]} share ${int(f.ne.shared.length)} of ${int(f.ne.union)} trigrams, ${plain(f.ne.jaccard)}.`,
        },
      }),
      pitfalls: { 1: { 0: () => `${pl} has ${int(f.plain.length)} trigrams without markers and ${int(f.marked.length)} with < and >. Some presentations use no markers; the standard form does. Say which.` } },
    }),
    examPart(oldCards("var-embeddings-3")),
  ]);
}
