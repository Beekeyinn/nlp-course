// 5.2.1 BERT and RoBERTa. Plain data, no DOM. Theory and pitfalls; size numbers from js/core/lm.js modelParams.
const T = String.raw;

export const subject = {
  id: "u5-2-1",
  title: "BERT and RoBERTa",
  theory: [
    {
      label: "Encoder-only",
      points: [
        "BERT stands for Bidirectional Encoder Representations from Transformers.",
        "It stacks only encoder blocks, so every token attends to every other token.",
        "The output is one contextual vector per token, which suits understanding tasks such as classification, tagging and retrieval, not generation.",
      ],
      pitfalls: [
        { lead: "BERT is not a generator.", text: "It predicts hidden words from both sides. Use a decoder-only model such as GPT to write text." },
      ],
      figure: "Row of tokens above a stack of encoder blocks with full all-to-all arrows (blue), one output vector per token coming out the top.",
    },
    {
      label: "Input format",
      points: [
        "BERT reads [CLS] sentence A [SEP] sentence B [SEP].",
        "Each token's input is the sum of three vectors: token embedding, segment embedding (A or B) and position embedding.",
        "The final vector at [CLS] summarises the pair and feeds a classifier.",
      ],
      formula: T`x_i=E_{\text{token}}(w_i)+E_{\text{segment}}(s_i)+E_{\text{position}}(i)`,
      inWords: "three lookup tables are added, so each input vector carries what the word is, which sentence it is in and where it sits.",
      figure: "Three stacked rows of small vectors (token, segment, position) adding down into one input row; the [CLS] slot at the left highlighted.",
    },
    {
      label: "Two pretraining tasks",
      points: [
        "Masked language modelling hides about 15% of tokens and predicts them: “The cat sat on the [MASK]” has the answer “mat”.",
        "Next-sentence prediction (NSP) asks whether sentence B follows sentence A.",
        "Together they teach word-level and sentence-pair relations.",
      ],
      figure: "Left: sentence with [MASK] and mat arriving as the prediction. Right: two sentences with a yes/no badge for whether B follows A.",
    },
    {
      label: "Fine-tuning",
      points: [
        "Fine-tuning adds a small head on the pretrained encoder and trains briefly on labelled data.",
        "Classification reads the [CLS] vector; tagging, such as NER, reads each token vector.",
        "Question answering predicts the start and end of the answer span.",
        "A typical setup is a learning rate near 2e-5 for 3 epochs.",
      ],
      figure: "One encoder drawn three times, each with a different head: [CLS] to class label, every token to a tag, two pointers marking an answer span.",
    },
    {
      label: "Size",
      points: [
        "BERT-base has 12 layers, width 768 and 12 attention heads, so each head has width 64.",
        "Counting attention, feed-forward and embeddings gives 108,375,552 numbers; the published size is about 110 million.",
        "BERT-large has 24 layers, width 1024 and 16 heads, about 340 million.",
      ],
      formula: T`d_{head}=\dfrac{d_{model}}{h}=\dfrac{768}{12}=64`,
      inWords: "the model width is split evenly across the heads, so each head works on a 64-number slice.",
      pitfalls: [
        { lead: "Base versus large.", text: "Base is 12 layers, 768 wide, 12 heads, about 110 million. Large is 24, 1024, 16, about 340 million. Do not swap them." },
      ],
      figure: "Two stacks drawn to scale, base 12 layers and large 24 layers, parameter counts printed beside them.",
    },
    {
      label: "Limits",
      points: [
        "Input is at most 512 tokens.",
        "It is not built to generate text, since it fills blanks rather than writing left to right.",
        "[MASK] appears in pretraining but never in later tasks.",
        "Pretraining is costly, and only the masked tokens teach the model in each pass.",
      ],
      pitfalls: [
        { lead: "The 512-token limit is real.", text: "A long document has to be cut into pieces or summarised before BERT reads it. Say this when asked about long-text tasks." },
      ],
      figure: "Four warning chips (512-token cap, no generation, [MASK] mismatch, 15% signal), each lighting an arrow back to the cause in the design.",
    },
    {
      label: "RoBERTa and other variants",
      points: [
        "RoBERTa keeps BERT's architecture but trains it better: more data, longer, larger batches, dynamic masking, no next-sentence task.",
        "Dynamic masking draws a fresh random mask each time.",
        "It scores higher on the same benchmarks.",
        "DistilBERT is a smaller, faster copy; multilingual BERT is covered in Unit 7.",
      ],
      pitfalls: [
        { lead: "RoBERTa is not a new architecture.", text: "It is the same encoder with a better training recipe. Name the changes: more data, longer training, dynamic masking, no NSP." },
      ],
      figure: "BERT box and RoBERTa box with the same shape; a list of changed training settings between them, ticked or struck out.",
    },
  ],
  data: {
    preset: "bert",
    base: { layers: 12, dModel: 768, heads: 12, dff: 3072, vocab: 30522 },
    large: { layers: 24, dModel: 1024, heads: 16 },
    maskedExample: { text: "The cat sat on the [MASK].", answer: "mat" },
    maxTokens: 512,
    computed: {
      total: "modelParams(MODEL_PRESETS.bert).total = 108,375,552",
      headWidth: "768 / 12 = 64",
    },
  },
};
