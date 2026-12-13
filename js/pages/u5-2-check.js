// Check 5.2: six questions on BERT, GPT, T5 and LLaMA.
import { checkQuestions } from "../units/u5/checks.js";
import { check } from "../units/u5/text/check-5-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on the model families and their sizes. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
