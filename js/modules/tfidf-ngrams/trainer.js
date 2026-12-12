// 10-mark answer trainer: Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1. Model answers come from trainer-data.js.
import { h } from "../../ui/dom.js";
import { problems } from "./problems.js";
import { perplexityAnswer, tfidfAnswer } from "./trainer-data.js";

const question = (id) => {
  const p = problems.find((x) => x.id === id);
  const given = p.given.docs ?? p.given.sents;
  return h("div", { class: "tr-question" }, h("p", { class: "q-text" }, `${p.prompt} ${p.ask}`), h("ul", { class: "plain" }, ...given.map((t, i) => h("li", {}, `${i + 1}. ${t}`))));
};

export function buildTrainer(body, env) {
  const sets = [
    ["Explain TF-IDF and compute", "exam-tfidf", tfidfAnswer()],
    ["Explain perplexity and compute", "exam-perplexity", perplexityAnswer()],
  ];
  const panels = sets.map(([label, id, data]) => {
    const panel = h("div", { class: "tr-panel" }, question(id));
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return { label, panel };
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: panels });
}
