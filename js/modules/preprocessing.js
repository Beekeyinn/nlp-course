// Module 6: text preprocessing, tokenization, BPE, stemming, POS tagging (Unit 1 + Nepali case study). Importable in Node: DOM only inside mount().
import { createBpeModel } from "./preprocessing/bpe-model.js";
import { buildBpeLab } from "./preprocessing/bpe-lab.js";
import { buildCyu } from "./preprocessing/cyu.js";
import { buildPython, buildResearch } from "./preprocessing/depth.js";
import { buildExam } from "./preprocessing/exam.js";
import { buildFlows } from "./preprocessing/flows.js";
import { buildMorph } from "./preprocessing/morph.js";
import { buildNepali } from "./preprocessing/nepali.js";
import { buildPos, createHmmModel } from "./preprocessing/pos-lab.js";
import { buildPosStepper } from "./preprocessing/pos-stepper.js";
import { buildTokenizers } from "./preprocessing/tokenizers.js";
import { buildIdea, buildPitfalls, buildTheory } from "./preprocessing/text.js";
import { buildTrainer } from "./preprocessing/trainer.js";
import { h } from "../ui/dom.js";

export { bridges, glossary } from "./preprocessing/content.js";
export { problems } from "./preprocessing/problems.js";

export const meta = {
  id: "preprocessing",
  title: "Text preprocessing",
  unit: "Unit 1",
  hours: 3,
  sources: [
    "class_materials/1_essentials_of_classical.pdf p.2-3, 9-10",
    "class_materials/1.1_essentials_of_classical_Nlp.pdf p.1-3",
    "class_materials/1-Complete_NLP_Intro_Classic.pdf p.7-8, 20-21",
    "class_materials/Embeddings_Fundamentals of NLP.pdf p.9-17",
    "class_materials/Assignment_1.pdf p.1-2",
  ],
};

// Browser grapheme splitter, or null: the core then uses its pure rule set. Locale ne may be missing; the rules are script-wide.
function makeSegmenter() {
  try {
    return typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("ne", { granularity: "grapheme" }) : null;
  } catch {
    return null;
  }
}

// Shell loads css/modules/preprocessing.css and runs every ctx.track(fn) on unmount.
export function mount(root, ctx) {
  // Figure whose caption may hold <dfn> glossary markup (the shared primitive sets captions as plain text).
  const visual = (parent, kind, { title, caption } = {}) => {
    const body = ctx.sections.visual(parent, kind, { title });
    if (caption) body.parentElement.append(h("figcaption", { html: caption }));
    return body;
  };
  const env = { ctx, visual, track: ctx.track, segmenter: makeSegmenter() };
  root.classList.add("prep");
  const sec = ctx.sections.scaffold(root);
  const bpe = createBpeModel(env.segmenter);
  const hmm = createHmmModel();

  buildIdea(sec.idea, env);
  buildTokenizers(sec.lab, env, bpe);
  buildBpeLab(sec.lab, env, bpe);
  buildNepali(sec.lab, env);
  buildMorph(sec.lab, env);
  buildPos(sec.lab, env, hmm);
  buildFlows(sec.dataflow, env, bpe);
  buildPosStepper(sec.stepper, env, hmm);
  buildTheory(sec.theory, env);
  buildExam(sec.exam, env);
  buildTrainer(sec.trainer, env);
  buildPitfalls(sec.pitfalls);
  buildCyu(sec.cyu, env);
  buildPython(sec.python, env);
  buildResearch(sec.research, env, bpe);
}
