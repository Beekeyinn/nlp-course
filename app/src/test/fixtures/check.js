// Check fixtures, shaped like js/units/u4/text/check-4-2.js. Maths and {{key}} placeholders as the shipped content uses them.
// Answers: Q1 = 2, Q2 = 0, Q3 (compute) = 2, Q4 = 2, Q5 = 1. Whys avoid the verdict words so word checks stay exact.
export const checkValues = { d: 2, s: 1.41 };

// Compute question: scores [2, 1], d_k = 2. Correct weight 0.6698; 0.7311 skips scaling, 0.6225 divides by d_k, 0.5000 is uniform.
export const checkCompute = {
  input: { s1: 2, s2: 1, dk: 2 },
  options: [0.7311, 0.6225, 0.6698, 0.5],
};

export const checkQuestions = [
  {
    q: "In scaled attention, which step divides the scores by $\\sqrt{d_k}$ when the key size is {{d}}?",
    options: [
      "The projection into Q, K and V.",
      "The row-wise softmax.",
      "The scaling step, dividing by $\\sqrt{2}$ = 1.4142.",
      "The weighted sum of the value rows.",
    ],
    answer: 2,
    why: [
      "Projection makes Q, K and V. It does not scale the scores.",
      "Softmax runs after the scaling, so it is not the divide step.",
      "Dividing by $\\sqrt{d_k}$ keeps the dot products from growing with the key size, here {{d}}.",
      "The weighted sum comes last, once the weights already exist.",
    ],
  },
  {
    q: "A row of an attention map reads [0.5, 0.3, ?]. What is the missing weight?",
    options: [
      "$0.2$, because each row of weights adds up to $1$.",
      "$0.5$, because the largest weight repeats.",
      "$0.8$, because the weights are one minus the others.",
      "It cannot be known without the keys.",
    ],
    answer: 0,
    why: [
      "Softmax runs along each row, so $1 - 0.5 - 0.3 = 0.2$.",
      "Repeating a weight does not make the row add up to $1$.",
      "This would make the row total $1.6$, not $1$.",
      "The row alone fixes the answer, so the keys are not needed.",
    ],
  },
  {
    q: "The scores are {{input.s1}} and {{input.s2}} with $d_k$ = {{input.dk}}. What is the weight of token 1 after scaling and softmax?",
    options: ["0.7311", "0.6225", "0.6698", "0.5000"],
    answer: 2,
    compute: true,
    why: [
      "Without scaling the weight is $\\sigma(2 - 1)$, so the scale step was skipped.",
      "Dividing by $d_k$ instead of $\\sqrt{d_k}$ gives scores [1, 0.5] and this weight.",
      "Divide by $\\sqrt{d_k}$ = $\\sqrt{{{input.dk}}}$: scores [1.4142, 0.7071], softmax gives this weight.",
      "Equal weights ignore the scores, and the softmax here is not uniform.",
    ],
  },
  {
    q: "With $d_k$ = {{d}}, one query is compared with 4 keys. How many scores does that query produce in one head?",
    options: [
      "One score per head.",
      "{{d}} scores, one per dimension.",
      "Four scores, one per key.",
      "Sixteen scores, one per pair of tokens.",
    ],
    answer: 2,
    why: [
      "A head makes one score per key, not one per head.",
      "The count follows the keys, not the dimension {{d}}.",
      "One query is compared with each of the 4 keys, giving 4 scores.",
      "Sixteen is the count for all 4 queries together, not for one.",
    ],
  },
  {
    q: "For $pos$ = 2 and $d_{model}$ = 4, which is the first positional encoding value (in radians)?",
    options: [
      "0",
      "$\\sin 2$ = 0.9093",
      "$\\sin 0.02$ = 0.0200",
      "$\\cos 2$ = -0.4161",
    ],
    answer: 1,
    why: [
      "The first pair uses $10000^0 = 1$, so the angle is not zero.",
      "The first pair has divisor 1, so the angle is $2$ radians and the sine is $0.9093$.",
      "0.02 is the angle of the second pair, not the first.",
      "$\\cos 2$ is the second value of the first pair, not the first.",
    ],
  },
];
