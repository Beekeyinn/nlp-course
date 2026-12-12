// Module 4: heatmaps and attention visualisation (Unit 8). Importable in Node: DOM is touched only inside mount().
import { buildApps } from "./heatmaps/apps.js";
import { buildAttn } from "./heatmaps/attn.js";
import { buildConfusion } from "./heatmaps/confusion.js";
import { buildCyu } from "./heatmaps/cyu.js";
import { buildPython, buildResearch } from "./heatmaps/depth.js";
import { buildExam } from "./heatmaps/exam.js";
import { buildLab } from "./heatmaps/lab.js";
import { buildNormalise } from "./heatmaps/normalise.js";
import { buildScales } from "./heatmaps/scales.js";
import { buildStepper } from "./heatmaps/stepper.js";
import { buildIdea, buildPitfalls, buildTheory } from "./heatmaps/text.js";
import { buildTrainer } from "./heatmaps/trainer.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./heatmaps/content.js";
export { problems } from "./heatmaps/problems.js";

export const meta = {
  id: "heatmaps",
  title: "Heatmaps and attention maps",
  unit: "Unit 8",
  hours: 1.5,
  sources: [
    "class_materials/sample questions.jpg Q6",
    "class_materials/2.1_word_embedding.pptx slide 17",
    "class_materials/Trasnformer_visual_intution.png panel D",
    "class_materials/Transformer_Lecture_20_Slides.pptx slide 19",
    "class_materials/2_exercises.pdf p.2",
  ],
};

export async function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: (fn) => ctx.track(fn) };
  root.classList.add("hm");
  const sec = ctx.sections.scaffold(root, { skip: ["dataflow"] });

  buildIdea(sec.idea, env);
  const lab = buildLab(sec.lab, env);
  buildScales(sec.lab, env, lab);
  buildNormalise(sec.lab, env);
  buildAttn(sec.lab, env);
  const conf = buildConfusion(sec.lab, env);
  buildApps(sec.lab, env);
  buildStepper(sec.stepper, env, conf);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
