// Check 4.1: why attention and the attention mechanism.
import { checkQuestions } from "../units/u4/checks.js";
import { check } from "../units/u4/text/check-4-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Questions on why attention and the attention mechanism. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
