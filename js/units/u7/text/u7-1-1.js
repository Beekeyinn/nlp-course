// 7.1.1 Text classification and sentiment. Theory and pitfalls depth. Numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u7-1-1",
  title: "Text classification and sentiment",
  theory: [
    {
      label: "One label for a whole text",
      points: [
        "Text classification maps a whole text to one label from a fixed set.",
        "Sentiment analysis is the best-known case, with labels positive, neutral or negative.",
        "Other cases are spam or not spam, topic, language and intent.",
        "The input length varies; the output is one class.",
      ],
      figure: "A review entering a box labelled classifier and one of three coloured labels leaving; below, four other tasks with their label sets.",
      pitfalls: [
        { lead: "Neutral is a real class.", text: "Forcing neutral texts into positive or negative adds noise. Decide the label set before collecting labels." },
        { lead: "Labels are opinions.", text: "Two annotators may disagree. Measure agreement, and do not expect a model to beat the label noise." },
      ],
    },
    {
      label: "Three ways to build one",
      points: [
        "Classical: count words (bag of words) or TF-IDF, then train a linear model or naive Bayes.",
        "Neural: an LSTM or GRU reads the sequence and its last state is classified.",
        "Pretrained: fine-tune a transformer, or prompt a large model zero-shot with a sentence such as classify the sentiment.",
        "Each step trades more data and compute for accuracy.",
      ],
      figure: "Three pipelines side by side: counts into a linear model, a sequence model with a classification head, and a prompt into a large language model.",
      pitfalls: [
        { lead: "A bag of words ignores order.", text: "Not good and good not look the same to it. Add bigrams or use a sequence model for negation." },
      ],
    },
    {
      label: "A linear score by hand",
      points: [
        "Let the weights be great +1.2, plot +0.5 and slow -1.0, with bias 0.",
        "A review with all three words has z = 1.2 + 0.5 - 1.0 = 0.7.",
        "The sigmoid gives P(positive) = 1 / (1 + e to the power −0.7) = 0.6682, so the label is positive.",
      ],
      formula: T`z=\sum_i w_i x_i+b,\qquad P(\text{positive})=\sigma(z)=\dfrac{1}{1+e^{-z}}`,
      inWords: "add up the weights of the words present, then squash the sum to a probability between 0 and 1.",
      figure: "Three word chips with their weights flowing into a sum 0.7, then a sigmoid curve with the point at 0.6682.",
    },
    {
      label: "Measure it correctly",
      points: [
        "Sentiment data is often imbalanced, so accuracy alone misleads.",
        "A model that always says positive scores 0.90 when 90 percent of reviews are positive.",
        "Report precision, recall and F1 per class, then macro-average across classes; the formulas are in Unit 8.",
      ],
      figure: "A bar of 90 positive and 10 negative reviews, a model that predicts all positive, accuracy 0.90 but negative recall 0.",
      pitfalls: [
        { lead: "Accuracy hides a rare class.", text: "A model that predicts the majority class gets high accuracy and zero recall for the minority class." },
      ],
    },
    {
      label: "Where it breaks",
      points: [
        "Negation flips the meaning: not good is negative although good is positive.",
        "Sarcasm says the opposite of its words.",
        "A model trained on film reviews fails on product reviews (domain shift).",
        "Mixed languages and romanised Nepali fall outside the training vocabulary.",
        "Test each case separately, as in robustness testing in Unit 8.",
      ],
      figure: "Four example sentences, each with a model label and a true label, mismatches in red: negation, sarcasm, new domain, code-mixing.",
      pitfalls: [
        { lead: "Domain shift is silent.", text: "The model still returns a confident label on a new domain. Always test on data from the place you will deploy." },
      ],
    },
  ],
  data: {
    linear: { weights: { great: 1.2, plot: 0.5, slow: -1.0 }, bias: 0 },
    imbalance: { positive: 90, negative: 10 },
    computed: {
      "linear.z": "1.2 + 0.5 - 1.0 = 0.7",
      "linear.probability": "1 / (1 + exp(-0.7)) = 0.6682",
      "imbalance.accuracy": "90 / 100 = 0.90; negative recall = 0 / 10 = 0",
    },
  },
};
