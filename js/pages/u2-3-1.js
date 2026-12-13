// 2.3.1 Bag of words and term frequency: counts-to-TF figure, a four-step TF stepper.
import { bowFacts, bowFigure, bowStepper, bowSteps } from "../units/u2/figures/tfidf.js";
import { bullets, f4, int, mountSubject, plain, stepPart, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-3-1.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const nice = (w) => ({ i: "I", nlp: "NLP", ai: "AI" })[w] ?? w;
export function mount(root, ctx) {
  const f = bowFacts();
  const D = subject.data;
  const cat = f.cat;
  const nCat = cat.toks.filter((w) => w === "cat").length;
  const tfCat = cat.tf[cat.vocab.indexOf("cat")];
  const names = f.vocab.map(nice);
  const first = f.counts.map((c, i) => ({ w: names[i], c, p: f.tf[i] }));
  const maxC = Math.max(...f.counts);
  const hi = first.filter((x) => x.c === maxC);
  const lo = first.filter((x) => x.c !== maxC);
  const N = f.toks.length;
  // step bodies add the live value; the step label already names the action
  const STEP_BODIES = [
    "Count the words in the document: N.",
    `${int(f.vocab.length)} distinct words; ${hi.map((x) => x.w).join(", ")} occur${hi.length > 1 ? "" : "s"} most, ${int(maxC)} times each.`,
    `${hi[0].w}: ${int(hi[0].c)}/${int(N)} = ${f4(hi[0].p)}.`,
    "Add the TF values: the total is 1.",
  ];
  mountSubject(root, ctx, subject, "A bag of words turns a document into a row of counts. Dividing by the document's length turns the counts into shares that compare fairly.", [
    theoryOf(subject, bowFigure, {
      points: bullets(subject, {
        2: { 1: () => `In the document “${D.catDoc[0]}”, cat occurs ${int(nCat)} times in ${int(cat.toks.length)} words, so TF(cat) = ${plain(tfCat)}.` },
        3: {
          0: () => `Document: “${D.docs[0]}”. It has ${int(f.toks.length)} words and ${int(f.vocab.length)} distinct ones.`,
          1: () => `Counts: ${first.map((x) => `“${x.w}” ${int(x.c)}`).join(", ")}.`,
          2: () => `TF of the first three is ${int(hi[0].c)}/${int(f.toks.length)} = ${f4(hi[0].p)} and of the last three ${int(lo[0].c)}/${int(f.toks.length)} = ${f4(lo[0].p)}.`,
          3: () => `The TF values add up to ${plain(f.tfSum)}.`,
        },
      }),
      pitfalls: { 2: { 0: () => `“${D.catDoc[0]}” has ${int(cat.toks.length)} words, so TF(cat) = ${int(nCat)}/${int(cat.toks.length)}, not ${int(nCat)}/${int(cat.vocab.length)}. The ${int(cat.vocab.length)} there is the vocabulary size, and dividing by the number of documents is another wrong turn.` } },
    }),
    stepPart("step", bowStepper, bowSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
  ]);
}
