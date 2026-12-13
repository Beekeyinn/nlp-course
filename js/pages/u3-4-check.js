// Check 3.4: sequence models and encoder-decoder architectures.
import { checkQuestions } from "../units/u3/checks.js";
import { check } from "../units/u3/text/check-3-4.js";

export function mount(root, ctx) {
  const n = check.questions.length;
  ctx.check(root, { intro: `Questions on sequence modelling and encoder-decoder models. Answer all ${n}, then open the ones you missed.`, questions: checkQuestions(check) });
}
