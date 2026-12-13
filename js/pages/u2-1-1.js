// 2.1.1 The statistical view of language: five states of one figure; next-word probabilities computed from the three-sentence corpus.
import { statFacts, statFigure } from "../units/u2/figures/lang.js";
import { bullets, f4, mountSubject, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-1-1.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = statFacts();
  mountSubject(root, ctx, subject, "A statistical model learns which words tend to follow which from a large body of text, instead of following rules a person wrote.", [
    theoryOf(subject, statFigure, {
      points: bullets(subject, {
        1: { 1: () => `After seeing ${subject.data.corpus.join(", ")}, the model learns that love follows I with probability ${f4(f.pLove)}.` },
        2: { 1: () => `AI, NLP and Python get ${f4(f.pAI)}, ${f4(f.pNLP)} and ${f4(f.pPython)} in this tiny corpus.` },
      }),
    }),
  ]);
}
