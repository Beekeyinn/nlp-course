// Check 9.3: six questions on multimodal models, agents and assistants.
import { checkQuestions } from "../units/u9/checks.js";
import { check } from "../units/u9/text/check-9-3.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on multimodal models, agents and assistants. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
