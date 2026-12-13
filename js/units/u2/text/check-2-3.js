// Topic 2.3 Check: bag of words, TF-IDF, vector space model. Numbers verified against js/core/tfidf.js.
export const check = {
  topic: "2.3",
  questions: [
    {
      q: "Why does a word that appears in every document get a TF-IDF of 0?",
      options: [
        "Its term frequency is 0 in every document.",
        "The formula skips words longer than three letters.",
        "Its IDF is log(N / N) = log 1 = 0, and anything times 0 is 0, however often the word occurs.",
        "Its document frequency is 0, so the division fails.",
      ],
      answer: 2,
      why: "DF = N gives N / DF = 1 and log 1 = 0, so the word cannot tell documents apart and gets no weight.",
    },
    {
      q: "There are $N=4$ documents. The word cat is in 1 of them and occurs 2 times in a 10-word document. With $\\mathrm{IDF}=\\log_{10}(N/\\mathrm{DF})$, what is its TF-IDF in that document?",
      options: ["0.1204", "0.2000", "0.6021", "0.0602"],
      answer: 0,
      why: "TF = 2/10 = 0.2, IDF = log10(4) = 0.6021, and 0.2 x 0.6021 = 0.1204.",
    },
    {
      q: "In a corpus of $N=1000$ documents a word appears in 10 of them. What is its IDF with base 10?",
      options: ["100", "1", "2", "0.01"],
      answer: 2,
      why: "IDF = log10(1000 / 10) = log10(100) = 2.",
    },
    {
      q: "With the vocabulary cat, dog, bird, the documents “cat dog” and “cat bird” have vectors [1, 1, 0] and [1, 0, 1]. What is their cosine similarity?",
      options: ["1.0", "0.5", "0.0", "0.7071"],
      answer: 1,
      why: "The dot product is 1 and each length is sqrt(2), so the cosine is 1 / 2 = 0.5.",
    },
    {
      q: "“the cat sat on the mat” and “the dog sat on the log” are two documents. Their count vectors have cosine 0.75, but their TF-IDF vectors have cosine 0. Why?",
      options: [
        "TF-IDF removes all words longer than three letters.",
        "TF-IDF vectors are normalised to length 0.",
        "Cosine is not defined for TF-IDF vectors.",
        "The shared words the, sat and on occur in both documents, so their IDF is 0 and only cat, mat, dog and log remain, which share nothing.",
      ],
      answer: 3,
      why: "With N = 2 a word in both documents has IDF log(2/2) = 0, so the overlap that made the count cosine 0.75 disappears.",
    },
    {
      q: "“dog bites man” and “man bites dog” are turned into bag-of-words vectors. What does that show?",
      options: [
        "The vectors are different because the word order differs.",
        "The vectors are identical, so a bag of words cannot see word order.",
        "The vectors differ only in the first position.",
        "Bag of words cannot represent a sentence with the word dog.",
      ],
      answer: 1,
      why: "A bag of words records only how often each word occurs, so both sentences give the same counts.",
    },
  ],
};
