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
        { lead: "Name the mask.", text: "A strong answer ends with full attention versus causal attention. It is the main architectural difference between the two models; the training objectives differ as well." },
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
        { lead: "The loss has another common form.", text: "Implementations usually average this sum over the masked positions instead of adding it up. The 15% rate and the 80/10/10 split come from the BERT paper (Devlin et al. 2019)." },
      ],
      figure: "Row of tokens with 15% shaded as masked; loss bars appear only above the shaded tokens.",
    },
    {
      label: "Autoregressive modelling",
      points: [
        "Predict each word from the words before it, using the chain rule.",
        "Every position is a training example.",
        "Generating text is the same step repeated.",
        "In an illustrative example, after Generative AI can, the word create gets 62%, generate 20%, produce 11%, analyze 4% and other 3%.",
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
        "Blocked scores get -∞ before softmax, so their weights are exactly 0.",
      ],
      formula: T`\text{Attention}=\text{softmax}\!\Big(\dfrac{QK^{\top}}{\sqrt{d_k}}+M\Big)V,\qquad M_{ij}=\begin{cases}0&\text{allowed}\\-\infty&\text{blocked}\end{cases}
\text{full}=n^{2},\qquad \text{causal}=\dfrac{n(n+1)}{2}`,
      inWords: "adding minus infinity to a score makes its softmax weight zero, so the token cannot read that position. A full grid has n by n pairs; a causal grid keeps the triangle.",
      symbols: [
        { sym: "$Q, K, V$", means: "queries, keys and values: one row per word" },
        { sym: "$d_k$", means: "width of each key vector" },
        { sym: "$M$", means: "mask added to the scores: 0 where reading is allowed, minus infinity where blocked" },
        { sym: "$n$", means: "number of words in the sentence" },
      ],
      pitfalls: [
        { lead: "A full mask breaks next-word training.", text: "If every position can see the whole sentence, it can read the very word it must predict. Training looks easy, and at generation time the future does not exist." },
      ],
      figure: "Two 4×4 grids side by side. Left all 16 cells filled blue; right only the lower triangle filled orange, upper triangle crossed out with -∞.",
    },
    {
      label: "Worked toy: hide bank",
      points: [
        "A toy bigram model sees the bank approved the loan. with bank hidden.",
        "Reading both sides, bank gets probability 0.5150, loss 0.6636.",
        "Reading only the left word the, it gets 0.1157, loss 2.1568.",
        "More context makes prediction easier, but a left-to-right generator cannot use the right side.",
      ],
      formula: T`\text{loss}=-\ln p,\qquad -\ln 0.5150=0.6636,\quad -\ln 0.1157=2.1568`,
      inWords: "the loss is the negative log of the probability given to the true word, so a smaller probability gives a larger loss.",
      symbols: [
        { sym: "$p$", means: "probability the model gives to the true hidden word" },
      ],
      figure: "Two bar charts over the top candidates for the blank (bank, cat, dog): left with both neighbours, right with the left word only; the true word highlighted in each.",
    },
    {
      label: "BERT's masking recipe",
      points: [
        "Of the 15% of tokens chosen, BERT replaces 80% with [MASK], 10% with a random word and leaves 10% unchanged.",
        "The [MASK] symbol never appears in downstream text, so the random and unchanged cases reduce that mismatch between pretraining and later use.",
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u5-1-2.js.
  intuition: {
    text: "A toy model sees one sentence two ways. With “{{s.truth}}” hidden, reading both neighbours gives it probability {{f.pMLM}}. Reading only the word before it (“{{s.left}}”) gives {{f.pAR}}. The mask also decides who may read whom: for {{nMask}} words the full grid has {{pairs4.0}} pairs and the causal grid {{pairs4.1}}. Move the slider or pick another hidden word, and the pairs and the losses follow.",
    figure:
      "A slider for the number of words and a radio group for the hidden word. Two mask grids, full and causal, with their pair counts. Below them a small table gives the toy probability and loss of the hidden word when it is read from both sides and from the left only. Every number is printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A toy bigram model reads “{{s.sentence}}” and hides word {{hiddenNo}}, “{{s.truth}}”. It gives that word probability {{f.pMLM}} reading both neighbours and {{f.pAR}} reading the left word only. For a {{nMask}}-word sentence, count the position pairs under a full and a causal mask. Then find each loss $-\ln p$ and the gap to four decimals, using the printed probabilities and losses. Further parts follow.`,
    steps: [
      {
        label: "Pick the sentence and the hidden word",
        calc: T`sentence: {{s.sentence}}
hidden word {{hiddenNo}}: “{{s.truth}}”
left word: “{{s.left}}”, right word: “{{s.right}}”`,
        why: "The same sentence feeds both objectives; only what may be read changes.",
      },
      {
        label: "Count who can read whom",
        formula: T`n^{2},\qquad \dfrac{n(n+1)}{2}`,
        inWords: "a full mask pairs every word with every word; a causal mask keeps only the triangle on and below the diagonal.",
        calc: T`$n$ = {{nMask}} words, a separate {{nMask}}-word sentence
full: $n \times n$ = {{nMask}} × {{nMask}} = {{pairs4.0}}
causal: $n(n+1)/2$ = {{nMask}}·({{nMask}}+1)/2 = {{pairs4.1}}`,
        why: "Trap: the causal count keeps the diagonal, since each word reads itself; without it the count would be $n(n-1)/2$.",
      },
      {
        label: "Read both sides",
        calc: T`masked model reads “{{s.left}}” and “{{s.right}}”
$p$ = {{f.pMLM}}`,
        why: "The toy bigram model scores each candidate word by its left neighbour and its right neighbour.",
      },
      {
        label: "Read the left side only",
        calc: T`next-word model reads “{{s.left}}”
$p$ = {{f.pAR}}`,
        why: "The right word does not exist yet when the next word is generated.",
      },
      {
        label: "Turn each probability into a loss",
        formula: T`\text{loss}=-\ln p`,
        inWords: "take minus the natural log of the probability the model gave the true word.",
        calc: T`masked: $-\ln$ {{f.pMLM}} = {{f.lossMLM}}
next word: $-\ln$ {{f.pAR}} = {{f.lossAR}}`,
        why: "A smaller probability for the true word gives a larger loss. The losses use the printed probabilities; the exact ones give {{f.exact.lossMLM}} and {{f.exact.lossAR}}.",
      },
      {
        label: "Compare the two losses",
        formula: T`\text{gap}=\text{loss}_{\text{left}}-\text{loss}_{\text{both}}`,
        inWords: "subtract the both-sides loss from the left-only loss; a positive gap means less context costs more.",
        calc: T`{{f.lossAR}} - {{f.lossMLM}} = {{f.lossGap}}`,
        why: "Both losses come from the same toy model and the same hidden word. The exact gap is {{f.exact.lossGap}}; the hand gap subtracts the printed losses.",
      },
      {
        ask: T`Count BERT's masking on {{recipeTokens}} tokens: {{maskPct}}% chosen, split {{splitPct.0}}%, {{splitPct.1}}% and {{splitPct.2}}% into [MASK], random word and unchanged.`,
        label: "Count BERT's masking recipe on one batch",
        formula: T`\text{chosen}=\text{share}\times\text{tokens},\qquad \text{part}=\text{split}\times\text{chosen}`,
        inWords: "the chosen tokens are a share of all tokens; each part is a percentage of the chosen ones.",
        calc: T`chosen: {{recipeTokens}} × {{maskPct}}% = {{recipe.chosen}}
[MASK]: {{recipe.chosen}} × {{splitPct.0}}% = {{recipe.mask}}
random word: {{recipe.chosen}} × {{splitPct.1}}% = {{recipe.random}}
unchanged: {{recipe.chosen}} × {{splitPct.2}}% = {{recipe.keep}}`,
        why: "These are expected counts: BERT picks the positions at random, so a real pass varies around them.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start from the sentence “{{s.sentence}}” and choose word {{hiddenNo}}, “{{s.truth}}”, as the word to predict." },
      { caption: "The masked lane replaces word {{hiddenNo}} with [MASK], and the next-word lane keeps only the words before it." },
      { caption: "The masked lane reads “{{s.left}}” and “{{s.right}}” and the next-word lane reads “{{s.left}}”; for {{nExam}} words the full mask lets {{pairs6.0}} pairs read each other and the causal mask {{pairs6.1}}." },
      { caption: "Each lane gives the true word “{{s.truth}}” a probability: {{f.pMLM}} and {{f.pAR}}." },
      { caption: "Take minus the natural log of each probability: the losses are {{f.lossMLM}} and {{f.lossAR}}." },
      { caption: "Subtract the two losses: the next-word lane is {{f.lossGap}} higher." },
    ],
  },
  check: [
    {
      q: "A {{nExam}}-word sentence is processed with a causal mask. How many position pairs can read each other, out of {{pairs6.0}} under full attention?",
      options: [
        "{{nExam}}, because each word reads only itself",
        "{{strictPairs6}}, the lower triangle without the diagonal",
        "{{pairs6.1}}, the lower triangle with the diagonal",
        "{{pairs6.0}}, every word reads every word",
      ],
      answer: 2,
      why: [
        "Not correct: {{nExam}} counts only the diagonal, one pair per word. A causal word also reads every earlier word.",
        "Not correct: {{strictPairs6}} is {{nExam}} times ({{nExam}} minus one), halved. It leaves out each word reading itself; adding the {{nExam}} diagonal pairs gives {{pairs6.1}}.",
        "Correct: the causal mask keeps the lower triangle with its diagonal, {{nExam}} × ({{nExam}} + 1) / 2 = {{pairs6.1}} pairs.",
        "Not correct: {{pairs6.0}} is the full grid. A causal word cannot read the words after it.",
      ],
    },
    {
      q: T`In a toy model the true hidden word gets probability {{f.lossQ.p}}. What is the loss $-\ln p$?`,
      options: [
        "{{f.lossQ.ln}}, minus the natural log of p",
        "{{f.lossQ.p}}, the probability itself",
        "{{f.lossQ.log10}}, minus the logarithm to base ten",
        "{{f.lossQ.recip}}, one divided by the probability",
      ],
      answer: 0,
      why: [
        "Correct: minus the natural log of {{f.lossQ.p}} is {{f.lossQ.ln}}. A smaller probability for the true word gives a larger loss.",
        "Not correct: {{f.lossQ.p}} is p itself. The loss takes minus the log of p, which here is {{f.lossQ.ln}}.",
        "Not correct: {{f.lossQ.log10}} uses base ten. The loss uses the natural log, which gives {{f.lossQ.ln}}.",
        "Not correct: {{f.lossQ.recip}} is the reciprocal of p. The loss takes minus the log of p, not its inverse.",
      ],
    },
    {
      q: "A decoder is pretrained to predict the next word, but it is given a full attention mask. What goes wrong?",
      options: [
        "Nothing goes wrong, because extra context can only help the next-word prediction.",
        "The loss becomes negative, because the probabilities now add up to more than one.",
        "Training runs far slower, because each position must be read once for every word.",
        "Each word reads its own target word, so training is easy but generation fails.",
      ],
      answer: 3,
      why: [
        "Not correct: extra context is exactly the problem. At generation time the next word does not exist yet, so the model has nothing to copy.",
        "Not correct: the probabilities still add up to one. Only what each word can read changes, and the loss stays above zero.",
        "Not correct: speed is not the issue here. The harm is that each position can read the very word it must predict.",
        "Correct: with a full mask the answer sits in the input, so training looks easy. At generation time the future is missing, so the model fails.",
      ],
    },
    {
      q: "In one pass of masked language modelling, about {{maskPct}}% of the positions are chosen. Which positions add to the loss?",
      options: [
        "Every position, exactly as in next-word training",
        "Only the positions that were not chosen",
        "Only the chosen positions, using both sides",
        "Only the last position of each sentence",
      ],
      answer: 2,
      why: [
        "Not correct: that describes next-word training, where every position gives a signal. Masked modelling counts only the chosen positions.",
        "Not correct: the positions that were not chosen are the context. The loss is taken on the chosen positions, never on the context.",
        "Correct: only the chosen positions, about {{maskPct}}% of them, add to the loss, and each is predicted from both sides.",
        "Not correct: the last position has no special role in masked modelling. The chosen positions can sit anywhere in the sentence.",
      ],
    },
    {
      q: "A text has {{input.tokens}} tokens. BERT chooses {{maskPct}}% of them, and {{splitPct.0}}% of the chosen tokens become [MASK]. On average, how many tokens become [MASK]?",
      compute: true,
      options: [
        "Only the chosen tokens that get a random word or stay unchanged",
        "The chosen tokens that are replaced by [MASK]",
        "All the chosen tokens, whatever happens to each",
        "The share of the whole text taken at the [MASK] rate",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.other}} counts the chosen tokens that get a random word or stay unchanged, {{splitPct.1}}% plus {{splitPct.2}}% of them. Only {{splitPct.0}}% become [MASK].",
        "Correct: {{input.tokens}} × {{maskPct}}% = {{alt.chosen}} chosen, and {{alt.chosen}} × {{splitPct.0}}% = {{alt.mask}} become [MASK].",
        "Not correct: {{alt.chosen}} is every chosen token. Only {{splitPct.0}}% of them are replaced by [MASK]; the rest get a random word or stay.",
        "Not correct: {{alt.whole}} applies the [MASK] share to the whole text. The share applies to the {{alt.chosen}} chosen tokens only.",
      ],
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
          answer: "The difference is the attention mask. BERT uses full attention, so each word reads both sides: strong for classification, tagging and question answering, but it learns from only about 15% of positions and cannot generate text naturally. GPT uses a causal mask: each word reads the past only, every position gives a training signal, and generating one word after another is exactly what it trained for, so a prompt is simply a text prefix that it continues.",
        },
        {
          ask: "Give a numeric contrast.",
          marks: 2,
          answer: "For 4 words the full mask lets 16 position pairs read each other and the causal mask 10. In the toy bigram model, hiding bank in the bank approved the loan. gives it 0.5150 with both sides (loss 0.6636) and 0.1157 with the left side only (loss 2.1568).",
          check: {
            label: "Position pairs for {{nMask}} words: the full mask, then the causal mask",
            expectedKey: "pairs4",
            steps: ["Full mask: n × n pairs, with n = {{nMask}}.", "Causal mask: n(n+1)/2 pairs, the lower triangle with its diagonal."],
          },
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
          check: {
            label: "Full pairs, causal pairs, then the share of the grid the causal mask keeps, as a fraction to four decimals",
            expectedKey: "pairs6Share",
            steps: ["Full: n × n, with n = {{nExam}}. Causal: n(n+1)/2.", "Share kept = causal pairs divided by full pairs."],
          },
        },
        {
          ask: "Compute the loss -ln p for each probability and say which is larger.",
          marks: 2,
          answer: "-ln 0.5150 = 0.6636 and -ln 0.1157 = 2.1568. The left-only loss is larger because the true word got a smaller probability.",
          check: {
            label: "Loss, minus the natural log of the probability, for the both-sides case and then the left-only case, to four decimals",
            expectedKey: "lossPair",
            steps: ["Loss = minus the natural log of the probability of the true word.", "A smaller probability gives a larger loss."],
          },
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
        answer: "Masked language modelling (BERT) hides some words and predicts them from the words on both sides. Autoregressive modelling (GPT) predicts each word from the words before it only. Both pretrain on unlabelled text.",
        earn: "1 mark for masked modelling: hidden words, both sides. 1 mark for autoregressive: next word, left context only.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "$L_{\\text{MLM}}$ = -sum over masked t of ln p($x_t$ | x outside the mask); $L_{\\text{AR}}$ = -sum over t of ln p($x_t$ | x_<t). In words: MLM adds up surprise over the hidden words given all visible words; autoregressive adds it up over every word given the words before.",
        earn: "1 mark for each loss with the correct conditioning.",
      },
      {
        name: "Why they differ",
        marks: 3,
        answer: "The attention mask: full for BERT, causal for GPT. BERT suits understanding tasks but learns from about 15% of positions per pass, cannot generate text naturally and meets [MASK] in pretraining but not later. GPT sees the past only, trains on every position and generates by repeating its training step, so a prompt is a text prefix it continues, and larger models follow examples placed in the prompt (in-context learning) better.",
        earn: "1 mark for bidirectional versus left-to-right attention. 1 mark for the consequence: understanding versus generation. 1 mark for a further point, such as the training signal per position, the [MASK] mismatch or in-context learning.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "For 4 words the full mask gives 16 reader-word pairs and the causal mask 10. In the toy bigram model, hiding bank in the bank approved the loan. gives probability 0.5150 with both sides (loss 0.6636) and 0.1157 with the left side only (loss 2.1568).",
        earn: "1 mark for the visibility counts. 1 mark for a numeric contrast of the two predictions.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Use masked modelling when you must understand a text, autoregressive modelling when you must generate it.",
        earn: "1 mark for a conclusion that links each objective to its use.",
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
    // Inputs for the worked recipe, the loss question and the compute question. The compute input is not the worked example.
    examples: {
      recipe: { tokens: 1000 },
      lossCase: { p: 0.25 },
      compute: { tokens: 2000 },
    },
    // Published constants: { value, unit, cite }. cite is author metadata and is never rendered.
    facts: {
      maskShare: { value: 0.15, unit: "share of tokens chosen for masking", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3.1 (Task 1)" },
      maskSplit: {
        value: [0.8, 0.1, 0.1],
        unit: "shares of the chosen tokens: replaced by [MASK], replaced by a random word, left unchanged",
        cite: "Devlin et al. 2019, arXiv 1810.04805, section 3.1 (Task 1)",
      },
    },
    computed: {
      pMLM: "maskDemo(trainBigram(LM_CORPUS), tokens, 1, 0.1).pMLM = 0.5150",
      pAR: "maskDemo(...).pAR = 0.1157",
      lossMLM: "maskDemo(...).lossMLM = 0.6636",
      lossAR: "maskDemo(...).lossAR = 2.1568",
      fullPairs4: "visiblePairs(4, 'full') = 16",
      causalPairs4: "visiblePairs(4, 'causal') = 10",
      fullPairs6: "visiblePairs(6, 'full') = 36",
      causalPairs6: "visiblePairs(6, 'causal') = 21",
      keptShare6: "causalPairs6 / fullPairs6 = 0.5833",
      lossCreate: "-ln(0.62) = 0.4780",
    },
  },
};
