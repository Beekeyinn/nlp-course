// 3.2.1 Recurrent neural networks: the recurrence and unrolling in the figure, one-cell data flow, three-step stepper, exam.
import { rnnFacts } from "../units/u3/calc.js";
import { RNN_BODIES, RNN_LABELS, rnnFlow, rnnFlowSteps } from "../units/u3/figures/flows.js";
import { rnnFigure, rnnSteps } from "../units/u3/figures/recurrent.js";
import { bindSubject, check, examAll, mountU3, sceneStepPart, stepPart, theoryPart } from "../units/u3/kit.js";
import { map221 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-2-1.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map221());
  const { memory, count } = rnnFacts();
  const m = memory.steps;
  const checks = {
    0: {
      1: check("h₁ (1 number)", m[0].h, ["h₁ = tanh(wₕₕ h₀ + wₓₕ x₁ + b), with h₀ = 0."]),
      2: check("h₂ and h₃ (2 numbers)", [m[1].h, m[2].h], ["h₂ = tanh(wₕₕ h₁ + wₓₕ x₂ + b).", "h₃ = tanh(wₕₕ h₂ + wₓₕ x₃ + b)."]),
    },
    1: {
      1: check("Parameters with one bias (1 number)", count.slide, ["nₕ² + nₕ nₓ + nₕ."]),
      2: check("Parameters as nn.RNN counts them (1 number)", count.torch, ["Add a second bias vector of nₕ numbers."]),
      3: check("Parameters at hidden size 128 (1 number)", count.wide, ["The recurrent matrix is now 128 × 128."]),
    },
  };
  mountU3(root, ctx, S, "A recurrent network reads a sequence one token at a time and carries a hidden state forward. The same weights are used at every step, so any length fits and the count of parameters stays fixed.", [
    theoryPart(S, rnnFigure),
    stepPart("dataflow", rnnFlow, rnnFlowSteps().map((st, i) => ({ ...st, body: RNN_BODIES[i] })), (_, i) => RNN_LABELS[i]),
    sceneStepPart(rnnSteps()),
    examAll(S, checks),
  ]);
}
