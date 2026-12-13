// Topic 4.1 Check: why attention and the attention mechanism. All numbers verified against js/core/attention.js.
export const check = {
  topic: "4.1",
  questions: [
    {
      q: "Why can a recurrent layer not process all the positions of a sentence at the same time?",
      options: [
        "It has too few parameters to handle several positions.",
        "It uses softmax, which can only handle one token at a time.",
        "The state at step t is computed from the state at step t-1, so each step must wait for the one before it.",
        "It needs the whole sentence to be shorter than the hidden size.",
      ],
      answer: 2,
      why: "The recurrence $h_t = f(x_t, h_{t-1})$ makes each state depend on the previous one, so the steps form a chain.",
    },
    {
      q: "A gradient is multiplied by 0.9 at each of 50 steps along a recurrent chain. About how much of it is left?",
      options: [
        "0.0052",
        "0.0500",
        "0.4500",
        "0.9000",
      ],
      answer: 0,
      why: "0.9 raised to the power 50 is about 0.0052, so the signal has almost vanished.",
    },
    {
      q: "A basic sequence-to-sequence model compresses the whole source sentence into one fixed-length vector. What problem does this cause, and what fixed it?",
      options: [
        "The decoder runs too fast; masking fixed it.",
        "Long sentences lose detail in the vector; attention lets the decoder look back at the source tokens.",
        "The encoder cannot be trained; teacher forcing fixed it.",
        "Words are repeated; layer normalisation fixed it.",
      ],
      answer: 1,
      why: "This is the bottleneck problem. Attention lets the decoder read every source token directly instead of one summary.",
    },
    {
      q: "A query has scores [2, 0] against two keys. What are the attention weights?",
      options: [
        "[0.5000, 0.5000]",
        "[0.7311, 0.2689]",
        "[0.8808, 0.1192]",
        "[1.0000, 0.0000]",
      ],
      answer: 2,
      why: "softmax([2,0]) = $[e^{2}, 1] / (e^{2} + 1)$ = [0.8808, 0.1192].",
    },
    {
      q: "The attention weights over two values 10 and 20 are positive and add up to 1. Which output is impossible?",
      options: [
        "11.1920",
        "15.0000",
        "19.5000",
        "25.0000",
      ],
      answer: 3,
      why: "The output is a weighted average, so it must lie between 10 and 20. With weights [0.8808, 0.1192] it is 11.1920.",
    },
    {
      q: "A sentence has 4 tokens. How many query-key scores does full self-attention compute in one head?",
      options: [
        "4",
        "8",
        "10",
        "16",
      ],
      answer: 3,
      why: "Every one of the 4 tokens is scored against every one of the 4 tokens: 4 x 4 = 16, which is why the cost grows with n squared.",
    },
  ],
};
