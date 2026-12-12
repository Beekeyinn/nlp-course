// 10-mark answer trainer: exam Q4 (gates, formulas, long-term dependencies) and a vanishing-gradient variant. Model answers: answer.js.
import { h } from "../../ui/dom.js";
import { Q4_PROMPT, VANISH_PROMPT, modelAnswerQ4, modelAnswerVanishing } from "./answer.js";

export function buildTrainer(body, env) {
  const sets = [
    ["Q4 LSTM gates", modelAnswerQ4(), Q4_PROMPT],
    ["Vanishing gradient", modelAnswerVanishing(), VANISH_PROMPT],
  ];
  const panels = sets.map(([, data, prompt]) => {
    const panel = h("div", { class: "tr-panel" });
    panel.append(h("p", { class: "q-text" }, prompt));
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return panel;
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: sets.map(([label], i) => ({ label, panel: panels[i] })) });
}
