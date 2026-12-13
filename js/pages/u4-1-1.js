// 4.1.1 Limits of recurrent architectures: a chain trains in a line and its signal fades.
import { c411 } from "../units/u4/calc.js";
import { limitsFigure } from "../units/u4/figures/why.js";
import { bindSubject, mountSubject, theoryPart } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-1-1.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const c = c411(subject.data.examples);
  const S = bindSubject(subject, { "0.3487": c.decayNear, "0.0052": c.decayFar, "117.3909": c.growFar });
  mountSubject(root, ctx, S, "A recurrent network reads one token at a time, so it trains in a line and its signal fades along the way. Attention gives every token a direct path to every other token.", [
    theoryPart(S, limitsFigure(c)),
  ]);
}
