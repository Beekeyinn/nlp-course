// 3.4.1 Sequence modelling and seq2seq. Step = chain-rule probability and cross-entropy over a short sequence; teacher-forcing table in data.
const T = String.raw;

export const subject = {
  id: "u3-4-1",
  title: "Sequence modelling and sequence-to-sequence learning",
  theory: [
    {
      label: "Shapes of sequence tasks",
      points: [
        "Sequence tasks differ in how inputs and outputs line up.",
        "One-to-many: image captioning. Many-to-one: sentiment of a sentence.",
        "Synced many-to-many: a tag for every word, or a label for every video frame.",
        "Many-to-many with different lengths: translation.",
        "No length is fixed in advance.",
      ],
      figure: "Four small chains: one input fanning to many outputs, many inputs joining into one, aligned rows of inputs and outputs, and offset rows where the output is longer.",
      pitfalls: [
        {
          lead: "Synced is not seq2seq.",
          text: "Tagging gives one output per input and needs no separate decoder. Seq2seq is for outputs whose length and order differ from the input.",
        },
      ],
    },
    {
      label: "Language modelling",
      points: [
        "A language model scores a sentence word by word, each word conditioned on all earlier ones.",
        "An RNN keeps the history in $h_t$ and a softmax over the vocabulary gives the next-word distribution.",
        "If the three steps give 0.2, 0.5 and 0.1, the sentence has probability 0.0100.",
      ],
      formula: T`P(w_1,\dots,w_n)=\prod_{t=1}^{n}P\!\left(w_t\mid w_1,\dots,w_{t-1}\right)`,
      inWords: "the chance of a sentence is the product of the chance of each word given the words before it.",
      symbols: [
        { sym: "$P$", means: "probability" },
        { sym: "$w_1,\\dots,w_n$", means: "the words of the sentence, in order" },
        { sym: "$w_t$", means: "word at position t" },
        { sym: "$\\prod$", means: "multiply the terms that follow" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$n$", means: "number of words in the sentence" },
        { sym: "$\\mid$", means: "given, the condition that follows" },
      ],
      figure: "A sentence with a probability under each word; the numbers 0.2, 0.5 and 0.1 move together and multiply into 0.0100.",
    },
    {
      label: "Cross-entropy over a sequence",
      points: [
        "Training uses cross-entropy: the negative log of the probability given to each correct next token, summed or averaged over the sequence.",
        "If the correct tokens received 0.5, 0.25 and 0.8, the losses are 0.6931, 1.3863 and 0.2231.",
        "The sum is 2.3026 and the mean is 0.7675 per token.",
      ],
      formula: T`L=-\sum_{t=1}^{n}\ln p_t,\qquad \bar L=\dfrac{L}{n}`,
      inWords: "add up the minus log of the probability of each correct token; divide by the length for a per-token average.",
      symbols: [
        { sym: "$L$", means: "loss, how wrong the model is" },
        { sym: "$\\sum$", means: "add up the terms that follow" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$\\ln$", means: "natural logarithm" },
        { sym: "$p_t$", means: "probability given to the correct token at step t" },
        { sym: "$\\bar L$", means: "average loss per token" },
      ],
      figure: "Three bars of probability 0.5, 0.25 and 0.8 turn into three loss bars, the middle one tallest, which stack to 2.3026.",
      pitfalls: [
        {
          lead: "Sum or mean: say which.",
          text: "The sequence loss 2.3026 is a sum. The per-token loss 0.7675 is the mean. The sum equals −ln of the sentence probability, here −ln 0.1 = 2.3026.",
        },
        {
          lead: "Use the probability of the correct token.",
          text: "Cross-entropy takes −ln of the probability the model gave to the true next word, not of its top choice. A confident wrong prediction costs a lot.",
        },
      ],
    },
    {
      label: "Perplexity",
      points: [
        "Perplexity is e to the mean cross-entropy: the per-word loss turned into a number of choices.",
        "For the probabilities {{f.probs.0}}, {{f.probs.1}} and {{f.probs.2}}, the mean is {{f.lossMean}} and the perplexity is {{f.pp}}.",
        "The same value comes from the sentence probability: {{f.product}} to the power −1/{{n}}.",
        "A model that spreads probability evenly over k words has perplexity k. Lower is better.",
      ],
      formula: T`\mathrm{PP}=\exp\!\left(\bar L\right)=\left(\prod_{t=1}^{n}p_t\right)^{-1/n}`,
      inWords: "e to the mean cost per word; the same as one over the geometric mean of the probabilities of the correct words.",
      symbols: [
        { sym: "$\\mathrm{PP}$", means: "perplexity, how many choices the model is torn between" },
        { sym: "$\\exp$", means: "e raised to the power of the value" },
        { sym: "$\\bar L$", means: "average loss per token" },
        { sym: "$\\prod$", means: "multiply the terms that follow" },
        { sym: "$p_t$", means: "probability given to the correct token at step t" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$n$", means: "number of tokens in the sentence" },
      ],
      figure: "A number line of word choices: the perplexity marks how many equally likely words the model seems to choose between.",
      pitfalls: [
        {
          lead: "Match the base to the log.",
          text: "With natural logs use e to the power; with log base 2 use 2 to the power. The perplexity is the same either way.",
        },
        {
          lead: "Compare on the same text.",
          text: "Perplexities of two models are comparable only on the same text with the same tokens.",
        },
      ],
    },
    {
      label: "When lengths differ",
      points: [
        "Translation maps a 10-word English sentence to 7 French words.",
        "A plain network that gives one output per input cannot do that.",
        "Seq2seq splits the job in two: read the whole input first, then generate the output.",
        "This lets it handle varied lengths and use the full context.",
      ],
      figure: "A ten-box input row and a seven-box output row separated by a bridge; the output starts only after every input box is lit.",
    },
    {
      label: "Teacher forcing",
      points: [
        "During training the decoder is fed the true previous token, not its own guess.",
        "For the target “I love AI <EOS>” the inputs are <START>, I, love, AI and the targets are I, love, AI, <EOS>.",
        "This speeds convergence.",
        "Scheduled sampling gradually shifts to the model's own predictions.",
      ],
      figure: "A two-row table: decoder inputs on top, targets below shifted by one position; arrows show each input predicting the next token.",
      pitfalls: [
        {
          lead: "Teacher forcing is for training only.",
          text: "At test time there is no ground truth, so the decoder feeds back its own previous prediction. A model trained only with teacher forcing can drift when its own mistakes pile up.",
        },
        {
          lead: "Shift by one for the decoder.",
          text: "The decoder input starts with <START> and ends before the last token; the target ends with <EOS>. Inputs and targets are the same sentence offset by one position.",
        },
      ],
    },
    {
      label: "Why neural models",
      points: [
        "Rule-based systems struggle with the variability of language.",
        "Hidden Markov models and n-grams predict from the previous few items and handle long dependencies badly.",
        "Both generalise poorly to unseen data.",
        "Neural sequence models learn representations and use a hidden state across the sentence.",
      ],
      figure: "A timeline with rules, HMM and n-gram on the left and recurrent networks on the right; a bracket shows the short window of the n-gram.",
    },
    {
      label: "Reading both ways",
      points: [
        "A bidirectional RNN runs one chain forward and one backward over the same sequence.",
        "It combines their states at each position, so each position sees context on both sides.",
        "This helps tasks such as tagging.",
        "It needs the whole input, so it cannot be used to generate left to right.",
      ],
      figure: "Two chains over the same words, one with arrows to the right and one to the left, joined at each word by a merge node.",
    },
    {
      label: "Remember",
      points: [
        "A sentence probability is a product of next-word probabilities.",
        "Cross-entropy is the sum of −ln of the correct probabilities; divide by n for the mean.",
        "Perplexity is e to the mean cross-entropy; lower is better.",
        "Teacher forcing feeds the true previous word in training only.",
        "Seq2seq reads the whole input, then writes an output of a different length.",
      ],
      figure: "A five-line summary card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-4-1.js.
  // Digit-free calc text: every number is a placeholder. "$ {{" keeps the template from reading a substitution.
  intuition: {
    text: T`A model gave the three correct words the probabilities {{f.probs.0}}, {{f.probs.1}} and {{f.probs.2}}. Each word costs $-\ln p$: {{f.losses.0}}, {{f.losses.1}} and {{f.losses.2}}. The least likely word costs the most. The costs add up to {{f.lossSum}}, which is $-\ln$ of the sentence probability {{f.product}}. Divide by {{n}} words and the loss is {{f.lossMean}} per word; e to that power, {{f.pp}}, is the perplexity.`,
    figure:
      "Three number boxes with sliders, one per word, for the probability the model gave the correct word. Under each, a purple bar for the probability and an accent bar for its cost minus ln p; the costliest word is named. Below: sentence probability, sum of costs (with a bar), minus ln of the sentence probability, the mean per word, the perplexity and one over the perplexity (with a bar).",
  },
  workItOut: {
    kind: "calc",
    question: T`A language model gave the {{n}} correct words of a sentence the probabilities $p_1$ = {{f.probs.0}}, $p_2$ = {{f.probs.1}} and $p_3$ = {{f.probs.2}}. Find the sentence probability $P$, the cost $-\ln p_t$ of each word, the loss $L$ and the loss per word $\bar L$. Give four decimals. The printed costs may add to a different last digit than the exact total: state the exact $L$.`,
    steps: [
      {
        label: "Read the probabilities",
        calc: T`$p_1$ = {{f.probs.0}}   $p_2$ = {{f.probs.1}}   $p_3$ = {{f.probs.2}}
$n$ = {{n}} words`,
        why: "Each number says how likely the model thought the true next word was.",
      },
      {
        label: "Multiply for the sentence probability",
        formula: T`P=\prod_{t=1}^{n}p_t`,
        inWords: "multiply the probability the model gave to each correct word.",
        calc: T`$P$ = {{f.probs.0}} × {{f.probs.1}} × {{f.probs.2}} = {{f.product}}`,
        why: "A sentence is a chain of words, so its chance is the product of the chances of its words.",
      },
      {
        label: "Take the cost of each word",
        formula: T`-\ln p_t`,
        inWords: "a word costs minus the natural log of the probability the model gave it.",
        calc: T`$-\ln$ {{f.probs.0}} = {{f.losses.0}}
$-\ln$ {{f.probs.1}} = {{f.losses.1}}
$-\ln$ {{f.probs.2}} = {{f.losses.2}}`,
        why: "The smaller the probability, the bigger the cost.",
      },
      {
        label: "Add the costs",
        formula: T`L=-\sum_{t=1}^{n}\ln p_t=-\ln P`,
        inWords: "add the costs of all the words; the total is also minus the log of the sentence probability.",
        calc: T`$L$ = {{f.losses.0}} + {{f.losses.1}} + {{f.losses.2}} = {{f.lossSum}}
check: $-\ln$ {{f.product}} = {{f.nllProduct}}`,
        why: "Adding the costs matches taking minus the log of the product. Each cost is shown to four decimals, so adding the printed values gives {{f.lossRoundedSum}}; the exact sum is {{f.lossSum}}.",
      },
      {
        label: "Average over the words",
        formula: T`\bar L=\dfrac{L}{n}`,
        inWords: "divide the total loss by the number of words.",
        calc: T`$\bar L$ = {{f.lossSum}} / {{n}} = {{f.lossMean}}`,
        why: "Dividing by the number of words makes sentences of different lengths comparable.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Step 1: the model gave the correct word the probability {{f.probs.0}}. Its cost, minus ln {{f.probs.0}}, is {{f.losses.0}}, so the running sum starts at {{f.runSum.0}}." },
      { caption: "Step 2: the correct word got {{f.probs.1}}, which costs {{f.losses.1}}. The running sum is now {{f.runSum.1}}." },
      { caption: "Step 3: the correct word got {{f.probs.2}}, which costs {{f.losses.2}}. The running sum is now {{f.runSum.2}}." },
      { caption: "The three costs add to {{f.lossSum}}. That equals minus ln of the sentence probability {{f.product}}, the product of the three probabilities. The least likely word, number {{bigWord}} with probability {{f.bigP}}, added the most." },
      { caption: "Divide by the {{n}} words: {{f.lossSum}} / {{n}} = {{f.lossMean}} per word." },
      { caption: "Training feeds the decoder the true previous word: it reads {{inputs.0}}, {{inputs.1}}, {{inputs.2}}, {{inputs.3}} and must predict {{targets.0}}, {{targets.1}}, {{targets.2}}, {{targets.3}}." },
    ],
  },
  check: [
    {
      q: "With teacher forcing, the target is {{targets.0}} {{targets.1}} {{targets.2}} {{targets.3}} and the decoder inputs are {{inputs.0}}, {{inputs.1}}, {{inputs.2}}, {{inputs.3}}. What does the decoder read at step 3?",
      options: [
        "{{inputs.3}}, the input of the next step",
        "{{inputs.2}}, the true previous word",
        "{{targets.3}}, the end of the sentence",
        "{{inputs.1}}, the input of the step before",
      ],
      answer: 1,
      why: [
        "Not correct: {{inputs.3}} is what the decoder reads at step 4. Step 3 comes one position earlier.",
        "Correct: the inputs are the targets shifted by one, so step 3 reads {{inputs.2}}, the true word just before the one it must predict, {{targets.2}}.",
        "Not correct: {{targets.3}} is the last target, which the decoder predicts at step 4. It is never an input.",
        "Not correct: {{inputs.1}} is what the decoder reads at step 2. Count again from {{inputs.0}} at step 1.",
      ],
    },
    {
      q: "A model gave the three correct words the probabilities {{f.probs.0}}, {{f.probs.1}} and {{f.probs.2}}. Which word adds the most to the cross-entropy loss?",
      options: [
        "The first word, because every later word depends on it",
        "Word {{highWord}}, because it got the highest probability",
        "Word {{bigWord}}, because it got the lowest probability",
        "None of them: every word adds the same amount",
      ],
      answer: 2,
      why: [
        "Not correct: later words depend on earlier ones, but the cost of a word is minus ln of its own probability, not its position.",
        "Not correct: a high probability means a small cost. For {{f.highP}} the cost is {{f.highLoss}}, the smallest of the three.",
        "Correct: the cost $-\\ln p$ grows as p shrinks. Word {{bigWord}} got {{f.bigP}}, so it costs {{f.bigLoss}}, the most.",
        "Not correct: the costs differ: {{f.losses.0}}, {{f.losses.1}} and {{f.losses.2}}. Only the sum, {{f.lossSum}}, is one number for the sentence.",
      ],
    },
    {
      q: "The correct words of a four-word sentence get the probabilities {{f.quad.probs.0}}, {{f.quad.probs.1}}, {{f.quad.probs.2}} and {{f.quad.probs.3}}. What is the mean cross-entropy per word?",
      options: [
        "{{f.quad.sum}}, the sum of all four costs",
        "{{f.quad.meanProb}}, the mean of the probabilities",
        "{{f.quad.firstLoss}}, the cost of the first word",
        "{{f.quad.mean}}, the sum divided by {{quad.n}} words",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.quad.sum}} is the sum of the costs. The question asks for the mean, so divide by the number of words.",
        "Not correct: {{f.quad.meanProb}} averages the probabilities, but cross-entropy averages minus ln p of each word.",
        "Not correct: {{f.quad.firstLoss}} is the cost of one word with probability {{f.quad.probs.0}}, not the mean over all {{quad.n}} words.",
        "Correct: the {{quad.n}} costs add up to {{f.quad.sum}}, and dividing by {{quad.n}} gives {{f.quad.mean}} per word.",
      ],
    },
    {
      q: "At test time a trained decoder translates a sentence. What does it read at each step after the first?",
      options: [
        "Its own prediction from the last step",
        "The true previous word from a reference",
        "The encoder's first hidden state again",
        "A zero vector standing in for a word",
      ],
      answer: 0,
      why: [
        "Correct: no reference translation exists at test time, so the decoder feeds back the word it just predicted.",
        "Not correct: the true previous word is teacher forcing, which is used in training only. At test time there is no reference.",
        "Not correct: the encoder's state starts the decoder once. After that the decoder reads words, not the encoder's first state.",
        "Not correct: a zero vector gives the decoder no word to continue from, so it could not tell what it has written so far.",
      ],
    },
    {
      q: T`A model gave the correct words of a two-word sentence the probabilities {{input.probs.0}} and {{input.probs.1}}. What is the cross-entropy loss of the whole sentence?`,
      compute: true,
      options: [
        "The product of the probabilities",
        "Minus the base-ten log of the product",
        "The mean of the per-word costs",
        "Minus the natural log of the product",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.alt.product}} is the sentence probability. The loss is minus ln of it, not the product itself.",
        "Not correct: this takes the base-ten logarithm. Cross-entropy uses the natural logarithm, ln.",
        "Not correct: {{f.alt.mean}} is the mean per word. The question asks for the loss of the whole sentence, which is the sum here (frameworks usually default to the mean per token, so state which one you report).",
        T`Correct: $-\ln$ {{input.probs.0}} = {{f.alt.losses.0}} and $-\ln$ {{input.probs.1}} = {{f.alt.losses.1}} add up to {{f.alt.sum}}, which equals $-\ln$ {{f.alt.product}}.`,
      ],
    },
  ],
  exam: [
    {
      prompt:
        "A language model reads a three-token sentence. The probabilities it gave to the correct tokens were 0.5, 0.25 and 0.8. State how a language model scores a sentence, then compute the sentence probability, the cross-entropy loss and the mean per-token loss. (10 marks)",
      parts: [
        {
          ask: "State how a language model scores a sentence.",
          marks: 2,
          answer: "1 mark: it gives each word a probability conditioned on all the words before it. 1 mark: it multiplies them: P(w₁ … wₙ) = ∏ P(wₜ | w₁ … wₜ₋₁).",
        },
        {
          ask: "Compute the probability of the sentence.",
          marks: 2,
          answer: "1 mark: multiply the three probabilities. 1 mark: 0.5 × 0.25 × 0.8 = 0.1000.",
          check: {
            label: "Sentence probability (1 number)",
            expectedKey: "product",
            steps: ["Multiply the three probabilities: {{f.probs.0}} × {{f.probs.1}} × {{f.probs.2}}."],
          },
        },
        {
          ask: "Compute the cross-entropy loss for the sentence.",
          marks: 3,
          answer: "1 mark: the cost of a word is −ln of its probability. 1 mark: −ln 0.5 = 0.6931; −ln 0.25 = 1.3863; −ln 0.8 = 0.2231. 1 mark: the sum is 2.3026.",
          check: {
            label: "Summed cross-entropy loss (1 number)",
            expectedKey: "lossSum",
            steps: ["The cost of each word is minus ln of its probability: {{f.losses.0}}, {{f.losses.1}} and {{f.losses.2}}. Add the three."],
          },
        },
        {
          ask: "Compute the mean loss per token and relate the sum to the sentence probability.",
          marks: 3,
          answer: "1 mark: the mean is 2.3026 / 3 = 0.7675. 1 mark: the summed loss equals −ln of the sentence probability: −ln 0.1 = 2.3026. 1 mark: perplexity is e to the mean, e to the power 0.7675 = {{f.pp}}.",
          check: {
            label: "Mean loss per token (1 number)",
            expectedKey: "lossMean",
            steps: ["Divide the sum, {{f.lossSum}}, by the number of tokens, {{n}}."],
          },
        },
      ],
    },
    {
      prompt: "Explain why translation needs a sequence-to-sequence model, and describe teacher forcing. Give the decoder inputs and targets for the target sentence “I love AI <EOS>.” (10 marks)",
      parts: [
        {
          ask: "Explain why translation needs a sequence-to-sequence model.",
          marks: 3,
          answer:
            "1 mark: input and output lengths differ (for example 10 English words to 7 French words) and word order can change. 1 mark: a model with one output per input cannot do that. 1 mark: a seq2seq model reads the whole input first, then generates the output, so it can handle different lengths and use the full context.",
        },
        {
          ask: "Describe teacher forcing and say why it is used.",
          marks: 4,
          answer:
            "1 mark: during training the decoder receives the true previous token as input instead of its own prediction. 1 mark: this gives it correct context at every step and speeds convergence. 1 mark: scheduled sampling gradually replaces some true tokens with the model's predictions. 1 mark: at test time no ground truth exists, so the model uses its own predictions.",
        },
        {
          ask: "Give the decoder inputs and targets for the target “I love AI <EOS>.”",
          marks: 3,
          answer: "1 mark: inputs <START>, I, love, AI. 1 mark: targets I, love, AI, <EOS>. 1 mark: the targets are the inputs shifted by one position.",
        },
      ],
    },
    {
      title: "Perplexity",
      prompt:
        "Define perplexity. A language model gave the four correct tokens of a sentence the probabilities 0.5, 0.5, 0.25 and 0.25. Compute the summed cross-entropy, the mean per token and the perplexity, and compare with a model that gave every token 0.5. (10 marks)",
      parts: [
        {
          ask: "Define perplexity and say what a lower value means.",
          marks: 3,
          answer:
            "1 mark: perplexity is e to the mean cross-entropy per token, PP = exp(L / n). 1 mark: equivalently the sentence probability to the power −1/n. 1 mark: it is the number of equally likely words the model seems to choose between, so lower means a better model.",
        },
        {
          ask: "Compute the summed cross-entropy loss.",
          marks: 2,
          answer: "1 mark: add −ln of each probability. 1 mark: 0.6931 + 0.6931 + 1.3863 + 1.3863 = {{f.quad.sum}}.",
          check: { label: "Summed cross-entropy (1 number)", expectedKey: "quadSum", steps: ["−ln 0.5 = {{f.quad.losses.0}} twice and −ln 0.25 = {{f.quad.losses.2}} twice; add the four."] },
        },
        {
          ask: "Compute the mean cross-entropy per token.",
          marks: 2,
          answer: "1 mark: divide by the {{quad.n}} tokens. 1 mark: {{f.quad.sum}} / {{quad.n}} = {{f.quad.mean}}.",
          check: { label: "Mean cross-entropy (1 number)", expectedKey: "quadMean", steps: ["Divide the sum by {{quad.n}}."] },
        },
        {
          ask: "Compute the perplexity.",
          marks: 2,
          answer: "1 mark: PP = e to the power {{f.quad.mean}}. 1 mark: = {{f.quad.pp}}, the same as {{f.quad.product}} to the power −1/{{quad.n}}.",
          check: { label: "Perplexity (1 number)", expectedKey: "quadPP", steps: ["Raise e to the mean cross-entropy."] },
        },
        {
          ask: "What is the perplexity of a model that gave every token 0.5?",
          marks: 1,
          answer: "1 mark: the mean cost is −ln 0.5 = {{f.uniform.mean}}, so PP = e to the power {{f.uniform.mean}} = {{f.uniform.pp}}: two equally likely choices, better than {{f.quad.pp}}.",
          check: { label: "Perplexity of the even model (1 number)", expectedKey: "uniformPP", steps: ["Every token costs −ln 0.5, so the mean is the same; raise e to it."] },
        },
      ],
    },
  ],
  data: {
    lm: { probs: [0.2, 0.5, 0.1] },
    ce: { probs: [0.5, 0.25, 0.8] },
    teacher: { target: ["I", "love", "AI", "<EOS>"], inputs: ["<START>", "I", "love", "AI"] },
    computed: {
      "lm.product": "probs.reduce((a, p) => a * p, 1)",
      "ce.losses": "probs.map(p => -Math.log(p))",
      "ce.sum": "sum of ce.losses, equal to -Math.log(product of probs)",
      "ce.mean": "ce.sum / probs.length",
      "teacher.pairs": "inputs[k] -> target[k] for k = 0..3 (inputs = [START, ...target.slice(0, -1)])",
    },
  },
};
