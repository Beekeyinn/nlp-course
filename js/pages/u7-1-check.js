// Check 7.1: six questions on classification, QA, translation, summarization and dialogue.
import { checkQuestions } from "../units/u7/checks.js";
import { check } from "../units/u7/text/check-7-1.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on sentiment, question answering, summaries, dialogue slots and BLEU. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
