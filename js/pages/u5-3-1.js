// 5.3.1 Instruction tuning: base models continue, tuned models answer; data pairs, response-only loss, generalisation, chat format.
import { instructFigure } from "../units/u5/figures/instruct.js";
import { mountU5, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-3-1.js";

export const css = true;

export function mount(root, ctx) {
  mountU5(root, ctx, subject, "Instruction tuning fine-tunes a pretrained model on instruction and response pairs, so it treats a prompt as a request instead of text to continue.", [theoryPart(subject, instructFigure)]);
}
