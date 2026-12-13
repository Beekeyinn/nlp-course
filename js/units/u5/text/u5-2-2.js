// 5.2.2 GPT. Plain data, no DOM. Numbers: next-token distribution, js/core/lm.js modelParams, js/core/attention.js.
const T = String.raw;

export const subject = {
  id: "u5-2-2",
  title: "GPT",
  theory: [
    {
      label: "Decoder-only",
      points: [
        "GPT stands for Generative Pre-trained Transformer: a stack of causal decoder blocks.",
        "Each block has masked self-attention plus a feed-forward layer; classical GPT has no separate encoder and no cross-attention.",
        "A final linear layer and softmax turn the last hidden state into next-token probabilities.",
      ],
      pitfalls: [
        { lead: "GPT reads only the past.", text: "A causal mask blocks later positions. A full mask in next-word training lets the model read the answer, so training looks easy and generation fails." },
      ],
      figure: "Prompt tokens flowing up through N identical blocks, each with a lower-triangular mask icon, to a softmax bar chart over the vocabulary.",
    },
    {
      label: "The chain rule",
      points: [
        "The model factorises the probability of a text into next-word steps.",
        "Each factor conditions on all earlier words, so one network handles any text length.",
        "Training and generation both use this same quantity.",
      ],
      formula: T`P(x_1,\dots,x_T)=\prod_{t=1}^{T}P(x_t\mid x_1,\dots,x_{t-1})`,
      inWords: "the chance of a whole sentence is the product of the chance of each word given the words before it.",
      figure: "Words The peptide is active in a row, each carrying a probability badge, multiplied left to right into a single product.",
    },
    {
      label: "Training: teacher forcing",
      points: [
        "The whole training text is known, so the model predicts every next token in parallel under the causal mask.",
        "After Generative AI can, create has probability 62%.",
        "If the true word is create the loss is −ln 0.62 = 0.4780; if it is analyze (4%), −ln 0.04 = 3.2189.",
      ],
      formula: T`\mathcal{L}=-\ln p(x_t^{\text{true}}\mid x_{<t})`,
      inWords: "the loss is large when the model gave the true next word a small probability.",
      pitfalls: [
        { lead: "The loss is −ln p of the true word.", text: "A probability of 0.62 gives loss 0.4780; 0.04 gives 3.2189. Do not use the raw probability as the loss." },
      ],
      figure: "Bar chart for the five candidate words with the true word outlined; its bar height sets the size of a red loss bar beside it.",
    },
    {
      label: "Inference: the loop",
      points: [
        "At generation time the future does not exist: start with the prompt and compute next-token probabilities.",
        "Pick one token by sampling, append it and repeat.",
        "Each step reruns the forward pass, so generation is sequential.",
        "A KV cache stores earlier keys and values to avoid recomputing them.",
      ],
      pitfalls: [
        { lead: "Training is parallel, generation is not.", text: "Teacher forcing predicts all positions at once; generation must produce one token at a time. That is why long answers cost time." },
      ],
      figure: "Prompt strip grows one token at a time: Plants, Plants use, Plants use sunlight; each new token drops in from the probability bars.",
    },
    {
      label: "Scale and prompting",
      points: [
        "GPT-2 small has about 124 million parameters; the core formula gives 123.5 million.",
        "GPT-3 (2020) has 175 billion.",
        "A large causal model can perform new tasks from a prompt alone, with examples or none; that behaviour is the basis of Unit 6.",
      ],
      figure: "Size ladder: GPT-2 small, GPT-3 as bubbles on a log axis; a prompt box beside GPT-3 labelled no weight update.",
    },
    {
      label: "BERT against GPT",
      points: [
        "BERT: encoder-only, masked words, full attention, understands.",
        "GPT: decoder-only, next word, causal attention, generates.",
        "BERT reads both sides and learns from about 15% of positions; GPT reads the left side and learns from every position.",
        "Pick by task, not by fashion.",
      ],
      figure: "Two-column table with an attention-grid thumbnail in each column: full grid for BERT, lower triangle for GPT.",
    },
    {
      label: "From base model to assistant",
      points: [
        "A base GPT model only continues text.",
        "Chat assistants add steps after pretraining: instruction tuning so it follows requests, then alignment to human preferences.",
        "Retrieval and tools can be added around the model without changing it.",
      ],
      pitfalls: [
        { lead: "Pre-trained is not the same as a chat assistant.", text: "A base model continues text and may ignore the instruction. Instruction tuning and alignment make it an assistant." },
      ],
      figure: "Pipeline: pretrain, instruction-tune, align, deploy, with the base model's output on a request shown at the start and an answer at the end.",
    },
  ],
  data: {
    nextToken: { context: "Generative AI can", probs: [["create", 0.62], ["generate", 0.2], ["produce", 0.11], ["analyze", 0.04], ["other", 0.03]] },
    gpt2: "gpt2",
    computed: {
      lossCreate: "-ln(0.62) = 0.4780",
      lossAnalyze: "-ln(0.04) = 3.2189",
      sumProbs: "0.62 + 0.20 + 0.11 + 0.04 + 0.03 = 1.00",
      gpt2Total: "modelParams(MODEL_PRESETS.gpt2).total = 123,532,032",
    },
  },
};
