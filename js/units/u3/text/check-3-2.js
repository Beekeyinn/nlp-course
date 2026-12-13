// Topic 3.2 Check: recurrent networks and BPTT. answer = index into options.
export const check = {
  topic: "3.2",
  questions: [
    {
      q: "A scalar RNN has $w_{hh} = 1$, $w_{xh} = 1$, $b = 0$. After step 1 the state is $h_1 = 0.7616$ and the next input is $x_2 = 0$. What is $h_2$?",
      options: ["0.7616, because with no input nothing changes.", "0.6420, the tanh of 0.7616.", "0.6819, the sigmoid of 0.7616.", "0.0000, because the input is zero."],
      answer: 1,
      why: "$h_2 = \\tanh(1 \\times 0.7616 + 1 \\times 0 + 0) = 0.6420$. The memory term still feeds in even when the input is 0, and the activation is tanh, not sigmoid.",
    },
    {
      q: "How many parameters does nn.RNN with input size 3 and hidden size 4 have, with one bias vector as in the recurrence?",
      options: ["28, the two weight matrices only.", "32, which is 4×4 + 4×3 + 4.", "48, which is 4 times 12.", "16, the recurrent matrix only."],
      answer: 1,
      why: "$W_{hh}$ is 4×4 = 16, $W_{xh}$ is 4×3 = 12 and b has 4 entries: 32. The count is the same for any sequence length.",
    },
    {
      q: "Why does an RNN use the same weights at every time step?",
      options: [
        "So that the network can ignore the order of the words.",
        "So that the hidden state never changes between steps.",
        "To keep the model small, to recognise a pattern wherever it occurs and to read sequences of any length.",
        "Because backpropagation cannot handle different weights in each step.",
      ],
      answer: 2,
      why: "Sharing weights gives efficiency, generalisation across positions and variable length. Order still matters because the hidden state changes with each input.",
    },
    {
      q: "In backpropagation through time, what is the gradient of a weight $W_{hh}$ that is shared across steps?",
      options: ["The gradient at the last step only.", "The average of the gradients at the first and last steps.", "The sum of the effect of $W_{hh}$ at every time step.", "Zero, because shared weights cancel."],
      answer: 2,
      why: "$W_{hh}$ reaches the loss through every hidden state, so the chain rule gives one term per step and the terms are added: effect at time 3, plus time 2, plus time 1.",
    },
    {
      q: "A 12-step sequence is trained with truncated BPTT in segments of 4. What happens?",
      options: [
        "3 segments; the gradient is cut at segment boundaries but the hidden state carries forward.",
        "3 segments; the hidden state is reset to zero at each boundary.",
        "4 segments of 3 steps; the weights are different in each.",
        "1 segment; truncation only shortens the printed output.",
      ],
      answer: 0,
      why: "Truncation limits how far the gradient flows back, which saves memory and gives more frequent updates. The forward state still passes between segments.",
    },
    {
      q: "Which of these values could never be a hidden-state entry of a plain tanh RNN?",
      options: ["−0.57", "0.64", "1.30", "0.00"],
      answer: 2,
      why: "Tanh keeps every entry strictly between −1 and 1, so 1.30 signals an arithmetic slip.",
    },
  ],
};
