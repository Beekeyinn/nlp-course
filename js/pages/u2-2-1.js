// 2.2.1 N-grams and the Markov assumption: window figure, n-gram counting stepper, the old counting problem and the text file's chain-rule item.
import { ngramFacts, ngramFigure, ngramStepper, ngramSteps } from "../units/u2/figures/lang.js";
import { bullets, examPart, int, join, mountSubject, oldCards, stepPart, textItem, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-2-1.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const commas = (n) => n.toLocaleString("en-US");
const WINDOW_BODY = "Move the window along the sentence one word at a time and write down each stop.";

export function mount(root, ctx) {
  const f = ngramFacts();
  const p = f.possible;
  const exam = subject.exam[1];
  mountSubject(root, ctx, subject, "An n-gram is a run of n neighbouring words. Counting them is how a language model learns, and keeping only a short history is what makes the counts usable.", [
    theoryOf(subject, ngramFigure, {
      points: bullets(subject, {
        0: { 1: () => `For “I love studying NLP” the unigrams are the ${int(f.L)} words.` },
        1: {
          1: () => `${int(f.L)} words give ${join(f.studying.map(int))} n-grams for $n=1$ to $4$.`,
          2: () => `Adding the start and end markers, which later pages use, makes $L$ two larger: ${int(f.withMarkers)} tokens.`,
        },
        5: { 1: () => `With V = ${commas(p.v)} that is ${commas(p.bi)} possible bigrams and ${commas(p.tri)} trigrams.` },
      }),
      pitfalls: {
        1: {
          0: () => `${int(f.L)} words give ${int(f.studying[1])} bigrams, not ${int(f.L)}: $${int(f.L)}-2+1=${int(f.studying[1])}$. Count the window positions, not the words.`,
          1: () => `Another common convention adds a start and an end marker: a ${int(f.L)}-word sentence then has ${int(f.withMarkers)} tokens and ${int(f.markerBigrams)} bigrams. State which convention you used.`,
        },
      },
    }),
    stepPart("step", ngramStepper, ngramSteps().map((s, i) => ({ ...s, body: i < 4 ? WINDOW_BODY : "Add the start and end markers, then count the bigrams again." }))),
    examPart(oldCards("pb-tfidf-ngrams-13"), textItem(exam, { 2: { label: "Bigrams, then trigrams (2 numbers; no commas inside a number)", expected: [p.bi, p.tri], steps: [`V² = ${commas(p.bi)}.`, `V³ = ${commas(p.tri)}.`] } })),
  ]);
}
