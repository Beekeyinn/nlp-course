// 8.1.2 BLEU: clipped n-gram precision, geometric mean and brevity penalty; theory figure, editable data flow, worked step-through, exam and trainer.
import { bleuExam, bleuFacts, bleuPitfallText, bleuTheoryText, bleuTrainerText } from "../units/u8/facts/bleu.js";
import { BLEU_FLOW_LABELS, bleuFigure, bleuFlow, bleuFlowSpec, bleuStepList, bleuStepper } from "../units/u8/figures/bleu.js";
import { examFrom, examPart, mountSubject, stepPart, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-1-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = bleuFacts();
  const flow = bleuFlowSpec();
  mountSubject(root, ctx, subject, "BLEU scores a translation by how many of its n-grams a reference also holds, clipped so repeats cannot cheat, then shrinks it if it is too short.", [
    theoryPart(oldTheory(subject), bleuFigure, { points: bleuTheoryText(f), pitfalls: bleuPitfallText(f) }),
    stepPart("dataflow", bleuFlow, flow.spec.steps(flow.initial()), (_, i) => BLEU_FLOW_LABELS[i]),
    stepPart("step", bleuStepper, bleuStepList()),
    examPart(examFrom(subject, bleuExam(f))),
    trainerFrom(subject.trainer, bleuTrainerText(f)),
  ]);
}
