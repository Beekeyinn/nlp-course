// Check 5.1: six questions on pretraining, objectives, transfer and LoRA.
import { checkQuestions } from "../units/u5/checks.js";
import { check } from "../units/u5/text/check-5-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on pretraining, masked and autoregressive modelling, and adapting a model. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
