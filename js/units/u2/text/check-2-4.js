// Topic 2.4 Check: word embeddings. Numbers verified against js/core/embeddings.js.
export const check = {
  topic: "2.4",
  questions: [
    {
      q: "Why is a one-hot vector a poor representation of word meaning?",
      options: [
        "It is too short to store a word.",
        "Any two different words are equally far apart and have cosine 0, so cat is as unlike dog as it is unlike airplane.",
        "It contains negative values that confuse the model.",
        "It can be built only for words that appear in a dictionary.",
      ],
      answer: 1,
      why: "Two different one-hot vectors never share a position, so their dot product is 0 whatever the words mean.",
    },
    {
      q: "In “the cat sat on the mat” the window is 2 on each side. How many skip-gram pairs are made for the target sat?",
      options: ["2", "3", "5", "4"],
      answer: 3,
      why: "The context of sat is the, cat, on, the, which is 4 words, so 4 pairs.",
    },
    {
      q: "Which statement about CBOW and skip-gram is correct?",
      options: [
        "CBOW predicts the context words from the target; skip-gram predicts the target from the context.",
        "Skip-gram predicts the context words from the target, makes more training pairs and does better on rare words.",
        "Both predict the target from the context, but skip-gram is slower.",
        "CBOW makes one training pair for every target-context pair.",
      ],
      answer: 1,
      why: "Skip-gram takes the target as input and predicts each context word, giving more examples; CBOW does the reverse and is faster.",
    },
    {
      q: "Word2Vec keeps two tables, E and U, each with 50,000 rows and 300 columns. How many entries does one table hold, and which table gives the word vectors?",
      options: [
        "15,000,000 entries; the rows of E",
        "15,000,000 entries; the rows of U",
        "30,000,000 entries; the rows of E",
        "50,300 entries; the rows of E",
      ],
      answer: 0,
      why: "50,000 x 300 = 15,000,000 per table; the centre-word table E supplies the vectors and U is discarded.",
    },
    {
      q: "Counts 8, 1 and 1 are used to draw negative samples. With P proportional to $\\text{count}^{0.75}$, which set of probabilities is right?",
      options: ["0.800, 0.100, 0.100", "0.704, 0.148, 0.148", "0.600, 0.200, 0.200", "0.500, 0.250, 0.250"],
      answer: 1,
      why: "$8^{0.75} = 4.757$ and $1^{0.75} = 1$, total 6.757, giving 0.704, 0.148, 0.148; raw counts would give 0.8, 0.1, 0.1.",
    },
    {
      q: "FastText cuts “where” into 3-grams with the markers < and >. How many pieces does it get?",
      options: ["3", "4", "5", "7"],
      answer: 2,
      why: "<where> has 7 characters, so 7 - 3 + 1 = 5 pieces: <wh, whe, her, ere, re>.",
    },
  ],
};
