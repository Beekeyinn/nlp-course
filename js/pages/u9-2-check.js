// Check 9.2: six questions on hallucination, grounding and training cost.
import { checkQuestions } from "../units/u9/checks.js";
import { check } from "../units/u9/text/check-9-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on hallucination, grounding and the cost of training. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
