// Check 4.2: self-attention, scaled dot-product, heads and positions.
import { checkQuestions } from "../units/u4/checks.js";
import { check } from "../units/u4/text/check-4-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Questions on self-attention, scaled dot-product, heads and positions. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
