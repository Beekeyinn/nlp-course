// Topic 6.2 Check. answer = index into options.
export const check = {
  topic: "6.2",
  questions: [
    {
      q: "A query vector is q = [1, 1] and a chunk vector is c = [2, 1]. What is the cosine similarity?",
      options: ["0.7071", "0.8944", "0.9487", "3.0000"],
      answer: 2,
      why: "q·c = 3, |q| = √2 = 1.4142, |c| = √5 = 2.2361, so cos = 3 / 3.1623 = 0.9487. The dot product 3 alone is not the cosine.",
    },
    {
      q: "In a RAG system, which component creates the vectors and which stores and searches them?",
      options: [
        "The vector database creates them; the embedding model stores them.",
        "The embedding model creates them; the vector database stores and searches them.",
        "The language model creates and stores them.",
        "The reranker creates them; the tokenizer searches them.",
      ],
      answer: 1,
      why: "A vector database is not an embedding model: the model creates vectors and the database stores, indexes and searches them.",
    },
    {
      q: "A 1,000-word document is cut into chunks of 200 words with an overlap of 50. How many chunks result?",
      options: ["5", "6", "7", "8"],
      answer: 2,
      why: "The stride is 200 − 50 = 150, so chunks = 1 + ceil((1000 − 200) / 150) = 1 + ceil(5.33) = 7.",
    },
    {
      q: "For three queries the first relevant chunk appears at ranks 1, 2 and 4. What is the MRR?",
      options: ["0.2500", "0.5000", "0.5833", "0.7500"],
      answer: 2,
      why: "(1/1 + 1/2 + 1/4) / 3 = 1.75 / 3 = 0.5833.",
    },
    {
      q: "A retriever has Recall@5 = 1.0 and Precision@5 = 0.40. What does this mean?",
      options: [
        "It missed relevant chunks but returned only relevant ones.",
        "It found all relevant chunks but 60% of what it returned is irrelevant.",
        "It ranked the best chunk first.",
        "Both numbers measure the same thing.",
      ],
      answer: 1,
      why: "Recall divides by relevant chunks that exist (all found), precision by K = 5 (2 of 5 relevant), so the list is complete but noisy.",
    },
    {
      q: "Grades of the top four results are [3, 0, 2, 1]; DCG@4 = 8.9307 and the ideal order gives IDCG@4 = 9.3928. What is nDCG@4?",
      options: ["0.8931", "0.9508", "1.0518", "0.9393"],
      answer: 1,
      why: "nDCG = DCG / IDCG = 8.9307 / 9.3928 = 0.9508. It cannot exceed 1 if the ideal ordering is built correctly.",
    },
  ],
};
