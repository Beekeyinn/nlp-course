// 8.2.2 Attention visualization: number to colour, scales, confusion matrix, attention map, and why a bright cell is not a reason.
import { heatExam, heatFacts, heatPitfallText, heatTheoryText, heatTrainer } from "../units/u8/facts/heat.js";
import { heatFigure } from "../units/u8/figures/heat.js";
import { asTrainer, examFrom, examPart, mountSubject, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-2-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = heatFacts();
  mountSubject(root, ctx, subject, "A heatmap turns a matrix into colour. Read the axes and the colour bar first; an attention map then shows where weight went, not why the model decided.", [
    theoryPart(oldTheory(subject), heatFigure, { points: heatTheoryText(f), pitfalls: heatPitfallText(f) }),
    examPart(examFrom(subject, heatExam(f))),
    trainerFrom(asTrainer(heatTrainer(f))),
  ]);
}
