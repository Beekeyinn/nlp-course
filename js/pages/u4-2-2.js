// 4.2.2 Scaled dot-product attention: golden numbers in both hand-rounded and exact form (DECISIONS D1).
import { card } from "../modules/attention/exam.js";
import { problems } from "../modules/attention/problems.js";
import { c422 } from "../units/u4/calc.js";
import { q1Picture, scaledFigure } from "../units/u4/figures/qkv.js";
import { bindSubject, examSection, mountSubject, oldCard, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-2-2.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c422(ex);
  const S = bindSubject(subject, {
    "[1.4142,0.7071]": c.q1Scaled,
    "[0.6698,0.3302]": c.q1Weights,
    "[2.3396,2.6604]": c.q1OutputHand,
    "[2.3395,2.6605]": c.q1OutputExact,
    "[0.7311,0.2689]": c.q1Unscaled,
    "[0.6225,0.3775]": c.q1DividedByDk,
    "[0.9997,0.0003]": c.bigWeights,
    "[0.1956,0.8044]": c.var1Weights,
    "[0.7071,2.1213]": c.var1Scaled,
    "[3.6088,2.6088]": c.var1OutputHand,
    "[3.6089,2.6089]": c.var1OutputExact,
    "[[0.7071,0],[0,0.7071]]": c.aliceScaled,
    "[[0.6698,0.3302],[0.3302,0.6698]]": c.aliceWeights,
    "[[1.3395,1.3210],[0.6605,2.6790]]": c.aliceOutputExact,
    "[1.3395,1.3210]": c.aliceOutputExact[0],
    "[0.6605,2.6790]": c.aliceOutputExact[1],
    "[1.340,1.320]": c.aliceOutput3dp[0],
    "[0.660,2.680]": c.aliceOutput3dp[1],
    "[2.34,2.66]": c.hand2dp,
    "1.4142": Math.SQRT2,
    "0.0003": c.bigSlope,
    "0.6698": c.q1Weights[0],
    "0.3302": c.q1Weights[1],
  });
  const steps = stepsOf(S, c, (i) => q1Picture(i, c, ex));
  const checks = {
    "0.2": { label: "Scores, scaled scores, then weights (6 numbers)", expected: [...c.q1Scores, ...c.q1Scaled, ...c.q1Weights] },
    "0.3": { label: "Attention output (2 numbers)", expected: c.q1OutputHand },
    "1.1": { label: "Scores, then scaled scores (4 numbers)", expected: [...c.var1Scores, ...c.var1Scaled] },
    "1.2": { label: "Weights, then output (4 numbers)", expected: [...c.var1Weights, ...c.var1OutputHand] },
    "2.0": { label: "QKᵀ, then scaled scores (8 numbers)", expected: [...c.aliceScores.flat(), ...c.aliceScaled.flat()] },
    "2.1": { label: "Weight matrix (4 numbers)", expected: c.aliceWeights },
    "2.2": { label: "Output Z (4 numbers)", expected: c.aliceOutputExact },
  };
  mountSubject(root, ctx, S, "Score, divide by $\\sqrt{d_k}$, softmax each row, blend the values. The division keeps softmax out of saturation, which keeps gradients alive. Hand and exact outputs differ in the last digit.", [
    theoryPart(S, scaledFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks, cards: [oldCard(card, problems, "exam-q1"), oldCard(card, problems, "var-attention-1"), oldCard(card, problems, "pb-attention-01")] }),
    trainerFrom(S),
  ]);
}
