// 8.1.3 ROUGE: recall-oriented n-gram overlap and the longest common subsequence; theory figure, editable data flow, LCS step-through, exam and trainer.
import { rougeExam, rougeFacts, rougePitfallText, rougeTheoryText, rougeTrainerText } from "../units/u8/facts/rouge.js";
import { ROUGE_FLOW_LABELS, rougeFigure, rougeFlow, rougeFlowSpec, rougeStepper, rougeSteps } from "../units/u8/figures/rouge.js";
import { examFrom, examPart, mountSubject, stepPart, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-1-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = rougeFacts();
  const flow = rougeFlowSpec();
  mountSubject(root, ctx, subject, "ROUGE asks how much of the reference a summary covers. ROUGE-N counts shared n-grams; ROUGE-L follows the longest run of words that keeps their order.", [
    theoryPart(oldTheory(subject), rougeFigure, { points: rougeTheoryText(f), pitfalls: rougePitfallText(f) }),
    stepPart("dataflow", rougeFlow, flow.spec.steps(flow.initial()), (_, i) => ROUGE_FLOW_LABELS[i]),
    stepPart("step", rougeStepper, rougeSteps()),
    examPart(examFrom(subject, rougeExam(f))),
    trainerFrom(subject.trainer, rougeTrainerText(f)),
  ]);
}
