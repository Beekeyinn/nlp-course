// 2.5.1 Cosine similarity: angle and dial figure, data flow on two typed vectors, cat-and-dog stepper, old cosine problems, trainer.
import { COSINE_FLOW_LABELS, cosineFacts, cosineFigure, cosineFlowDef, cosineStepper, cosineSteps } from "../units/u2/figures/cosine.js";
import { bullets, examPart, f2, f4, flowPart, mountSubject, oldCards, plain, stepPart, textTrainer, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-5-1.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

const FLOW_BODIES = [
  "Type or keep two vectors of the same length.",
  "Multiply matching entries and add them up.",
  "Take each vector's length: the root of its dot product with itself.",
  "Divide the dot product by the two lengths.",
  "Read the cosine and the angle it gives.",
];
const STEP_BODIES = [
  "Write the two vectors side by side.",
  "Multiply matching entries and add.",
  "Take the length of each vector.",
  "Divide the dot product by both lengths.",
  "Turn the cosine into an angle.",
];
const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;

export function mount(root, ctx) {
  const f = cosineFacts();
  const D = subject.data;
  const { cat, dog, car } = D.pets;
  const { p, q } = D.small;
  const prod = (a, b) => a.map((x, i) => `${plain(x)} x ${plain(b[i])}`).join(" + ");
  mountSubject(root, ctx, subject, "Cosine similarity compares the direction of two vectors and ignores their length: 1 for the same direction, 0 for a right angle, -1 for opposite.", [
    theoryOf(subject, cosineFigure, {
      points: bullets(subject, {
        2: {
          0: () => `p = ${vec(p)} and q = ${vec(q)}.`,
          1: () => `Dot product ${prod(p, q)} = ${plain(f.pq.dot)}; lengths ${plain(f.pq.np)} and ${f4(f.pq.nq)}.`,
          2: () => `Cosine = ${plain(f.pq.dot)} / (${plain(f.pq.np)} x ${f4(f.pq.nq)}) = ${f4(f.pq.cos)}, an angle of ${plain(f.pq.deg, 0)} degrees.`,
        },
        4: {
          0: () => `cat = ${vec(cat)}, dog = ${vec(dog)}, car = ${vec(car)}.`,
          1: () => `cat . dog = ${plain(f.catDog.dot)} with lengths ${f4(f.catDog.nc)} and ${f4(f.catDog.nd)}, so cos = ${f4(f.catDog.cos)} (angle ${f2(f.catDog.deg)} degrees).`,
          2: () => `cat . car = ${plain(f.catCar.dot)}, so cos = ${f4(f.catCar.cos)}.`,
        },
        5: {
          0: () => `Stretching a vector leaves its cosine unchanged: cos(${vec(D.stretch.a)}, ${vec(D.stretch.b)}) = ${plain(f.stretch.cos)}, the same as cos(${vec(D.stretch.a)}, ${vec(D.stretch.a)}).`,
          1: () => `The dot product does change, from ${plain(f.stretch.dotSame)} to ${plain(f.stretch.dotStretch)}.`,
        },
      }),
      pitfalls: {
        2: { 0: () => `Round late and quote cosines to 4 decimals. At 2 decimals you can land outside the exam's tolerance of 0.001. For cat and lion the exact value is ${f4(f.catLion)}, which reads ${f2(f.catLion)} at 2 decimals.` },
      },
    }),
    flowPart([{ label: "Vector A", value: cat.join(", ") }, { label: "Vector B", value: dog.join(", ") }], cosineFlowDef, COSINE_FLOW_LABELS, FLOW_BODIES),
    stepPart("step", cosineStepper, cosineSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(oldCards("exam-q5", "pb-embeddings-02", "var-embeddings-1")),
    textTrainer(subject.trainer, {
      "Worked numeric": `cat.dog = ${plain(f.catDog.dot)}, |cat| = ${f4(f.catDog.nc)}, |dog| = ${f4(f.catDog.nd)}, so cos(cat, dog) = ${f4(f.catDog.cos)}. cos(cat, car) = ${f4(f.catCar.cos)}. Cat is far closer to dog than to car.`,
    }),
  ]);
}
