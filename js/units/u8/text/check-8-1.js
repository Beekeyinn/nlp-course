// Topic 8.1 Check: metrics. Answers checked with js/core/evaluation.js.
export const check = {
  topic: "8.1",
  questions: [
    {
      q: "A tagger returns 10 entities, 8 of them correct, and misses 4 true entities. What are its precision, recall and F1?",
      options: [
        "Precision 0.80, recall 0.67, F1 0.73.",
        "Precision 0.67, recall 0.80, F1 0.73.",
        "Precision 0.80, recall 0.80, F1 0.80.",
        "Precision 0.73, recall 0.67, F1 0.80.",
      ],
      answer: 0,
      why: "TP = 8, FP = 2, FN = 4. P = 8/10 = 0.80, R = 8/12 = 0.67, F1 = 2 × 0.8 × 0.6667 / 1.4667 = 0.73.",
    },
    {
      q: "A spam filter never flags anything. Only 5 of 100 messages are spam, so its accuracy is 0.95. What does this show?",
      options: [
        "The filter is excellent, since 0.95 is high.",
        "Accuracy hides imbalance: the spam recall is 0, so precision and recall for the rare class must be reported.",
        "Recall is 0.95 as well, because recall equals accuracy.",
        "Precision is 1, so the filter makes no mistakes.",
      ],
      answer: 1,
      why: "The filter finds none of the 5 spam messages, so recall for spam is 0. Accuracy is dominated by the 95 non-spam messages.",
    },
    {
      q: "Candidate: the cat sat. Reference: the cat sat on the mat. What is BLEU-2 (no smoothing)?",
      options: ["1.0000", "0.5000", "0.3679", "0.6065"],
      answer: 2,
      why: "P1 = 3/3 = 1 and P2 = 2/2 = 1, but |cand| = 3 and r = 6, so BP = exp(1 - 6/3) = exp(-1) = 0.3679, and BLEU-2 = 0.3679.",
    },
    {
      q: "Candidate: the the the the. Reference: the cat is on the mat. What is the clipped unigram precision?",
      options: ["1.0, because every word is in the reference.", "0.25, one in four.", "0.5, because the reference has the twice and the candidate has 4 words.", "0.33, as in the 6-word example."],
      answer: 2,
      why: "The count of the is clipped to min(4, 2) = 2, and there are 4 candidate unigrams, so P1 = 2/4 = 0.5.",
    },
    {
      q: "Reference: the cat sat on the mat. Candidate: the cat on the mat. What are ROUGE-1 recall and precision?",
      options: [
        "Recall 0.83, precision 1.0.",
        "Recall 1.0, precision 0.83.",
        "Recall 0.83, precision 0.83.",
        "Recall 0.60, precision 0.75.",
      ],
      answer: 0,
      why: "All 5 candidate words are in the reference (precision 5/5 = 1), and 5 of the 6 reference words are covered (recall 5/6 = 0.83). The last option is ROUGE-2.",
    },
    {
      q: "The same six words appear in a different order: reference the cat sat on the mat, candidate the mat sat on the cat. How do ROUGE-1 recall and ROUGE-L recall compare?",
      options: [
        "Both are 1.0, since the words are the same.",
        "ROUGE-1 recall is 1.0 and ROUGE-L recall is 0.67, because the longest common subsequence in order is 4 words.",
        "ROUGE-1 recall is 0.67 and ROUGE-L recall is 1.0.",
        "Both are 0.67.",
      ],
      answer: 1,
      why: "ROUGE-1 counts words without order, so recall is 6/6. The LCS the sat on the has length 4, so ROUGE-L recall is 4/6 = 0.67.",
    },
  ],
};
