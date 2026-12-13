// Check 2.3: six questions, computed numbers live from js/core.
import { checkQuestions } from "../units/u2/checks.js";
import { check } from "../units/u2/text/check-2-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on this topic. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
