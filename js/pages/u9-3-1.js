// 9.3.1 Multimodal LLMs: one backbone for many input kinds, image patches as tokens, mixture of experts, the build pipeline, new risks.
import { fmt } from "../ui/format.js";
import { multiFacts, multiFigure } from "../units/u9/figures/future.js";
import { mountSubject, theoryPart } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-3-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = multiFacts();
  const points = {
    1: () => [
      "A Vision Transformer cuts an image into square patches and treats each patch as a token.",
      `A ${fmt(f.height, 0)} × ${fmt(f.width, 0)} image with ${fmt(f.patch, 0)} × ${fmt(f.patch, 0)} patches gives (${fmt(f.height, 0)} / ${fmt(f.patch, 0)})² = ${fmt(f.side, 0)}² = ${fmt(f.per, 0)} patch tokens.`,
      `${fmt(f.images, 0)} such images give ${fmt(f.total, 0)} tokens, so images cost context length quickly.`,
    ],
    2: () => [
      "Sparse mixture-of-experts (MoE) gives each token a router that picks a few feed-forward experts.",
      `With ${fmt(f.experts, 0)} experts and the top ${fmt(f.topK, 0)} chosen, ${fmt(f.topK, 0)}/${fmt(f.experts, 0)} = ${fmt(f.active, 2)} of the feed-forward parameters run per token.`,
      "Capacity grows without running everything.",
      "Multimodality and MoE solve different problems.",
    ],
  };
  const pitfalls = { 1: { 0: () => `One image is often hundreds of tokens, as ${fmt(f.per, 0)} patches show. Count them against the context limit.` } };
  mountSubject(root, ctx, subject, "A multimodal model turns every input kind into tokens and runs them through one Transformer. Images cost many tokens; mixture of experts is a separate idea.", [theoryPart(oldTheory(subject), multiFigure, { points, pitfalls })]);
}
