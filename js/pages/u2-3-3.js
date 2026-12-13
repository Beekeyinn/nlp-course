// 2.3.3 The vector space model: angle figure, a six-step ranking stepper, text-file exam items with live checks.
import { vsmFacts, vsmFigure, vsmSteps, vsmStepper } from "../units/u2/figures/tfidf.js";
import { bullets, examPart, f4, int, join, mountSubject, plain, stepPart, textItem, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-3-3.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const STEP_BODIES = [
  "Give the query its own TF-IDF vector over the same vocabulary.",
  "Multiply the matching weights and add them up.",
  "Take the length of the query and of the document.",
  "Divide the dot product by both lengths.",
  "Score the other two documents the same way.",
  "Sort the documents from the highest cosine to the lowest.",
];

export function mount(root, ctx) {
  const f = vsmFacts();
  const D = subject.data;
  const r = f.rank;
  const q = D.queries[0];
  const cos = (i) => (Number.isNaN(r.scores[i]) ? 0 : r.scores[i]);
  const doc = (i) => `Doc ${int(i + 1)}`;
  const items = subject.exam;
  const w = (word) => r.vector[f.m.vocab.indexOf(word)];
  mountSubject(root, ctx, subject, "In the vector space model a document is a point in a space with one axis per word, and similarity is the angle between two such points.", [
    theoryOf(subject, vsmFigure, {
      points: bullets(subject, {
        0: {
          1: () => `With the vocabulary ${f.sv.join(", ")}, the document ${D.slideDocs[0].join(" ")} is [${f.sc[0].join(", ")}].`,
          2: () => `The document ${D.slideDocs[1].join(" ")} is [${f.sc[1].join(", ")}].`,
        },
        1: { 2: () => `Here the two vectors share one of two active words, and their cosine is ${plain(f.slideCos)}.` },
        3: {
          0: () => `Documents ${D.docs.map((d, i) => `${doc(i)} ${d}`).join(", ")}, with TF-IDF weights.`,
          1: () => `The query ${q} has TF 1/${int(q.split(" ").length)} for each word, so its vector is [${r.vector.map((x) => (x === 0 ? "0" : f4(x))).join(", ")}].`,
          2: () => `Cosines: ${r.order.map((i) => `${doc(i)} ${plain(cos(i))}`).join(", ")}.`,
          3: () => `Rank ${join(r.order.map(doc))}.`,
        },
        4: {
          0: () => `With plain counts, ${D.countDocs.join(" and ")} have cosine ${plain(f.countCos)} because they share the, sat and on.`,
          1: () => `Those words occur in both documents, so IDF is 0 and the TF-IDF cosine is ${plain(f.tfidfCos)}.`,
        },
      }),
    }),
    stepPart("step", vsmStepper, vsmSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(
      textItem(items[0], { 0: { label: "Cosine of the two vectors", expected: f.slideCos, steps: [`cat dog = [${f.sc[0].join(", ")}], cat bird = [${f.sc[1].join(", ")}].`, "Dot product over the two lengths."] } }),
      textItem(items[1], {
        0: { label: "Query weights for AI and amazing (2 numbers)", expected: [w("ai"), w("amazing")], steps: ["TF is 1/2 for each query word.", "Multiply by the IDF of the word."] },
        1: { label: "Cosines with Doc 3, Doc 2, Doc 1 (3 numbers)", expected: [cos(2), cos(1), cos(0)], steps: [`Doc 3: dot ${f4(f.dot3)}, lengths ${f4(f.queryNorm)} and ${f4(f.doc3Norm)}.`] },
      }),
      textItem(items[2], { 0: { label: "Cosine of counts, then of TF-IDF vectors (2 numbers)", expected: [f.countCos, f.tfidfCos], steps: ["Count vectors share the, sat and on.", "Those words have IDF 0, so no shared weight remains."] } }),
    ),
  ]);
}
