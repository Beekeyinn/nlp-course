// 8.2.1 Explainable NLP: why explain, two routes, faithful against plausible, attention as a clue, the deletion test; editable data flow and step-through.
import { explainExam, explainFacts, explainTheoryText, explainTrainerText } from "../units/u8/facts/explain.js";
import { EXPLAIN_FLOW_LABELS, explainFigure, explainFlow, explainFlowSpec, explainStepper, explainSteps } from "../units/u8/figures/explain.js";
import { examFrom, examPart, mountSubject, stepPart, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-2-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = explainFacts();
  const flow = explainFlowSpec();
  mountSubject(root, ctx, subject, "An explanation says which words a model used. A good one is also faithful: removing the words it names must change the prediction.", [
    theoryPart(oldTheory(subject), explainFigure, { points: explainTheoryText(f) }),
    stepPart("dataflow", explainFlow, flow.spec.steps(flow.initial()), (_, i) => EXPLAIN_FLOW_LABELS[i]),
    stepPart("step", explainStepper, explainSteps()),
    examPart(examFrom(subject, explainExam(f))),
    trainerFrom(subject.trainer, explainTrainerText(f)),
  ]);
}
