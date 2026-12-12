// Module 3: embeddings and similarity (Unit 2). Importable in Node: DOM is touched only inside mount().
import { buildCyu } from "./embeddings/cyu.js";
import { buildDefine } from "./embeddings/define.js";
import { buildPython, buildResearch } from "./embeddings/depth.js";
import { buildExam } from "./embeddings/exam.js";
import { buildFlow } from "./embeddings/flow.js";
import { buildCompose, buildPolysemy } from "./embeddings/limits.js";
import { buildSgnsLab } from "./embeddings/sgns.js";
import { buildNearest, buildSimilarity } from "./embeddings/similarity.js";
import { buildStepper } from "./embeddings/stepper.js";
import { buildFastText, buildGlove } from "./embeddings/subword.js";
import { buildIdea, buildPitfalls, buildTheory } from "./embeddings/text.js";
import { buildTrainer } from "./embeddings/trainer.js";
import { buildAnalogy, buildHeatmap } from "./embeddings/vectors.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./embeddings/content.js";
export { problems } from "./embeddings/problems.js";

export const meta = {
  id: "embeddings",
  title: "Embeddings and similarity",
  unit: "Unit 2",
  hours: 2.5,
  sources: [
    "class_materials/2.1_word_embedding.pptx slides 2-33",
    "class_materials/Complete_SGNS_Lecture_Slides.pptx slides 1-10",
    "class_materials/Professional_Word_Embeddings_Lecture.pptx slides 1-8",
    "class_materials/2_Statistical NLP Fundamentals.pdf p.11-17",
    "class_materials/Limitation_of_distributional_semantics.pdf p.1-3",
    "class_materials/Compositionality_Distributional_Semantics.pptx slides 1-7",
    "class_materials/sample questions.jpg Q5",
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
  root.classList.add("emb");
  const sec = ctx.sections.scaffold(root);

  buildIdea(sec.idea, env);
  buildDefine(sec.lab, env);
  buildSimilarity(sec.lab, env);
  buildNearest(sec.lab, env);
  const lab = buildSgnsLab(sec.lab, env);
  buildAnalogy(sec.lab, env);
  buildHeatmap(sec.lab, env, lab);
  buildGlove(sec.lab, env);
  buildFastText(sec.lab, env);
  buildPolysemy(sec.lab, env);
  buildCompose(sec.lab, env);
  buildFlow(sec.dataflow, env, lab);
  buildStepper(sec.stepper, env);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
