// Check 4.3: masked, causal and cross-attention.
import { checkQuestions } from "../units/u4/checks.js";
import { check } from "../units/u4/text/check-4-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Questions on masked, causal and cross-attention. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
