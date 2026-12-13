// Check 3.3: vanishing gradients, LSTM and GRU.
import { checkQuestions } from "../units/u3/checks.js";
import { check } from "../units/u3/text/check-3-3.js";

export function mount(root, ctx) {
  const n = check.questions.length;
  ctx.check(root, { intro: `Questions on vanishing gradients, the LSTM cell and the GRU. Answer all ${n}, then open the ones you missed.`, questions: checkQuestions(check) });
}
