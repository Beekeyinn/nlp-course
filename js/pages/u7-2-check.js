// Check 7.2: six questions on multilingual models, transfer and Devanagari tokenisation.
import { checkQuestions } from "../units/u7/checks.js";
import { check } from "../units/u7/text/check-7-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on Devanagari counts, byte-level tokens, language sampling and transfer. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
