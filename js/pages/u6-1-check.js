// Check 6.1: six questions on generative AI, prompting and chain of thought.
import { checkQuestions } from "../units/u6/checks.js";
import { check } from "../units/u6/text/check-6-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on generative AI, prompting and chain of thought. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
