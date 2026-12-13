// 1.2.2 Byte-pair encoding: merge figure, editable loop animation, merge stepper, exam problem and trainer.
import { BPE_PROMPT, modelAnswerBpe } from "../modules/preprocessing/answers.js";
import { BPE_BODIES, BPE_LABELS, bpeFlow, bpeSteps as flowSteps } from "../units/u1/figures/flows.js";
import { bpeFacts, bpeFigure, bpeSteps } from "../units/u1/figures/bpe.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { examCards, trainerPart } from "../units/u1/parts.js";
import { int, mountSubject, stepPart, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-2-2.js";

export { glossary } from "../modules/preprocessing/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = bpeFacts();
  mountSubject(root, ctx, subject, "Byte-pair encoding grows a vocabulary from data: merge the most frequent neighbouring pair, again and again. Common words become one token, rare words stay in pieces.", [
    theoryPart(subject, bpeFigure, {
      pitfalls: {
        0: { 0: () => `On the classic corpus ${int(f.tied.length)} pairs tie at ${int(f.top)} (${f.tied.join(", ")}). The tie rule decides which merges first: this page takes the pair seen first. Say your rule in an exam.` },
        1: { 0: () => `With no merges, xyz is ${int(f.xyz)} separate symbols. A byte-level tokenizer never fails, but a character it has not seen costs several tokens.` },
      },
    }),
    stepPart("dataflow", bpeFlow, flowSteps().map((st, i) => ({ ...st, body: BPE_BODIES[i] })), (_, i) => BPE_LABELS[i]),
    stepPart("step", steppedFigure(bpeSteps), bpeSteps()),
    examCards(["exam-bpe"]),
    trainerPart({ prompt: BPE_PROMPT, ...modelAnswerBpe() }),
  ]);
}
