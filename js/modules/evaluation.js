// Module 7: evaluation metrics (Unit 8; Unit 7 MT and summarisation links). Importable in Node: DOM is touched only inside mount().
import { buildBleuLab, buildBrevity, buildClipDemo } from "./evaluation/bleu.js";
import { buildCyu } from "./evaluation/cyu.js";
import { buildPython, buildResearch } from "./evaluation/depth.js";
import { buildExam } from "./evaluation/exam.js";
import { buildFlow } from "./evaluation/flow.js";
import { buildLcs } from "./evaluation/lcs.js";
import { buildPerplexity } from "./evaluation/perplexity.js";
import { buildPrf } from "./evaluation/prf.js";
import { buildRouge, rougeStart } from "./evaluation/rouge.js";
import { buildBleuStepper } from "./evaluation/stepper.js";
import { buildIdea, buildPitfalls, buildTheory } from "./evaluation/text.js";
import { buildTrainer } from "./evaluation/trainer.js";
import { PRESETS, labOf } from "./evaluation/data.js";
import { h, store } from "../ui/dom.js";

export { bridges, glossary } from "./evaluation/content.js";
export { problems } from "./evaluation/problems.js";

export const meta = {
  id: "evaluation",
  title: "Evaluation metrics",
  unit: "Unit 8",
  hours: 3.5,
  sources: [
    "class_materials/BLEU_Complete_Tutorial.pptx p.1-11",
    "class_materials/BLEU_Score_Detailed_Tutorial.docx sections 1-15",
    "class_materials/NLP_KU_2026_Syallabus.pdf p.3-4 (Unit 8: accuracy, precision, recall, F1, BLEU, ROUGE, perplexity)",
  ],
};

// The shell loads css/modules/evaluation.css before mount() and runs every ctx.track(fn) on unmount.
export async function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: ctx.track };
  root.classList.add("evalm");
  const sec = ctx.sections.scaffold(root);
  const bleuSt = store({ ...labOf(PRESETS[0]), smooth: "none", show: 1 });
  const rougeSt = store(rougeStart());

  buildIdea(sec.idea, env);
  buildPrf(sec.lab, env);
  buildBleuLab(sec.lab, env, bleuSt);
  buildBrevity(sec.lab, env, bleuSt);
  buildClipDemo(sec.lab, env);
  buildRouge(sec.lab, env, rougeSt);
  buildPerplexity(sec.lab, env);
  buildFlow(sec.dataflow, env, bleuSt);
  buildBleuStepper(sec.stepper, env, bleuSt);
  buildLcs(sec.stepper, env, rougeSt);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
