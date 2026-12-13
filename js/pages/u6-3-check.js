// Check 6.3: six questions on hallucination and grounding.
import { checkQuestions } from "../units/u6/checks.js";
import { check } from "../units/u6/text/check-6-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on hallucination and grounding. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
