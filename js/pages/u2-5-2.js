// 2.5.2 Semantic similarity: meaning ranks, distance against angle, operation counts, centring and analogy; a distance-versus-cosine stepper and the old distance and analogy problems.
import { semanticFacts, semanticFigure, semanticStepper, semanticSteps } from "../units/u2/figures/cosine.js";
import { bullets, examPart, f4, int, mountSubject, oldCards, plain, stepPart, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-5-2.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;
const STEP_BODIES = [
  "Subtract, square and add, then take the root.",
  "Do the same for the second word.",
  "Divide the dot product by both lengths.",
  "Do the same for the second word.",
  "Rank the words by each measure and compare.",
];

export function mount(root, ctx) {
  const f = semanticFacts();
  const D = subject.data;
  const r = D.royal;
  mountSubject(root, ctx, subject, "Semantic similarity asks how close two meanings are. In a vector space that is a distance or an angle, and the two can rank words differently.", [
    theoryOf(subject, semanticFigure, {
      points: bullets(subject, {
        1: {
          2: () => `With Gender, Age, Royalty features boy = ${vec(r.boy)}, girl = ${vec(r.girl)}, queen = ${vec(r.queen)}, boy is closer to girl by distance (${plain(f.dist.girl)} against ${f4(f.dist.queen)}).`,
          3: () => `By cosine boy is closer to queen (${f4(f.cos.queen)} against ${f4(f.cos.girl)}).`,
        },
        2: { 1: () => `For a vector of n = ${int(f.ops.n)} numbers a dot product needs 2n - 1 = ${int(f.ops.dot)} operations and a Euclidean distance 3n - 1 = ${int(f.ops.euclid)}.` },
        3: {
          1: () => `On the Gender-Age plane with mean ${vec(f.mean)}, boy is closer to child than infant before centring (cosine ${f4(f.raw.child)} against ${f4(f.raw.infant)}).`,
          2: () => `After centring the order flips (${f4(f.centred.child)} against ${f4(f.centred.infant)}).`,
        },
        4: {
          1: () => `Take king - man + woman with the three-feature table: ${vec(r.king)} - ${vec(r.man)} + ${vec(r.woman)} = ${vec(f.analogy.vector)}.`,
          2: () => `The nearest word is queen ${vec(r.queen)} at distance ${plain(f.analogy.queen)}; princess is at distance ${plain(f.analogy.princess)}.`,
        },
      }),
    }),
    stepPart("step", semanticStepper, semanticSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(oldCards("pb-embeddings-04", "pb-embeddings-05")),
  ]);
}
