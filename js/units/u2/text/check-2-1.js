// Topic 2.1 Check: statistical NLP fundamentals. Numbers verified against js/core/ngram.js and tfidf.js.
export const check = {
  topic: "2.1",
  questions: [
    {
      q: "Why does a statistical approach handle “The movie is not good” better than the rule 'if the sentence contains good, it is positive'?",
      options: [
        "It stores a longer list of rules, so it covers more sentences.",
        "It learns from many labelled examples that “not good” behaves differently from “good”, with no hand-written rule.",
        "It reads the sentence twice and checks the grammar.",
        "It deletes the word not before classifying.",
      ],
      answer: 1,
      why: "Statistical NLP learns patterns from data, so the effect of not is picked up from examples instead of being coded by hand.",
    },
    {
      q: "A corpus is “cat dog cat cat bird”. What is the maximum likelihood estimate of P(cat)?",
      options: ["0.50", "0.60", "0.75", "0.30"],
      answer: 1,
      why: "MLE uses observed frequency: cat occurs 3 times in 5 words, so 3/5 = 0.6.",
    },
    {
      q: "The corpus is “I love NLP” and “I love AI”. How many tokens and how many vocabulary words does it have?",
      options: ["6 tokens and 6 words", "4 tokens and 4 words", "6 tokens and 4 words", "4 tokens and 6 words"],
      answer: 2,
      why: "Each sentence has 3 tokens, so 6 in all, but I and love repeat, leaving the distinct words I, love, NLP and AI.",
    },
    {
      q: "In the corpus “I love AI” and “I love NLP”, what is P(AI | love)?",
      options: ["1.0", "0.25", "0.75", "0.5"],
      answer: 3,
      why: "love starts two pairs, love AI and love NLP, and AI follows once, so 1/2 = 0.5.",
    },
    {
      q: "What does the Markov assumption say, and why do language models use it?",
      options: [
        "The next word depends only on the last few words, so histories short enough to count can replace the full history.",
        "Every word is independent of all others, so only word counts matter.",
        "The next word depends on every earlier word, which is why long sentences are easy.",
        "A sentence is correct if its first word is a noun.",
      ],
      answer: 0,
      why: "Keeping only the last word or two gives histories that recur in a corpus, so their probabilities can be estimated from counts.",
    },
    {
      q: "A bigram model is trained with plain counts and is then asked to score a pair it never saw. What happens?",
      options: [
        "The pair gets a very small positive probability automatically.",
        "The pair is ignored and the rest of the sentence is scored.",
        "The pair gets probability 0, so the whole sentence has probability 0.",
        "The model raises an error because the vocabulary is closed.",
      ],
      answer: 2,
      why: "MLE assigns 0 to anything unseen, and a product containing 0 is 0, which is why smoothing is needed.",
    },
  ],
};
