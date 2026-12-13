// Check questions for Unit 9: text-file choices -> ctx.check specs; one question per topic becomes a live checker (answer from js/core and compute.js).
import { trainingEnergyKwh } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";
import { kAnonymity, stepSuccess } from "./compute.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });

// topic -> { question index: () => checker spec }. Replaces that multiple-choice item; the other computed items stay multiple choice.
const LIVE = {
  "9.1": {
    3() {
      const g = [5, 4, 2];
      return { type: "checker", label: `A release has groups of ${g.join(", ")} records that look identical on the quasi-identifiers. What is its k-anonymity? (1 number)`, expected: kAnonymity(g), steps: ["k is the size of the smallest group."] };
    },
  },
  "9.2": {
    3() {
      const r = { gpus: 8, watts: 500, hours: 24, pue: 1.5 };
      return { type: "checker", label: `Fine-tuning uses ${r.gpus} GPUs at ${r.watts} W for ${r.hours} hours with PUE ${fmt(r.pue, 1)}. How much energy is that, in kWh? (1 number)`, expected: trainingEnergyKwh(r), tol: 0.5, steps: ["GPUs × kW per GPU × hours × PUE."] };
    },
  },
  "9.3": {
    2() {
      return { type: "checker", label: "Each step of an agent succeeds with probability 0.9, independently. What is the chance that a 5-step task succeeds? (1 number)", expected: stepSuccess(0.9, 5), tol: 0.005, steps: ["Multiply 0.9 by itself five times."] };
    },
  },
};

/** Questions of a topic's Check: the text file's choices, with one computed-numeric item swapped for a live checker. */
export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.() ?? choice(q));
