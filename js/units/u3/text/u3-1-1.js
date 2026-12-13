// 3.1.1 Deep learning for NLP. Short subject: theory and pitfalls, one live softmax number in data.
const T = String.raw;

export const subject = {
  id: "u3-1-1",
  title: "Deep learning for NLP",
  theory: [
    {
      label: "Why neural networks",
      points: [
        "Rule-based systems, bag-of-words and TF-IDF often miss meaning, word order and context.",
        "A bag of words keeps only how often each word occurs, so “dog bites man” and “man bites dog” look the same.",
        "Neural networks learn layered representations from data.",
        "They model sequential dependencies and generalise better across large corpora.",
      ],
      figure: "Two sentences, “dog bites man” and “man bites dog,” give the same bag-of-words counts on the left; on the right a network keeps them apart. The swapped words are coloured.",
    },
    {
      label: "From text to numbers",
      points: [
        "Tokenization splits the text into tokens.",
        "An embedding layer maps each token id to a dense vector, as Word2Vec, GloVe or BERT embeddings do.",
        "With a vocabulary of 10,000 words, a one-hot vector has 10,000 entries and a 100-dimensional embedding has 100.",
      ],
      formula: T`\mathbf{e}_w = E_{w,:}\qquad E\in\mathbb{R}^{|V|\times d}`,
      inWords: "the embedding of word w is row w of the embedding matrix E, which has one row per vocabulary word and d columns.",
      figure: "A token id picks one row out of a tall embedding table; the row moves out as a short coloured vector.",
      pitfalls: [
        {
          lead: "Do not call a one-hot vector an embedding.",
          text: "In a one-hot vector every pair of words is equally far apart, so dog is as far from cat as from car. Only a learned embedding places related words close together; name the right one.",
        },
        {
          lead: "Neural does not mean no preprocessing.",
          text: "The network still receives token ids and vectors, so tokenization comes first. Tokenization and embedding together are the input representation.",
        },
      ],
    },
    {
      label: "Hidden layers",
      points: [
        "The hidden part can be fully connected layers (basic models), recurrent layers (RNNs), convolutional layers (CNNs) or transformer layers (attention-based).",
        "Recurrent layers read a sequence in order.",
        "Transformers use attention.",
        "Unit 3 covers recurrence and Unit 4 covers attention.",
      ],
      figure: "Four stacked blocks labelled fully connected, recurrent, convolutional and transformer between an input row and an output row; recurrent is highlighted.",
    },
    {
      label: "Output layers",
      points: [
        "The output layer matches the task.",
        "Softmax gives one probability per class, and the probabilities sum to 1.",
        "Sigmoid gives one yes-or-no probability. A linear layer gives a free number.",
        "Scores [2, 1, 0] become [0.6652, 0.2447, 0.0900] under softmax.",
      ],
      formula: T`\mathrm{softmax}(z)_k=\dfrac{e^{z_k}}{\sum_{j}e^{z_j}}`,
      inWords: "exponentiate each score, then divide by the total so the results are positive and add up to 1.",
      figure: "Three bars for scores 2, 1, 0 morph into three bars of heights 0.6652, 0.2447, 0.0900 that together fill a unit-length stack.",
      pitfalls: [
        {
          lead: "Match the output layer to the task.",
          text: "Softmax spreads one unit of probability over several classes. Sigmoid scores one yes-or-no question on its own. Using softmax for a two-label problem where both labels can be true forces them to compete.",
        },
      ],
    },
    {
      label: "Tasks and shapes",
      points: [
        "Typical tasks are sentiment analysis, machine translation, named entity recognition, question answering, summarisation and language modelling.",
        "Tasks differ in how many items go in and how many come out.",
        "The output can be one label for a whole sentence, one tag per word, or a new sentence of a different length.",
      ],
      figure: "Three small diagrams: many tokens to one label, many tokens to many tags, and a short sentence to a longer one.",
    },
    {
      label: "Why sequences are special",
      points: [
        "Sentences differ in length, and word order carries meaning.",
        "A network with a fixed input size cannot read a 5-word and a 50-word sentence the same way.",
        "Padding is one fix.",
        "A recurrent network is another: it reuses one set of weights at every position, so any length works.",
      ],
      figure: "A 5-word and a 12-word sentence enter the same box; the fixed-size box rejects the long one and the recurrent chain simply gets longer.",
      pitfalls: [
        {
          lead: "A fixed input size cannot read any sentence.",
          text: "Feedforward layers need the same number of inputs every time. Say how you handle length: padding or truncation, or a recurrent layer.",
        },
      ],
    },
  ],
  data: {
    softmax: { logits: [2, 1, 0] },
    vocab: { size: 10000, dim: 100 },
    computed: {
      "softmax.probs": "softmax(data.softmax.logits) from js/core/attention.js, shown to 4 decimals",
      "vocab.oneHotLength": "data.vocab.size",
      "vocab.embeddingLength": "data.vocab.dim",
    },
  },
};
