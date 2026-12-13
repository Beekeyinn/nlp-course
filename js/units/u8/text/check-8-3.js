// Topic 8.3 Check: robustness, fairness, transparency. Fairness numbers checked with js/core/ethics.js.
export const check = {
  topic: "8.3",
  questions: [
    {
      q: "800 test cases are scored at 0.96 accuracy and 200 cases of a rarer kind at 0.60. What is the overall accuracy, and what is the lesson?",
      options: [
        "0.888; the overall number hides a weak slice, so report accuracy per slice.",
        "0.780; the rare slice counts equally.",
        "0.888; the rare slice is unimportant because it is small.",
        "0.960; overall accuracy equals the larger slice.",
      ],
      answer: 0,
      why: "(800 × 0.96 + 200 × 0.60) / 1000 = (768 + 120) / 1000 = 0.888. The 0.60 slice is hidden inside a respectable-looking average.",
    },
    {
      q: "A sentiment model scores 0.97 on a test set, but many test sentences also appear in the training data. What is the problem?",
      options: [
        "Nothing: more overlap makes a fairer test.",
        "Data leakage: the score is inflated because the model has seen the test items, so duplicates must be removed before splitting.",
        "The model is underfitting.",
        "The test set is too small to measure accuracy.",
      ],
      answer: 1,
      why: "Leakage between training and test sets makes the score measure memory, not generalisation.",
    },
    {
      q: "Group A: TP 20, FP 10, FN 10, TN 60. Group B: TP 8, FP 2, FN 12, TN 78. What are the demographic parity difference and the equal opportunity gap (A minus B)?",
      options: [
        "0.3000 and 0.2000",
        "0.2667 and 0.2000",
        "0.2000 and 0.1000",
        "0.2000 and 0.2667",
      ],
      answer: 3,
      why: "Selection A = 30/100 = 0.30 and B = 10/100 = 0.10, so DP = 0.20. TPR A = 20/30 = 0.6667 and B = 8/20 = 0.40, so the gap is 0.2667.",
    },
    {
      q: "Two groups have different base rates and the classifier is imperfect. Which statement is correct?",
      options: [
        "Equal TPR, equal FPR and equal precision can all be achieved with careful training.",
        "Demographic parity guarantees equal precision.",
        "Equal precision and equal TPR force the false positive rates apart, so not all criteria can hold; choosing one means choosing which error to accept.",
        "Only equal opportunity can ever be achieved.",
      ],
      answer: 2,
      why: "FPR = p/(1 - p) × (1 - PPV)/PPV × TPR, so with TPR and PPV equal, a different base rate p forces a different FPR.",
    },
    {
      q: "Which of these belongs on a model card?",
      options: [
        "Only the model's training loss curve.",
        "Intended use, training data, metrics reported by group and known limitations.",
        "The private data used to train the model.",
        "Only the name of the model developer.",
      ],
      answer: 1,
      why: "A model card (Mitchell et al. 2019) documents use, data, group-wise evaluation and limits, so users can judge fitness and fairness.",
    },
    {
      q: "Selection rates are 0.30 for group A and 0.18 for group B. Does the four-fifths rule pass?",
      options: [
        "No: the ratio is 0.18 / 0.30 = 0.6, which is below 0.8.",
        "Yes: the ratio is 0.18 / 0.30 = 0.6, which is above 0.5.",
        "Yes: the difference is only 0.12.",
        "No: the ratio is 0.30 / 0.18 = 1.67.",
      ],
      answer: 0,
      why: "The rule compares the lower selection rate with the higher one: 0.18 / 0.30 = 0.6, below the 0.8 rule of thumb, so it fails.",
    },
  ],
};
