// Topic 4.4 Check: the Transformer block, model families and computational advantages.
export const check = {
  topic: "4.4",
  questions: [
    {
      q: "What are the sub-layers of one encoder layer, in order?",
      options: [
        "Feed-forward, Add & Norm, self-attention, Add & Norm.",
        "Masked self-attention, cross-attention, feed-forward.",
        "Self-attention, Add & Norm, feed-forward, Add & Norm.",
        "Self-attention, cross-attention, Add & Norm.",
      ],
      answer: 2,
      why: "Each encoder layer is multi-head self-attention then a feed-forward network, each followed by a residual connection and layer normalisation.",
    },
    {
      q: "A token has x = [1,2,3,2] and its sub-layer outputs [1,2,1,0]. After Add & Norm (ε = 0, no scale or shift), what is the result?",
      options: [
        "[2, 4, 4, 2]",
        "[0, 1, 1, 0]",
        "[-2, 0, 0, -2]",
        "[-1, 1, 1, -1]",
      ],
      answer: 3,
      why: "The sum is [2,4,4,2] with mean 3 and variance 1, so subtracting the mean and dividing by 1 gives [-1, 1, 1, -1].",
    },
    {
      q: "Which part of a Transformer layer mixes information between different tokens?",
      options: [
        "Attention. The feed-forward network works on each token separately.",
        "The feed-forward network, because it is the largest part.",
        "Layer normalisation, because it rescales every token.",
        "The residual connection, because it adds vectors.",
      ],
      answer: 0,
      why: "Attention combines values from many tokens; the feed-forward network applies the same two-layer function to each token alone.",
    },
    {
      q: "In the original Transformer decoder, where do the keys and values of cross-attention come from?",
      options: [
        "The decoder's masked self-attention output.",
        "The embedding table.",
        "The output of the top encoder layer (the encoder memory).",
        "The positional encodings.",
      ],
      answer: 2,
      why: "Cross-attention takes queries from the decoder and keys and values from the encoder's final output.",
    },
    {
      q: "Which model family fits free-text generation, and which fits sentence classification?",
      options: [
        "Decoder-only for generation, encoder-only for classification.",
        "Encoder-only for generation, decoder-only for classification.",
        "Both need encoder-decoder.",
        "Decoder-only for both, because only it has attention.",
      ],
      answer: 0,
      why: "Decoder-only models (GPT) are trained to predict the next token; encoder-only models (BERT) give bidirectional token representations for understanding tasks.",
    },
    {
      q: "For d = 512, which is cheaper per layer at n = 100: self-attention (about $n^{2}d$) or recurrence (about $nd^{2}$)?",
      options: [
        "Recurrence: 5,120,000 against 26,214,400.",
        "Self-attention: 5,120,000 against 26,214,400.",
        "Both cost the same.",
        "Self-attention: 26,214,400 against 5,120,000.",
      ],
      answer: 1,
      why: "$n^{2}d = 5{,}120{,}000$ and $nd^{2} = 26{,}214{,}400$, so attention is cheaper because n < d. For n = 4096 the order reverses.",
    },
  ],
};
