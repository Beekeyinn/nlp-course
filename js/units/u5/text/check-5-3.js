// Topic 5.3 Check. answer = index into options.
export const check = {
  topic: "5.3",
  questions: [
    {
      q: "In instruction tuning, the loss is commonly computed on which tokens?",
      options: [
        "Only the instruction tokens.",
        "Only the response tokens.",
        "Only the [MASK] tokens.",
        "No tokens, since it is not a training loss.",
      ],
      answer: 1,
      why: "Computing the loss on the response teaches the model what to answer, not to repeat the instruction.",
    },
    {
      q: "A reward model scores answer a at 2.0 and answer b at 0.5. Using the Bradley-Terry form σ of the score gap, what is P(a preferred)?",
      options: ["0.50", "0.75", "0.8176", "0.99"],
      answer: 2,
      why: "The gap is 1.5 and σ(1.5) = 1 / (1 + e to the power −1.5) = 0.8176.",
    },
    {
      q: "In RLHF, a response has reward 2.0, the KL penalty weight is β = 0.1 and the KL value is 3. What is the penalised objective?",
      options: ["1.7", "1.9", "2.3", "0.6"],
      answer: 0,
      why: "reward − β × KL = 2.0 − 0.1 × 3 = 1.7.",
    },
    {
      q: "A mixture-of-experts layer has 8 experts and the router uses the top 2 for each token. What share of the expert weights runs per token?",
      options: ["12.5%", "25%", "50%", "100%"],
      answer: 1,
      why: "2 of 8 experts run, 2/8 = 25%. All eight still sit in memory.",
    },
    {
      q: "What does direct preference optimisation (DPO) remove from the RLHF pipeline?",
      options: [
        "The preference data.",
        "The separate reward model and the reinforcement-learning loop.",
        "The pretrained model.",
        "The need for a reference model in every variant.",
      ],
      answer: 1,
      why: "DPO trains directly on the preference pairs, so no reward model and no RL loop are needed.",
    },
    {
      q: "A 1-billion-parameter model is trained compute-optimally with 20 tokens per parameter. Using C ≈ 6ND, about how many floating-point operations is that?",
      options: ["$1.2 \\times 10^{10}$", "$1.2 \\times 10^{18}$", "$1.2 \\times 10^{20}$", "$1.2 \\times 10^{22}$"],
      answer: 2,
      why: "$D = 20 \\times 10^{9} = 2 \\times 10^{10}$ tokens. $C = 6 \\times 10^{9} \\times 2 \\times 10^{10} = 1.2 \\times 10^{20}$.",
    },
  ],
};
