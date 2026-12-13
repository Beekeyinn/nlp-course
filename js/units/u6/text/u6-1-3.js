// 6.1.3 Chain-of-thought prompting (focus topic). Plain data, no DOM. Numbers: hand arithmetic from the lab example; majority vote.
const T = String.raw;

export const subject = {
  id: "u6-1-3",
  title: "Chain-of-thought prompting",
  theory: [
    {
      label: "What it is",
      points: [
        "Chain-of-thought (CoT) prompting asks the model to write intermediate reasoning steps before its final answer.",
        "It is aimed at multi-step problems, where several linked operations must be done in order.",
        "Wei et al. (2022) showed it can raise accuracy on arithmetic, logic and planning tasks.",
      ],
      figure: "Two answer paths from one question: a direct arrow to a single number, and a staircase of labelled steps ending in the same number, the staircase carrying a check tick.",
    },
    {
      label: "Worked example",
      points: [
        "Problem: a lab runs 7 batches of 18 samples and 12 fail quality control; how many remain usable?",
        "Prompt: “Solve with brief calculation steps, then give the final number.”",
        "Scaffold: “1) total = 18 × 7 = 126; 2) usable = 126 − 12 = 114. Final answer: 114 samples.”",
      ],
      formula: T`18\times7=126,\qquad 126-12=114`,
      inWords: "do the multiplication first, then the subtraction; each line is one easy step that the next line builds on.",
      figure: "Question card on the left; two step cards appear in order with their results 126 and 114, the second step reading the first step's number.",
      pitfalls: [
        {
          lead: "Keep the final answer separate",
          text: "Ask for steps and then a clearly marked final answer, so the result can be read and checked without scanning the whole reasoning.",
        },
      ],
    },
    {
      label: "Few-shot or zero-shot CoT",
      points: [
        "Few-shot CoT puts worked examples with their reasoning in the prompt so the model copies the style.",
        "Zero-shot CoT adds one cue such as “Let us think step by step” (Kojima et al. 2022).",
        "Few-shot costs more tokens and gives more control; zero-shot is quick to try.",
      ],
      figure: "Two prompt cards: one with a worked question, its steps and answer followed by the new question; one with the new question and the cue sentence only.",
      pitfalls: [
        {
          lead: "Few-shot CoT needs worked examples",
          text: "Zero-shot CoT only adds a cue like think step by step. Do not describe the cue as examples.",
        },
      ],
    },
    {
      label: "Why it can help",
      points: [
        "Writing steps makes the decomposition explicit.",
        "Each step is a small prediction conditioned on the earlier text.",
        "The written intermediate result is available to the next step like scratch paper.",
        "This helps tasks needing several linked operations, such as arithmetic, logic, planning and multi-constraint decisions.",
      ],
      figure: "A long jump from question to answer broken into three short hops, each hop landing on a written result that the next hop reads.",
    },
    {
      label: "When not to use it",
      points: [
        "For simple extraction or classification, extra reasoning adds latency, token cost and unnecessary text. Use direct prompting there.",
        "Start simple, add examples, and add reasoning only when the task benefits.",
        "Ask for concise steps or a verification checklist when you do use it.",
      ],
      figure: "Two task chips, extract a date and plan a schedule; the first routes to a short direct answer, the second to a stepped answer.",
      pitfalls: [
        {
          lead: "Do not use CoT everywhere",
          text: "Simple lookups and classification gain nothing and pay in time and tokens. Say which tasks benefit: multi-step arithmetic, logic and planning.",
        },
        {
          lead: "Agent designs rely on more than CoT",
          text: "In agent design, explicit task state, structured actions and clear stopping rules are often preferred to treating chain-of-thought as a required production design.",
        },
      ],
    },
    {
      label: "Failure modes",
      points: [
        "Steps can sound sensible but be wrong, and a small arithmetic slip carries into the final answer.",
        "The written reasoning may not match how the model really arrived at the answer, so it is not proof.",
        "Longer outputs cost more and can wander off the task.",
      ],
      figure: "A chain of step cards where the second is marked red with a wrong sum; the red value flows down into the final answer card.",
      pitfalls: [
        {
          lead: "CoT does not guarantee correctness",
          text: "Good-looking steps can contain a wrong operation. Check the arithmetic, use a calculator tool for numbers, and verify against the source.",
        },
        {
          lead: "The reasoning is not proof of how the model decided",
          text: "It is text the model generated. Treat it as an aid to inspect, not a faithful record of internal computation.",
        },
      ],
    },
    {
      label: "Checks and self-consistency",
      points: [
        "Add a verification step: list the numbers, solve, then check each against the source.",
        "Self-consistency samples several reasoning chains and takes the majority answer.",
        "If five samples give 114, 114, 126, 114 and 112, the answer 114 wins with 3 of 5 votes, 60%.",
      ],
      formula: T`\hat a=\arg\max_a\ \#\{\text{chains ending in }a\}`,
      inWords: "run the reasoning several times and trust the answer that most chains agree on.",
      figure: "Five chain strands ending in five answer chips (114, 114, 126, 114, 112); a ballot box counts three 114s and highlights the winner.",
    },
  ],
  exam: [
    {
      title: "Three prompting passes for an abstract summary",
      marks: 10,
      prompt: "Summarise a scientific abstract in exactly 3 bullets, preserving every numeric result. Write the prompt for each of three passes: zero-shot, few-shot, and a reasoning scaffold with a numeric-fidelity check.",
      parts: [
        {
          ask: "Pass 1: zero-shot prompt.",
          marks: 2,
          answer: "Summarise the abstract below for a non-expert research group in exactly 3 bullets. Keep every numerical result. Abstract: <text>. This gives the baseline; a zero-shot answer sometimes drops a number. Marks: 1 for the instruction, 1 for the constraints (3 bullets, all numbers).",
        },
        {
          ask: "Pass 2: few-shot prompt.",
          marks: 3,
          answer: "Add one or two worked examples of an abstract and its 3-bullet summary in the format Problem | Method | Result, then the new abstract. The examples fix the bullet style and show what keeping the numbers looks like. Marks: 1 for adding examples, 1 for format control, 1 for naming the benefit.",
        },
        {
          ask: "Pass 3: reasoning scaffold with a check.",
          marks: 3,
          answer: "First list every number in the abstract. Then write the 3 bullets. Then check that each listed number appears in a bullet, and fix any that is missing before giving the final bullets. Marks: 1 for listing the numbers, 1 for the check, 1 for the correction step.",
        },
        {
          ask: "Compare the three and say which gives the best trade-off.",
          marks: 2,
          answer: "Compare the outputs for bullet count and numbers kept. Zero-shot is shortest but least reliable; few-shot controls style; the scaffold gives the best numeric fidelity at the cost of a longer prompt and output. Use the lightest pass that meets the requirement. No weights change in any pass.",
        },
      ],
    },
    {
      title: "Chain-of-thought on a lab problem",
      marks: 5,
      prompt: "A lab processes 18 samples per batch and runs 7 batches. 12 samples fail quality control. How many usable samples remain? Write a chain-of-thought prompt and show the reasoning it should produce.",
      parts: [
        {
          ask: "Write the prompt.",
          marks: 2,
          answer: "A lab processes 18 samples per batch and runs 7 batches. 12 samples fail quality control. How many usable samples remain? Solve with brief calculation steps, then give the final number. Marks: 1 for the full question, 1 for the instruction to show steps and then the final number.",
        },
        {
          ask: "Show the steps and the final answer.",
          marks: 3,
          answer: "1) Total = 18 × 7 = 126. 2) Usable = 126 − 12 = 114. Final answer: 114 samples. Marks: 1 for each correct step and 1 for a clearly marked final answer.",
        },
      ],
    },
    {
      title: "Chain-of-thought with a discount, and a vote",
      marks: 5,
      prompt: "A tutor charges 15 per hour for 3 hours a week over 6 weeks and gives a 20% discount on the total. Then five sampled reasoning chains for a different problem end with 114, 114, 126, 114 and 112.",
      parts: [
        {
          ask: "Work out the price with steps.",
          marks: 3,
          answer: "1) Hours = 3 × 6 = 18 and gross = 15 × 18 = 270. 2) Discount = 0.20 × 270 = 54. 3) Pay = 270 − 54 = 216.",
        },
        {
          ask: "What does self-consistency return for the five chains and with what share of the votes?",
          marks: 2,
          answer: "The majority answer 114, with 3 of 5 chains agreeing: 3/5 = 0.60, or 60%. The odd answers 126 and 112 are treated as errors in single chains.",
        },
      ],
    },
  ],
  trainer: {
    question: "Explain chain-of-thought prompting, give an example prompt with the reasoning it should produce, and say when you would not use it. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Chain-of-thought prompting asks the language model to write intermediate reasoning steps before the final answer. It suits multi-step problems such as arithmetic, logic and planning. Marks: 1 for steps before the answer, 1 for the kind of task it fits.",
      },
      {
        name: "Example",
        marks: 3,
        answer: "Prompt: A lab processes 18 samples per batch and runs 7 batches. 12 fail quality control. How many usable samples remain? Solve with brief calculation steps, then give the final number. Reasoning: 1) 18 × 7 = 126. 2) 126 − 12 = 114. Final answer: 114 samples. Marks: 1 for the prompt with the step instruction, 1 for correct steps, 1 for the marked final answer.",
      },
      {
        name: "Why it helps",
        marks: 2,
        answer: "It makes decomposition explicit: each step is a small prediction that can use the written result of the previous step, which helps tasks that need several linked operations. Few-shot CoT shows worked examples; zero-shot CoT adds a cue like think step by step. Marks: 1 for decomposition, 1 for the two variants.",
      },
      {
        name: "When not to use it and failure modes",
        marks: 3,
        answer: "Not for simple extraction or classification, where steps only add latency, tokens and unnecessary text. Failure modes: plausible but wrong steps, arithmetic slips, and reasoning that does not reflect the true computation. Mitigate with a verification checklist, a calculator tool and self-consistency voting. Marks: 1 for when not to use it, 1 for failure modes, 1 for mitigations.",
      },
    ],
    mistakes: [
      "Presenting CoT as always better; it is wasteful for simple tasks.",
      "Writing a prompt that does not ask for steps.",
      "Giving a reasoning chain with an arithmetic error and not checking it.",
      "Confusing zero-shot CoT (a cue) with few-shot CoT (worked examples).",
      "Claiming the written reasoning proves how the model decided.",
    ],
  },
  data: {
    labProblem: { perBatch: 18, batches: 7, failed: 12 },
    tutor: { rate: 15, hoursPerWeek: 3, weeks: 6, discount: 0.2 },
    samples: [114, 114, 126, 114, 112],
    computed: {
      total: "18 * 7 = 126",
      usable: "126 - 12 = 114",
      tutorGross: "15 * 3 * 6 = 270",
      tutorDiscount: "0.20 * 270 = 54",
      tutorPay: "270 - 54 = 216",
      votes: "count(114 in [114, 114, 126, 114, 112]) = 3",
      voteShare: "3 / 5 = 0.60",
    },
  },
};
