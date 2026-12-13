// 2.2.3 Smoothing: unseen-mass figure, a Laplace stepper, the old smoothing problems and the text file's comparison item.
import { smoothFacts, smoothFigure, smoothSteps, smoothStepper } from "../units/u2/figures/lm.js";
import { bullets, examPart, f4, int, join, mountSubject, oldCards, plain, stepPart, textItem, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-2-3.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const STEP_BODIES = [
  "Count the pairs that start with the history word.",
  "Add 1 to every count, the unseen words too.",
  "Add V to the total, since V words each gained 1.",
  "Divide each new count by the new total.",
  "Add the row up: it must still be 1.",
];

export function mount(root, ctx) {
  const f = smoothFacts();
  const D = subject.data;
  const { words, counts } = D.unigram;
  const den = f.uni.total + f.uni.V;
  const hist = D.bigram.history;
  const nPair = (w) => f.m.bigram.get(`${hist} ${w}`) ?? 0;
  const [a, b, c] = D.bigram.words; // like, love, ai
  const frac = (n, d, p) => `${int(n)}/${int(d)} = ${plain(p)}`;
  const items = subject.exam;
  mountSubject(root, ctx, subject, "Smoothing takes a little probability from the pairs a model has seen and gives it to the pairs it has not, so no sentence is called impossible.", [
    theoryOf(subject, smoothFigure, {
      points: bullets(subject, {
        2: {
          0: () => `Counts: ${words.map((w, i) => `${w} ${int(counts[i])}`).join(", ")}. Total ${int(f.uni.total)} and V = ${int(f.uni.V)}.`,
          1: () => `Unsmoothed: ${join(f.uni.mle.map((p) => plain(p)))}.`,
          2: () => `With Laplace the denominator is ${int(f.uni.total)} + ${int(f.uni.V)} = ${int(den)}, giving ${join(f.uni.lap.map((p, i) => `${int(counts[i] + 1)}/${int(den)} = ${plain(p)}`))}.`,
        },
        3: {
          0: () => `Corpus: ${D.bigram.sentences.join(", ")}, so V = ${int(f.V)} and C(I) = ${int(f.C)}.`,
          1: () => `P(${a} | I) falls from ${int(nPair(a))}/${int(f.C)} to ${frac(nPair(a) + 1, f.C + f.V, f.at(1, a))} and P(${b} | I) from ${int(nPair(b))}/${int(f.C)} to ${frac(nPair(b) + 1, f.C + f.V, f.at(1, b))}.`,
          2: () => `The unseen P(AI | I) rises from ${plain(f.at(0, c))} to ${frac(nPair(c) + 1, f.C + f.V, f.at(1, c))}.`,
          3: () => `The whole row still sums to ${plain(f.rowSum)}.`,
        },
        4: { 2: () => `In the bigram example k = ${plain(D.ks[1])} gives P(${a} | I) = ${plain(f.at(D.ks[1], a))}, P(${b} | I) = ${plain(f.at(D.ks[1], b))} and P(AI | I) = ${plain(f.at(D.ks[1], c))}.` },
      }),
      pitfalls: {
        2: { 0: () => `Check that the answers add to 1. Values such as 0.50, 0.40 and 0.20 add up to 1.1, so they cannot be probabilities. With counts ${counts.join(", ")} (total ${int(f.uni.total)}, V = ${int(f.uni.V)}) the formula gives ${join(counts.map((n) => `${int(n + 1)}/${int(den)}`))}.` },
        3: { 0: () => `A smoothed row must still add to 1: ${f.row(1).map((p) => plain(p)).join(" + ")} = ${plain(f.rowSum)}. If it does not, V or the counts are wrong.` },
        4: { 0: () => `In the example P(${a} | I) drops from ${f4(f.drop.from)} to ${plain(f.drop.to)}. With a big vocabulary the loss is far larger. This is why add-k or Good-Turing is preferred in practice.` },
      },
    }),
    stepPart("step", smoothStepper, smoothSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(oldCards("pb-tfidf-ngrams-05", "var-tfidf-ngrams-1"), textItem(items[2])),
  ]);
}
