// 2.1.2 Corpora, counts and probability: six states of one figure, a word-counter stepper, the old counter problem and the text file's MLE item.
import { unigramProb } from "../core/ngram.js";
import { corpusFacts, corpusFigure, counterStepper, counterSteps, model } from "../units/u2/figures/lang.js";
import { bullets, examPart, f4, int, mountSubject, oldCards, plain, stepPart, textItem, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-1-2.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const STEP_BODIES = [
  "Split the sentence at the spaces and count the words.",
  "Tally every distinct word.",
  "Count the distinct words.",
  "Divide the count of I by N.",
  "Divide the count of Python by N.",
];

export function mount(root, ctx) {
  const f = corpusFacts();
  const cat = model(["cat cat dog bird"]); // item 1: P(cat) = 2 / 4
  const [, , love, cdb] = subject.data.examples;
  const cdbWords = cdb.sentences[0].split(" ");
  const nCat = cdbWords.filter((w) => w === "cat").length;
  const exam = subject.exam[1];
  mountSubject(root, ctx, subject, "Counting is the whole method: a probability is a count divided by a total, and a conditional probability divides by the count of the word before.", [
    theoryOf(subject, corpusFigure, {
      points: bullets(subject, {
        0: { 3: () => `${love.sentences.join(" and ")} have ${int(f.love.N)} tokens but only ${int(f.love.V)} vocabulary words: I, love, NLP, AI.` },
        1: {
          1: () => `In the corpus “cat cat dog bird”, cat occurs ${int(cat.unigram.get("cat"))} times out of ${int(cat.N)} words.`,
          2: () => `So there is a ${plain(unigramProb(cat, "cat") * 100, 0)} percent chance of meeting cat.`,
        },
        2: { 2: () => `So P(AI | love) = ${plain(f.love.pAI)}.` },
        3: { 2: () => `In ${cdb.sentences[0]}, cat occurs ${int(nCat)} times in ${int(f.catDogBird.N)} words, so P(cat) = ${int(nCat)}/${int(f.catDogBird.N)} = ${plain(f.catDogBird.pCat)}.` },
        5: {
          1: () => `Lower-case it and drop the full stops: ${int(f.three.N)} tokens, ${int(f.three.V)} vocabulary words.`,
          2: () => `P(cat) = 2/${int(f.three.N)} = ${plain(f.three.pCat)}.`,
          3: () => `After cat the next word is sat once and likes once, so P(sat | cat) = ${plain(f.three.pSat)}.`,
        },
      }),
      pitfalls: { 0: { 0: () => `Tokens count every occurrence; the vocabulary counts distinct words. In ${love.sentences.join(" and ")} that is ${int(f.love.N)} against ${int(f.love.V)}. Smoothing later uses the vocabulary size V.` } },
    }),
    stepPart("step", counterStepper, counterSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(
      oldCards("pb-tfidf-ngrams-01"),
      textItem(exam, {
        0: { label: "P(AI | love)", expected: f.love.pAI, steps: ["Count(love AI) = 1 and Count(love) = 2.", `1/2 = ${f4(f.love.pAI)}.`] },
        1: { label: "P(cat)", expected: f.catDogBird.pCat, steps: [`cat occurs ${int(nCat)} times in ${int(f.catDogBird.N)} words.`] },
      }),
    ),
  ]);
}
