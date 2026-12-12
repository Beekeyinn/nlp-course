// Module 10: mock exam (all units). Importable in Node: DOM is touched only inside mount().
import { h } from "../ui/dom.js";
import { buildExamSection } from "./mock-exam/exam-section.js";
import { buildLab } from "./mock-exam/lab.js";
import { loadPools } from "./mock-exam/pools.js";
import { buildPython, buildResearch } from "./mock-exam/depth.js";
import { buildStepper } from "./mock-exam/stepper.js";
import { buildCyu, buildIdea, buildPitfalls, buildTheory, buildTrainer } from "./mock-exam/text.js";

export { bridges, glossary } from "./mock-exam/content.js";
export { problems } from "./mock-exam/problems.js";

export const meta = {
  id: "mock-exam",
  title: "Mock exam",
  unit: "All units",
  hours: 0,
  sources: ["class_materials/sample questions.jpg Q1-Q6 (format: 50 marks, 90 minutes, attempt any 5 of 6)", "notes/syllabus-map.md section 6 (weights)"],
};

// Shell loads css/modules/mock-exam.css before mount() and runs every ctx.track(fn) on unmount or failed mount.
export async function mount(root, ctx) {
  const data = await loadPools();
  // Model answers reuse every module's <dfn> terms: register them so tips work even if those pages were never opened.
  ctx.glossary.registerGlossary(data.glossary);
  // Figure whose caption is plain text; the primitive sets captions as text.
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", {}, caption));
    return body;
  };
  const env = { ctx, visual, track: ctx.track };
  root.classList.add("mx");
  const sec = ctx.sections.scaffold(root, { skip: ["dataflow"], titles: { lab: "Exam simulator", stepper: "How the paper is drawn", exam: "Exam-style problems" } });

  buildIdea(sec.idea, env);
  const lab = buildLab(sec.lab, env, data); // lab registers its own teardown through ctx.track
  buildStepper(sec.stepper, env, lab, data);
  buildTheory(sec.theory, env);
  buildExamSection(sec.exam, env, data);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
