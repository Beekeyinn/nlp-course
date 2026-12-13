// Check 8.1: six questions, answers computed from js/core where numeric.
import { checkQuestions } from "../units/u8/checks.js";
import { check } from "../units/u8/text/check-8-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on precision, recall, F1, BLEU and ROUGE. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
