// 5.2.1 BERT and RoBERTa: encoder-only, input format, tasks, fine-tuning heads, size, limits, variants.
import { T } from "../ui/dom.js";
import { PUBLISHED, bertFacts, bertFigure } from "../units/u5/figures/bert.js";
import { mountU5, n, theoryPart, withFormula } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-2-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = bertFacts();
  const D = subject.data;
  const mil = (x) => n(Math.round(x / 1e6));
  const points = {
    4: () => [
      `BERT-base has ${n(D.base.layers)} layers, width ${n(D.base.dModel)} and ${n(D.base.heads)} attention heads, so each head has width ${n(f.headBase)}.`,
      `Counting attention, feed-forward and embeddings gives ${n(f.base.total)} numbers; the published size is about ${mil(PUBLISHED.base)} million.`,
      `BERT-large has ${n(D.large.layers)} layers, width ${n(D.large.dModel)} and ${n(D.large.heads)} heads, about ${mil(PUBLISHED.large)} million.`,
    ],
    5: () => [
      `Input is at most ${n(D.maxTokens)} tokens.`,
      "It is not built to generate text, since it fills blanks rather than writing left to right.",
      "[MASK] appears in pretraining but never in later tasks.",
      "Pretraining is costly, and only the masked tokens teach the model in each pass.",
    ],
  };
  const theory = withFormula(subject, { 4: T`d_{head}=\dfrac{d_{model}}{h}=\dfrac{${D.base.dModel}}{${D.base.heads}}=${f.headBase}` });
  const pitfalls = { 4: { 0: () => `Base is ${n(D.base.layers)} layers, ${n(D.base.dModel)} wide, ${n(D.base.heads)} heads, about ${mil(PUBLISHED.base)} million. Large is ${n(D.large.layers)}, ${n(D.large.dModel)}, ${n(D.large.heads)}, about ${mil(PUBLISHED.large)} million. Do not swap them.` } };
  mountU5(root, ctx, subject, "BERT is an encoder-only model: it reads a whole text in both directions and returns one contextual vector per token. It understands; it does not generate.", [theoryPart(theory, bertFigure, { points, pitfalls })]);
}
