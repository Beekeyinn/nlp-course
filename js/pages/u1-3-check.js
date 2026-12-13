// Check 1.3: six questions on tagging, Viterbi and parsing.
import { checkQuestions } from "../units/u1/checks.js";
import { check } from "../units/u1/text/check-1-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on tags, the Viterbi algorithm and parses. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
