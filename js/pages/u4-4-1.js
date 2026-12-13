// 4.4.1 The Transformer block: encoder and decoder layers, Add & Norm, FFN, and an editable toy run through js/core layers.
import { grp } from "../units/u4/bind.js";
import { c441 } from "../units/u4/calc.js";
import { blockFigure, blockFlow, blockPicture } from "../units/u4/figures/block.js";
import { bindSubject, examSection, mountSubject, stepPart, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-4-1.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

// beat labels of the 10 data-flow steps; the sentences are the figure's own captions
const FLOW_LABELS = ["Source tokens enter", "Encoder self-attention", "Add & Norm", "Feed-forward, then Add & Norm", "Encoder memory", "Target tokens enter", "Masked self-attention", "Cross-attention", "Feed-forward, then Add & Norm", "Linear and softmax"];

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c441(ex);
  const S = bindSubject(subject, {
    "[2,4,4,2]": c.lnSum,
    "[-1, 1, 1, -1]": c.lnOut,
    "[-1,1,1,-1]": c.lnOut,
    "[3, 2, 0]": c.ffnHidden[0],
    "[3,2,0]": c.ffnHidden[0],
    "[3.5, 2]": c.ffnOut[0],
    "[3.5,2]": c.ffnOut[0],
    "1,048,576": grp(c.attnParams),
    "2,097,152": grp(c.ffnParams),
    "3,145,728": grp(c.encLayerParams),
    "4,194,304": grp(c.decLayerParams),
  });
  const steps = stepsOf(S, c, (i) => blockPicture(i, c, ex), { expand: { lnMean: (v) => ({ mean: v }), lnVariance: (v) => ({ variance: v }), ffnHidden: (v) => ({ "hidden after ReLU": v }), ffnOut: (v) => ({ "FFN(x)": v }) } });
  const checks = {
    "1.0": { label: "The sum, then its mean and variance (6 numbers)", expected: [...c.lnSum, c.lnMean, c.lnVariance] },
    "1.1": { label: "Layer-normalised token (4 numbers)", expected: c.lnOut },
    "1.2": { label: "FFN(x) (2 numbers)", expected: c.ffnOut[0] },
    "2.0": { label: "$d_k$, then the attention weights (2 numbers)", expected: [c.dk, c.attnParams] },
    "2.1": { label: "Feed-forward weights, then the layer total (2 numbers)", expected: [c.ffnParams, c.encLayerParams] },
    "2.2": { label: "Weights in one decoder layer", expected: c.decLayerParams },
  };
  mountSubject(root, ctx, S, "A Transformer layer is attention plus a feed-forward network, each wrapped in Add & Norm. The encoder reads the source; the decoder adds masked self-attention and cross-attention over the encoder memory.", [
    theoryPart(S, blockFigure(c, ex)),
    stepPart("dataflow", blockFlow(ex.toy), FLOW_LABELS.map((label) => ({ label }))),
    stepsPart(steps),
    examSection(S, { checks }),
    trainerFrom(S),
  ]);
}
