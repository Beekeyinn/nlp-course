// 10-mark answer trainer for the two exam-style theory questions. Model answers: answers.js (numbers from js/core).
import { h } from "../../ui/dom.js";
import { mlmAnswer, ragAnswer } from "./answers.js";

export function buildTrainer(body, env) {
  const sets = [
    ["Explain RAG and how it reduces hallucination", ragAnswer()],
    ["Compare MLM and autoregressive pretraining (BERT vs GPT)", mlmAnswer()],
  ];
  // One trainer per question; ctx.sections.tabs owns tablist roles, arrow keys and panel visibility.
  const tabs = sets.map(([label, data]) => {
    const panel = h("div", { class: "tr-panel" });
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return { label, panel };
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs });
}
