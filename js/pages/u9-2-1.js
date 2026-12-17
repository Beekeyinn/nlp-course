// 9.2.1 AI safety and hallucination risks: types, claim-level faithfulness, mitigation ladder, RAG chain; flow, step, exam and trainer parts.
import { fmt } from "../ui/format.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { hallFacts, hallFigure, hallFlowPart, hallSteps } from "../units/u9/figures/safety.js";
import { examFrom, mountSubject, stepPart, theoryPart, trainerFrom } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-2-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = hallFacts();
  const f1 = (x) => fmt(x, 1);
  const points = {
    3: () => [
      "Split an answer into atomic claims and check each against the source.",
      `If a summary has ${fmt(f.total, 0)} claims and ${fmt(f.supported, 0)} are supported, faithfulness is ${fmt(f.supported, 0)}/${fmt(f.total, 0)} = ${f1(f.faith)} and the hallucination rate is ${f1(f.rateH)}.`,
      "Judge claims, not the whole text, since one false claim hides inside many true ones.",
    ],
    4: () => [
      "Mitigations: better data and instructions; a prompt that says answer only from the supplied context; grounding with retrieval; lower temperature; abstaining when unsure.",
      `Self-consistency: ${fmt(f.samples, 0)} samples that agree ${fmt(f.agree, 0)} times give agreement ${f1(f.agreement)}.`,
      "Human review before use is the last rung.",
      "Each rung lowers the rate; none guarantees truth.",
    ],
    6: () => [
      "Grounded generation reduces one failure mode but cannot guarantee truth if retrieval returns poor or incorrect sources.",
      `Retrieval finds a correct passage ${fmt(f.retrieval, 2)} of the time, and the model then stays faithful ${fmt(f.gen, 2)} of the time.`,
      `The chain is right about ${fmt(f.retrieval, 2)} × ${fmt(f.gen, 2)} = ${fmt(f.chain, 3)} of the time, assuming independence.`,
    ],
  };
  const live = {
    1: {
      0: () => ({
        answer: `Faithfulness = ${fmt(f.supported, 0)}/${fmt(f.total, 0)} = ${f1(f.faith)}. Hallucination rate = 1 - ${f1(f.faith)} = ${f1(f.rateH)}.`,
        check: { label: "Faithfulness, then hallucination rate (2 numbers)", expected: [f.faith, f.rateH], steps: ["Supported claims over all claims.", "The rate is 1 minus faithfulness."] },
      }),
    },
    2: {
      0: () => ({
        answer: `${fmt(f.retrieval, 2)} × ${fmt(f.gen, 2)} = ${fmt(f.chain, 3)}, so about ${fmt(100 * f.chain, 1)} percent of answers come from a correct passage and stay faithful to it.`,
        check: { label: "Chance of a faithful answer from a correct passage (1 number)", expected: f.chain, tol: 5e-4, steps: ["Multiply the two stage reliabilities."] },
      }),
    },
    3: {
      0: () => ({
        answer: `Agreement = ${fmt(f.agree, 0)}/${fmt(f.samples, 0)} = ${f1(f.agreement)}. High agreement suggests the model is stable on this answer, which is mild evidence it is right, but it is not proof, since a systematic error can be repeated.`,
        check: { label: "Agreement (1 number)", expected: f.agreement, steps: ["Agreeing samples over all samples."] },
      }),
    },
  };
  const worked = () =>
    `Faithfulness = ${fmt(f.supported, 0)}/${fmt(f.total, 0)} = ${f1(f.faith)}; hallucination rate = ${f1(f.rateH)}. If retrieval is right ${fmt(f.retrieval, 2)} of the time and generation faithful ${fmt(f.gen, 2)} of the time, the chain is faithful ${fmt(f.retrieval, 2)} × ${fmt(f.gen, 2)} = ${fmt(f.chain, 3)} of the time.`;
  mountSubject(root, ctx, subject, "A model predicts plausible text, not truth. Check an answer claim by claim, ground it in retrieved passages, and remember that every stage can still fail.", [
    theoryPart(oldTheory(subject), hallFigure, { points }),
    hallFlowPart(),
    stepPart("step", steppedFigure(hallSteps), hallSteps()),
    examFrom(subject, live),
    trainerFrom(subject, { 3: worked }),
  ]);
}
