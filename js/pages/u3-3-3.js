// 3.3.3 Gated recurrent units: the GRU cell in the figure, one-step stepper, exam, parameter counts.
import { gruFacts } from "../units/u3/calc.js";
import { gruFigure, gruSteps } from "../units/u3/figures/gru.js";
import { bindSubject, check, examAll, mountU3, sceneStepPart, theoryPart } from "../units/u3/kit.js";
import { map333 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-3-3.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map333());
  const g = gruFacts();
  const checks = {
    0: {
      1: check("zₜ and rₜ (2 numbers)", [g.z, g.r], ["z = σ(wₕ h + wₓ x).", "r = σ(wₕ h + wₓ x) with the reset weights."]),
      2: check("The candidate h̃ₜ (1 number)", g.cand, ["Reset state r × h, then tanh(wₕ × (r h) + wₓ x)."]),
      3: check("hₜ (1 number)", g.h, ["hₜ = (1 − z) hₜ₋₁ + z h̃."]),
    },
    1: {
      0: check("RNN parameters (1 number)", g.count.rnn, ["nₕ² + nₕ nₓ + nₕ."]),
      1: check("GRU parameters (1 number)", g.count.gru, ["Three blocks of the same size."]),
      2: check("LSTM parameters (1 number)", g.count.lstm, ["Four blocks of the same size."]),
    },
  };
  mountU3(root, ctx, S, "A GRU keeps one state and two gates. The update gate blends the old state with a candidate, and the reset gate decides how much of the old state the candidate may read.", [
    theoryPart(S, gruFigure),
    sceneStepPart(gruSteps()),
    examAll(S, checks),
  ]);
}
