// Topic 1.1 Check. answer = index into options.
export const check = {
  topic: "1.1",
  questions: [
    {
      q: "ELIZA (1966) belongs to which era of NLP, and how did it work?",
      options: [
        "Statistical era: it learned word probabilities from a corpus.",
        "Rule-based era: it matched hand-written patterns and echoed words back without understanding.",
        "Neural era: it used word embeddings.",
        "Foundation-model era: it was pretrained on web text.",
      ],
      answer: 1,
      why: "ELIZA is an early rule-based system that held a conversation by pattern matching alone.",
    },
    {
      q: "Match each to its era in order: hidden Markov model tagging (1980s), Word2Vec (2013), BERT (2018).",
      options: [
        "Neural, statistical, foundation model.",
        "Statistical, neural, foundation model.",
        "Rule-based, neural, neural.",
        "Statistical, foundation model, neural.",
      ],
      answer: 1,
      why: "HMMs are statistical, Word2Vec starts the neural era and BERT is a pretrained foundation model.",
    },
    {
      q: "Which sentence is an example of lexical ambiguity?",
      options: [
        "I saw the man with the telescope.",
        "Every student read a book.",
        "The fisherman sat on the bank.",
        "Can you pass the salt?",
      ],
      answer: 2,
      why: "Bank has two senses; the first option is syntactic, the second semantic (scope) and the last pragmatic.",
    },
    {
      q: "In a typical pipeline, which step needs the part of speech to work correctly?",
      options: ["Stemming", "Sentence splitting", "Lemmatization", "Lower-casing"],
      answer: 2,
      why: "A lemmatizer looks a word up with its tag: running is run as a verb but stays running as a noun. Stemming needs no tag.",
    },
    {
      q: "The cats were running faster than the other animals. is tokenized, the full stop dropped, then the stop words the, were, than and other removed. How many tokens remain?",
      options: ["3", "4", "5", "9"],
      answer: 1,
      why: "Nine words; The, were, than, the and other go, leaving cats, running, faster and animals.",
    },
    {
      q: "A sentiment pipeline removes stop words with a list that contains not. What goes wrong with The movie is not good?",
      options: [
        "Nothing, since not carries no meaning.",
        "It becomes movie good, which looks positive, because negation is lost.",
        "The tokenizer fails on the word not.",
        "The sentence is lemmatized wrongly.",
      ],
      answer: 1,
      why: "Stop-word lists often include negations, and dropping them can flip the sentiment.",
    },
  ],
};
