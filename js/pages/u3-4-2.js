// 3.4.2 Encoder-decoder architectures: encoder, context vector, decoder in the figure, editable encoder-decoder data flow, exam.
import { encdecFacts } from "../units/u3/calc.js";
import { encdecFigure } from "../units/u3/figures/encdec.js";
import { ENCDEC_BODIES, ENCDEC_LABELS, encdecFlow, encdecFlowSteps } from "../units/u3/figures/flows.js";
import { bindSubject, check, examAll, mountU3, stepPart, theoryPart } from "../units/u3/kit.js";
import { map342 } from "../units/u3/maps.js";
import { subject } from "../units/u3/text/u3-4-2.js";

export { glossary } from "../modules/lstm/content.js";
export const css = true;

export function mount(root, ctx) {
  const S = bindSubject(subject, map342());
  const { enc, ctx: c, dec, context } = encdecFacts();
  const checks = {
    1: {
      1: check("h₁, C₁, h₂, C₂, h₃, C₃ (6 numbers)", enc.flatMap((r) => [r.h, r.c]), ["Each step stacks [h, x], computes f, i, C̃, o, then updates C and h."]),
      2: check("Context h and C, then the decoder's h′₁ and C′₁ (4 numbers)", [c.h, c.c, dec[0].h, dec[0].c], ["The context is the last encoder pair; the decoder step starts from it."]),
      3: check("Numbers in the context vector (1 number)", context.size, ["Hidden state plus cell state, nₕ each."]),
    },
  };
  mountU3(root, ctx, S, "An encoder reads the input and hands its final states to a decoder through one fixed-size context vector. That fixed size is the bottleneck on long inputs.", [
    theoryPart(S, encdecFigure),
    stepPart("dataflow", encdecFlow, encdecFlowSteps().map((st, i) => ({ ...st, body: ENCDEC_BODIES[i] })), (_, i) => ENCDEC_LABELS[i]),
    examAll(S, checks),
  ]);
}
