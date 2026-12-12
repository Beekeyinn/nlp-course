// 10-mark answer trainer: Definition 2 / Formula 2 / Why 3 / Worked numeric 2 / Conclusion 1. One tab per essay; numbers from js/core.
import { h } from "../../ui/dom.js";
import { modelAnswerBpe, modelAnswerStem, modelAnswerViterbi } from "./answers.js";

export function buildTrainer(body, env) {
  const sets = [
    ["Stemming vs lemmatization", modelAnswerStem()],
    ["Viterbi POS tagging", modelAnswerViterbi()],
    ["BPE and Nepali tokens", modelAnswerBpe()],
  ];
  const panels = sets.map(([label, data]) => {
    const panel = h("div", { class: "tr-panel" });
    const t = env.ctx.sections.answerTrainer(panel, { ...data, minutes: 18 });
    env.track(() => t.destroy());
    return { label, panel };
  });
  env.ctx.sections.tabs(body, { label: "Choose a question", tabs: panels });
}
