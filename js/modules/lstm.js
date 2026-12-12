// Module 2: LSTM and sequence memory (Unit 3). Importable in Node: DOM is touched only inside mount().
import { buildBptt } from "./lstm/bptt.js";
import { buildCyu } from "./lstm/cyu.js";
import { buildPython, buildResearch } from "./lstm/depth.js";
import { buildExam } from "./lstm/exam.js";
import { buildFlows } from "./lstm/flows.js";
import { buildGradient } from "./lstm/gradient.js";
import { buildGru } from "./lstm/gru.js";
import { buildLab } from "./lstm/lab.js";
import { buildIdea, buildPitfalls, buildTheory } from "./lstm/text.js";
import { buildTrainer } from "./lstm/trainer.js";
import { buildUnroll } from "./lstm/unroll.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./lstm/content.js";
export { problems } from "./lstm/problems.js";

export const meta = {
  id: "lstm",
  title: "LSTM and sequence memory",
  unit: "Unit 3",
  hours: 5,
  sources: [
    "class_materials/LSTM.pptx slides 9-31",
    "class_materials/Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx slides 7, 10-13",
    "class_materials/Understanding LSTM Networks.pdf p.6",
    "class_materials/RNN_SUPP_02.pdf p.15",
    "class_materials/RNN_SUPP_03_Advance_Code.pdf",
    "class_materials/sample questions.jpg Q4",
  ],
};

// The shell loads css/modules/lstm.css and runs every ctx.track cleanup on unmount.
export async function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: (fn) => ctx.track(fn) };
  root.classList.add("lstm");
  const sec = ctx.sections.scaffold(root);

  buildIdea(sec.idea, env);
  const model = buildLab(sec.lab, env);
  buildGradient(sec.lab, env);
  buildGru(sec.lab, env, model);
  buildFlows(sec.dataflow, env);
  buildUnroll(sec.stepper, env, model);
  buildBptt(sec.stepper, env);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
