// Check 9.1: six questions on ethics, bias and privacy.
import { checkQuestions } from "../units/u9/checks.js";
import { check } from "../units/u9/text/check-9-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on risks, bias and privacy. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
