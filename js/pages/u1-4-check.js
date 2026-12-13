// Check 1.4: six questions on semantics, pragmatics, NER, WSD and rule-based systems.
import { checkQuestions } from "../units/u1/checks.js";
import { check } from "../units/u1/text/check-1-4.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on meaning, entities, word senses and rules. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
