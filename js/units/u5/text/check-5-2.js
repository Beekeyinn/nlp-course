// Topic 5.2 Check. answer = index into options.
export const check = {
  topic: "5.2",
  questions: [
    {
      q: "BERT-base has width 768 and 12 attention heads. What is the width of each head?",
      options: ["12", "64", "768", "9,216"],
      answer: 1,
      why: "The width is split evenly across heads: 768 / 12 = 64.",
    },
    {
      q: "Which architecture family is T5, and what links its decoder to the encoder?",
      options: [
        "Encoder-only; self-attention.",
        "Decoder-only; a causal mask.",
        "Encoder-decoder; cross-attention.",
        "Decoder-only; masked language modelling.",
      ],
      answer: 2,
      why: "T5 has an encoder and a decoder; the decoder's cross-attention reads the encoder's output.",
    },
    {
      q: "A GPT-style model gives the true next word probability 0.04. What is the loss −ln p?",
      options: ["0.04", "0.9", "3.2189", "25"],
      answer: 2,
      why: "−ln 0.04 = 3.2189. After Generative AI can, analyze has probability 4%.",
    },
    {
      q: "RMSNorm is applied to x = [3, 4]. What does it return?",
      options: ["[−1, 1]", "[0.6, 0.8]", "[0.8485, 1.1314]", "[3, 4]"],
      answer: 2,
      why: "The root-mean-square is √12.5 = 3.5355, so x / 3.5355 = [0.8485, 1.1314]. LayerNorm would give [−1, 1] because it subtracts the mean first.",
    },
    {
      q: "Which statement about RoBERTa is correct?",
      options: [
        "It is a decoder-only model for generation.",
        "It keeps BERT's architecture but trains longer on more data with dynamic masking and no next-sentence task.",
        "It replaces self-attention with recurrence.",
        "It was trained with the next-token objective.",
      ],
      answer: 1,
      why: "RoBERTa is a better training recipe for the same encoder, not a new architecture.",
    },
    {
      q: "A LLaMA-style feed-forward block uses 3 matrices of size $d \\times d_{ff}$. For $d = 4096$ and $d_{ff} = 11008$, how many numbers is that per layer?",
      options: ["90,177,536", "135,266,304", "202,375,168", "67,108,864"],
      answer: 1,
      why: "3 × 4096 × 11008 = 135,266,304. Attention adds $4 \\times 4096^{2}$ = 67,108,864, making 202,375,168 per layer.",
    },
  ],
};
