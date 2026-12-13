// 4.4.3 Computational advantages of transformers: parallelism, path length, quadratic cost.
import { c443 } from "../units/u4/calc.js";
import { costFigure } from "../units/u4/figures/families.js";
import { bindSubject, examSection, mountSubject, theoryPart } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-4-3.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c443(ex);
  const S = bindSubject(subject, {});
  const checks = {
    "0.1": { label: "n²d, then nd² for n = 100 (2 numbers)", expected: [c.attnShort, c.recShort] },
    "1.0": { label: "Score-table bytes for 8 heads, n = 1024", expected: c.scoreBytesSmall },
    "1.1": { label: "Bytes when n doubles", expected: c.scoreBytesDoubled },
  };
  mountSubject(root, ctx, S, "Self-attention is parallel and gives every token a one-step path to every other, but its cost grows with n squared.", [
    theoryPart(S, costFigure(c, ex)),
    examSection(S, { checks }),
  ]);
}
