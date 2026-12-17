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
      formula: T`P(x_1,\dots,x_T)=\prod_{t=1}^{T}P(x_t\mid x_1,\dots,x_{t-1})
p_t=P(x_t\mid x_{<t})`,
      inWords: "the chance of a whole sentence is the product of the chance of each word given the words before it. Each factor is $p_t$.",
      symbols: [
        { sym: "$P$", means: "probability of a word or of a whole text" },
        { sym: "$x_1,\\dots,x_T$", means: "the words of the text, in order" },
        { sym: "$x_t$", means: "the word at position t" },
        { sym: "$x_{<t}$", means: "all the words before position t" },
        { sym: "$t$", means: "position of a word, counted from the start" },
        { sym: "$T$", means: "number of words in the text" },
        { sym: "$p_t$", means: "chance of the word at position t given the words before it, $P(x_t\\mid x_{<t})$" },
        { sym: "$\\prod$", means: "multiply the terms for t from 1 to T" },
      ],
      figure: "Words The peptide is active in a row, each carrying a probability badge, multiplied left to right into a single product.",
    },
    {
      label: "Training: teacher forcing",
      points: [
        "The whole training text is known, so the model predicts every next token in parallel under the causal mask.",
        "In an illustrative distribution, create has probability 62% after Generative AI can.",
        "If the true word is create the loss is -ln 0.62 = 0.4780; if it is analyze (4%), -ln 0.04 = 3.2189.",
      ],
      formula: T`\mathcal{L}=-\ln p(x_t^{\text{true}}\mid x_{<t})
\mathcal{L}_t=-\ln p\quad\text{at position }t`,
      inWords: "the loss is large when the model gave the true next word a small probability. The same loss at position t is $\\mathcal{L}_t$.",
      symbols: [
        { sym: "$\\mathcal{L}$", means: "loss of one true next word" },
        { sym: "$\\mathcal{L}_t$", means: "loss of the word at position t" },
        { sym: "$p$", means: "probability the model gave the true next word" },
        { sym: "$x_t^{\\text{true} }$", means: "the true word at position t" },
        { sym: "$\\ln$", means: "natural logarithm" },
      ],
      pitfalls: [
        { lead: "The loss is -ln p of the true word.", text: "A probability of 0.62 gives loss 0.4780; 0.04 gives 3.2189. Do not use the raw probability as the loss." },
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
      formula: T`x_t=\arg\max_{w}P(w\mid x_{<t})`,
      inWords: "greedy choice: take the word with the highest next-word probability and append it. Sampling draws from the same probabilities instead.",
      symbols: [
        { sym: "$w$", means: "any word of the vocabulary" },
        { sym: "$\\arg\\max_w$", means: "the word w that gives the largest value" },
      ],
      pitfalls: [
        { lead: "Training is parallel, generation is not.", text: "Teacher forcing predicts all positions at once; generation must produce one token at a time. That is why long answers cost time." },
      ],
      figure: "Prompt strip grows one token at a time: Plants, Plants use, Plants use sunlight; each new token drops in from the probability bars.",
    },
    {
      label: "Scale and prompting",
      points: [
        "The formula on this page counts 123.5 million parameters for GPT-2 small. Its model card lists about 124 million.",
        "GPT-3 (2020) has 175 billion.",
        "A large causal model can perform new tasks from a prompt alone, with examples or none; that behaviour is the basis of Unit 6.",
      ],
      formula: T`N=n_{\mathrm{layers}}\,(4d^{2}+2d\,d_{\mathrm{ff} })+V\,d`,
      inWords: "each layer holds four attention matrices and two feed-forward matrices; add one token table of one row per word.",
      symbols: [
        { sym: "$N$", means: "number of weights counted" },
        { sym: "$n_{\\mathrm{layers} }$", means: "number of decoder layers" },
        { sym: "$d$", means: "width of each token vector" },
        { sym: "$d_{\\mathrm{ff} }$", means: "width of the hidden feed-forward layer" },
        { sym: "$V$", means: "number of words in the vocabulary" },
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
  // New-site fields; old site ignores. Numbers = {{placeholders}}, filled by app/src/subjects/u5-2-2.js.
  intuition: {
    text: T`GPT reads left to right. In the grid each token reads only itself and the tokens before it, and the last row, {{ctxLast}}, feeds the next-word probabilities. Temperature divides the scores before the softmax: low values sharpen the choice towards the top word, high values flatten it; Unit 6 returns to it. At the starting setting the top word, {{topWord}}, has {{f.topP}}. All the probabilities here are illustrative.`,
    figure: "Causal grid for the three context tokens with the last row framed, then a temperature slider over five next-word bars. Each bar prints its probability; the top word and its probability are printed above the bars.",
  },
  workItOut: {
    kind: "calc",
    question: T`A toy word-pair table gives the next-word chances {{f.chain.0.p}}, {{f.chain.1.p}}, {{f.chain.2.p}} and {{f.chain.3.p}} for the text “{{chainSentence}}”, the first word coming after the start. Find the probability of the whole text, then the loss $-\ln p$ of each word, their sum and their mean. Give four decimals. Multiply and add the printed four-decimal values, and say how the unrounded values differ.`,
    steps: [
      {
        label: "Write the text as next-word steps",
        formula: T`P(x_1,\dots,x_T)=\prod_{t=1}^{T}P(x_t\mid x_{<t})`,
        inWords: "split the chance of the whole text into one factor per word, each given the words before it.",
        calc: T`Words: {{chainSentence}}
P({{chain.0.word}} | start) · P({{chain.1.word}} | {{chain.0.word}}) · P({{chain.2.word}} | {{chain.1.word}}) · P({{chain.3.word}} | {{chain.2.word}})`,
        why: "The chain rule gives one next-word step per word. The probabilities here come from a toy table of word-pair counts, not from a trained network.",
      },
      {
        label: "Read each probability from the toy table",
        calc: T`P({{chain.0.word}} | start) = {{f.chain.0.p}}
P({{chain.1.word}} | {{chain.0.word}}) = {{f.chain.1.p}}
P({{chain.2.word}} | {{chain.1.word}}) = {{f.chain.2.p}}
P({{chain.3.word}} | {{chain.2.word}}) = {{f.chain.3.p}}`,
        why: "Each value is a smoothed count of how often the second word followed the first in the toy corpus.",
      },
      {
        label: "Multiply for the probability of the whole text",
        formula: T`P=\prod_{t=1}^{T}p_t`,
        inWords: "multiply the next-word chances of all the words to get the chance of the whole text.",
        calc: T`{{f.chain.0.p}} · {{f.chain.1.p}} · {{f.chain.2.p}} · {{f.chain.3.p}} = {{f.chainProduct}}`,
        why: "Trap: the four factors above are rounded to four decimals before multiplying, so unrounded factors can change the last digit: they give {{f.chainProductExact}}, against {{f.chainProduct}} by hand.",
      },
      {
        label: "Teacher forcing: the loss of each word",
        formula: T`\mathcal{L}_t=-\ln p_t
\text{mean}=\dfrac1T\sum_{t=1}^{T}\mathcal{L}_t`,
        inWords: "each word costs minus the natural log of its probability; the mean divides the total by the number of words.",
        calc: T`{{chain.0.word}}: $-\ln$ {{f.chain.0.p}} = {{f.chain.0.loss}}
{{chain.1.word}}: $-\ln$ {{f.chain.1.p}} = {{f.chain.1.loss}}
{{chain.2.word}}: $-\ln$ {{f.chain.2.p}} = {{f.chain.2.loss}}
{{chain.3.word}}: $-\ln$ {{f.chain.3.p}} = {{f.chain.3.loss}}
Sum = {{f.chainLossSum}}, mean over {{chainCount}} words = {{f.chainLossMean}}`,
        why: "The causal mask hides later words, so all four words are scored in one pass with the true earlier words given. The four losses add to minus the log of the product, up to rounding: the printed product {{f.chainProduct}} is itself rounded, and minus the log of it is {{f.chainProductLoss}}, against the sum {{f.chainLossSum}}. Unrounded chances give a sum of {{f.chainLossSumExact}}.",
      },
      {
        ask: T`After {{next.context}}, the distribution gives create {{f.p.create}} and analyze {{f.p.analyze}}. Find the loss if each one is the true next word.`,
        label: "Score a word from the illustrative distribution",
        formula: T`\mathcal{L}=-\ln p`,
        inWords: "the loss of the true word is minus the natural log of the probability the model gave it.",
        calc: T`After {{next.context}}, create has probability {{f.p.create}}: $-\ln$ {{f.p.create}} = {{f.loss.create}}
analyze has probability {{f.p.analyze}}: $-\ln$ {{f.p.analyze}} = {{f.loss.analyze}}`,
        why: "Trap: only the probability of the true word enters the loss; the other candidates do not. These probabilities are illustrative, not the output of a trained model.",
      },
      {
        ask: T`With the toy table, start from the word “{{greedy.0.from}}”, pick the top word {{greedyN}} times, each after the last word, and write the text.`,
        label: "Generate: pick the top word, append it, repeat",
        formula: T`x_t=\arg\max_{w}P(w\mid x_{t-1})`,
        inWords: "take the word with the highest chance after the last word and append it. This toy reads only the last word.",
        calc: T`after {{greedy.0.from}}: {{greedy.0.word}} {{f.greedy.0.p}} (top), then {{greedy.0.second.word}} {{f.greedy.0.second.p}}
after {{greedy.1.from}}: {{greedy.1.word}} {{f.greedy.1.p}} (top), then {{greedy.1.second.word}} {{f.greedy.1.second.p}}
after {{greedy.2.from}}: {{greedy.2.word}} {{f.greedy.2.p}} (top), then {{greedy.2.second.word}} {{f.greedy.2.second.p}}
after {{greedy.3.from}}: {{greedy.3.word}} {{f.greedy.3.p}} (top), then {{greedy.3.second.word}} {{f.greedy.3.second.p}}
Text so far: {{greedySentence}}`,
        why: "This toy looks only at the last word, so {{greedyEnd}} is followed by {{greedyNext}} again and the run repeats.",
      },
      {
        ask: T`Count the weights of GPT-2 small: {{gpt2.layers}} layers, width {{gpt2.dModel}}, feed-forward width {{gpt2.dff}}, vocabulary {{c.gpt2Vocab}}. Ignore biases, norms and positions.`,
        label: "Count the parameters of GPT-2 small",
        formula: T`\text{attention}=4\,d^{2}
\text{feed-forward}=2\,d\,d_{\mathrm{ff} }
N=n_{\mathrm{layers}}\,(4d^{2}+2d\,d_{\mathrm{ff} })
{}+V\,d`,
        inWords: "four width-by-width matrices for attention, two width-by-feed-forward-width matrices for the feed-forward layer, times the layers, plus one token table.",
        calc: T`$d$ = {{gpt2.dModel}}, $d_{\mathrm{ff} }$ = {{gpt2.dff}}, $n_{\mathrm{layers} }$ = {{gpt2.layers}}, $V$ = {{c.gpt2Vocab}}
Attention per layer: 4 · {{gpt2.dModel}} · {{gpt2.dModel}} = {{c.gpt2Attn}}
Feed-forward per layer: 2 · {{gpt2.dModel}} · {{gpt2.dff}} = {{c.gpt2Ff}}
Per layer: {{c.gpt2Attn}} + {{c.gpt2Ff}} = {{c.gpt2PerLayer}}
{{gpt2.layers}} layers: {{gpt2.layers}} · {{c.gpt2PerLayer}} = {{c.gpt2Body}}
Token table: {{c.gpt2Vocab}} · {{gpt2.dModel}} = {{c.gpt2Emb}}
Total: {{c.gpt2Body}} + {{c.gpt2Emb}} = {{c.gpt2Total}}`,
        why: "Trap: each matrix counts rows times columns. Biases, norm weights and positions are left out, so the total sits a little below the model card.",
      },
      {
        ask: T`Compare the count with the model card figure for GPT-2 small, about {{s.gpt2PubM}} million.`,
        label: "Set it beside the model card figure",
        calc: T`Counted by the formula: {{c.gpt2Total}}
Listed on the model card for GPT-2 small: about {{s.gpt2PubM}} million`,
        why: "The two are close but not the same: the released model also has a position table, biases and norm weights that the formula leaves out.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Look up the toy vector of each of the {{famN}} tokens, giving X of size {{famN}}×{{famDim}}." },
      { caption: "Add the position row for each place to get Xp." },
      { caption: "Each token attends over itself and the tokens before it; the cells to its right are blocked, and each row goes through a softmax." },
      { caption: "Take the last row of the attention output, h, because the last token is the one that feeds the next word." },
      { caption: "Dot h with each of the {{famV}} word vectors to get one logit per word." },
      { caption: "Softmax turns the {{famV}} logits into probabilities; the highest is {{famBest}} at {{f.famBestP}} in this hand-set toy." },
      { caption: "Pick the highest-probability word, {{famBest}}, and append it to the tokens." },
      { caption: "The text is now {{famN1}} tokens long and goes through the same stack again for the next word." },
    ],
  },
  check: [
    {
      q: "GPT scores every position of a training text in one pass. What stops a position from reading the word it has to predict?",
      options: [
        "A full attention grid, so each position reads the whole text",
        "A [MASK] token placed where the word to predict sits",
        "A causal mask that blocks every position to its right",
        "Dropping the final word of each training text",
      ],
      answer: 2,
      why: [
        "Not correct: a full grid is what lets a position read the word after it, so the answer leaks into the input.",
        "Not correct: a [MASK] token is how BERT hides a word. GPT keeps the real words as input and blocks the positions to the right instead.",
        "Correct: the cells right of the diagonal are blocked before the softmax, so each position reads only itself and earlier words, and every position can be trained in one pass.",
        "Not correct: dropping one word hides only one answer. The other positions would still read the words they have to predict.",
      ],
    },
    {
      q: "The next-word probabilities for three words in a row are {{f.chain.0.p}}, {{f.chain.1.p}} and {{f.chain.2.p}}. What is the probability of the three words in that order?",
      options: [
        "{{f.q2.product}}, the three multiplied",
        "{{f.q2.sum}}, the three added",
        "{{f.q2.min}}, the smallest of the three",
        "{{f.q2.mean}}, the mean of the three",
      ],
      answer: 0,
      why: [
        "Correct: the chain rule multiplies one next-word chance per word, so the three give {{f.q2.product}}.",
        "Not correct: adding gives {{f.q2.sum}}, which is above one, and no probability can be. The chances are multiplied.",
        "Not correct: the smallest factor, {{f.q2.min}}, ignores the other two. The whole text needs every factor.",
        "Not correct: the mean {{f.q2.mean}} describes a typical word, not the whole text. The chances are multiplied.",
      ],
    },
    {
      q: "Training scores every position of a text in one pass, but a reply is written one word at a time. Why?",
      options: [
        "The causal mask is switched off once training has finished",
        "Each word is picked from earlier words, which must exist first",
        "The KV cache keeps only one word at a time, so generation is slow",
        "A smaller copy of the network is used when a reply is written",
      ],
      answer: 1,
      why: [
        "Not correct: the causal mask stays on. At generation time the later words do not exist yet, so there is nothing to the right to read.",
        "Correct: training knows the whole text, so every position runs at once. A reply has no later words until each one has been picked and appended.",
        "Not correct: a KV cache stores earlier keys and values so they are not recomputed. It speeds generation up and does not set the one-word order.",
        "Not correct: the same network writes the reply. The order comes from needing each word before the next one can be chosen.",
      ],
    },
    {
      q: T`The true next word has probability {{input.p}}. What is its loss, $-\ln p$?`,
      compute: true,
      options: [
        "The probability itself, taken as the loss",
        "The negated log to base ten of the probability",
        "One minus the probability",
        "The negative natural log of the probability",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.alt.p}} is the probability itself, not its loss. The loss is $-\\ln p$, which is {{f.alt.right}} here.",
        "Not correct: {{f.alt.log10}} is the negated log to base ten. The loss uses the natural log, which gives {{f.alt.right}}.",
        "Not correct: {{f.alt.oneMinus}} is one minus the probability, the chance of any other word. The loss is $-\\ln p$ = {{f.alt.right}}.",
        "Correct: $-\\ln$ {{f.alt.p}} = {{f.alt.right}}. A word that got a small probability costs more, and a probability of one costs nothing.",
      ],
    },
    {
      q: "A base GPT model, straight after pretraining, is given the request: Summarise this paragraph. What does it do?",
      options: [
        "It follows the request, because pretraining already teaches instructions",
        "It refuses, because no training text contained a request",
        "It continues the text with likely next words, answer or not",
        "It first searches a document store for an answer",
      ],
      answer: 2,
      why: [
        "Not correct: pretraining only trains next-word prediction. Following a request is taught later, by instruction tuning.",
        "Not correct: a base model has no refusal step. It carries the text on with whatever words are likely next.",
        "Correct: a base model continues the text. Instruction tuning and alignment, applied after pretraining, make it respond to requests.",
        "Not correct: retrieval and tools are added around a model. A base model on its own just continues the text.",
      ],
    },
  ],
  data: {
    // Fixed inputs for app/src/subjects/u5-2-2.js. chain = teacher-forced toy sentence, greedy = toy generation loop, fam = tokens for the See-it toy network (all in FAM_WORDS).
    examples: {
      chain: { tokens: ["the", "cat", "sat", "on"] },
      greedy: { start: "the", steps: 4 },
      fam: { tokens: ["the", "cat", "sat", "on", "the"] },
    },
    // Published constants: value as printed, cite is author metadata and is never rendered. GPT-2 124M is the model-card figure, not a claim about the paper.
    facts: {
      gpt2Published: { value: 124e6, unit: "parameters", cite: "Hugging Face model card for gpt2: smallest version, 124M parameters" },
      gpt3Params: { value: 175e9, unit: "parameters", cite: "Brown et al. 2020, arXiv 2005.14165, abstract: 175 billion parameters" },
      bertMaskShare: { value: 0.15, unit: "fraction of tokens", cite: "Devlin et al. 2019, arXiv 1810.04805, section 3.1: 15% of WordPiece tokens masked" },
    },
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
