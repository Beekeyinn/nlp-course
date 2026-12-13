// 4.4.2 Encoder-only, decoder-only and encoder-decoder: who sees whom, pair counts.
import { c442 } from "../units/u4/calc.js";
import { familiesFigure } from "../units/u4/figures/families.js";
import { bindSubject, examSection, mountSubject, theoryPart } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-4-2.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c442(ex);
  const S = bindSubject(subject, {});
  const checks = {
    "1.0": { label: "Pairs in 4-token encoder self-attention", expected: c.fullPairs },
    "1.1": { label: "Causal pairs visible, then blocked (2 numbers)", expected: [c.causalPairs, c.blockedPairs] },
    "1.2": { label: "Encoder, decoder and cross pairs, then total (4 numbers)", expected: [c.fullPairs, c.causalPairs, c.crossPairs, c.allPairs] },
  };
  mountSubject(root, ctx, S, "Model families keep different parts of the Transformer: encoder-only sees both sides, decoder-only sees the past, encoder-decoder adds cross-attention between them.", [
    theoryPart(S, familiesFigure(c, ex)),
    examSection(S, { checks }),
  ]);
}
