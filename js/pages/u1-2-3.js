// 1.2.3 Stemming and lemmatization: stem against lemma, a Porter rule stepper, exam problem and trainer.
import { STEM_PROMPT, modelAnswerStem } from "../modules/preprocessing/answers.js";
import { lemmatize } from "../core/preprocessing.js";
import { morphFigure, morphSteps, stemOf } from "../units/u1/figures/morph.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { examCards, trainerPart } from "../units/u1/parts.js";
import { mountSubject, stepPart, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-2-3.js";

export { glossary } from "../modules/preprocessing/content.js";

export const css = true;

export function mount(root, ctx) {
  const lem = (w, pos) => lemmatize(w, pos).lemma;
  mountSubject(root, ctx, subject, "A stemmer chops endings by rule and may return a non-word. A lemmatizer looks the word up with its part of speech and returns a real one.", [
    theoryPart(subject, morphFigure, {
      pitfalls: {
        0: {
          0: () => `studies becomes ${stemOf("studies")}, happily ${stemOf("happily")}, flying ${stemOf("flying")}. Do not show stems to a user; use them as keys.`,
          1: () => `was becomes ${stemOf("was")} and goes ${stemOf("goes")}. Over-stemming joins unrelated words (organization to ${stemOf("organization")}); under-stemming misses related ones (runner stays ${stemOf("runner")}).`,
          2: () => `running gives ${lem("running", "n")} as a noun but ${lem("running", "v")} as a verb; better gives ${lem("better", "a")} only if you say it is an adjective. Without a tag, WordNet-style lemmatization treats the word as a noun, so goes becomes go but running stays running.`,
        },
      },
    }),
    stepPart("step", steppedFigure(morphSteps), morphSteps()),
    examCards(["exam-stem-lemma"]),
    trainerPart({ prompt: STEM_PROMPT, ...modelAnswerStem() }),
  ]);
}
