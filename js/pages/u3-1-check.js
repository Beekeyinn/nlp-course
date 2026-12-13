// Check 3.1: neural network basics.
import { checkQuestions } from "../units/u3/checks.js";
import { check } from "../units/u3/text/check-3-1.js";

export function mount(root, ctx) {
  const n = check.questions.length;
  ctx.check(root, { intro: `Questions on deep learning for NLP and feedforward networks. Answer all ${n}, then open the ones you missed.`, questions: checkQuestions(check) });
}
