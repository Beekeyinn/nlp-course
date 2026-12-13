// 5.3.3 Scaling and emerging trends: power laws, compute-optimal budgets, mixture of experts, multimodality, efficiency, systems.
import { scalingFacts, scalingFigure } from "../units/u5/figures/scaling.js";
import { mountU5, n, pc, sci, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-3-3.js";

export const css = true;

export function mount(root, ctx) {
  const { b, route } = scalingFacts();
  const D = subject.data;
  const bn = (x) => `${n(x / 1e9)} billion`;
  const points = {
    1: () => [
      "For a fixed budget, parameters and data should grow together.",
      `The Chinchilla result (Hoffmann et al. 2022) is about ${n(D.scaling.tokensPerParam)} training tokens per parameter.`,
      "Training cost is roughly 6 × parameters × tokens.",
      `For ${bn(b.N)} parameters and ${bn(b.D)} tokens that is about ${"$" + sci(b.C).replace(" × ", "\\times ").replace(/\^(-?\d+)/, "^{$1}") + "$"} floating-point operations.`,
    ],
    2: () => [
      "A sparse mixture of experts (MoE) replaces one feed-forward layer by several expert layers and a router.",
      "The router picks a few experts for each token.",
      `With ${n(D.moe.experts)} experts and the top ${n(D.moe.topK)} used, only ${n(D.moe.topK)}/${n(D.moe.experts)} = ${pc(route.share)} of the expert weights run per token.`,
      "Capacity grows without matching compute.",
    ],
  };
  mountU5(root, ctx, subject, "Scaling made models better in a predictable way. Mixture of experts, multimodal inputs and efficiency tricks change how that capacity is used.", [theoryPart(subject, scalingFigure, { points })]);
}
