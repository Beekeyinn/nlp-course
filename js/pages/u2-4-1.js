// 2.4.1 From sparse to dense vectors: six states of one figure (one-hot, features, dense, families) and the old one-hot problem.
import { denseFacts, denseFigure } from "../units/u2/figures/embed.js";
import { bullets, examPart, f4, int, mountSubject, oldCards, plain, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-4-1.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

const commas = (n) => n.toLocaleString("en-US");

export function mount(root, ctx) {
  const f = denseFacts();
  const D = subject.data;
  const { names, man, woman } = D.features;
  mountSubject(root, ctx, subject, "A one-hot vector names a word and says nothing about it. A dense embedding packs meaning into a few hundred learned numbers, so similar words sit close together.", [
    theoryOf(subject, denseFigure, {
      points: bullets(subject, {
        1: { 2: () => `For the text ${D.onehotText}, ${int(f.tokens)} tokens and ${int(f.V)} distinct words, the cosine of the first two different words is ${plain(f.onehotCos)}.` },
        3: {
          1: () => `On a ${names[0]} scale from 1 (male) to 9 (female) and an ${names[1]} scale, man is [${man.join(", ")}] and woman is [${woman.join(", ")}]: same age, opposite gender.`,
          2: () => `Their Euclidean distance is ${plain(f.manWoman.dist)} and their cosine is ${f4(f.manWoman.cos)}, whereas their one-hot cosine would be ${plain(f.manWoman.oneHotCos)}.`,
        },
        4: { 2: () => `A table of ${commas(D.table.M)} words by ${int(D.table.N)} numbers has ${commas(f.entries)} entries, but each word needs only ${int(D.table.N)} numbers, not a vector of ${commas(D.table.M)}.` },
      }),
    }),
    examPart(oldCards("pb-embeddings-14")),
  ]);
}
