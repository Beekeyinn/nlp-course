// Topic 3.4 Check: sequence models and encoder-decoder. answer = index into options.
export const check = {
  topic: "3.4",
  questions: [
    {
      q: "With teacher forcing, the target is I love AI <EOS>. The decoder inputs are <START>, I, love, AI. What does the decoder read at step 3?",
      options: ["AI, the last word.", "love, the second word.", "<EOS>, the end token.", "I, the first word."],
      answer: 1,
      why: "The inputs are the targets shifted by one: step 1 reads <START>, step 2 reads I, step 3 reads love and step 4 reads AI.",
    },
    {
      q: "In an LSTM encoder-decoder, what does the encoder pass to the decoder?",
      options: [
        "All of its per-step outputs, one per input token.",
        "Only the first hidden state.",
        "Its final hidden state and final cell state, the context vector.",
        "Its weights, copied into the decoder.",
      ],
      answer: 2,
      why: "The per-step outputs are usually discarded. The final hidden and cell states are the only bridge between the two networks.",
    },
    {
      q: "What is the bottleneck problem of the basic encoder-decoder model?",
      options: [
        "The decoder cannot generate more than one token.",
        "The whole input must be squeezed into one fixed-length vector, so long inputs lose information, especially their beginning.",
        "The encoder can only read sequences of exactly the same length as the output.",
        "Teacher forcing cannot be used with LSTMs.",
      ],
      answer: 1,
      why: "A fixed-size context vector cannot hold an arbitrarily long input. Attention, in Unit 4, lets the decoder look back at specific input positions.",
    },
    {
      q: "The correct tokens of a four-token sentence get probabilities 0.5, 0.5, 0.25 and 0.25. What is the mean cross-entropy per token?",
      options: ["4.1589, the sum.", "0.3750, the mean probability.", "0.6931, the loss for 0.5 alone.", "1.0397, the sum divided by 4."],
      answer: 3,
      why: "The losses are 0.6931, 0.6931, 1.3863 and 1.3863, which sum to 4.1589. Dividing by 4 gives 1.0397.",
    },
    {
      q: "An LSTM encoder with $n_h = 4$ reads 50 tokens. How many numbers are in the context vector (h, c)?",
      options: ["200, which is 50×4.", "4, the hidden state only.", "8, which is 4 + 4, the same as for 5 tokens.", "400, which is 50×4×2."],
      answer: 2,
      why: "Each step overwrites the state at a fixed size, so the context has $2 n_h = 8$ numbers whatever the input length. That fixed size is the bottleneck.",
    },
    {
      q: "At test time a trained decoder produces a translation. What does it feed in at each step after the first?",
      options: [
        "The true previous token from the reference translation.",
        "Its own previous prediction.",
        "The encoder's first hidden state.",
        "A zero vector.",
      ],
      answer: 1,
      why: "Teacher forcing is used only during training. At test time no reference exists, so the decoder feeds back what it predicted.",
    },
  ],
};
