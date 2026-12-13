// Check 8.2: six questions, answers computed from js/core where numeric.
import { checkQuestions } from "../units/u8/checks.js";
import { check } from "../units/u8/text/check-8-2.js";

export function mount(root, ctx) {
  ctx.check(root, { intro: "Six questions on attention maps, deletion tests, Shapley values, LIME and confusion-matrix heatmaps. Answer all of them, then open the ones you missed.", questions: checkQuestions(check) });
}
