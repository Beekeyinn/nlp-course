// 3.3.2 The LSTM cell and its gates: the cell in the figure, editable cell data flow, one-step stepper, exam, answer trainer.
import { lstmFacts } from "../units/u3/calc.js";
import { CELL_BODIES, CELL_LABELS, cellFlow, cellFlowSteps } from "../units/u3/figures/flows.js";
import { lstmFigure, lstmSteps } from "../units/u3/figures/lstm.js";
import { bindSubject, check, examAll, mountU3, sceneStepPart, stepPart, theoryPart, trainerOf } from "../units/u3/kit.js";
import { map332 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-3-2.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map332());
  const L = lstmFacts();
  const { one, ex2, slide27: s, path, count } = L;
  const checks = {
    1: {
      1: check("f, i, C̃ and o (4 numbers)", [one.f, one.i, one.cand, one.o], ["Each gate is σ(wₕ h + wₓ x + b); the candidate uses tanh."]),
      2: check("Cₜ (1 number)", one.c, ["Cₜ = f × Cₜ₋₁ + i × C̃."]),
      3: check("hₜ (1 number)", one.h, ["hₜ = o × tanh(Cₜ)."]),
    },
    2: { 1: check("C₁ and h₁ (2 numbers)", [ex2[0].c, ex2[0].h], ["Stack [h₀, x₁], compute the four values, then update C and h."]) },
    3: {
      2: check("fₜ (3 numbers)", s.f, ["Row by row: $W_f$ [h, x] + $b_f$, then the sigmoid."]),
      3: check("fₜ * Cₜ₋₁ (3 numbers)", s.fc, ["Multiply entry by entry."]),
    },
    4: {
      1: check("The LSTM product (1 number)", path.lstm, ["Multiply the four forget gates."]),
      2: check("The RNN product (1 number)", path.rnn, ["Each factor is w × slope; multiply the four."]),
      3: check("LSTM parameters (1 number)", count.lstm, ["4 × (nₕ (nₕ + nₓ) + nₕ)."]),
    },
  };
  mountU3(root, ctx, S, "An LSTM adds a cell state that runs along the cell like a belt. Three sigmoid gates decide what to forget, what to write and what to show, so the memory is updated by addition, not by repeated multiplication.", [
    theoryPart(S, lstmFigure),
    stepPart("dataflow", cellFlow, cellFlowSteps().map((st, i) => ({ ...st, body: CELL_BODIES[i] })), (_, i) => CELL_LABELS[i]),
    sceneStepPart(lstmSteps()),
    examAll(S, checks),
    trainerOf(S),
  ]);
}
