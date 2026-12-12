// Module 1: attention and transformers (Unit 4). Importable in Node: DOM is touched only inside mount().
import { buildCyu } from "./attention/cyu.js";
import { buildExam } from "./attention/exam.js";
import { buildFlows } from "./attention/flows.js";
import { buildLab } from "./attention/lab.js";
import { buildMaps } from "./attention/maps.js";
import { buildMasking } from "./attention/masking.js";
import { buildPitfalls, buildIdea, buildTheory } from "./attention/text.js";
import { buildPosition } from "./attention/position.js";
import { buildPython, buildResearch } from "./attention/depth.js";
import { buildStepper } from "./attention/stepper.js";
import { buildTrainer } from "./attention/trainer.js";
import { buildWhyScale } from "./attention/why-scale.js";
import { createToy } from "./attention/toy.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./attention/content.js";
export { problems } from "./attention/problems.js";

export const meta = {
  id: "attention",
  title: "Attention and transformers",
  unit: "Unit 4",
  hours: 6,
  sources: [
    "class_materials/Transformer_Lecture_20_Slides.pdf p.5-24",
    "class_materials/Transformer_GPT_Gemini_Lecture_Presentation.pptx slide 4",
    "class_materials/sample questions.jpg Q1-Q3",
    "class_materials/Trasnformer_visual_intution.png",
  ],
};

// The shell loads css/modules/attention.css and runs every ctx.track cleanup on unmount.
export async function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: (fn) => ctx.track(fn) };
  root.classList.add("attn");
  const sec = ctx.sections.scaffold(root);
  const toy = createToy();

  buildIdea(sec.idea, env);
  const lab = buildLab(sec.lab, env);
  buildWhyScale(sec.lab, env);
  buildMaps(sec.lab, env, toy);
  buildPosition(sec.lab, env);
  buildMasking(sec.lab, env, toy);
  buildFlows(sec.dataflow, env, toy);
  buildStepper(sec.stepper, env, lab);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
