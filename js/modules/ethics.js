// Module 9: ethics, fairness, safety, environmental cost (Unit 9, Unit 8 fairness). Importable in Node: DOM touched only inside mount().
import { buildCyu } from "./ethics/cyu.js";
import { buildPython, buildResearch } from "./ethics/depth.js";
import { buildExam } from "./ethics/exam.js";
import { buildFairness, buildImpossibility } from "./ethics/fairness.js";
import { buildEnergy, buildFlops } from "./ethics/impact.js";
import { buildRisks } from "./ethics/risks.js";
import { buildStepper } from "./ethics/stepper.js";
import { buildIdea, buildPitfalls, buildTheory } from "./ethics/text.js";
import { buildTrainer } from "./ethics/trainer.js";
import { buildWeat } from "./ethics/weat.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./ethics/content.js";
export { problems } from "./ethics/problems.js";

export const meta = {
  id: "ethics",
  title: "Ethics, fairness, safety",
  unit: "Unit 9",
  hours: 3.5,
  sources: [
    "class_materials/question_answer.jpg",
    "class_materials/Key_risk.jpg",
    "class_materials/bias.jpg",
    "class_materials/AI_Hallunication.jpg",
    "class_materials/misInformation.jpg",
    "class_materials/Data_leakage_risk.jpg",
    "class_materials/protecting_Data.jpg",
    "class_materials/Ethical_usecase.jpg",
    "class_materials/AI_SAFE_USe.jpg",
    "class_materials/Organization_approved_.jpg",
    "class_materials/agentic_AI.jpg",
    "class_materials/Agentic_AI_Lecture_Presentation.pptx slides 13-14",
    "class_materials/2_Statistical NLP Fundamentals.pdf p.14-17",
  ],
};

// The shell loads css/modules/ethics.css before mount() and runs every ctx.track(fn) on unmount.
export async function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: ctx.track };
  root.classList.add("eth");
  const sec = ctx.sections.scaffold(root, { skip: ["dataflow"] });

  buildIdea(sec.idea, env);
  const weat = buildWeat(sec.lab, env);
  buildFairness(sec.lab, env);
  buildImpossibility(sec.lab, env);
  buildRisks(sec.lab, env);
  buildEnergy(sec.lab, env);
  buildFlops(sec.lab, env);
  buildStepper(sec.stepper, env, weat);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
