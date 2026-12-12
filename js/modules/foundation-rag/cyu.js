// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { loraParams } from "../../core/lm.js";
import { dfn, h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { int } from "./kit.js";

export function buildCyu(body, env) {
  env.ctx.sections.choice(body, {
    q: `<strong>1. Concept.</strong> How does ${dfn("retrieval-augmented generation", "RAG")} reduce ${dfn("hallucination")}?`,
    options: [
      { text: "It retrains the model on the question before answering." },
      { text: "It puts retrieved, citable evidence in the prompt and tells the model to answer only from it, so claims can be checked.", ok: true },
      { text: "It makes the model forget everything it learned in pretraining." },
    ],
    why: "RAG changes the prompt, not the weights. The answer is conditioned on retrieved chunks that can be cited and checked.",
  });

  const [d, r] = [768, 16];
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> A weight matrix is ${d} × ${d} and the ${dfn("lora", "LoRA")} rank is r = ${r}. How many numbers does LoRA train?` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Trainable numbers d·r + r·k",
    expected: () => loraParams(d, d, r),
    steps: [{ text: `B is ${d} × ${r} = ${int(d * r)} numbers and A is ${r} × ${d} = ${int(r * d)} numbers.` }, { text: `Add them: ${int(loraParams(d, d, r))}. That is ${fmt((100 * loraParams(d, d, r)) / (d * d), 2)}% of the ${int(d * d)} frozen numbers.` }],
  });

  env.ctx.sections.choice(body, {
    q: `<strong>3. What breaks if…</strong> a ${dfn("decoder-only")} model is pretrained to predict the next word but with a full attention mask, so every position sees the whole sentence?`,
    options: [
      { text: "Nothing: more context always makes training better." },
      { text: "Each position can read the very word it must predict, so training looks easy, and at generation time the future does not exist, so the model fails.", ok: true },
      { text: "The model can no longer be fine-tuned." },
    ],
    why: "Next-word training needs a causal mask. Without it the model copies the answer during training and has nothing to copy when it generates.",
  });
}
