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
  ],
  exam: [
    {
      prompt:
        "A language model reads a three-token sentence. The probabilities it gave to the correct tokens were 0.5, 0.25 and 0.8. State how a language model scores a sentence, then compute the sentence probability, the cross-entropy loss and the mean per-token loss. (10 marks)",
      parts: [
        {
          ask: "State how a language model scores a sentence.",
          marks: 2,
          answer: "It multiplies the probability of each word given all the words before it: P(w₁ … wₙ) = ∏ P(wₜ | w₁ … wₜ₋₁).",
        },
        {
          ask: "Compute the probability of the sentence.",
          marks: 2,
          answer: "0.5 × 0.25 × 0.8 = 0.1000.",
        },
        {
          ask: "Compute the cross-entropy loss for the sentence.",
          marks: 3,
          answer: "−ln 0.5 = 0.6931; −ln 0.25 = 1.3863; −ln 0.8 = 0.2231. The sum is 2.3026.",
        },
        {
          ask: "Compute the mean loss per token and relate the sum to the sentence probability.",
          marks: 3,
          answer: "The mean is 2.3026 / 3 = 0.7675. The summed loss equals −ln of the sentence probability: −ln 0.1 = 2.3026.",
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
            "Input and output lengths differ (for example 10 English words to 7 French words) and word order can change. A model with one output per input cannot do that. A seq2seq model reads the whole input first, then generates the output, so it can handle different lengths and use the full context.",
        },
        {
          ask: "Describe teacher forcing and say why it is used.",
          marks: 4,
          answer:
            "During training the decoder receives the true previous token as input instead of its own prediction. This gives it correct context at every step and speeds convergence. Scheduled sampling gradually replaces some true tokens with the model's predictions. At test time no ground truth exists, so the model uses its own predictions.",
        },
        {
          ask: "Give the decoder inputs and targets for the target “I love AI <EOS>.”",
          marks: 3,
          answer: "Inputs: <START>, I, love, AI. Targets: I, love, AI, <EOS>. The targets are the inputs shifted by one position.",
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
