// 4.2.5 Attention maps and heatmaps: reading a weight table as a picture, and its limit.
import { card } from "../modules/heatmaps/exam.js";
import { problems } from "../modules/heatmaps/problems.js";
import { c425 } from "../units/u4/calc.js";
import { mapPicture, mapsFigure } from "../units/u4/figures/maps.js";
import { bindSubject, examSection, mountSubject, oldCard, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-2-5.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c425(ex);
  const w = c.row3Weights;
  const S = bindSubject(subject, {
    "[[0.4555, 0.2246, 0.3199], [0.2246, 0.4555, 0.3199], [0.5760, 0.1400, 0.2840]]": c.mapWeights,
    "[0.5760, 0.1400, 0.2840]": w,
    "[1.2561, 0.8202, 0.9237]": c.mapColSums,
    "[1.4142, 0, 0.7071]": c.row3Scaled,
    "[2, 0, 1]": c.row3Scores,
    "0.5760": w[0],
    "0.1400": w[1],
    "0.2840": w[2],
    "1.2561": c.mapColSums[0],
    "0.8202": c.mapColSums[1],
    "0.9237": c.mapColSums[2],
    "0.576": w[0],
    "0.14": w[1],
  });
  const steps = stepsOf(S, c, (i) => mapPicture(i, c, ex));
  const checks = {
    "0.0": { label: "Scores of it against the three keys (3 numbers)", expected: c.row3Scores },
    "0.1": { label: "Attention weights of row 3 (3 numbers)", expected: w },
    "1.0": { label: "The missing a, then b (2 numbers)", expected: [c.missingA, c.missingB] },
    "1.1": { label: "Column sums of the completed map (3 numbers)", expected: c.partialColSums },
  };
  mountSubject(root, ctx, S, "An attention heatmap draws one weight per cell. The row is the asking word, the column the answering word, a deeper colour means more attention, and every row adds up to 1.", [
    theoryPart(S, mapsFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks, cards: [oldCard(card, problems, "exam-q6"), oldCard(card, problems, "var-heatmaps-3")] }),
    trainerFrom(S),
  ]);
}
