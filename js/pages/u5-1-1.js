// 5.1.1 Pretraining and fine-tuning: stages, self-supervision, the three ways to adapt, and a parameter count.
import { pretrainFacts, pretrainFigure } from "../units/u5/figures/pretrain.js";
import { join, mountU5, n, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-1-1.js";

export const css = true;

export function mount(root, ctx) {
  const { m, quoted } = pretrainFacts();
  const D = subject.data;
  const mil = (x) => n(Math.round(x / 1e6));
  const points = {
    2: () => [
      "Fine-tuning keeps training on a small labelled set, starting from the pretrained weights.",
      `${n(D.steps.length)} steps: ${D.steps.join(", ")}.`,
      `It is ordinary gradient descent with a small learning rate such as ${D.lr.toExponential(0)}.`,
    ],
    5: () => [
      `BERT-base has ${n(D.model.layers)} layers of width d = ${n(D.model.dModel)} and feed-forward width ${n(D.model.dff)}.`,
      `One layer holds 4d² = ${n(m.attn)} attention numbers and 2·${n(D.model.dModel)}·${n(D.model.dff)} = ${n(m.ff)} feed-forward numbers.`,
      `${n(D.model.layers)} layers give ${n(m.body)}.`,
      `A ${n(D.model.vocab)}-word embedding table adds ${n(m.emb)}: about ${mil(m.total)} million in total.`,
    ],
  };
  const pitfalls = { 5: { 0: () => `It ignores biases, layer-norm weights and the position table, so it gives ${n(m.total)}, about ${mil(m.total)} million. The published BERT-base size is about ${mil(quoted)} million. Use the formula in the exam and say it is approximate.` } };
  mountU5(root, ctx, subject, "A foundation model is pretrained once on unlabelled text, then adapted cheaply for each task. The costly stage is shared; the cheap stage is yours.", [theoryPart(subject, pretrainFigure, { points, pitfalls })]);
}
