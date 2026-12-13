// 4.3.2 Causal attention for autoregressive models: the triangle mask, the future that cannot change the past, the KV cache.
import { card } from "../modules/attention/exam.js";
import { problems } from "../modules/attention/problems.js";
import { labelNaN } from "../units/u4/bind.js";
import { c432 } from "../units/u4/calc.js";
import { causalFigure, causalPicture } from "../units/u4/figures/masks.js";
import { bindSubject, examSection, mountSubject, oldCard, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-3-2.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c432(ex);
  const [w, o] = [c.triWeights, c.triOutput];
  const free = c.aliceFree;
  const S = bindSubject(subject, {
    "[[1, 0, 0], [0.3302, 0.6698, 0], [0.2483, 0.2483, 0.5035]]": w,
    "[[1,0,0],[0.3302,0.6698,0],[0.2483,0.2483,0.5035]]": w,
    "[[1, 0], [0.3302, 1.3395], [1.2552, 1.5035]]": o,
    "[[1,0],[0.3302,1.3395],[1.2552,1.5035]]": o,
    "[[1.3395, 1.3210], [0.6605, 2.6790]]": free.output,
    "[0.3302, 0.6698, 0]": w[1],
    "[0.2483, 0.2483, 0.5035]": w[2],
    "[0.3302, 0.6698]": w[1].slice(0, 2),
    "[0.3302, 1.3395]": o[1],
    "[0.3302, 1.3396]": c.triOutputHand[1],
    "[0.7071, 0.7071, 1.4142]": c.triScaled[2],
    "[1.3395, 1.3210]": free.output[0],
    "[0.6605, 2.6790]": free.output[1],
    "[1, 0, 0]": w[0],
  }, labelNaN);
  const steps = stepsOf(S, c, (i) => causalPicture(i, c));
  const checks = {
    "0.1": { label: "Scores QKᵀ, row by row (9 numbers)", expected: c.triScores },
    "0.2": { label: "Weights of row 2 (two entries), then row 3 (3 numbers)", expected: [...w[1].slice(0, 2), ...w[2]] },
    "0.3": { label: "Output of row 2 (2 numbers)", expected: o[1] },
    "1.0": { label: "Visible pairs, then blocked pairs (2 numbers)", expected: [c.pairs5, c.blocked5] },
    "2.0": { label: "Causal weight matrix (4 numbers)", expected: c.aliceMasked.weights },
    "2.1": { label: "Output Z (4 numbers)", expected: c.aliceMasked.output },
  };
  mountSubject(root, ctx, S, "Causal attention lets each token see itself and earlier tokens only. A decoder can then train on whole sentences in parallel, yet still generate one token at a time.", [
    theoryPart(S, causalFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks, cards: [oldCard(card, problems, "var-attention-4")] }),
    trainerFrom(S),
  ]);
}
