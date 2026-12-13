// 2.6.2 Limits of static embeddings: six states of one figure (senses, homonyms, idioms, bias, context); sense, blend and idiom cosines computed from toy vectors.
import { limitFacts, limitFigure } from "../units/u2/figures/cosine.js";
import { bullets, mountSubject, plain, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-6-2.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;

export function mount(root, ctx) {
  const f = limitFacts();
  const D = subject.data;
  mountSubject(root, ctx, subject, "A static embedding gives each word one vector, so it cannot separate senses, read idioms or use the sentence around the word.", [
    theoryOf(subject, limitFigure, {
      points: bullets(subject, {
        1: {
          1: () => `With toy features [${D.features.join(", ")}], finance = ${vec(D.senses.finance)} and river = ${vec(D.senses.river)} are at cosine ${plain(f.senses)}.`,
          2: () => `A 50-50 blend, ${vec(f.blend)}, is at ${plain(f.blendFin)} from both and close to neither.`,
        },
        3: { 1: () => `The mean of ${D.idiom.parts.join(" and ")}, ${vec(f.mean)}, has cosine ${plain(f.meanDie)} with ${D.idiom.meaning}.` },
      }),
    }),
  ]);
}
