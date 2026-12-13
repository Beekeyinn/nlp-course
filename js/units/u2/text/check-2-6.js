// Topic 2.6 Check: distributional semantics and limits. Numbers verified against js/core/tfidf.js and embeddings.js.
export const check = {
  topic: "2.6",
  questions: [
    {
      q: "What does the distributional hypothesis claim?",
      options: [
        "Words that appear in similar contexts tend to have similar meanings.",
        "Words with similar spellings have similar meanings.",
        "Every word has a fixed dictionary meaning, independent of text.",
        "Frequent words are always more important than rare words.",
      ],
      answer: 0,
      why: "It is summed up as knowing a word by the company it keeps: usage patterns carry meaning.",
    },
    {
      q: "In “The cat drinks milk” and “The dog drinks milk”, the neighbour counts (window 1) of cat and dog are the same. What is the cosine of their rows?",
      options: ["0", "0.5", "0.7071", "1"],
      answer: 3,
      why: "Both rows are [the 1, drinks 1], so they point the same way and the cosine is 1.",
    },
    {
      q: "A static embedding gives bank one vector. Why is that a problem?",
      options: [
        "The vector has too few dimensions.",
        "River bank and money bank share one vector, so the senses are blended and neither is represented well.",
        "Static vectors cannot be compared with cosine.",
        "It makes the word too frequent.",
      ],
      answer: 1,
      why: "Polysemy: a single vector averages the contexts of all senses; with toy senses at cosine 0 the blend is 0.7071 from each.",
    },
    {
      q: "Why does adding the vectors of kick and bucket fail to give the meaning of kick the bucket?",
      options: [
        "The vectors of kick and bucket are always zero.",
        "Addition cannot be done on word vectors.",
        "The phrase means die, which is not a combination of the parts; their sum points toward the literal words and has cosine 0 with die in the toy example.",
        "Idioms only occur in spoken language.",
      ],
      answer: 2,
      why: "Idioms break compositionality: the meaning is not built from the meanings of the parts.",
    },
    {
      q: "Birds can fly and penguins are birds. A co-occurrence-based model may infer that penguins fly. Which limitation is this?",
      options: ["Polysemy", "Homonymy", "Context independence", "Lack of world knowledge and reasoning"],
      answer: 3,
      why: "The model works from word co-occurrence, not explicit facts or logic, so it misses that penguins are an exception.",
    },
    {
      q: "Which approach addresses context independence, where bank always gets the same vector?",
      options: [
        "Larger one-hot vectors.",
        "Contextual models such as BERT, which compute a different vector for each use of a word.",
        "Removing stop words before training.",
        "Using a smaller window in Word2Vec.",
      ],
      answer: 1,
      why: "Contextual models give a word a vector that depends on the whole sentence, so the two bank sentences get different vectors.",
    },
  ],
};
