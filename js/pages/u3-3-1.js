// 3.3.1 Vanishing gradients: the product of factors in the figure, stepper, exam on the RNN factors, answer trainer.
import { vanishFacts } from "../units/u3/calc.js";
import { vanishFigure, vanishSteps } from "../units/u3/figures/vanishing.js";
import { bindSubject, check, examAll, mountU3, sceneStepPart, theoryPart, trainerOf } from "../units/u3/kit.js";
import { map331 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-3-1.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map331());
  const v = vanishFacts();
  const x = v.exam;
  const checks = {
    0: {
      1: check("The four tanh slopes (4 numbers)", x.slopes, ["Slope = 1 − h² at each step."]),
      2: check("The four factors (4 numbers)", x.factors, ["Factor = wₕₕ × slope at each step."]),
      3: check("The product ∂h₄/∂h₀ (1 number)", x.running.at(-1), ["Multiply the four factors."]),
      4: check("Steps until the product first falls below 0.01 (1 number)", v.firstBelow, ["Multiply by the factor again and again until the product is under 0.01."]),
    },
  };
  mountU3(root, ctx, S, "A recurrent network sends its gradient back through one factor per step. When the factors sit below 1 the product vanishes, so early inputs cannot be learned; above 1 it explodes.", [
    theoryPart(S, vanishFigure),
    sceneStepPart(vanishSteps()),
    examAll(S, checks),
    trainerOf(S),
  ]);
}
