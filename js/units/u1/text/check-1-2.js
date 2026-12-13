// Topic 1.2 Check. Q1-Q3 copied from js/modules/preprocessing/cyu.js, with a 4th option added; Q4-Q6 new.
export const check = {
  topic: "1.2",
  questions: [
    {
      q: "A stemmer turns studies into studi. Why is that acceptable?",
      options: [
        "A stemmer is a lookup in a dictionary, so studi must be a real word.",
        "A stemmer only cuts endings by rule. Its job is to give related words one shared key, not a readable word, so studi is fine for search and counting.",
        "A stemmer always returns the lemma, and the lemma of studies is studi.",
        "A stemmer is wrong here: it should return study, so the output is a bug.",
      ],
      answer: 1,
      why: "Stemming is rule-based chopping with no dictionary. Lemmatization is the method that returns real words: study.",
    },
    {
      q: "A BPE corpus is hug*10 pug*5 pun*12 bun*4 hugs*5 (word*count, each word ending with the end-of-word marker). Count every neighbouring pair. Which pair is the most frequent, and what are the two largest counts?",
      options: [
        "(u, g), with counts 20 then 17.",
        "(u, g), with counts 20 then 16.",
        "(p, u), with counts 17 then 16.",
        "(u, n), with counts 16 then 15.",
      ],
      answer: 0,
      why: "(u, g) comes from hug (10), pug (5) and hugs (5), giving 20. (p, u) comes from pug (5) and pun (12), giving 17.",
    },
    {
      q: "What breaks if the lemmatizer is given the wrong part of speech for running?",
      options: [
        "Nothing: a lemma depends only on the spelling.",
        "The answer changes. As a verb the lemma is run; treated as a noun it stays running. That is why lemmatization needs a tagger first.",
        "The lemmatizer crashes because it has no stem to cut.",
        "It returns the same output as a stemmer in both cases.",
      ],
      answer: 1,
      why: "The same spelling has different lemmas by part of speech: run for the verb, running for the noun. A stemmer needs no tag, a lemmatizer does.",
    },
    {
      q: "After lower-casing, a text has 8 tokens and 6 distinct words. What are its type-token ratio and its number of bigrams?",
      options: ["0.75 and 8", "1.33 and 7", "0.75 and 7", "0.75 and 6"],
      answer: 2,
      why: "TTR = 6 / 8 = 0.75, and n tokens give n − 1 = 7 neighbouring pairs.",
    },
    {
      q: "Why do modern models use subword tokenization such as BPE instead of whole words?",
      options: [
        "It always produces fewer tokens than splitting on spaces.",
        "It removes the need for a vocabulary.",
        "It maps every word to its dictionary form.",
        "Rare and unseen words can be spelled from smaller pieces, so nothing is unknown.",
      ],
      answer: 3,
      why: "Subwords keep the vocabulary small and cover new words by pieces. They usually give more tokens than words, and a vocabulary still exists.",
    },
    {
      q: "Porter turns organization into organ and leaves runner as runner. What are these two errors called, in that order?",
      options: [
        "Under-stemming, then over-stemming.",
        "Over-stemming, then under-stemming.",
        "Lemmatization errors, both times.",
        "Tokenization errors, both times.",
      ],
      answer: 1,
      why: "Over-stemming joins unrelated words; under-stemming fails to join related ones, such as runner and run.",
    },
  ],
};
