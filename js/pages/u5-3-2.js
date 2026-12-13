// 5.3.2 Alignment: RLHF in three steps, the reward model's sigmoid, the KL penalty, DPO, limits. Arithmetic from js/core/foundation.js.
import { fmt } from "../ui/format.js";
import { alignFacts, alignFigure } from "../units/u5/figures/align.js";
import { mountU5, theoryPart } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-3-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = alignFacts();
  const D = subject.data;
  const points = {
    2: () => [
      "Humans see two answers and pick the better one.",
      "The reward model gives each answer a score r so that the chosen one scores higher.",
      "The Bradley-Terry form turns a score gap into a preference probability.",
      `For answer a scoring ${fmt(D.rewards.a, 1)} and answer b scoring ${fmt(D.rewards.b, 1)} the gap is ${fmt(f.gap, 1)}, so P(a preferred) = ${fmt(f.p, 4)}.`,
    ],
    3: () => [
      "Pure reward maximisation can produce odd text that games the reward model, called reward hacking.",
      "RLHF subtracts a KL penalty that measures how far the tuned model has drifted from the reference model.",
      `With reward ${fmt(D.kl.reward, 1)}, β = ${fmt(D.kl.beta, 1)} and KL ${fmt(D.kl.kl, 0)}, the objective is ${fmt(D.kl.reward, 1)} − ${fmt(D.kl.beta, 1)} × ${fmt(D.kl.kl, 0)} = ${fmt(f.obj, 1)}.`,
    ],
  };
  mountU5(root, ctx, subject, "Alignment steers a model towards human preferences using ranked answers: train a reward model, then raise the reward while staying close to the original.", [theoryPart(subject, alignFigure, { points })]);
}
