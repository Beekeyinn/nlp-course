// 5.3.2 binding (takes the loaded text subject): raw numbers at top level, 4-dp strings under values.f, display strings under values.s. Every number comes from js/core.
import { klObjective, preferenceLoss, preferenceProb, sigmoid } from "../../../js/core/foundation.js";
import { fmtTree } from "./fmt-tree.js";

// Compute input: not the worked rewards.
const ALT = { rewardA: 3, rewardB: 1 };

export function bind(subject) {
  const { rewards, kl, examples: ex } = subject.data;
  // RlhfFlow takes objective reward = answers[0].reward: both worked inputs must agree.
  if (kl.reward !== rewards.a) throw new Error("u5-3-2: data.kl.reward must equal data.rewards.a");
  const { a, b } = rewards;
  const k = ex.klAlt;

  // Alternative penalty case: right value plus the three slips the Check options name.
  const klAlt = {
    reward: k.reward,
    beta: k.beta,
    kl: k.kl,
    penalty: k.beta * k.kl,
    objective: klObjective(k),
    added: k.reward + k.beta * k.kl, // penalty added, not subtracted
    betaOnly: k.reward - k.beta, // KL forgotten
    product: (k.reward - k.beta) * k.kl, // brackets slip: (reward - beta) x KL
  };

  // Compute question: P(A preferred) for ALT and the three slips.
  const alt = {
    gap: ALT.rewardA - ALT.rewardB,
    p: preferenceProb(ALT.rewardA, ALT.rewardB),
    sigA: sigmoid(ALT.rewardA), // reward of A alone
    sigB: sigmoid(ALT.rewardB), // reward of B alone
    ratio: ALT.rewardA / (ALT.rewardA + ALT.rewardB), // raw ratio, no exponentials
  };

  const gap = a - b;
  const p = preferenceProb(a, b);
  const loss = preferenceLoss(a, b);
  const objective = klObjective(kl);

  const raw = {
    rewardA: a,
    rewardB: b,
    gap,
    expNeg: Math.exp(-gap),
    p,
    pB: preferenceProb(b, a),
    loss,
    lossSwap: preferenceLoss(b, a), // human picked B, same scores
    lossSwapHand: -Math.log(Number(preferenceProb(b, a).toFixed(4))), // log of the printed (4 dp) probability: last digit differs
    klReward: kl.reward,
    beta: kl.beta,
    kl: kl.kl,
    penalty: kl.beta * kl.kl,
    objective,
    klAlt,
    alt,
  };

  // values.s and values.rlhf hold strings (prompt and answer text), labels not numbers. rlhf is RlhfFlow data: answers[0] is the chosen one.
  const s = { prompt: ex.pair.prompt, answerA: ex.pair.answerA, answerB: ex.pair.answerB };
  const rlhf = {
    prompt: s.prompt,
    answers: [
      { text: s.answerA, reward: a },
      { text: s.answerB, reward: b },
    ],
    gap,
    pPrefer: p,
    loss,
    beta: kl.beta,
    kl: kl.kl,
    objective,
  };

  // Ascending: B alone, raw ratio, gap sigmoid (right), A alone.
  const options = [alt.sigB, alt.ratio, alt.p, alt.sigA];

  return {
    values: { ...raw, rlhf, f: fmtTree(raw), s },
    compute: { input: { ...ALT }, options, labels: { rewardA: "reward of answer A", rewardB: "reward of answer B" } },
  };
}
