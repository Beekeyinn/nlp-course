// Module 5: TF-IDF, n-grams, perplexity (Units 2 and 8). Importable in Node: DOM is touched only inside mount().
import { buildCyu } from "./tfidf-ngrams/cyu.js";
import { buildPython, buildResearch } from "./tfidf-ngrams/depth.js";
import { buildExam } from "./tfidf-ngrams/exam.js";
import { buildFlows } from "./tfidf-ngrams/flow.js";
import { buildNgramLab, initialNgram } from "./tfidf-ngrams/ngram-lab.js";
import { buildDie, buildPerplexity } from "./tfidf-ngrams/perplexity.js";
import { buildSmoothing } from "./tfidf-ngrams/smoothing.js";
import { buildChainStepper, buildCellStepper } from "./tfidf-ngrams/stepper.js";
import { buildIdea, buildPitfalls, buildTheory } from "./tfidf-ngrams/text.js";
import { buildTfidfLab, initialTfidf } from "./tfidf-ngrams/tfidf-lab.js";
import { buildTrainer } from "./tfidf-ngrams/trainer.js";
import { buildVsm } from "./tfidf-ngrams/vsm.js";
import { h, store } from "../ui/dom.js";

export { bridges, glossary } from "./tfidf-ngrams/content.js";
export { problems } from "./tfidf-ngrams/problems.js";

export const meta = {
  id: "tfidf-ngrams",
  title: "TF-IDF, n-grams, perplexity",
  unit: "Units 2, 8",
  hours: 2.5,
  sources: [
    "class_materials/2_Statistical NLP Fundamentals.pdf p.3-11",
    "class_materials/Embeddings_Fundamentals of NLP.pdf p.23-28",
    "class_materials/2_exercises.pdf p.1-10",
    "class_materials/N_gram.docx",
    "class_materials/Word Embeddings in NLP.pdf p.6-8",
  ],
};

// Shell loads css/modules/tfidf-ngrams.css and runs every ctx.track(fn) on unmount.
export function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: ctx.track };
  root.classList.add("tfng");
  const sec = ctx.sections.scaffold(root);
  const tf = store(initialTfidf());
  const ng = store(initialNgram());

  buildIdea(sec.idea, env);
  buildTfidfLab(sec.lab, env, tf);
  buildVsm(sec.lab, env, tf);
  buildNgramLab(sec.lab, env, ng);
  buildSmoothing(sec.lab, env, ng);
  buildPerplexity(sec.lab, env, ng);
  buildDie(sec.lab, env, ng);
  buildFlows(sec.dataflow, env);
  buildCellStepper(sec.stepper, env, tf);
  buildChainStepper(sec.stepper, env, ng);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env);
}
