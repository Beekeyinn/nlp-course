// 4.4.2 Encoder-only, decoder-only and encoder-decoder. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-4-2",
  title: "Encoder-only, decoder-only and encoder-decoder",
  theory: [
    {
      label: "Same blocks, different pieces",
      points: [
        "Model families choose which parts of the original encoder-decoder Transformer to keep.",
        "Encoder-only keeps the encoder (BERT).",
        "Decoder-only keeps the decoder without cross-attention (GPT, Llama).",
        "Encoder-decoder keeps both (T5, translation).",
      ],
      pitfalls: [
        {
          lead: "A family is not one architecture.",
          text: "Modern models add mixture of experts, grouped-query attention, rotary positions and other changes. Do not claim every model in a family is identical.",
        },
      ],
      figure: "The original two-tower diagram with the encoder part highlighted in one panel, the decoder part (cross-attention dimmed) in a second, and both in a third; model names under each.",
    },
    {
      label: "Encoder-only",
      points: [
        "Every token attends to every other token, left and right, with no causal mask.",
        "The output is one contextual vector per token, used for classification, tagging and retrieval.",
        "BERT is trained by masked language modelling: hide some input words and predict them.",
      ],
      pitfalls: [
        {
          lead: "BERT is not a text generator.",
          text: "Its attention is bidirectional and its training hides words rather than predicting the next one. It is used for understanding tasks, not for writing text left to right.",
        },
        {
          lead: "Do not mix the two meanings of mask.",
          text: "BERT's masked language modelling hides input words; the causal mask hides future positions in the score table.",
        },
      ],
      figure: "A full 4 by 4 visibility grid (all cells open) with a sentence above it; a [MASK] chip in the sentence, and a classification head reading the first token.",
    },
    {
      label: "Decoder-only",
      points: [
        "Causal self-attention only: each token sees itself and earlier tokens.",
        "The model is trained to predict the next token, so it generates text one token at a time.",
        "GPT and Llama work this way, and most chat assistants are decoder-style.",
        "The prompt sits in the same sequence as the answer.",
      ],
      pitfalls: [
        {
          lead: "Decoder-only has no cross-attention.",
          text: "There is no encoder to read, so the prompt is simply part of the sequence the causal self-attention reads.",
        },
      ],
      figure: "A lower-triangular visibility grid; a prompt followed by a generated continuation, each new token appended and re-fed.",
    },
    {
      label: "Encoder-decoder",
      points: [
        "An encoder reads the whole source.",
        "A decoder writes the target with causal self-attention and cross-attention to the encoder.",
        "This suits tasks that turn one text into another: translation and summarisation.",
        "T5 casts every task as text in, text out.",
      ],
      pitfalls: [
        {
          lead: "Causal is about direction, not about the decoder label.",
          text: "A decoder in an encoder-decoder model uses both a causal mask and cross-attention. A decoder-only model uses the causal mask only.",
        },
      ],
      figure: "Two towers: source sentence enters the encoder (open grid), the decoder (triangular grid) reads it through a rectangular cross-attention grid; output text emerges.",
    },
    {
      label: "Who can see whom",
      points: [
        "Counting the query-key pairs that may interact shows the difference.",
        "With 4 tokens, bidirectional attention allows 16 pairs and causal attention 10.",
        "An encoder-decoder with 4 source and 4 target tokens uses 16 (encoder) + 10 (decoder) + 16 (cross).",
      ],
      formula: T`\text{bidirectional: }n^{2},\qquad \text{causal: }\dfrac{n(n+1)}{2},\qquad \text{cross: }n_q\,n_k`,
      inWords: "a full grid has n by n cells; a causal grid keeps the triangle on and below the diagonal; a cross grid is the decoder length times the source length.",
      figure: "Three grids side by side with their visible-pair counts: 16, 10, and a 4 by 4 rectangle 16.",
    },
    {
      label: "Choosing a family",
      points: [
        "Classify a sentence or tag its words: encoder-only.",
        "Continue or write free text, answer in chat, follow instructions: decoder-only.",
        "Turn a source text into a target text: encoder-decoder.",
        "In practice decoder-only models now handle most tasks by prompting.",
      ],
      figure: "A three-row task table: classification, tagging, retrieval to encoder-only; open-ended generation to decoder-only; translation, summarisation to encoder-decoder.",
    },
  ],
  exam: [
    {
      prompt: "Three families. (10 marks)",
      parts: [
        {
          ask: "Name the three transformer configurations and one model of each.",
          marks: 3,
          answer: "Encoder-only (BERT), decoder-only (GPT or Llama), encoder-decoder (T5, or the original translation model).",
        },
        {
          ask: "For each family, state the attention used and a typical task.",
          marks: 4,
          answer:
            "Encoder-only: bidirectional self-attention; classification, tagging, retrieval. Decoder-only: causal self-attention; next-token prediction and text generation. Encoder-decoder: bidirectional encoder, causal decoder plus cross-attention; translation and summarisation.",
        },
        {
          ask: "Why can a decoder-only model generate text while an encoder-only model normally does not?",
          marks: 3,
          answer:
            "A decoder-only model is trained to predict the next token from the previous ones, with a causal mask, so it can extend a text step by step. An encoder-only model attends in both directions and is trained to recover masked words, not to continue a sequence.",
        },
      ],
    },
    {
      prompt: "Counting attention pairs. (10 marks)",
      parts: [
        {
          ask: "A sentence has 4 tokens. How many query-key pairs can interact in an encoder self-attention layer?",
          marks: 2,
          answer: "All of them: 4 · 4 = 16.",
        },
        {
          ask: "How many can interact in a causal self-attention layer, and how many are blocked?",
          marks: 3,
          answer: "n(n+1)/2 = 10 visible, so 16 − 10 = 6 blocked.",
        },
        {
          ask: "An encoder-decoder reads 4 source tokens and writes 4 target tokens. Count the pairs in the encoder self-attention, the decoder causal self-attention and the cross-attention.",
          marks: 5,
          answer: "Encoder 16, decoder 10, cross-attention 4 · 4 = 16. Total 42 pairs in one layer of each.",
        },
      ],
    },
  ],
  data: {
    examples: {
      pairs: { n: 4, nSrc: 4, nTgt: 4 },
    },
    computed: {
      fullPairs: "visiblePairs(pairs.n, 'full')",
      causalPairs: "visiblePairs(pairs.n, 'causal')",
      blockedPairs: "pairs.n * pairs.n - visiblePairs(pairs.n, 'causal')",
      crossPairs: "pairs.nSrc * pairs.nTgt",
      allPairs: "visiblePairs(pairs.nSrc, 'full') + visiblePairs(pairs.nTgt, 'causal') + pairs.nSrc * pairs.nTgt",
      fullGrid: "visibilityGrid(pairs.n, 'full')",
      causalGrid: "visibilityGrid(pairs.n, 'causal')",
    },
  },
};
