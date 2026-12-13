// 3.2.2 Backpropagation through time: forward chain, backward gradients, update, stepper, exam on a two-step RNN.
import { bpttFacts } from "../units/u3/calc.js";
import { bpttFigure, bpttSteps } from "../units/u3/figures/recurrent.js";
import { bindSubject, check, examAll, mountU3, sceneStepPart, theoryPart } from "../units/u3/kit.js";
import { map222 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-2-2.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map222());
  const e = bpttFacts().exam;
  const checks = {
    0: {
      1: check("h₁, h₂ and the loss L (3 numbers)", [e.steps[0].h, e.steps[1].h, e.loss], ["h₁ = tanh(wₕₕ h₀ + wₓₕ x₁).", "h₂ = tanh(wₕₕ h₁ + wₓₕ x₂).", "L = ½(h₂ − y)²."]),
      2: check("∂L/∂h₂, δ₂, ∂L/∂h₁, δ₁ (4 numbers)", [e.dh[2], e.da[2], e.dh[1], e.da[1]], ["∂L/∂h₂ = h₂ − y; δ = ∂L/∂h × (1 − h²).", "∂L/∂h₁ = wₕₕ δ₂; then δ₁ = ∂L/∂h₁ × (1 − h₁²)."]),
      3: check("∂L/∂wₕₕ (1 number)", e.gW, ["Add δₖ hₖ₋₁ over the steps; h₀ = 0."]),
      4: check("Updated wₕₕ (1 number)", e.next.whh, ["wₕₕ ← wₕₕ − η ∂L/∂wₕₕ."]),
    },
  };
  mountU3(root, ctx, S, "Backpropagation through time unrolls the network, runs the forward pass, then sends the gradient back through every copy. A shared weight gets one term per step, and each step back multiplies the gradient by a factor.", [
    theoryPart(S, bpttFigure),
    sceneStepPart(bpttSteps()),
    examAll(S, checks),
  ]);
}
