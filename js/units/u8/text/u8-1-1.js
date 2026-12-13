// 8.1.1 Accuracy, precision, recall, F1. Inputs in data; computed lists live values.
const T = String.raw;

export const subject = {
  id: "u8-1-1",
  title: "Accuracy, precision, recall and F1",
  theory: [
    {
      label: "Count four outcomes",
      points: [
        "For a yes-or-no task every item lands in one of four cells: true positive (TP), false positive (FP), false negative (FN) or true negative (TN).",
        "All the metrics below are arithmetic on these counts.",
        "A tagger that returns 8 entities, 6 of them right, and misses 4 real ones has TP = 6, FP = 2, FN = 4.",
      ],
      pitfalls: [
        { lead: "FP and FN are different mistakes.", text: "A missed entity is a false negative, not a false positive. The 6 correct entities are TP, not the 8 returned." },
      ],
      figure: "A 2 by 2 grid, true class down the side and predicted class across the top; the four cells fill with counts, correct cells in one hue and error cells in another.",
    },
    {
      label: "Accuracy",
      points: [
        "Accuracy is the share of all items judged correctly.",
        "It is simple but hides imbalance.",
        "If only 5 of 100 messages are spam and a filter says not-spam every time, its accuracy is 0.95 while it finds no spam at all.",
      ],
      formula: T`\text{accuracy}=\dfrac{TP+TN}{TP+FP+FN+TN}`,
      inWords: "the number of correct decisions divided by all decisions.",
      pitfalls: [
        { lead: "Accuracy on imbalanced data misleads.", text: "A filter that never flags spam scores 0.95 on a 5 percent spam set. Report precision and recall for the rare class." },
      ],
      figure: "A bar of 100 items, 95 grey and 5 red; the always-negative filter covers the 95 and an accuracy gauge reads 0.95 next to a recall gauge reading 0.",
    },
    {
      label: "Precision and recall",
      points: [
        "Precision asks how much of what the system returned is right; recall asks how much of what existed the system found.",
        "For the tagger, precision is 6 of 8 returned = 0.75 and recall is 6 of 10 real entities = 0.6.",
        "FP hurts precision; FN hurts recall.",
      ],
      formula: T`P=\dfrac{TP}{TP+FP},\qquad R=\dfrac{TP}{TP+FN}`,
      inWords: "precision divides by what the system returned; recall divides by what was there to find.",
      pitfalls: [
        { lead: "A 0/0 needs a stated rule.", text: "If a class is never predicted, its precision is 0/0. This site reports 0, as scikit-learn does by default; say so in an exam answer." },
      ],
      figure: "Two overlapping circles, returned and relevant; the overlap is TP. Precision shades the returned circle, recall shades the relevant circle.",
    },
    {
      label: "F1: one honest number",
      points: [
        "F1 is the harmonic mean of precision and recall, 2 × 0.75 × 0.6 / 1.35 = 0.6667 here.",
        "The harmonic mean is pulled toward the smaller value: P = 1 with R = 0.01 gives F1 = 0.0198, not the plain mean 0.505.",
        "F-beta weights recall more when beta is above 1.",
      ],
      formula: T`F_1=\dfrac{2PR}{P+R},\qquad F_\beta=\dfrac{(1+\beta^2)\,PR}{\beta^2P+R}`,
      inWords: "F1 is high only when both precision and recall are high; beta above 1 favours recall, below 1 favours precision.",
      pitfalls: [
        { lead: "Do not use the plain mean of P and R.", text: "The harmonic mean punishes lopsided pairs. P = 1 and R = 0.01 give F1 = 0.0198, not 0.505." },
      ],
      figure: "A see-saw with P on one side and R on the other; the F1 marker sits close to whichever is lower.",
    },
    {
      label: "Many classes: micro and macro",
      points: [
        "With several classes, compute precision and recall per class, treating that class as positive.",
        "Micro averaging pools the counts first; macro averaging takes the plain mean of the class scores, so rare classes count equally.",
        "With one label per item, micro precision = recall = F1 = accuracy.",
      ],
      formula: T`P_{\text{micro}}=\dfrac{\sum_k TP_k}{\sum_k (TP_k+FP_k)},\qquad P_{\text{macro}}=\dfrac1K\sum_{k=1}^{K}P_k`,
      inWords: "micro adds all the counts and then divides; macro divides per class and then averages.",
      pitfalls: [
        { lead: "Micro and macro answer different questions.", text: "For single-label data micro F1 equals accuracy. Macro F1 is lower when small classes are handled badly, so say which one you report." },
      ],
      figure: "A 3 by 3 confusion matrix with the diagonal highlighted; one class at a time lights up as the positive class, and its precision and recall appear beside it.",
    },
    {
      label: "Which metric for which task",
      points: [
        "Classification and tagging use precision, recall and F1.",
        "A language model is judged by perplexity, which needs no reference (Unit 2, subject 2.2.4).",
        "Machine translation uses BLEU (next subject) and summarisation uses ROUGE (the one after).",
        "Retrieval uses Recall@K and Precision@K.",
        "Match the metric to the error you care about.",
      ],
      figure: "A table with one row per task and an arrow from each task to its metric, perplexity linked back to Unit 2.",
    },
  ],
  exam: [
    {
      prompt: "A named-entity tagger returns 8 entities. 6 of them are correct and it misses 4 true entities. (10 marks)",
      parts: [
        { ask: "Give TP, FP and FN.", marks: 3, answer: "TP = 6 (correct returned entities), FP = 8 - 6 = 2 (returned but wrong), FN = 4 (real entities missed)." },
        { ask: "Compute precision and recall.", marks: 3, answer: "Precision = 6 / (6 + 2) = 0.75. Recall = 6 / (6 + 4) = 0.6." },
        { ask: "Compute F1 and explain why the harmonic mean is used instead of the plain mean.", marks: 4, answer: "F1 = 2 × 0.75 × 0.6 / (0.75 + 0.6) = 0.9 / 1.35 = 0.6667. The harmonic mean is pulled toward the smaller of P and R, so a system cannot hide a very low recall behind a high precision: P = 1 and R = 0.01 give 0.0198, while the plain mean would give 0.505." },
      ],
    },
    {
      prompt: "A classifier gives this confusion matrix (rows true class A, B, C; columns predicted): [[9, 1, 0], [3, 4, 1], [1, 3, 2]]. (10 marks)",
      parts: [
        { ask: "Compute the accuracy and the micro F1.", marks: 3, answer: "Correct = 9 + 4 + 2 = 15 of 24, so accuracy = 0.625. With one label per item micro precision = micro recall = micro F1 = accuracy = 0.625." },
        { ask: "Compute the precision and recall of class A.", marks: 3, answer: "TP = 9. FP = 3 + 1 = 4 (column A minus the diagonal), FN = 1 + 0 = 1 (row A minus the diagonal). Precision = 9/13 = 0.6923, recall = 9/10 = 0.9." },
        { ask: "Compute the macro F1 and say why it is below the accuracy.", marks: 4, answer: "Class F1 scores are 0.7826 (A), 0.5 (B) and 0.4444 (C), so macro F1 = (0.7826 + 0.5 + 0.4444) / 3 = 0.5757. It is lower because class C, the weakest, counts as much as class A in the macro mean, while accuracy is dominated by the larger classes." },
      ],
    },
  ],
  trainer: {
    question: "Define precision, recall and F1-score, and explain why F1 uses the harmonic mean. A tagger finds 8 entities, 6 correct, and misses 4 true entities: compute the three values. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Precision is the share of returned items that are correct. Recall is the share of true items the system found. F1 joins the two into one number.",
        earn: "1 mark for precision. 1 mark for recall and F1 as their combination.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "P = TP / (TP + FP); R = TP / (TP + FN); F1 = 2PR / (P + R); F-beta = (1 + β²) P R / (β² P + R).",
        earn: "1 mark for P and R from TP, FP, FN. 1 mark for F1 or F-beta written correctly.",
      },
      {
        name: "Why these three",
        marks: 3,
        answer: "Accuracy hides imbalance: a system that never finds a rare class can still look accurate. Precision exposes false alarms and recall exposes misses. F1 uses the harmonic mean because it is pulled toward the smaller value: P = 1 with R = 0.01 gives 0.0198, not the plain mean 0.505. Beta moves weight to recall (above 1) or precision (below 1). With several classes, micro pools counts and macro averages class scores.",
        earn: "1 mark for the limit of accuracy and what FP and FN mean. 1 mark for the harmonic mean with its reason. 1 mark for micro versus macro or F-beta.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "TP = 6, FP = 2, FN = 4. P = 6/8 = 0.75, R = 6/10 = 0.6, F1 = 2 × 0.75 × 0.6 / (0.75 + 0.6) = 0.6667.",
        earn: "1 mark for TP, FP, FN and P. 1 mark for R and F1 within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Precision and recall measure the two kinds of error, and F1 gives one honest number that is high only when both are high.",
        earn: "1 mark for a conclusion that links the two errors to F1.",
      },
    ],
    mistakes: [
      "Taking FP as the entities that were missed. Missed entities are FN.",
      "Using the 8 returned entities as TP. TP is the 6 that are correct.",
      "Averaging P and R with the arithmetic mean instead of the harmonic mean.",
      "Dividing TP by all items. That is accuracy, not precision or recall.",
      "Mixing up micro and macro: micro pools counts first, macro averages the class scores.",
      "Writing 0/0 without saying what happens when a class is never predicted.",
    ],
  },
  data: {
    entity: { found: 8, correct: 6, missed: 4 },
    imbalance: { n: 100, positives: 5, predictedPositive: 0 },
    harmonic: { p: 1, r: 0.01 },
    confusion: { classes: ["A", "B", "C"], matrix: [[9, 1, 0], [3, 4, 1], [1, 3, 2]] },
    computed: {
      "entity.tp": "correct = 6",
      "entity.fp": "found - correct = 2",
      "entity.fn": "missed = 4",
      "entity.precision": "prf(6, 2, 4).precision = 0.75",
      "entity.recall": "prf(6, 2, 4).recall = 0.6",
      "entity.f1": "prf(6, 2, 4).f = 0.6667",
      "imbalance.accuracy": "95 / 100 = 0.95 (always-negative filter)",
      "imbalance.recall": "prf(0, 0, 5).recall = 0",
      "harmonic.f1": "fBeta(1, 0.01) = 0.0198",
      "harmonic.plainMean": "arithmeticMean([1, 0.01]) = 0.505",
      "confusion.accuracy": "confusionStats(matrix).accuracy = 0.625",
      "confusion.A.precision": "confusionStats(matrix).classes[0].precision = 0.6923",
      "confusion.A.recall": "confusionStats(matrix).classes[0].recall = 0.9",
      "confusion.f1ByClass": "confusionStats(matrix).classes[i].f = [0.7826, 0.5, 0.4444]",
      "confusion.macro.precision": "confusionStats(matrix).macro.precision = 0.6197",
      "confusion.macro.recall": "confusionStats(matrix).macro.recall = 0.5778",
      "confusion.macro.f1": "confusionStats(matrix).macro.f = 0.5757",
    },
  },
};
