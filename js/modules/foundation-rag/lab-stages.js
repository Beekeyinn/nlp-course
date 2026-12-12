// Lab 2: stages from raw text to assistant. Qualitative facts only (no computed numbers); the select swaps the facts.
import { dfn, h } from "../../ui/dom.js";
import { controls, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

// Pretraining and fine-tuning: HuggingFace_TransferLearning_FineTuning_LoRA_Tutorial.pptx p.3-4. Instruction tuning, alignment: not covered in slides.
export const STAGES = {
  pretrain: {
    label: "1. Pretraining",
    facts: {
      data: "Huge raw text, no labels (the text labels itself).",
      objective: "Predict a hidden word (masked LM) or the next word (autoregressive): minimise −log P(word | context).",
      "weights changed": "All of them, from random start.",
      result: "A general language model: the foundation model.",
      cost: "The most expensive stage: many GPUs for weeks or months.",
    },
  },
  finetune: {
    label: "2. Fine-tuning (transfer learning)",
    facts: {
      data: "A small labelled set for one task, such as sentiment or question answering.",
      objective: "Cross-entropy on the task label, using a new task head on the pretrained model.",
      "weights changed": "All (full fine-tuning), only the head (feature extraction), or a small adapter (LoRA).",
      result: "A task model that reuses what pretraining learned.",
      cost: "Cheap: hours on one GPU.",
    },
  },
  instruct: {
    label: "3. Instruction tuning",
    facts: {
      data: "Pairs of (instruction, good response) written or curated by people.",
      objective: "Next-word loss on the response words only, so the model learns to answer, not to continue.",
      "weights changed": "All or an adapter.",
      result: "A model that follows instructions in zero-shot style.",
      cost: "Small compared with pretraining.",
    },
  },
  align: {
    label: "4. Alignment (RLHF or DPO)",
    facts: {
      data: "Human preferences: for one prompt, response A is better than response B.",
      objective: "Make preferred responses more likely: a reward model plus reinforcement learning (RLHF), or a direct preference loss (DPO).",
      "weights changed": "All or an adapter, kept close to the instruction-tuned model.",
      result: "A helpful, safer assistant. Hallucination is reduced, not removed.",
      cost: "Needs human labelling, which is slow and costly.",
    },
  },
};

export function buildStages(body, env) {
  const fig = env.visual(body, "training-stages", {
    title: "From raw text to assistant",
    caption: `${dfn("pretraining")} teaches language, ${dfn("fine-tuning")} teaches a task, ${dfn("instruction tuning")} teaches following requests, ${dfn("alignment")} teaches preferences. Not covered in slides: stages 3 and 4 (standard picture).`,
  });
  const dl = h("dl", { class: "st-values" });
  const pick = selectField("Stage", Object.entries(STAGES).map(([k, s]) => [k, s.label]), "pretrain", (k) => renderValues(dl, STAGES[k].facts));
  fig.append(controls(pick.el), dl);
  renderValues(dl, STAGES.pretrain.facts);
}
