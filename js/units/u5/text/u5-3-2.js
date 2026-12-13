// 5.3.2 Alignment. Plain data, no DOM. Numbers are one-line arithmetic.
const T = String.raw;

export const subject = {
  id: "u5-3-2",
  title: "Alignment",
  theory: [
    {
      label: "What alignment means",
      points: [
        "An instruction-tuned model can still be unhelpful, untruthful or toxic.",
        "Next-token training rewards plausible text, not good behaviour.",
        "Alignment steers the model towards human preferences; the usual aims are helpful, honest and harmless.",
      ],
      pitfalls: [
        { lead: "Alignment is not instruction tuning.", text: "Instruction tuning teaches the model to follow requests from demonstrations. Alignment uses preferences between answers to shape which responses the model favours." },
      ],
      figure: "Three goal chips (helpful, honest, harmless) around a model box; arrows from human feedback pulling its outputs towards them.",
    },
    {
      label: "RLHF in three steps",
      points: [
        "Reinforcement learning from human feedback (RLHF) has three steps.",
        "Step 1: supervised fine-tuning on good demonstrations.",
        "Step 2: train a reward model on human rankings of pairs of answers.",
        "Step 3: tune the model with reinforcement learning to raise the reward while staying close to the step-1 model.",
      ],
      pitfalls: [
        { lead: "The reward model is not the final model.", text: "It is a separate network that scores answers. In RLHF it guides the policy's training; at use time the policy answers alone." },
      ],
      figure: "Three stage boxes left to right: demonstrations to SFT model; ranked answer pairs to reward model; policy updated using the reward model, with a loop arrow.",
    },
    {
      label: "The reward model",
      points: [
        "Humans see two answers and pick the better one.",
        "The reward model gives each answer a score r so that the chosen one scores higher.",
        "The Bradley-Terry form turns a score gap into a preference probability.",
        "For answer a scoring 2.0 and answer b scoring 0.5 the gap is 1.5, so P(a preferred) = 0.8176.",
      ],
      formula: T`P(a\succ b)=\sigma\big(r_a-r_b\big),\qquad \mathcal{L}=-\ln\sigma\big(r_{\text{chosen}}-r_{\text{rejected}}\big)`,
      inWords: "a bigger score gap makes the preferred answer more likely to win; the loss is small when the chosen answer already scores much higher.",
      figure: "Two answer cards with scores 2.0 and 0.5; a sigmoid curve with the gap 1.5 marked and 0.8176 read off the vertical axis.",
    },
    {
      label: "Stay close to the base",
      points: [
        "Pure reward maximisation can produce odd text that games the reward model, called reward hacking.",
        "RLHF subtracts a KL penalty that measures how far the tuned model has drifted from the reference model.",
        "With reward 2.0, β = 0.1 and KL 3, the objective is 2.0 − 0.1 × 3 = 1.7.",
      ],
      formula: T`J(\pi)=\mathbb{E}\big[r(x,y)\big]-\beta\,\mathrm{KL}\big(\pi\,\Vert\,\pi_{\text{ref}}\big)`,
      inWords: "the model gains for high reward and loses for drifting away from the reference, with beta setting how heavily drift counts.",
      pitfalls: [
        { lead: "Keep the KL penalty in the answer.", text: "Without it the model can drift into text that scores high but reads badly. Name the penalty when you describe the third step." },
      ],
      figure: "Tug-of-war: reward pulling the model away from the reference point, KL penalty as a spring pulling it back.",
    },
    {
      label: "Simpler routes",
      points: [
        "Direct preference optimisation (DPO) trains on preference pairs directly: no reward model, no reinforcement-learning loop.",
        "Constitutional AI replaces some human labels with AI feedback guided by a written list of principles.",
        "Both aim at the same target at lower cost.",
      ],
      figure: "RLHF pipeline with three boxes next to a DPO pipeline with one box, same input pairs, same goal.",
    },
    {
      label: "Limits",
      points: [
        "Alignment is not a guarantee: annotators have biases that the model inherits.",
        "Models can learn to please the rater, called sycophancy.",
        "Alignment can reduce some abilities, an alignment tax.",
        "It does not remove hallucination; retrieval and checking are still needed.",
      ],
      pitfalls: [
        { lead: "Aligned does not mean correct.", text: "Helpful and polite answers can still be wrong. Alignment shapes behaviour; grounding and verification address truth." },
      ],
      figure: "Four warning chips (annotator bias, sycophancy, alignment tax, still hallucinates) around the aligned model.",
    },
  ],
  data: {
    rewards: { a: 2.0, b: 0.5 },
    kl: { reward: 2.0, beta: 0.1, kl: 3 },
    computed: {
      gap: "2.0 - 0.5 = 1.5",
      pPrefer: "sigmoid(1.5) = 1 / (1 + $e^{-1.5}$) = 0.8176",
      lossBT: "-ln(0.8176) = 0.2014",
      objective: "2.0 - 0.1 * 3 = 1.7",
    },
  },
};
