// Module 8: foundation models, prompting, RAG, retrieval metrics, agents (Units 5-6). Importable in Node: DOM is touched only inside mount().
import { buildCyu } from "./foundation-rag/cyu.js";
import { buildPython, buildResearch } from "./foundation-rag/depth.js";
import { buildExam } from "./foundation-rag/exam.js";
import { buildFlows } from "./foundation-rag/flows.js";
import { buildGrounding } from "./foundation-rag/lab-grounding.js";
import { buildFamilyTable, buildLora } from "./foundation-rag/lab-lora.js";
import { buildMetricsLab, createMetrics } from "./foundation-rag/lab-metrics.js";
import { buildMlmLab } from "./foundation-rag/lab-mlm.js";
import { buildPromptLab } from "./foundation-rag/lab-prompt.js";
import { buildRagLab } from "./foundation-rag/lab-rag.js";
import { buildStages } from "./foundation-rag/lab-stages.js";
import { buildVectorLab, createVector } from "./foundation-rag/lab-vector.js";
import { createRag } from "./foundation-rag/rag-state.js";
import { buildStepper } from "./foundation-rag/stepper.js";
import { buildIdea, buildPitfalls, buildTheory } from "./foundation-rag/text.js";
import { buildTrainer } from "./foundation-rag/trainer.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./foundation-rag/content.js";
export { problems } from "./foundation-rag/problems.js";

export const meta = {
  id: "foundation-rag",
  title: "Foundation models, prompting, RAG",
  unit: "Units 5-6",
  hours: 14.5,
  sources: [
    "class_materials/RAG_Vector_Databases_Semantic_Search_Tutorial.pptx slides 4-5, 7, 10-15",
    "class_materials/RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx slides 1-5",
    "class_materials/HuggingFace_TransferLearning_FineTuning_LoRA_Tutorial.pptx slides 3-13",
    "class_materials/BERT_Overview_Presentation.pptx slides 1-8",
    "class_materials/Generative_AI_Prompt_Engineering_Tutorial.pptx slides 4-13",
    "class_materials/Transformer_GPT_Gemini_Lecture_Presentation.pptx slides 6-12",
    "class_materials/Agentic_AI_Lecture_Presentation.pptx slides 3-8, 13",
    "class_materials/agentic_AI.jpg",
  ],
};

// The shell loads css/modules/foundation-rag.css and runs every ctx.track(fn) on unmount.
export function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: ctx.track };
  root.classList.add("frag");
  const sec = ctx.sections.scaffold(root);
  const rag = createRag();
  const metrics = createMetrics();
  const vec = createVector();

  // First lab sits open at the top of the section; the rest are collapsed panels (the dynamic test opens them).
  const panel = (title, open, build) => {
    const body = ctx.sections.collapsible(sec.lab, title);
    body.parentElement.open = open;
    build(body);
  };

  buildIdea(sec.idea, env);
  buildMlmLab(sec.lab, env);
  panel("Training stages: pretraining to alignment", false, (b) => buildStages(b, env));
  panel("RAG lab: chunk, retrieve, rerank, answer", true, (b) => buildRagLab(b, env, rag));
  panel("Hallucination and grounding", false, (b) => buildGrounding(b, env, rag));
  panel("Retrieval metrics", false, (b) => buildMetricsLab(b, env, metrics));
  panel("Vector search: exact versus IVF", false, (b) => buildVectorLab(b, env, vec));
  panel("Prompting as conditioning", false, (b) => buildPromptLab(b, env));
  panel("Transfer learning and LoRA", false, (b) => buildLora(b, env));
  panel("Model families, counted", false, (b) => buildFamilyTable(b, env));
  buildFlows(sec.dataflow, env, { rag, vec });
  buildStepper(sec.stepper, env, metrics);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
