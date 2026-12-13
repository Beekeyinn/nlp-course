// Check 5.3: six questions on instruction tuning, alignment and scaling.
import { checkQuestions } from "../units/u5/checks.js";
import { check } from "../units/u5/text/check-5-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on instruction tuning, alignment and scaling. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
