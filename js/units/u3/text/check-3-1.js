// Topic 3.1 Check: neural network basics. answer = index into options.
export const check = {
  topic: "3.1",
  questions: [
    {
      q: "Scores [2, 1, 0] go through softmax. What probability does the first class get?",
      options: ["0.6667, because 2 divided by the total of 3.", "0.6652, from $e^{2}$ divided by $e^{2} + e^{1} + e^{0}$.", "0.7311, the sigmoid of 1.", "0.5000, because softmax splits probability equally."],
      answer: 1,
      why: "Softmax exponentiates first: $e^{2} = 7.3891$ against a total of 11.1073, which gives 0.6652. Dividing the raw scores gives 0.6667, which is not softmax.",
    },
    {
      q: "The vocabulary has 10,000 words. How many numbers describe one word as a one-hot vector and as a 100-dimensional embedding?",
      options: ["10,000 and 100, and the embedding is dense while the one-hot is almost all zeros.", "100 and 10,000, because an embedding must be longer to hold meaning.", "10,000 for both, because the embedding is the one-hot vector renamed.", "1 and 100, because a one-hot vector stores only the word position."],
      answer: 0,
      why: "A one-hot vector is as long as the vocabulary with a single 1. An embedding is a short dense row of the embedding matrix and places related words close together.",
    },
    {
      q: "A neuron has inputs [2, −1], weights [0.5, 1] and bias 0.5, with tanh activation. What is its output?",
      options: ["0.5000, the weighted sum plus bias.", "0.4621, the tanh of 0.5.", "0.6225, the sigmoid of 0.5.", "0.0000, because 1 − 1 cancels."],
      answer: 1,
      why: "z = 0.5×2 + 1×(−1) + 0.5 = 0.5, and tanh(0.5) = 0.4621. 0.5000 skips the activation; 0.6225 uses sigmoid.",
    },
    {
      q: "Why must a feedforward network use a non-linear activation between its layers?",
      options: [
        "Without it the output could not be a probability.",
        "Without it two stacked layers equal one layer, because $W_2(W_1 x) = (W_2 W_1)x$, so depth adds no power.",
        "Without it the network could not take a vector as input.",
        "Without it the network could not be trained by gradient descent at all.",
      ],
      answer: 1,
      why: "Matrix products compose into a single matrix product. The non-linearity breaks that, so extra layers can represent curved functions. Gradient descent would still run, but on a linear model.",
    },
    {
      q: "A classifier gives the correct class a probability of 0.25. What is the cross-entropy loss, using the natural logarithm?",
      options: ["0.2500, the probability itself.", "0.7500, one minus the probability.", "1.3863, minus the natural log of 0.25.", "0.6021, minus the log base 10 of 0.25."],
      answer: 2,
      why: "Cross-entropy is −ln of the probability given to the correct class: −ln 0.25 = 1.3863. The base-10 value 0.6021 uses the wrong logarithm.",
    },
    {
      q: "A model must output one probability that a review is positive. Which output layer fits?",
      options: ["Softmax over one class.", "A linear layer with no squashing.", "Sigmoid, which gives one number between 0 and 1.", "ReLU, which gives any number above 0."],
      answer: 2,
      why: "Sigmoid pairs with binary classification, softmax with several classes and a linear layer with regression. Softmax over a single class would always output 1.",
    },
  ],
};
