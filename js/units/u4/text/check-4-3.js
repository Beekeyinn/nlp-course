// Topic 4.3 Check: masked, causal and cross-attention.
export const check = {
  topic: "4.3",
  questions: [
    {
      q: "What value is added to a blocked score, and when, so that its attention weight becomes exactly 0?",
      options: [
        "0, after the softmax.",
        "1, before the softmax.",
        "-infinity, after the softmax.",
        "-infinity, before the softmax.",
      ],
      answer: 3,
      why: "$e^{-\\infty} = 0$ gives an exact zero weight and the remaining weights still add up to 1. Adding 0 blocks nothing.",
    },
    {
      q: "The raw scores [2, 1, 0] have $d_k = 2$, and the third key is a padding token. What are the attention weights with a padding mask?",
      options: [
        "[0.5760, 0.2840, 0.1400]",
        "[0.6698, 0.3302, 0]",
        "[0.5760, 0.2840, 0]",
        "[0.5000, 0.5000, 0]",
      ],
      answer: 1,
      why: "Scaled scores [1.4142, 0.7071, -infinity] give [0.6698, 0.3302, 0]. [0.5760, 0.2840, 0] is the unmasked result with the third weight zeroed, so it adds up to only 0.8600.",
    },
    {
      q: "A decoder layer with causal self-attention processes 5 tokens. How many query-key pairs are visible?",
      options: [
        "10",
        "15",
        "20",
        "25",
      ],
      answer: 1,
      why: "Token i sees i tokens, so 1 + 2 + 3 + 4 + 5 = 15 = n(n+1)/2. The other 10 of the 25 pairs are blocked.",
    },
    {
      q: "Under a causal mask, what are the attention weights of the first token?",
      options: [
        "[1, 0, 0]: it can only see itself.",
        "[0.5, 0.5, 0], shared with the second token.",
        "They depend on the scores of all tokens.",
        "[0, 0, 0], because it has no past.",
      ],
      answer: 0,
      why: "Row 1 has only the diagonal key allowed, so softmax over a single allowed score gives exactly 1.",
    },
    {
      q: "In cross-attention, a decoder with 5 tokens reads an encoder output of 7 tokens. What is the shape of the attention weight table?",
      options: [
        "5 by 5",
        "7 by 7",
        "5 by 7",
        "7 by 5",
      ],
      answer: 2,
      why: "One row per decoder query and one column per source key: 5 by 7, so 35 weights, and each row adds up to 1.",
    },
    {
      q: "Where do the queries, keys and values of cross-attention come from, and is a causal mask needed over the source?",
      options: [
        "All from the decoder; yes, a causal mask is needed.",
        "Queries from the encoder, keys and values from the decoder; no mask.",
        "All from the encoder; yes, to keep the source in order.",
        "Queries from the decoder, keys and values from the encoder output; no causal mask.",
      ],
      answer: 3,
      why: "The decoder asks and the encoder memory answers. The whole source is already known, so only a padding mask may apply.",
    },
  ],
};
