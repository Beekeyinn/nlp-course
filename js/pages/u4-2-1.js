// 4.2.1 Self-attention: Q, K and V from one input, the five-step computation, and why order is invisible.
import { c421 } from "../units/u4/calc.js";
import { qkvFigure, qkvPicture } from "../units/u4/figures/qkv.js";
import { bindSubject, examSection, mountSubject, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-2-1.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c421(ex);
  const S = bindSubject(subject, {
    "[[1,1],[1,2]]": c.Q,
    "[[1,0],[2,1]]": c.V,
    "[[1,2],[1,3]]": c.scores,
    "[[0.7071,1.4142],[0.7071,2.1213]]": c.scaled,
    "[[0.3302,0.6698],[0.1956,0.8044]]": c.weights,
    "[[1.6698,0.6698],[1.8044,0.8044]]": c.output,
    "[0.7071,2.1213]": c.scaled[1],
    "[0.1956,0.8044]": c.weights[1],
    "[1,3]": c.scores[1],
    "0.8044": c.weights[1][1],
  });
  const steps = stepsOf(S, c, (i) => qkvPicture(i, c));
  const checks = {
    "0.1": { label: "Q, K and V, row by row (12 numbers)", expected: [...c.Q.flat(), ...c.K.flat(), ...c.V.flat()] },
    "0.2": { label: "Attention weights of token 2 (2 numbers)", expected: c.weights[1] },
    "1.1": { label: "Number of scores in QKᵀ", expected: 4 * 4 },
  };
  mountSubject(root, ctx, S, "Each token makes a query, a key and a value from the same input. Queries and keys decide how much each token listens to the others; values carry what is passed on.", [
    theoryPart(S, qkvFigure(c, ex.qkv)),
    stepsPart(steps),
    examSection(S, { checks }),
    trainerFrom(S),
  ]);
}
