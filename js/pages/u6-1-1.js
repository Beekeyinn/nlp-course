// 6.1.1 Fundamentals of generative AI: next-token training, the generation loop, temperature, top-k and top-p, context window.
import { tempSoftmax } from "../core/genai.js";
import { generativeFigure } from "../units/u6/figures/generative.js";
import { examSection, f4, mountU6 } from "../units/u6/kit.js";
import { theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u6/text/u6-1-1.js";

export const css = true;

export function mount(root, ctx) {
  const D = subject.data;
  const at = (T) => tempSoftmax(D.logits, T).map(f4);
  const [lo, mid, hi] = D.temperatures.map(at);
  const pct = (p) => `${Math.round(100 * p)}%`;
  const points = {
    1: () => [
      "A language model learns by predicting the next token from the tokens before it.",
      `For the context ${D.nextToken.context}, the next-token distribution is ${D.nextToken.probs.map(([w, p]) => `${w} ${pct(p)}`).join(", ")}.`,
      "Cross-entropy compares this distribution with the true word, and gradient descent lowers the future error.",
    ],
    3: () => [
      "Temperature T rescales the logits before softmax. Low T gives predictable text; high T gives varied text.",
      `Take logits [${D.logits.map((z) => z.toFixed(1)).join(", ")}]. At T = 1 the probabilities are ${mid.join(", ")}.`,
      `At T = ${D.temperatures[0]} they sharpen to ${lo.join(", ")}. At T = ${D.temperatures[2]} they flatten to ${hi.join(", ")}.`,
    ],
  };
  const checks = {
    0: {
      0: () => ({ label: "Top-token probability at T = 1 (4 decimals)", expected: tempSoftmax(D.logits, 1)[0], steps: [`Softmax of [${D.logits.join(", ")}] is ${mid.join(", ")}.`] }),
      1: () => ({ label: "Top-token probability at T = 0.5 (4 decimals)", expected: tempSoftmax(D.logits, 0.5)[0], steps: [`Divide the logits by 0.5, then softmax: ${lo.join(", ")}.`] }),
    },
  };
  mountU6(root, ctx, subject, "A generative model writes new text one token at a time, each chosen from a probability distribution that temperature and truncation reshape.", [
    theoryPart(subject, generativeFigure, { points }),
    examSection(subject, { checks }),
  ]);
}
