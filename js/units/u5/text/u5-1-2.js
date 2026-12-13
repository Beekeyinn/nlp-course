// 5.1.2 Masked and autoregressive modelling. Plain data, no DOM. Toy numbers: js/core/lm.js maskDemo, js/core/attention.js visiblePairs.
const T = String.raw;

export const subject = {
  id: "u5-1-2",
  title: "Masked and autoregressive modelling",
  theory: [
    {
      label: "Same Transformer, two games",
      points: [
        "Pretraining objectives differ in what is hidden and what may be read.",
        "Masked language modelling (MLM) hides some words and reads both sides: BERT.",
        "Autoregressive modelling predicts the next word from the left only: GPT.",
        "The blocks are the same; the attention mask is the difference.",
      ],
      pitfalls: [
        { lead: "BERT does not predict the next word.", text: "It predicts hidden words from both sides. Next-word prediction is the autoregressive objective used by GPT." },
        { lead: "GPT does use context.", text: "It reads every earlier word. What it cannot read is the future. Say left-to-right, not no-context." },
        { lead: "Name the mask.", text: "A strong answer ends with full attention versus causal attention. It is the one design difference that explains why one model understands and the other generates." },
      ],
      figure: "Two sentence strips. Top: one word greyed out, arrows entering it from both sides (blue). Bottom: the next slot empty, arrows entering only from the left (orange).",
    },
    {
      label: "Masked language modelling",
      points: [
        "Pick about 15% of the tokens, hide them, and predict the originals from both sides.",
        "“The cat sat on the [MASK]” has the target “mat”.",
        "The other 85% of positions add nothing to the loss in that pass.",
      ],
      formula: T`\mathcal{L}_{\text{MLM}}=-\sum_{t\in\mathcal{M}}\ln p(x_t\mid x_{\setminus\mathcal{M}})`,
      inWords: "add up the surprise at each hidden word, given every visible word; positions that are not hidden add nothing.",
      pitfalls: [
        { lead: "Only masked positions carry the MLM loss.", text: "About 15% of tokens per pass, so MLM learns from fewer positions than autoregressive training, where all positions give a signal." },
        { lead: "The loss has another common form.", text: "Another common formulation writes the MLM loss over a fixed fraction of positions instead of a random mask set. The 15% rate and the 80/10/10 split come from the BERT paper." },
      ],
      figure: "Row of tokens with 15% shaded as masked; loss bars appear only above the shaded tokens.",
    },
    {
      label: "Autoregressive modelling",
      points: [
        "Predict each word from the words before it, using the chain rule.",
        "Every position is a training example.",
        "Generating text is the same step repeated.",
        "After Generative AI can, the word create gets 62%, generate 20%, produce 11%, analyze 4% and other 3%.",
      ],
      formula: T`P(x_1,\dots,x_T)=\prod_{t=1}^{T}P(x_t\mid x_1,\dots,x_{t-1}),\qquad \mathcal{L}_{\text{AR}}=-\sum_t\ln p(x_t\mid x_{<t})`,
      inWords: "the probability of a sentence is the product of each word's probability given the words before it; the loss adds up the surprise at every word.",
      figure: "Prefix Generative AI can with five bars for the next word (62, 20, 11, 4, 3); the chosen word moves onto the end and the bars reset for the next slot.",
    },
    {
      label: "The mask decides who sees whom",
      points: [
        "For 4 words the full grid lets 4 × 4 = 16 position pairs read each other.",
        "The causal mask keeps only 4(4+1)/2 = 10, the lower triangle.",
        "BERT trains on the full grid, GPT on the triangle.",
        "Blocked scores get −∞ before softmax, so their weights are exactly 0.",
      ],
      formula: T`\text{Attention}=\text{softmax}\!\Big(\dfrac{QK^{\top}}{\sqrt{d_k}}+M\Big)V,\qquad M_{ij}=\begin{cases}0&\text{allowed}\\-\infty&\text{blocked}\end{cases}`,
      inWords: "adding minus infinity to a score makes its softmax weight zero, so the token cannot read that position.",
      pitfalls: [
        { lead: "A full mask breaks next-word training.", text: "If every position can see the whole sentence, it can read the very word it must predict. Training looks easy, and at generation time the future does not exist." },
      ],
      figure: "Two 4×4 grids side by side. Left all 16 cells filled blue; right only the lower triangle filled orange, upper triangle crossed out with −∞.",
    },
    {
      label: "Worked toy: hide bank",
      points: [
        "A toy bigram model sees the bank approved the loan. with bank hidden.",
        "Reading both sides, bank gets probability 0.5150, loss 0.6635.",
        "Reading only the left word the, it gets 0.1157, loss 2.1570.",
        "More context makes prediction easier, but a left-to-right generator cannot use the right side.",
      ],
      formula: T`\text{loss}=-\ln p,\qquad -\ln 0.5150=0.6635,\quad -\ln 0.1157=2.1570`,
      inWords: "the loss is the negative log of the probability given to the true word, so a smaller probability gives a larger loss.",
      figure: "Two bar charts over the top candidates for the blank (bank, cat, dog): left with both neighbours, right with the left word only; the true word highlighted in each.",
    },
    {
      label: "BERT's masking recipe",
      points: [
        "Of the 15% of tokens chosen, BERT replaces 80% with [MASK], 10% with a random word and leaves 10% unchanged.",
        "The [MASK] symbol never appears in downstream text, so the mix stops the model from learning to rely on it.",
      ],
      figure: "Pie of the chosen 15%, split 80 / 10 / 10 and labelled [MASK], random word, unchanged.",
    },
    {
      label: "What each is best for",
      points: [
        "MLM builds strong representations for understanding: classification, tagging, retrieval, question answering.",
        "Autoregressive models generate: chat, translation, code, and they support prompting.",
        "A masked model cannot write left to right naturally; a causal model sees less context for each word.",
      ],
      figure: "Two columns of task chips: understanding tasks wired to the MLM strip, generation tasks wired to the autoregressive strip.",
    },
  ],
  exam: [
    {
      title: "Compare MLM and autoregressive pretraining (BERT vs GPT)",
      marks: 10,
      prompt: "Compare masked language modelling and autoregressive pretraining, using BERT and GPT as examples. Say how each is trained, what each can see and what each is best for.",
      parts: [
        {
          ask: "Define each objective.",
          marks: 2,
          answer: "MLM hides about 15% of the tokens and predicts them from the words on both sides (BERT). Autoregressive modelling predicts each word from the words before it (GPT). Both pretrain on unlabelled text.",
        },
        {
          ask: "Write each loss.",
          marks: 2,
          answer: "MLM: L = -sum over masked positions of ln p($x_t$ | visible words). Autoregressive: L = -sum over all positions of ln p($x_t$ | x_<t). One mark each, with the correct conditioning.",
        },
        {
          ask: "Explain why they differ and what each is best for.",
          marks: 3,
          answer: "The difference is the attention mask. BERT uses full attention, so each word reads both sides: strong for classification, tagging and question answering, but it learns from only about 15% of positions and cannot generate text naturally. GPT uses a causal mask: each word reads the past only, every position gives a training signal, and generating one word after another is exactly what it trained for, which is why it supports prompting.",
        },
        {
          ask: "Give a numeric contrast.",
          marks: 2,
          answer: "For 4 words the full mask lets 16 position pairs read each other and the causal mask 10. In the toy bigram model, hiding bank in the bank approved the loan. gives it 0.5150 with both sides (loss 0.6635) and 0.1157 with the left side only (loss 2.1570).",
        },
        {
          ask: "Conclude.",
          marks: 1,
          answer: "Choose masked modelling to understand a whole text and autoregressive modelling to generate one.",
        },
      ],
    },
    {
      title: "Visible pairs and toy losses",
      marks: 5,
      prompt: "A 6-word sentence is processed by a full-attention model and by a causal model. In a toy model the true hidden word has probability 0.5150 with both sides visible and 0.1157 with the left side only.",
      parts: [
        {
          ask: "How many position pairs can read each other under each mask, and what share of the full grid does the causal mask keep?",
          marks: 2,
          answer: "Full: 6 × 6 = 36. Causal: 6(6+1)/2 = 21. Share kept: 21/36 = 0.5833, about 58%.",
        },
        {
          ask: "Compute the loss -ln p for each probability and say which is larger.",
          marks: 2,
          answer: "-ln 0.5150 = 0.6635 and -ln 0.1157 = 2.1570. The left-only loss is larger because the true word got a smaller probability.",
        },
        {
          ask: "Name the cost of the lower loss.",
          marks: 1,
          answer: "Reading the right side lowers the loss, but a model that needs the right side cannot generate left to right, because that side does not exist yet.",
        },
      ],
    },
  ],
  trainer: {
    question: "Compare masked language modelling and autoregressive pretraining, using BERT and GPT as examples. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Masked language modelling (BERT) hides some words and predicts them from the words on both sides. Autoregressive modelling (GPT) predicts each word from the words before it only. Both pretrain on unlabelled text. Marks: 1 for MLM with hidden words and both sides, 1 for autoregressive with next word and left context.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "$L_{\\text{MLM}}$ = -sum over masked t of ln p($x_t$ | x outside the mask); $L_{\\text{AR}}$ = -sum over t of ln p($x_t$ | x_<t). In words: MLM adds up surprise over the hidden words given all visible words; autoregressive adds it up over every word given the words before. Marks: 1 for each loss with the right conditioning.",
      },
      {
        name: "Why they differ",
        marks: 3,
        answer: "The attention mask: full for BERT, causal for GPT. BERT suits understanding tasks but learns from about 15% of positions per pass, cannot generate text naturally and meets [MASK] in pretraining but not later. GPT sees the past only, trains on every position and generates by repeating its training step, which supports prompting and in-context learning. Marks: 1 for bidirectional versus left-to-right, 1 for understanding versus generation, 1 for one further point.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "For 4 words the full mask gives 16 reader-word pairs and the causal mask 10. In the toy bigram model, hiding bank in the bank approved the loan. gives probability 0.5150 with both sides (loss 0.6635) and 0.1157 with the left side only (loss 2.1570). Marks: 1 for the visibility counts, 1 for the contrast of predictions.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Use masked modelling when you must understand a text, autoregressive modelling when you must generate it.",
      },
    ],
    mistakes: [
      "Saying BERT predicts the next word. It predicts masked words.",
      "Saying GPT cannot use context. It uses all earlier words, only not later ones.",
      "Describing the objectives without naming the attention mask.",
      "Claiming BERT is better because it sees more context, ignoring that it cannot generate text.",
      "Forgetting that only the masked words, about 15%, carry the BERT training loss.",
    ],
  },
  data: {
    tokens: ["the", "bank", "approved", "the", "loan", "."],
    maskedIndex: 1,
    smoothing: 0.1,
    nextWord: { context: "Generative AI can", probs: { create: 0.62, generate: 0.2, produce: 0.11, analyze: 0.04, other: 0.03 } },
    nForMask: 4,
    nForExam: 6,
    computed: {
      pMLM: "maskDemo(trainBigram(LM_CORPUS), tokens, 1, 0.1).pMLM = 0.5150",
      pAR: "maskDemo(...).pAR = 0.1157",
      lossMLM: "maskDemo(...).lossMLM = 0.6635",
      lossAR: "maskDemo(...).lossAR = 2.1570",
      fullPairs4: "visiblePairs(4, 'full') = 16",
      causalPairs4: "visiblePairs(4, 'causal') = 10",
      fullPairs6: "visiblePairs(6, 'full') = 36",
      causalPairs6: "visiblePairs(6, 'causal') = 21",
      keptShare6: "causalPairs6 / fullPairs6 = 0.5833",
      lossCreate: "-ln(0.62) = 0.4780",
    },
  },
};
