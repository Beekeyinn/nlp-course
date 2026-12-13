// 3.1.2 Feedforward networks: neuron to loss in the figure, one forward pass in the stepper, exam on the 2-2-1 net.
import { ffnFacts } from "../units/u3/calc.js";
import { ffnFigure, ffnSteps } from "../units/u3/figures/basics.js";
import { bindSubject, check, examAll, mountU3, sceneStepPart, theoryPart } from "../units/u3/kit.js";
import { map112 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-1-2.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map112());
  const { ffn } = ffnFacts();
  const checks = {
    0: {
      1: check("Hidden values h (2 numbers)", ffn.h1, ["a = W1 x + b1 gives the two pre-activations.", "Apply tanh to each entry."]),
      2: check("Output y (1 number)", ffn.y[0], ["z = W2 h + b2.", "y = σ(z)."]),
      3: check("Cross-entropy loss (1 number)", ffn.loss, ["The correct label is 1, so L = −ln y."]),
    },
  };
  mountU3(root, ctx, S, "A feedforward network multiplies by weights, adds a bias and applies an activation, layer after layer, in one direction. It has no memory and a fixed input size, which is where recurrent networks begin.", [
    theoryPart(S, ffnFigure),
    sceneStepPart(ffnSteps()),
    examAll(S, checks),
  ]);
}
