// Topic 2.5 Check: cosine and semantic similarity. Numbers verified against js/core/embeddings.js.
export const check = {
  topic: "2.5",
  questions: [
    {
      q: "p = [3, 0] and q = [4, 4]. What is the cosine similarity of p and q?",
      options: ["0.5000", "0.7071", "0.8000", "1.0000"],
      answer: 1,
      why: "The dot product is 12, the lengths are 3 and 5.6569, and 12 / (3 x 5.6569) = 0.7071, an angle of 45 degrees.",
    },
    {
      q: "Why do embedding systems usually compare words with cosine similarity rather than the raw dot product?",
      options: [
        "The dot product cannot be computed for vectors with more than 3 numbers.",
        "Cosine always gives a larger number than the dot product.",
        "Cosine divides by both lengths, so it compares direction only; the dot product grows with vector length.",
        "Cosine needs fewer vectors in the vocabulary.",
      ],
      answer: 2,
      why: "Stretching a vector changes the dot product but not the cosine, and length tends to correlate with word frequency, not meaning.",
    },
    {
      q: "What is cos([1, 2], [3, 6]), and what does the value tell you?",
      options: [
        "0.5, because the second vector is longer.",
        "0, because the vectors are different.",
        "-1, because the second vector is larger.",
        "1, because the vectors point in the same direction; length is ignored.",
      ],
      answer: 3,
      why: "[3, 6] = 3 x [1, 2], so the lengths cancel in the denominator and only the shared direction remains.",
    },
    {
      q: "a = [1, 2, 3] and b = [2, 0, 1]. What is the dot product $a\\cdot b$?",
      options: ["5", "3", "8", "6"],
      answer: 0,
      why: "1 x 2 + 2 x 0 + 3 x 1 = 2 + 0 + 3 = 5; the cosine then divides by 3.7417 x 2.2361 to give 0.5976.",
    },
    {
      q: "What happens if you compute the cosine of a zero vector with any other vector?",
      options: [
        "It is 0, because nothing is shared.",
        "It is 1, because the zero vector points everywhere.",
        "It is not defined, because the zero vector has length 0 and the division fails.",
        "It is -1, because the zero vector is the opposite of everything.",
      ],
      answer: 2,
      why: "The denominator contains the length 0, so the cosine is not defined, which is not the same as 0.",
    },
    {
      q: "Using king = [1, 8, 8], man = [1, 7, 1] and woman = [9, 7, 1], what is $\\text{king}-\\text{man}+\\text{woman}$?",
      options: ["[9, 8, 8]", "[9, 7, 8]", "[1, 8, 1]", "[11, 22, 10]"],
      answer: 0,
      why: "Entry by entry: 1 - 1 + 9 = 9, 8 - 7 + 7 = 8 and 8 - 1 + 1 = 8, and the nearest word to [9, 8, 8] is queen at distance 1.",
    },
  ],
};
