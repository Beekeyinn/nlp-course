// 6.1.3 Chain-of-thought prompting: worked lab problem, few- and zero-shot CoT, failure modes, self-consistency vote.
import { cotFacts, cotFigure, cotSteps } from "../units/u6/figures/cot.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { trainerPart } from "../units/u1/parts.js";
import { join, stepPart } from "../units/u1/kit.js";
import { examSection, f2, legacyTheory, mountU6, pct, trainerOf } from "../units/u6/kit.js";
import { subject } from "../units/u6/text/u6-1-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = cotFacts();
  const L = subject.data.labProblem;
  const S = subject.data.samples;
  const points = {
    1: () => [
      `Problem: a lab runs ${L.batches} batches of ${L.perBatch} samples and ${L.failed} fail quality control; how many remain usable?`,
      "Prompt: Solve with brief calculation steps, then give the final number.",
      `Scaffold: 1) total = ${L.perBatch} × ${L.batches} = ${f.lab.total}; 2) usable = ${f.lab.total} − ${L.failed} = ${f.lab.usable}. Final answer: ${f.lab.usable} samples.`,
    ],
    6: () => [
      "Add a verification step: list the numbers, solve, then check each against the source.",
      "Self-consistency samples several reasoning chains and takes the majority answer.",
      `If ${f.n} samples give ${join(S.map(String))}, the answer ${f.vote.winner} wins with ${f.vote.votes} of ${f.n} votes, ${pct(f.vote.share)}.`,
    ],
  };
  const checks = {
    1: { 1: () => ({ label: "Usable samples (1 number)", expected: f.lab.usable, steps: [`${L.perBatch} × ${L.batches} = ${f.lab.total}.`, `${f.lab.total} − ${L.failed} = ${f.lab.usable}.`] }) },
    2: {
      0: () => ({ label: "Price to pay (1 number)", expected: f.tut.pay, steps: [`Hours ${f.tut.hours}, gross ${f.tut.gross}.`, `Discount ${f.tut.saving}; pay ${f.tut.gross} − ${f.tut.saving} = ${f.tut.pay}.`] }),
      1: () => ({ label: "Winning answer and its share of votes (2 numbers)", expected: [f.vote.winner, f.vote.share], steps: [`${f.vote.winner} has ${f.vote.votes} of ${f.n} votes: ${f2(f.vote.share)}.`] }),
    },
  };
  mountU6(root, ctx, subject, "Chain-of-thought prompting asks for the steps before the answer. It helps linked multi-step problems, costs tokens, and never guarantees the steps are right.", [
    legacyTheory(subject, cotFigure, { points }),
    stepPart("step", steppedFigure(cotSteps), cotSteps()),
    examSection(subject, { checks }),
    trainerPart(trainerOf(subject)),
  ]);
}
