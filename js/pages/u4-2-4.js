// 4.2.4 Sinusoidal positional encoding: why position is needed, the formula, waves, shift by rotation.
import { card } from "../modules/attention/exam.js";
import { problems } from "../modules/attention/problems.js";
import { grp } from "../units/u4/bind.js";
import { c424 } from "../units/u4/calc.js";
import { peFigure, pePicture } from "../units/u4/figures/pe.js";
import { bindSubject, examSection, mountSubject, oldCard, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-2-4.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c424(ex);
  const pe = c.q2Pe;
  const S = bindSubject(subject, {
    "[0.9093, -0.4161, 0.0200, 0.9998]": pe,
    "[0.1411, -0.9900, 0.2955, 0.9553, 0.0300, 0.9996, 0.0030, 1.0000]": c.d8Pe,
    "[0.1411, -0.9900, 0.0300, 0.9996]": c.pos3Pe,
    "[0.8415, 0.5403, 0.0464, 0.9989, 0.0022, 1.0000]": c.d6Pe,
    "[0.8415, 0.5403, 0.0100, 1.0000]": c.pos1Pe,
    "0.9093": pe[0],
    "-0.4161": pe[1],
    "0.0200": pe[2],
    "0.9998": pe[3],
    "0.0349": c.sinDeg2,
    "21.5443": c.d6Divisors[1],
    "464.1589": c.d6Divisors[2],
    "6.2832": c.q2Wavelengths[0],
    "628.3185": c.q2Wavelengths[1],
    "262,144": grp(c.learnedParams),
  });
  const steps = stepsOf(S, c, (i) => pePicture(i, c));
  const checks = {
    "0.2": { label: "PE(2), four numbers (radians)", expected: pe },
    "1.0": { label: "Divisors of the three pairs (3 numbers)", expected: c.d6Divisors },
    "1.1": { label: "Angles for pos = 1 (3 numbers)", expected: c.d6Angles },
    "1.2": { label: "PE(1) for $d_{\\text{model}}$ = 6 (6 numbers)", expected: c.d6Pe },
    "2.0": { label: "Divisors of the four pairs (4 numbers)", expected: c.d8Divisors },
    "2.1": { label: "PE(3) for $d_{\\text{model}}$ = 8 (8 numbers)", expected: c.d8Pe },
  };
  mountSubject(root, ctx, S, "Attention cannot see word order, so a position code is added to each embedding. Sine and cosine pairs turning at different speeds give every position its own regular pattern.", [
    theoryPart(S, peFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks, cards: [oldCard(card, problems, "exam-q2"), oldCard(card, problems, "var-attention-2")] }),
    trainerFrom(S),
  ]);
}
