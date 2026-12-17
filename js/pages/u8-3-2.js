// 8.3.2 Fairness and transparency: group metrics from two confusion tables, why the criteria conflict, model cards; editable data flow.
import { fairExam, fairFacts, fairPitfallText, fairTheoryText, fairTrainerText } from "../units/u8/facts/fair.js";
import { FAIR_FLOW_LABELS, fairFigure, fairFlow, fairFlowSpec } from "../units/u8/figures/fair.js";
import { examFrom, examPart, mountSubject, stepPart, theoryPart, trainerFrom } from "../units/u8/kit.js";
import { oldTheory } from "../units/u8/parts.js";
import { subject } from "../units/u8/text/u8-3-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = fairFacts();
  const flow = fairFlowSpec();
  mountSubject(root, ctx, subject, "Fairness is a comparison between groups, and several fair-looking criteria cannot all hold at once. Compute each one, state which you chose and why, and document it.", [
    theoryPart(oldTheory(subject), fairFigure, { points: fairTheoryText(f), pitfalls: fairPitfallText(f) }),
    stepPart("dataflow", fairFlow, flow.spec.steps(flow.initial()), (_, i) => FAIR_FLOW_LABELS[i]),
    examPart(examFrom(subject, fairExam(f))),
    trainerFrom(subject.trainer, fairTrainerText(f)),
  ]);
}
