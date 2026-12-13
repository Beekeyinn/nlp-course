// 4.1.2 The attention mechanism: a soft lookup that blends values by query-key match.
import { c412 } from "../units/u4/calc.js";
import { lookupFigure } from "../units/u4/figures/why.js";
import { bindSubject, mountSubject, theoryPart } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-1-2.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples.lookup;
  const c = c412(subject.data.examples);
  const S = bindSubject(subject, { "[0.8808, 0.1192]": c.lookupWeights, "0.8808": c.lookupWeights[0], "0.1192": c.lookupWeights[1], "11.1920": c.lookupOutput });
  mountSubject(root, ctx, S, "Attention is a soft lookup: compare a query with every key, turn the scores into shares, and return the share-weighted blend of the values.", [
    theoryPart(S, lookupFigure(c, ex)),
  ]);
}
