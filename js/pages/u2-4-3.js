// 2.4.3 Negative sampling: real-versus-random pairs, one worked update as a stepper, the old update and sampler problems, a concept item.
import { sgnsCost } from "../core/embeddings.js";
import { nsFacts, nsFigure, nsStepper, nsSteps } from "../units/u2/figures/embed.js";
import { bullets, examPart, f4, int, join, mountSubject, oldCards, plain, stepPart, textItem, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-4-3.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

const commas = (n) => n.toLocaleString("en-US");
const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;
const vec4 = (v) => `[${v.map((x) => f4(x)).join(", ")}]`;
const STEP_BODIES = [
  "Take a centre vector, its true context vector and one random word.",
  "Dot the centre vector with each context vector.",
  "Pass each score through the sigmoid.",
  "Add the two loss terms.",
  "Subtract each label from its probability.",
  "Weight each context vector by its error and add.",
  "Move the centre vector against the gradient.",
];

export function mount(root, ctx) {
  const f = nsFacts();
  const D = subject.data;
  const { e, uPos, uNeg, lr } = D.update;
  const r = f.r;
  const cost = sgnsCost(D.cost.V, D.cost.d, D.cost.k);
  const counts = D.samplerCounts;
  const negs = D.slideNegatives;
  mountSubject(root, ctx, subject, "Negative sampling replaces one huge prediction with a few yes-or-no questions: is this pair real, or was the word drawn at random?", [
    theoryOf(subject, nsFigure, {
      points: bullets(subject, {
        0: { 1: () => `With ${commas(D.cost.V)} words and ${int(D.cost.d)} numbers per vector that is about ${commas(cost.fullSoftmax)} multiplications per pair.` },
        1: { 2: () => `For target sat: (sat, cat) is 1; ${join(negs.map((w) => `(sat, ${w})`))} are 0.` },
        3: {
          0: () => `Take e = ${vec(e)}, positive u+ = ${vec(uPos)}, negative u- = ${vec(uNeg)}.`,
          1: () => `Scores: ${r.scores.map((x) => plain(x)).join(" and ")}. Probabilities: ${r.probs.map(f4).join(" and ")}. Loss ${f4(r.loss)}.`,
          2: () => `The gradient on e is ${vec4(r.gE)}.`,
          3: () => `With learning rate ${plain(lr)} the centre vector moves to ${vec4(r.e)} and the loss falls to ${f4(f.lossAfter)}.`,
        },
        4: { 1: () => `Counts ${counts.join(", ")} give sampling probabilities ${f.pow.map(f4).join(", ")} rather than the raw ${f.raw.map((p) => plain(p)).join(", ")}.` },
      }),
      pitfalls: {
        1: { 1: () => `The loss has 1 positive term and k negative terms, so k + 1 sigmoids in all. With k = ${int(D.cost.k)} that is ${int(D.cost.k + 1)} sigmoids, ${commas(cost.sgns)} multiplications instead of ${commas(cost.fullSoftmax)}. k is typically 5 to 20; some sources suggest 5 to 10.` },
        4: { 0: () => `Counts ${counts.join(", ")} give ${f.pow.map(f4).join(", ")}. Using raw counts gives ${f.raw.map((p) => plain(p)).join(", ")} and over-samples frequent words such as the.` },
      },
    }),
    stepPart("step", nsStepper, nsSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(
      oldCards("var-embeddings-2"),
      textItem(subject.exam[1], {
        0: { label: "Multiplications with a full softmax, then with negative sampling (2 numbers; no commas inside a number)", expected: [cost.fullSoftmax, cost.sgns], steps: ["Full softmax: V x d.", "Negative sampling: (k + 1) x d."] },
        1: { label: "Sampling probabilities (3 numbers)", expected: f.pow, steps: ["Raise each count to the power 0.75, then divide by the sum."] },
      }),
    ),
  ]);
}
