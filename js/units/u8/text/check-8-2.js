// Topic 8.2 Check: explainability. Numbers are plain arithmetic; attention check uses js/core/attention.js logic.
export const check = {
  topic: "8.2",
  questions: [
    {
      q: "A research paper claims that a transformer's attention weights prove which words caused its prediction. What is the best response?",
      options: [
        "Agree: softmax weights are probabilities of importance.",
        "Disagree: different attention weights can give the same output, so attention is a clue to be tested, not proof of a reason.",
        "Agree, provided all heads are averaged.",
        "Disagree, because attention weights are always random.",
      ],
      answer: 1,
      why: "Jain and Wallace (2019) show that very different weights can give an identical prediction. Deletion or attribution tests are needed to confirm importance.",
    },
    {
      q: "Value rows are A = [2, 0], B = [0, 2] and D = [1, 1]. What is the attention output for weights 0.5 on A, 0.5 on B and 0 on D?",
      options: [
        "[0.5, 0.5]",
        "[2, 2]",
        "[1, 1]",
        "[1, 0]",
      ],
      answer: 2,
      why: "0.5 × [2, 0] + 0.5 × [0, 2] = [1, 1], the same as putting weight 1 on D, which is why attention maps are not unique explanations.",
    },
    {
      q: "For one review the model gives P = 0.88. Removing the top-ranked word gives 0.30; keeping only that word gives 0.80. What are the comprehensiveness and the sufficiency?",
      options: [
        "Comprehensiveness 0.58, sufficiency 0.08.",
        "Comprehensiveness 0.08, sufficiency 0.58.",
        "Comprehensiveness 0.30, sufficiency 0.80.",
        "Comprehensiveness 0.58, sufficiency 0.92.",
      ],
      answer: 0,
      why: "Comprehensiveness = p(x) - p(x without r) = 0.88 - 0.30 = 0.58. Sufficiency = p(x) - p(r alone) = 0.88 - 0.80 = 0.08.",
    },
    {
      q: "A model gives 0.20 for an empty input, 0.50 with only word a, 0.40 with only word b and 0.90 with both. What are the Shapley values of a and b?",
      options: [
        "a = 0.50, b = 0.40",
        "a = 0.35, b = 0.35",
        "a = 0.30, b = 0.40",
        "a = 0.40, b = 0.30",
      ],
      answer: 3,
      why: "$\\phi_a = \\tfrac12 [(0.50 - 0.20) + (0.90 - 0.40)] = 0.40$ and $\\phi_b = \\tfrac12 [(0.40 - 0.20) + (0.90 - 0.50)] = 0.30$. They sum to 0.70 = 0.90 - 0.20.",
    },
    {
      q: "In a confusion-matrix heatmap with the true class on the rows, each row is divided by its total. What does the diagonal then show?",
      options: [
        "Precision of each class.",
        "Recall of each class: the share of that true class that was predicted correctly.",
        "The overall accuracy.",
        "The class frequencies.",
      ],
      answer: 1,
      why: "Row r divided by its sum gives, for each predicted class, the share of true class r that landed there; the diagonal entry is recall.",
    },
    {
      q: "What does LIME actually fit to explain one prediction?",
      options: [
        "A new copy of the whole model trained on all the data.",
        "The average attention weights over all layers.",
        "A simple weighted linear model on perturbed copies of the input, close samples weighted most, valid only near that input.",
        "The exact Shapley values over all $2^{n}$ subsets.",
      ],
      answer: 2,
      why: "LIME perturbs the input, weights samples by closeness with a kernel, and fits a simple surrogate whose coefficients explain that single prediction locally.",
    },
  ],
};
