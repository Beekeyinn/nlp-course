// 5.1.3 Transfer learning: the idea, what is reused, choosing a route, domain shift, forgetting.
import { transferFigure } from "../units/u5/figures/transfer.js";
import { mountU5, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-1-3.js";

export const css = true;

export function mount(root, ctx) {
  mountU5(root, ctx, subject, "Transfer learning reuses what one task taught a model as the start of another. Fine-tuning and LoRA are two ways to do it.", [theoryPart(subject, transferFigure)]);
}
