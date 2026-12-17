// 9.1.2 Bias and fairness in language models: association, effect size, flip rate, debiasing; exam items and the 10-mark trainer use live numbers.
import { norm } from "../core/ethics.js";
import { fmt } from "../ui/format.js";
import { biasFacts, biasFigure, biasFlowPart } from "../units/u9/figures/bias.js";
import { examFrom, mountSubject, theoryPart, trainerFrom, vec } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-1-2.js";

export const css = true;

const f1 = (v) => fmt(v, 1);
const f4 = (v) => fmt(v, 4);

export function mount(root, ctx) {
  const f = biasFacts();
  const sets = (X) => `{${X.map(vec).join(", ")}}`;
  const list = (xs) => `[${xs.map(f1).join(", ")}]`;
  const all = [...f.sX, ...f.sY];
  const mAll = all.reduce((a, v) => a + v, 0) / all.length;
  const ss = all.reduce((a, v) => a + (v - mAll) ** 2, 0);
  const points = {
    3: () => [
      "A word vector w scores its mean cosine to set A minus its mean cosine to set B.",
      `Take w = ${vec(f.w)}, A = ${sets(f.A)} and B = ${sets(f.B)}.`,
      `The mean cosine to A is ${f4(f.meanA)} and to B is ${f4(f.meanB)}.`,
      `The association is ${f4(f.meanA)} - ${f4(f.meanB)} = ${f4(f.s)}.`,
    ],
    4: () => [
      "WEAT compares target sets X and Y by association score.",
      `With scores X = ${list(f.sX)} and Y = ${list(f.sY)}, the means are ${f1(f.mX)} and ${f1(f.mY)}.`,
      `The sample standard deviation of all four is ${f4(f.std)}.`,
      `Effect size d = (${f1(f.mX)} - (${f1(f.mY)})) / ${f4(f.std)} = ${f4(f.d)}.`,
      "Large and positive: X leans to A, Y to B.",
    ],
    5: () => [
      "For generative models, fill the same template with different group words and compare outputs, such as The nurse said that ___.",
      "A counterfactual test swaps only the group word and checks whether the result changes.",
      `If ${fmt(f.flips, 0)} of ${fmt(f.pairs, 0)} swapped pairs change the label by more than a tolerance, the flip rate is ${fmt(f.flip, 2)}.`,
    ],
  };
  const cosText = (X, cs) => X.map((v, i) => `cos(w, ${vec(v)}) = ${f4(cs[i])}`).join(". ");
  const live = {
    0: {
      0: () => ({ answer: `|w| = ${f4(norm(f.w))}. ${cosText(f.A, f.cosA)}. Mean to A = ${f4(f.meanA)}.`, check: { label: "The two cosines to A, then their mean (3 numbers)", expected: [...f.cosA, f.meanA], tol: 5e-4, steps: ["cos(w, a) = w · a / (|w| |a|).", "Average the two cosines."] } }),
      1: () => ({ answer: `${cosText(f.B, f.cosB)}. Mean to B = ${f4(f.meanB)}.`, check: { label: "The two cosines to B, then their mean (3 numbers)", expected: [...f.cosB, f.meanB], tol: 5e-4, steps: ["Same formula with each vector in B.", "Average the two cosines."] } }),
      2: () => ({
        answer: `s = ${f4(f.meanA)} - ${f4(f.meanB)} = ${f4(f.s)}. A positive and large value means w sits much closer to the attributes in A than to those in B, so the embedding associates w with A. It shows a pattern in the vectors, and shows harm only if the model uses it that way.`,
        check: { label: "s(w, A, B) (1 number)", expected: f.s, tol: 5e-4, steps: ["Subtract the mean cosine to B from the mean cosine to A."] },
      }),
    },
    1: {
      0: () => ({
        answer: `mean X = ${f1(f.mX)} and mean Y = ${f1(f.mY)}. All four scores have mean ${fmt(mAll, 2)}; the squared deviations from it sum to ${fmt(ss, 2)}; divide by ${fmt(all.length - 1, 0)} to get ${fmt(ss / (all.length - 1), 5)}; the sample standard deviation is ${f4(f.std)}.`,
        check: { label: "Mean of X, mean of Y, sample standard deviation (3 numbers)", expected: [f.mX, f.mY, f.std], tol: 5e-4, steps: ["Average each group.", "Sample standard deviation divides the squared deviations by n - 1."] },
      }),
      1: () => ({
        answer: `d = (${f1(f.mX)} - (${f1(f.mY)})) / ${f4(f.std)} = ${f4(f.d)}. The two target groups are ${fmt(f.d, 2)} standard deviations apart on the association scale, a large effect: X is tied to A and Y to B.`,
        check: { label: "Effect size d (1 number)", expected: f.d, tol: 2e-3, steps: ["Difference of the means over the standard deviation."] },
      }),
    },
    2: {
      0: () => ({
        answer: `Flip rate = ${fmt(f.flips, 0)} / ${fmt(f.pairs, 0)} = ${fmt(f.flip, 2)}. It shows how often the group word alone changes the output; with no bias it should be near 0.`,
        check: { label: "Flip rate (1 number)", expected: f.flip, tol: 5e-3, steps: ["Flips over pairs."] },
      }),
    },
  };
  const worked = () =>
    `|w| = ${f4(norm(f.w))}. ${cosText(f.A, f.cosA)}; mean to A = ${f4(f.meanA)}. ${cosText(f.B, f.cosB)}; mean to B = ${f4(f.meanB)}. s = ${f4(f.meanA)} - ${f4(f.meanB)} = ${f4(f.s)}: w is strongly associated with A.`;
  mountSubject(root, ctx, subject, "A model learns unfair patterns from its data. Measure them with cosines and an effect size, reduce them, then measure again by group.", [
    theoryPart(oldTheory(subject), biasFigure, { points }),
    biasFlowPart(),
    examFrom(subject, live),
    trainerFrom(subject, { 3: worked }),
  ]);
}
