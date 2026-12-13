// Topic 2.2 Check: n-grams, estimation, smoothing, perplexity. Numbers verified against js/core/ngram.js.
export const check = {
  topic: "2.2",
  questions: [
    {
      q: "A sentence has 5 words and no start or end markers. How many bigrams and how many trigrams does it contain?",
      options: ["5 bigrams and 5 trigrams", "4 bigrams and 3 trigrams", "3 bigrams and 4 trigrams", "6 bigrams and 7 trigrams"],
      answer: 1,
      why: "A sentence of L words has L - n + 1 n-grams of length n: 5 - 2 + 1 = 4 and 5 - 3 + 1 = 3.",
    },
    {
      q: "The corpus is “I like NLP”; “I like Python”; “I like coffee”; “I love NLP”; “You like coffee”. With $P(w_2\\mid w_1)=\\dfrac{C(w_1w_2)}{C(w_1)}$, what is P(coffee | like)?",
      options: ["0.25", "0.40", "0.50", "0.67"],
      answer: 2,
      why: "like starts 4 pairs, of which like coffee occurs twice, so 2/4 = 0.5.",
    },
    {
      q: "Counts cat 4, dog 3 and bird 1 (total 8). With Laplace smoothing, $\\dfrac{\\text{Count}+1}{\\text{Total}+V}$, what is the probability of bird?",
      options: ["0.1250", "0.2000", "0.1818", "0.1429"],
      answer: 2,
      why: "V = 3 words, so the denominator is 8 + 3 = 11 and bird gets (1 + 1) / 11 = 0.1818.",
    },
    {
      q: "Why is one unseen bigram so damaging to an unsmoothed bigram model, and what is the usual fix?",
      options: [
        "It lowers the vocabulary size, and the fix is to retrain on a smaller corpus.",
        "It gives probability 0 to that pair, so the whole sentence probability is 0; smoothing gives every pair a small positive probability.",
        "It raises the perplexity slightly; the fix is to use a trigram model.",
        "It causes the model to skip the pair; the fix is to remove stop words.",
      ],
      answer: 1,
      why: "The sentence probability is a product, so one zero factor makes it 0 and its perplexity infinite; smoothing keeps every factor positive.",
    },
    {
      q: "A language model gives each of 3 test words probability 1/8. What is the perplexity?",
      options: ["3", "24", "8", "0.125"],
      answer: 2,
      why: "$PP = (\\tfrac18 \\cdot \\tfrac18 \\cdot \\tfrac18)^{-1/3} = 8$: with equal probabilities 1/k, perplexity is exactly k.",
    },
    {
      q: "Model A has perplexity 120 and model B has perplexity 85 on the same test text and vocabulary. Which statement is right?",
      options: [
        "A is better, because a higher perplexity means more confidence.",
        "They are equal, because perplexity cannot rank models.",
        "A is better, because it is closer to 100.",
        "B is better, because lower perplexity means the model is less surprised, as unsure as an 85-sided fair die per word.",
      ],
      answer: 3,
      why: "Lower perplexity is better, and the number reads as the size of the fair die the model is as unsure as.",
    },
  ],
};
