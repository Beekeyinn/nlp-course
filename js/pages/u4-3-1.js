// 4.3.1 Masked attention: -infinity before softmax, padding, combined masks, the all-masked row.
import { labelNaN } from "../units/u4/bind.js";
import { c431 } from "../units/u4/calc.js";
import { maskFigure, maskPicture } from "../units/u4/figures/masks.js";
import { bindSubject, examSection, mountSubject, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-3-1.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c431(ex);
  const [free, masked] = [c.rowFree[0], c.rowMasked[0]];
  const S = bindSubject(subject, {
    "[0.6698, 0.3302, 0]": masked,
    "[0.6698,0.3302,0]": masked,
    "[0.5760, 0.2840, 0.1400]": free,
    "[0.5760, 0.2840, 0]": c.rowZeroAfter,
    "[0.6698, 0.3302]": c.rowRenormalised,
    "[1.4142, 0.7071, 0]": c.rowScaled[0],
    "[0.7071, 1.4142, 0]": c.causalRow2Scaled,
    "[0, 0.7071, 2.1213]": c.causalScaled[2],
    "[0.0879, 0.1784, 0.7337]": c.causalWeights[2],
    "[0.3302, 0.6698, 0]": c.causalWeights[1],
    "0.8600": c.rowZeroAfterSum,
    "0.86": c.rowZeroAfterSum,
    "0.1400": free[2],
  }, labelNaN);
  // the all-masked row is NaN on purpose: shown as a labelled note, never as raw NaN text
  const NAN_NOTE = "NaN (all positions masked)";
  const expand = { fullyMasked: () => ({ "all-masked row": Number.isNaN(c.fullyMasked[0]) ? NAN_NOTE : c.fullyMasked }) };
  const steps = stepsOf(S, c, (i) => maskPicture(i, c, ex), { expand });
  const checks = {
    "0.2": { label: "Weights of row 2 (first two entries), then of row 3 (5 numbers)", expected: [...c.causalWeights[1].slice(0, 2), ...c.causalWeights[2]] },
    "1.0": { label: "Weights without a mask (3 numbers)", expected: free },
    "1.1": { label: "Weights with the padding mask (3 numbers)", expected: masked },
  };
  mountSubject(root, ctx, S, "A mask adds −∞ to the scores that must not be used, so softmax gives them exactly 0. Add it after scaling and before the softmax, never after.", [
    theoryPart(S, maskFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks }),
    trainerFrom(S),
  ]);
}
