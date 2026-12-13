// Check 6.2: six questions on vector search, RAG and retrieval metrics.
import { checkQuestions } from "../units/u6/checks.js";
import { check } from "../units/u6/text/check-6-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on vector search, RAG and retrieval metrics. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
