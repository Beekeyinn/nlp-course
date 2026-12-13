// Check 1.2: six questions on tokenization, BPE, stemming and lemmatization.
import { checkQuestions } from "../units/u1/checks.js";
import { check } from "../units/u1/text/check-1-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on tokens, byte-pair encoding, stems and lemmas. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
