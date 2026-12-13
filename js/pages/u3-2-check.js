// Check 3.2: recurrent networks and backpropagation through time.
import { checkQuestions } from "../units/u3/checks.js";
import { check } from "../units/u3/text/check-3-2.js";

export function mount(root, ctx) {
  const n = check.questions.length;
  ctx.check(root, { intro: `Questions on recurrent networks and backpropagation through time. Answer all ${n}, then open the ones you missed.`, questions: checkQuestions(check) });
}
