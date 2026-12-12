// 10-mark answer trainer: bias and fairness; ethical issues. Marks 2 / 2 / 3 / 2 / 1; numbers from js/core via answers.js.
import { h } from "../../ui/dom.js";
import { biasFairnessAnswer, issuesAnswer } from "./answers.js";
import { problems } from "./problems.js";

const prompt = (id) => problems.find((p) => p.id === id).prompt;

export function buildTrainer(body, env) {
  const sets = [
    ["Bias and fairness in language models", biasFairnessAnswer(), prompt("ethics-bias-fairness")],
    ["Ethical issues in NLP and generative AI", issuesAnswer(), prompt("ethics-issues")],
  ];
  // ARIA tabs (arrows, Home, End, roving tabindex); tabs() hides the inactive panels.
  const panels = sets.map(([, data, q]) => {
    const panel = h("div", { class: "tr-panel" }, h("p", { class: "q-text" }, h("strong", {}, "Question: "), q));
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return panel;
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: sets.map(([label], i) => ({ label, panel: panels[i] })) });
}
