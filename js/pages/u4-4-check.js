// Check 4.4: the Transformer block, model families and costs.
import { checkQuestions } from "../units/u4/checks.js";
import { check } from "../units/u4/text/check-4-4.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Questions on the Transformer block, model families and costs. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
