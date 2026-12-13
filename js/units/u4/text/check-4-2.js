// Topic 4.2 Check: self-attention, scaled dot-product, multi-head, positional encoding, attention maps.
export const check = {
  topic: "4.2",
  questions: [
    {
      q: "In self-attention, what do the query, key and value of a token each do?",
      options: [
        "The query is the token's output, the key is its input and the value is its position.",
        "All three are the same vector, copied for speed.",
        "The key and value ask for information; the query supplies it.",
        "The query asks what the token needs, the key is its label for matching, and the value is the content it passes on.",
      ],
      answer: 3,
      why: "Query-key matches give the weights; the weights blend the values. They come from the same X through three different matrices.",
    },
    {
      q: "Scaled attention: the scores are [2, 1] and $d_k = 2$. What are the attention weights after scaling and softmax?",
      options: [
        "[0.7311, 0.2689]",
        "[0.6225, 0.3775]",
        "[0.6698, 0.3302]",
        "[0.5000, 0.5000]",
      ],
      answer: 2,
      why: "Divide by √2: [1.4142, 0.7071]; softmax gives [0.6698, 0.3302]. [0.7311, 0.2689] skips the scaling and [0.6225, 0.3775] divides by $d_k$ instead of $\\sqrt{d_k}$.",
    },
    {
      q: "The entries of q and k have mean 0 and variance 1, and $d_k = 64$. What is the standard deviation of q·k before scaling?",
      options: [
        "64",
        "8",
        "1",
        "0.125",
      ],
      answer: 1,
      why: "$\\mathrm{Var}(q \\cdot k) = d_k = 64$, so the standard deviation is 8. Dividing by √64 = 8 brings it back to 1.",
    },
    {
      q: "Single token: x = 3, head 1 has $W_Q = 2$, $W_K = 1$, $W_V = 1$ and there is one token. What is head 1's output?",
      options: [
        "18",
        "6",
        "3",
        "0",
      ],
      answer: 2,
      why: "The score is q·k = 6·3 = 18, but softmax over a single score is exactly 1, so the output is the value 3.",
    },
    {
      q: "Positional encoding: for pos = 2 and $d_{\\text{model}} = 4$, what is the divisor in the angle of the second sine-cosine pair (i = 1)?",
      options: [
        "1",
        "2",
        "100",
        "10000",
      ],
      answer: 2,
      why: "$10000^{2i/d}$ with $i = 1$ and $d = 4$ is $10000^{1/2} = 100$. The angle is 2/100 = 0.02 radians, giving sin = 0.0200 and cos = 0.9998.",
    },
    {
      q: "A row of an attention map reads [0.5, 0.3, ?]. What is the missing weight, and why?",
      options: [
        "0.2, because each row of attention weights adds up to 1.",
        "0.5, because the largest weight is repeated.",
        "0.8, because the weights are 1 minus the others added.",
        "It cannot be known without the keys.",
      ],
      answer: 0,
      why: "Softmax runs along each query row, so a row adds up to 1: 1 - 0.5 - 0.3 = 0.2.",
    },
  ],
};
