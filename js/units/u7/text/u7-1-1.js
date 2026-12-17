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
        "Each step usually trades more data and compute for accuracy.",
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
      inWords: "add up the weights of the words present plus the bias, then squash the sum to a probability between 0 and 1.",
      symbols: [
        { sym: "$z$", means: "the linear score: the weights of the words present, added to the bias" },
        { sym: "$\\sum_i$", means: "add over every word i in the vocabulary" },
        { sym: "$w_i$", means: "the weight of word i; a positive weight pushes toward positive, a negative one toward negative" },
        { sym: "$x_i$", means: "1 if word i is in the review, otherwise 0; every listed word is present here" },
        { sym: "$b$", means: "the bias, a fixed offset added to the sum" },
        { sym: "$\\sigma(z)$", means: "the sigmoid, which squashes any score z to a number between zero and one" },
        { sym: "$e^{-z}$", means: "e raised to the power minus z; it shrinks as z grows" },
        { sym: "$P(\\text{positive})$", means: "the model's probability that the review is positive" },
      ],
      figure: "Three word chips with their weights flowing into a sum 0.7, then a sigmoid curve with the point at 0.6682.",
    },
    {
      label: "Measure it correctly",
      points: [
        "Sentiment data is often imbalanced, so accuracy alone misleads.",
        "A model that always says positive scores 0.90 when 90 percent of reviews are positive.",
        "Report precision, recall and F1 per class, then macro-average across classes; the formulas are in Unit 8.",
      ],
      formula: T`A=\dfrac{k}{n},\qquad R=\dfrac{h}{m}`,
      inWords: "accuracy counts every correct label; recall of a class counts only the reviews of that class that the model found.",
      symbols: [
        { sym: "$A$", means: "accuracy: the share of all reviews that get the right label" },
        { sym: "$k$", means: "the number of reviews labelled correctly" },
        { sym: "$n$", means: "the number of reviews in the data" },
        { sym: "$R$", means: "recall of the negative class: the share of negative reviews that were found" },
        { sym: "$h$", means: "the number of negative reviews the model labelled negative" },
        { sym: "$m$", means: "the number of negative reviews in the data" },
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
        "A model trained on film reviews often does worse on product reviews (domain shift).",
        "Mixed languages and romanised Nepali can fall outside the training vocabulary.",
        "Test each case separately, as in robustness testing in Unit 8.",
      ],
      figure: "Four example sentences, each with a model label and a true label, mismatches in red: negation, sarcasm, new domain, code-mixing.",
      pitfalls: [
        { lead: "Domain shift is silent.", text: "The model still returns a confident label on a new domain. Always test on data from the place you will deploy." },
      ],
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "One label per text; neutral can be a class.",
        "A linear score sums the weights of words present; a sigmoid makes it a probability.",
        "The label compares that probability to a threshold.",
        "On imbalanced data, always saying the majority class scores high but misses the rare one.",
        "A bag of words ignores order, so test negation separately.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  data: {
    linear: { weights: { great: 1.2, plot: 0.5, slow: -1.0 }, bias: 0 },
    imbalance: { positive: 90, negative: 10 },
    // Illustrative inputs (invented, not measured). Every output is computed from them.
    review: { text: "great plot, but slow" },
    decision: { threshold: 0.5 },
    // Compute-question input: a different review from the worked one (illustrative).
    alternative: { weights: [0.9, -0.4, 0.6], bias: 0 },
    computed: {
      "linear.z": "1.2 + 0.5 - 1.0 = 0.7",
      "linear.probability": "1 / (1 + exp(-0.7)) = 0.6682",
      "imbalance.accuracy": "90 / 100 = 0.90; negative recall = 0 / 10 = 0",
    },
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-1-1.js.
  intuition: {
    text: "A linear classifier adds one weight for each word present, then squashes the total with a sigmoid. With the words {{s.known}} present, z is {{n.z}} and P(positive) is {{f.p}}, so the label is {{s.label}}. Accuracy can still mislead: a model that always says positive scores {{n.base.accuracy}} on {{imb.positive}} positive and {{imb.negative}} negative reviews, yet finds {{n.base.found}} of the negatives.",
    figure: "Two controls. Three word checkboxes (great, plot, slow, each with its weight): the sum z with its terms, a sigmoid curve with the point (z, P) marked and the 0.5 line, P(positive) printed and the label as a word. A slider and number box for how many of the reviews are positive: two bars, accuracy and negative recall, with values printed, and the count of negatives found.",
  },
  workItOut: {
    kind: "calc",
    question: T`A linear sentiment model gives great the weight {{n.w.great}}, plot {{n.w.plot}} and slow {{n.w.slow}}, with bias $b$ = {{n.b}}. For the review "{{s.review}}", find the score $z$ and P(positive) to four decimals, then the label at threshold {{n.threshold}}. A word with no weight adds nothing. A second part follows.`,
    steps: [
      {
        label: "Pick out the words that have a weight",
        calc: T`review: {{s.review}}
words with a weight: {{s.known}}; no weight: {{s.unknown}}`,
        why: "A word without a weight adds nothing to the score, so only the weighted words count.",
      },
      {
        label: "Write the weights and the bias",
        calc: T`great = {{n.w.great}}, plot = {{n.w.plot}}, slow = {{n.w.slow}}
bias b = {{n.b}}`,
        why: "A positive weight pushes the score up and a negative one pulls it down.",
      },
      {
        label: "Add them to get z",
        formula: T`z=\sum_i w_i x_i+b`,
        inWords: "multiply each weight by 1 if its word is present and 0 if not, add the products, then add the bias.",
        calc: T`z = {{n.w.great}} + {{n.w.plot}} + ({{n.w.slow}}) + {{n.b}} = {{n.z}}`,
        why: "Each word present has x = 1, so its weight is added once; a negative weight is added with its minus sign.",
      },
      {
        label: "Raise e to the power minus z",
        formula: T`e^{-z}`,
        inWords: "e raised to the negative of the score: a larger score gives a smaller number.",
        calc: T`exp(−z) = exp(−{{n.z}}) = {{f.expNeg}}`,
        why: "The term is always positive, so the denominator of the sigmoid is above 1 and P stays between 0 and 1.",
      },
      {
        label: "Squash to a probability and label",
        formula: T`P(\text{positive})=\dfrac{1}{1+e^{-z}}`,
        inWords: "divide 1 by one plus the number from the last step; the result lies between 0 and 1.",
        calc: T`P(positive) = 1 / (1 + {{f.expNeg}}) = {{f.p}}
{{f.p}} ≥ {{n.threshold}}, so the label is {{s.label}}`,
        why: "The sigmoid turns the unbounded score into a probability that can be compared with the threshold.",
      },
      {
        ask: T`Second part: a model that always says positive meets {{imb.positive}} positive and {{imb.negative}} negative reviews; find its accuracy and its negative recall.`,
        label: "Check accuracy on imbalanced data",
        formula: T`A=\dfrac{k}{n},\qquad R=\dfrac{h}{m}`,
        inWords: "accuracy is the share of all reviews that are right; negative recall is the share of negative reviews that were found.",
        calc: T`always positive: accuracy = {{imb.positive}} / {{imb.n}} = {{n.base.accuracy}}
negative recall = {{n.base.found}} / {{imb.negative}} = {{n.base.negativeRecall}}`,
        why: "Accuracy looks high, but not one negative review is found, so report recall per class.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Read the review: {{s.review}}." },
      { caption: "Split it into words: {{s.tokens}}; the word {{s.unknown}} has no weight." },
      { caption: "Look up each weighted word: great {{s.signed.great}}, plot {{s.signed.plot}}, slow {{s.signed.slow}}." },
      { caption: "Add the weights and the bias: z = {{n.z}}." },
      { caption: "Squash with the sigmoid: P(positive) = {{f.p}}." },
      { caption: "Compare with the threshold {{n.threshold}}: the label is {{s.label}}." },
    ],
  },
  check: [
    {
      q: "In the worked example z = {{n.z}} and P(positive) = {{f.p}}. What does the sigmoid add?",
      options: [
        "It subtracts the bias from the sum, so that a score near zero turns negative.",
        "It adds the bias to the sum of the weights so that z can be formed at all.",
        "It turns an unbounded score into a probability that is read against a threshold.",
        "It deletes the words whose weights are negative so that only support is summed.",
      ],
      answer: 2,
      why: [
        "Not correct: the sigmoid subtracts nothing. It is a smooth squashing function of z.",
        "Not correct: the bias is already added when z is formed. The sigmoid acts after z exists.",
        "Correct: z can be any real number, and the sigmoid maps it to {{f.p}}, a probability that is compared with {{n.threshold}} to choose the label.",
        "Not correct: negative weights stay in the sum, as slow does at {{n.w.slow}}. Nothing is deleted.",
      ],
    },
    {
      q: "A team has reviews that are clearly neither positive nor negative, and the system will meet such texts in use. What is the sound choice for the label set?",
      options: [
        "Keep neutral as its own class, because forcing it into one side adds noise.",
        "Delete all neutral reviews so that the labels stay cleaner for every later test.",
        "Label every neutral review positive, because the model scores positive more often.",
        "Label every neutral review negative, because a miss is the safer error to make.",
      ],
      answer: 0,
      why: [
        "Correct: neutral is a real class. Decide the label set before collecting labels, so the model is not trained on forced guesses.",
        "Not correct: dropping them trains a model that has never seen a neutral text, yet it will meet many in use.",
        "Not correct: this adds label noise by calling a neutral text positive. It also inflates the positive class.",
        "Not correct: this is also noise. Calling a neutral text negative is no safer, only wrong in the other direction.",
      ],
    },
    {
      q: "A review has the three words with weights {{input.weights}} and bias {{input.bias}}. All three words are present. What is P(positive)?",
      compute: true,
      options: [
        "Report the score z itself as the probability",
        "Add the weights, then apply the sigmoid to z",
        "Apply the sigmoid to minus z",
        "Add every weight as a positive number, then apply the sigmoid",
      ],
      answer: 1,
      why: [
        "Not correct: this reports z = {{n.alt.z}} without the sigmoid. A probability cannot exceed one, so z is not the answer.",
        "Correct: z = {{n.alt.z}} and P(positive) = 1 / (1 + exp(−{{n.alt.z}})) = {{f.alt.right}}.",
        "Not correct: this gives {{f.alt.flipped}} by using minus z. That is the probability of negative, not of positive.",
        "Not correct: this gives {{f.alt.dropped}} because the negative weight was added as a positive one. Every word present adds its weight with its own sign.",
      ],
    },
    {
      q: "A bag-of-words model scores the phrase not good and the phrase good not. What happens?",
      options: [
        "It gives the first a lower score, because it reads not before good.",
        "It scores them differently, because the bias depends on the word order.",
        "It scores not good as negative and good not as positive by default.",
        "It gives both the same score, because it counts words and ignores their order.",
      ],
      answer: 3,
      why: [
        "Not correct: a bag of words has no notion of before and after. Order is not an input.",
        "Not correct: the bias is one fixed number. It does not depend on where words appear.",
        "Not correct: there is no default by position. The two phrases contain the same words.",
        "Correct: the same words give the same sum, so negation is lost. Add bigrams or use a sequence model to keep order.",
      ],
    },
    {
      q: "A model always says positive on {{imb.positive}} positive and {{imb.negative}} negative reviews, so its accuracy is {{n.base.accuracy}}. What should you conclude?",
      options: [
        "It is a strong model, because an accuracy so near one means it is almost always right.",
        "Its recall must equal its accuracy, because both are computed from the same counts.",
        "Accuracy hides that it finds none of the negatives, so recall per class is needed.",
        "It is weak only if accuracy falls below one half, so this high value is acceptable.",
      ],
      answer: 2,
      why: [
        "Not correct: a model that ignores the text can reach {{n.base.accuracy}} on this data. The number reflects the imbalance, not skill.",
        "Not correct: negative recall is {{n.base.negativeRecall}} while accuracy is {{n.base.accuracy}}. They measure different things.",
        "Correct: negative recall is {{n.base.found}} of {{imb.negative}}, so no negative review is found. Report precision, recall and F1 per class.",
        "Not correct: a half is the line only for balanced classes. With a rare class, high accuracy can still mean the model is useless for it.",
      ],
    },
  ],
};
