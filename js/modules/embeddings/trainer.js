// 10-mark answer trainer. Q5 is the exam question; the skip-gram tab is a likely variant. Both: 2 / 2 / 3 / 2 / 1.
import { h } from "../../ui/dom.js";
import { q5Answer, sgnsAnswer } from "./answers.js";

export function buildTrainer(body, env) {
  const sets = [
    ["Q5 Embeddings and cosine", q5Answer()],
    ["Variant: Word2Vec skip-gram", sgnsAnswer()],
  ];
  const items = sets.map(([label, data]) => {
    const panel = h("div", { class: "tr-panel" });
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy()); // stops the timer on unmount
    return { label, panel };
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: items });
}
