// Check 1.1: six questions on what NLP is and the pipeline.
import { checkQuestions } from "../units/u1/checks.js";
import { check } from "../units/u1/text/check-1-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on what NLP is and how a pipeline is built. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
