// 10-mark answer trainer for the two exam-style theory questions: BLEU, and precision/recall/F1.
import { h } from "../../ui/dom.js";
import { bleuAnswer, prfAnswer } from "./answers.js";

export function buildTrainer(body, env) {
  const sets = [
    ["Explain BLEU, then compute it", bleuAnswer()],
    ["Define P, R and F1, then compute", prfAnswer()],
  ];
  // ARIA tabs (arrows, Home, End, roving tabindex) replace the old pressed-button strip. Panels are built hidden by tabs().
  const panels = sets.map(([, data]) => {
    const panel = h("div", { class: "tr-panel" });
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return panel;
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: sets.map(([label], i) => ({ label, panel: panels[i] })) });
}
