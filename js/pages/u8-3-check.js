// Check 8.3: six questions, answers computed from js/core where numeric.
import { checkQuestions } from "../units/u8/checks.js";
import { check } from "../units/u8/text/check-8-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on slices, leakage, fairness gaps, model cards and the four-fifths rule. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
