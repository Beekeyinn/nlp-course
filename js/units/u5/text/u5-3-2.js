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
      formula: T`P(a\succ b)=\sigma\big(r_a-r_b\big),\qquad \mathcal{L}=-\ln\sigma\big(r_{\text{chosen}}-r_{\text{rejected}}\big)
\Delta=r_A-r_B,\qquad P(A\succ B)=\sigma(\Delta)=\dfrac{1}{1+e^{-\Delta}}`,
      inWords: "a bigger score gap makes the preferred answer more likely to win; the loss is small when the chosen answer already scores much higher.",
      symbols: [
        { sym: "$P(a\\succ b)$", means: "probability that answer a is preferred to answer b" },
        { sym: "$a, b$", means: "the two answers a human compares" },
        { sym: "$A, B$", means: "the same two answers in the worked pair, written with capitals" },
        { sym: "$r_a, r_b$", means: "reward scores of answers a and b" },
        { sym: "$r_A, r_B$", means: "reward scores of answers A and B" },
        { sym: "$\\Delta$", means: "score gap between the two answers, $r_A - r_B$" },
        { sym: "$\\sigma$", means: "sigmoid, $\\sigma(z) = 1/(1+e^{-z})$: turns any number into a probability" },
        { sym: "$e$", means: "Euler's number, the base of natural logarithms" },
        { sym: "$\\mathcal{L}$", means: "preference loss for one pair" },
        { sym: "$r_{\\text{chosen} }, r_{\\text{rejected} }$", means: "scores of the answer the human picked and of the other" },
      ],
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
      symbols: [
        { sym: "$J$", means: "the RLHF objective: what the tuning tries to raise" },
        { sym: "$\\pi$", means: "the policy, the model being tuned" },
        { sym: "$\\pi_{\\text{ref} }$", means: "the reference model, a frozen copy from before tuning" },
        { sym: "$\\mathbb{E}$", means: "average over prompts and answers" },
        { sym: "$r$", means: "reward score of an answer" },
        { sym: "$x, y$", means: "the prompt and the answer the model writes" },
        { sym: "$\\beta$", means: "how heavily drift from the reference counts" },
        { sym: "$\\mathrm{KL}$", means: "measure of how far the policy has drifted from the reference" },
      ],
      pitfalls: [
        { lead: "Keep the KL penalty in the answer.", text: "Without it the model can drift into text that scores high but reads badly. Name the penalty when you describe the third step." },
      ],
      figure: "Tug-of-war: reward pulling the model away from the reference point, KL penalty as a spring pulling it back.",
    },
    {
      label: "Simpler routes",
      points: [
        "Direct preference optimisation (DPO) trains on preference pairs directly, with no explicit reward model and no reinforcement-learning loop.",
        "Constitutional AI replaces some human labels with AI feedback guided by a written list of principles.",
        "Both pursue the same alignment goal as RLHF: DPO with less machinery, Constitutional AI with fewer human labels.",
      ],
      formula: T`\mathcal{L}_{\text{DPO}}=-\ln\sigma\Big(
\beta\ln\dfrac{\pi_\theta(y_w\mid x)}{\pi_{\text{ref}}(y_w\mid x)}
-\beta\ln\dfrac{\pi_\theta(y_l\mid x)}{\pi_{\text{ref}}(y_l\mid x)}
\Big)`,
      inWords: "with $y_w$ the chosen answer and $y_l$ the rejected one, the loss is small when the tuned model favours the chosen answer over the rejected one by a wider margin than the reference model does.",
      figure: "RLHF pipeline with three boxes next to a DPO pipeline with one box, same input pairs, same goal.",
    },
    {
      label: "Limits",
      points: [
        "Alignment is not a guarantee: annotators have biases that the model inherits.",
        "Models can learn to please the rater, called sycophancy.",
        "Alignment can lower performance on some tasks, a cost the InstructGPT authors call an alignment tax.",
        "It does not remove hallucination; retrieval and checking are still needed.",
      ],
      pitfalls: [
        { lead: "Aligned does not mean correct.", text: "Helpful and polite answers can still be wrong. Alignment shapes behaviour; grounding and verification address truth." },
      ],
      figure: "Four warning chips (annotator bias, sycophancy, alignment tax, still hallucinates) around the aligned model.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u5-3-2.js.
  intuition: {
    text: T`Two answers get reward scores. The reward model turns the gap between them into a preference probability: {{f.p}} for a gap of {{gap}}. The RLHF objective then takes the reward and subtracts β times the KL drift: {{klReward}} − {{beta}} × {{kl}} = {{f.objective}}. A larger β makes the same drift cost more.`,
    figure: "Four number boxes with sliders: the reward of answer A, the reward of answer B, β and the KL value. Two bars print the probability that A and that B is preferred, with the gap and the preference loss beside them. A second panel prints the reward of A, the penalty β times KL and the objective. Every number is printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A reward model scores answer A at {{rewardA}} and answer B at {{rewardB}}, and the human picks A. Find the score gap, the probability that A is preferred, $P=\sigma(\text{gap})$, and the preference loss $-\ln P$, to four decimals. Trap: take the log of the probability, not of the gap. Further parts follow.`,
    steps: [
      {
        label: "Score both answers",
        calc: T`reward of answer A: {{rewardA}}
reward of answer B: {{rewardB}}`,
        why: "The reward model gives each answer one number; training aims to give the answer the human picked the higher score.",
      },
      {
        label: "Take the gap",
        formula: T`\Delta=r_A-r_B`,
        inWords: "subtract the score of B from the score of A.",
        calc: T`gap = {{rewardA}} − {{rewardB}} = {{gap}}`,
        why: "Only the difference between the two scores enters the next step, not their size.",
      },
      {
        label: "Turn the gap into a probability",
        formula: T`P(A\succ B)=\sigma(\Delta)=\dfrac{1}{1+e^{-\Delta}}`,
        inWords: "one over one plus e to the minus gap: the larger the gap, the closer the probability is to one.",
        calc: T`P(A preferred) = σ({{gap}}) = 1 / (1 + $e^{-{{gap}}}$)
= 1 / (1 + {{f.expNeg}}) = {{f.p}}`,
        why: "The sigmoid maps any gap to a number between zero and one: a gap of zero gives one half, and a bigger gap pushes the value towards one.",
      },
      {
        label: "Take the loss",
        formula: T`\mathcal{L}=-\ln P(A\succ B)`,
        inWords: "take the natural log of that probability and flip the sign; a probability near one gives a loss near zero.",
        calc: T`loss = −ln(P) = −ln({{f.p}}) = {{f.loss}}`,
        why: "The loss is the minus log of the probability given to the answer the human picked, so it is small when that probability is high.",
      },
      {
        ask: T`Suppose the human had picked B instead, with the same two scores. Find the probability that B is preferred and the loss.`,
        label: "Swap the two answers",
        formula: T`P(B\succ A)=\sigma(r_B-r_A)=\sigma(-\Delta)
\mathcal{L}=-\ln\sigma(-\Delta)`,
        inWords: "swapping the answers flips the sign of the gap, so the probability of the human's pick drops and the loss rises.",
        calc: T`if the human had picked B: gap = {{rewardB}} − {{rewardA}} = −{{gap}}
P(B preferred) = σ(−{{gap}}) = {{f.pB}}
loss = −ln σ(−{{gap}}) = {{f.lossSwap}}`,
        why: "The same two scores now give a larger loss: the reward model is penalised when it ranks the human's pick lower. Take the log of the unrounded probability; rounding {{f.pB}} first would change the last digit of the loss, to {{f.lossSwapHand}}.",
      },
      {
        ask: T`A policy earns reward {{klReward}} with $\beta$ = {{beta}} and KL = {{kl}}. Find the penalty and the objective.`,
        label: "Charge for drift",
        formula: T`\text{penalty}=\beta\,\mathrm{KL}
J=r-\text{penalty}`,
        inWords: "multiply the drift by beta, then subtract that penalty from the reward.",
        calc: T`penalty = β × KL = {{beta}} × {{kl}} = {{f.penalty}}
objective = reward − penalty = {{klReward}} − {{f.penalty}} = {{f.objective}}`,
        why: "The policy is paid for the reward and charged for drifting from the reference model, so a larger β or a larger KL lowers the objective.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "A supervised policy receives the prompt “{{s.prompt}}”, and a frozen copy of it is kept as the reference." },
      { caption: "The policy samples two answers: A is “{{s.answerA}}” and B is “{{s.answerB}}”" },
      { caption: "A human compares the two answers and picks A, so A is marked chosen and B rejected." },
      { caption: "The reward model scores A at {{rewardA}} and B at {{rewardB}}, a gap of {{gap}}." },
      { caption: "The sigmoid of the gap gives P(A over B) = {{f.p}}, and the loss is minus the log of that value, {{f.loss}}." },
      { caption: "The policy update takes reward {{klReward}} and subtracts β × KL = {{beta}} × {{kl}}, which leaves an objective of {{f.objective}}, and the updated policy returns to the start of the loop." },
    ],
  },
  check: [
    {
      q: "How does alignment differ from instruction tuning?",
      options: [
        "Alignment trains on demonstrations of replies; instruction tuning trains on rankings of answers.",
        "Instruction tuning trains on demonstrations of replies; alignment uses answer preferences.",
        "Alignment adds new facts to the model; instruction tuning only changes the answer format.",
        "The two are one step, because both are supervised fine-tuning on request and reply pairs.",
      ],
      answer: 1,
      why: [
        "Not correct: the two are swapped. Instruction tuning is the step that trains on demonstrations; alignment trains on which of two answers is preferred.",
        "Correct: instruction tuning copies demonstrated replies, while alignment uses comparisons between answers to shape which responses the model favours.",
        "Not correct: neither step is mainly a way to add knowledge. Alignment changes which answers are favoured; instruction tuning changes how requests are answered.",
        "Not correct: the steps differ in their data. Instruction tuning uses request and reply pairs, alignment uses comparisons between answers, though RLHF begins with one supervised step.",
      ],
    },
    {
      q: "The reward model scores answer A at {{rewardA}} and answer B at {{rewardB}}, and the human picked A. What is the preference loss for this pair?",
      options: [
        "{{f.p}}, the probability that A is preferred",
        "{{gap}}, the gap between the two scores",
        "{{f.lossSwap}}, the loss if the human had picked B",
        "{{f.loss}}, minus the log of P(A preferred)",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.p}} is P(A preferred) itself. The loss is the minus log of that probability, so it is small when the probability is high.",
        "Not correct: {{gap}} is the gap {{rewardA}} − {{rewardB}}. It goes into the sigmoid; it is not the loss.",
        "Not correct: {{f.lossSwap}} is the loss with the two scores the other way round, as if the human had picked B. Here A was picked, and A scores higher.",
        "Correct: the gap {{gap}} gives P = {{f.p}}, and the loss is −ln {{f.p}} = {{f.loss}}.",
      ],
    },
    {
      q: "Answer A scores {{input.rewardA}} and answer B scores {{input.rewardB}}. What is the probability that a human prefers answer A?",
      compute: true,
      options: [
        "Take the sigmoid of the reward of answer B alone",
        "Divide the reward of A by the sum of both rewards",
        "Take the sigmoid of the gap between the rewards",
        "Take the sigmoid of the reward of answer A alone",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.sigB}} is the sigmoid of {{input.rewardB}}, the reward of B alone. The probability depends on the gap {{alt.gap}}, not on one reward.",
        "Not correct: {{f.alt.ratio}} is {{input.rewardA}} / ({{input.rewardA}} + {{input.rewardB}}), a ratio of raw rewards. The Bradley-Terry form divides exponentials, which reduces to the sigmoid of the gap.",
        "Correct: the gap is {{input.rewardA}} − {{input.rewardB}} = {{alt.gap}}, and the sigmoid of {{alt.gap}} is {{f.alt.p}}.",
        "Not correct: {{f.alt.sigA}} is the sigmoid of {{input.rewardA}}, the reward of A alone. The reward of B must be subtracted first.",
      ],
    },
    {
      q: "A tuned model earns reward {{klAlt.reward}} with β = {{klAlt.beta}}, and its KL from the reference model is {{klAlt.kl}}. What is the RLHF objective?",
      options: [
        "{{f.klAlt.objective}}, the reward minus β times KL",
        "{{f.klAlt.added}}, the reward plus β times KL",
        "{{f.klAlt.betaOnly}}, the reward minus β alone",
        "{{f.klAlt.product}}, the reward minus β, then times KL",
      ],
      answer: 0,
      why: [
        "Correct: the penalty is β × KL = {{klAlt.beta}} × {{klAlt.kl}} = {{klAlt.penalty}}, and {{klAlt.reward}} − {{klAlt.penalty}} = {{f.klAlt.objective}}.",
        "Not correct: {{f.klAlt.added}} adds the penalty. Drifting from the reference model is charged, so the penalty is subtracted.",
        "Not correct: {{f.klAlt.betaOnly}} subtracts β alone. The penalty is β multiplied by the KL value, {{klAlt.penalty}}.",
        "Not correct: {{f.klAlt.product}} multiplies the reward minus β by KL. KL is multiplied by β first, and that product is subtracted from the reward.",
      ],
    },
    {
      q: "Which parts of the three-step RLHF pipeline does direct preference optimisation (DPO) drop?",
      options: [
        "The preference pairs, because DPO learns from demonstrations alone",
        "The reward model and the RL loop, because DPO folds in the reward",
        "The reference model, because DPO needs no anchor to stay close to",
        "The human comparisons, because DPO takes its labels from AI feedback",
      ],
      answer: 1,
      why: [
        "Not correct: DPO still trains on preference pairs, chosen and rejected answers. It does not learn from demonstrations alone.",
        "Correct: DPO writes the reward into the loss on preference pairs, so no separate reward model is trained and no reinforcement-learning loop runs.",
        "Not correct: the DPO loss compares the tuned model with a reference model, as its formula shows, so the anchor stays.",
        "Not correct: AI feedback is the Constitutional AI idea. DPO is a different change, in how the preference pairs are used.",
      ],
    },
  ],
  data: {
    rewards: { a: 2.0, b: 0.5 },
    kl: { reward: 2.0, beta: 0.1, kl: 3 },
    // Inputs for the new site. pair: prompt and two answers for the See-it figure (plain labels, not model output; the human picks A). klAlt: alternative case for the penalty question, not the worked example.
    examples: {
      pair: { prompt: "Why is the sky blue?", answerA: "Shorter blue light scatters more.", answerB: "The sky reflects the sea." },
      klAlt: { reward: 4, beta: 0.2, kl: 5 },
    },
    computed: {
      gap: "2.0 - 0.5 = 1.5",
      pPrefer: "sigmoid(1.5) = 1 / (1 + $e^{-1.5}$) = 0.8176",
      lossBT: "-ln(0.8176) = 0.2014",
      objective: "2.0 - 0.1 * 3 = 1.7",
    },
  },
};
