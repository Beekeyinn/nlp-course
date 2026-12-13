// Topic 3.3 Check: vanishing gradients, LSTM and GRU. answer = index into options.
export const check = {
  topic: "3.3",
  questions: [
    {
      q: "Each backward step of an RNN multiplies the gradient by a factor of 0.6. What is left after 10 steps?",
      options: ["0.0600, which is 0.6 divided by 10.", "0.0778, the value after 5 steps.", "0.0060, which is 0.6 to the power 10.", "0.3487, the value for a factor of 0.9."],
      answer: 2,
      why: "$0.6^{10} = 0.0060$: the factor is multiplied once per step, so it is raised to the power of the gap. 0.0778 is $0.6^{5}$ and 0.3487 is $0.9^{10}$.",
    },
    {
      q: "An LSTM step has f = 0.9, i = 0.2, $\\tilde C = 0.5$, o = 0.5 and $C_{t-1} = 2$. What is $h_t$?",
      options: ["0.9500, which is $o \\times C_t$.", "0.9562, which is $\\tanh(C_t)$.", "0.4781, which is $o \\times \\tanh(C_t)$.", "1.9000, the new cell state."],
      answer: 2,
      why: "$C_t = 0.9 \\times 2 + 0.2 \\times 0.5 = 1.9$. Then $h_t = 0.5 \\times \\tanh(1.9) = 0.5 × 0.9562 = 0.4781$. Skipping the tanh gives 0.9500; skipping the output gate gives 0.9562.",
    },
    {
      q: "What breaks if the forget gate is stuck at 0 on every step?",
      options: [
        "The cell state grows without bound because nothing is removed.",
        "Nothing from earlier steps survives on the belt: $\\partial C_t / \\partial C_{t-1} = 0$, so the cell cannot link distant steps.",
        "The input gate stops working, so no new information is written.",
        "Nothing, because the weights store the memory instead of the gates.",
      ],
      answer: 1,
      why: "With f = 0 the old cell state is multiplied by zero, so both the memory and its gradient along the belt are erased. A gate stuck at 1 is the opposite failure.",
    },
    {
      q: "How many parameters does an LSTM layer with $n_x = 3$ and $n_h = 2$ have, with one bias per gate?",
      options: ["12, which is one weight block.", "36, which is three blocks and would be a GRU.", "40, the weights without biases.", "48, which is 4 × (2×5 + 2)."],
      answer: 3,
      why: "Each of the four blocks has $n_h(n_h + n_x) + n_h = 2 \\times 5 + 2 = 12$ numbers, so 4 × 12 = 48. Three blocks, 36, would be a GRU.",
    },
    {
      q: "A GRU has $z = 0.25$, $h_{t-1} = 0.8$ and candidate $\\tilde h = 0.4$. Using $h_t = (1 - z) h_{t-1} + z \\tilde h$, what is $h_t$?",
      options: ["0.5000, which swaps the roles of z and 1 − z.", "0.6000, which keeps only the old state.", "0.7000, which is 0.75×0.8 + 0.25×0.4.", "0.4000, which is the candidate alone."],
      answer: 2,
      why: "0.75×0.8 + 0.25×0.4 = 0.60 + 0.10 = 0.70. 0.5000 is what the other textbook form, where z weights the old state, would give.",
    },
    {
      q: "Which statement about LSTM activation functions is correct?",
      options: [
        "All three gates and the candidate use tanh.",
        "The gates use sigmoid, the candidate uses tanh and $C_t$ is squashed by tanh before it becomes $h_t$.",
        "The gates use tanh and the candidate uses sigmoid.",
        "The cell state $C_t$ is squashed by sigmoid to keep it below 1.",
      ],
      answer: 1,
      why: "A gate must lie between 0 and 1, so it uses sigmoid. The candidate may be negative, so it uses tanh, and $\\tanh(C_t)$ keeps $h_t$ within −1 and 1.",
    },
  ],
};
