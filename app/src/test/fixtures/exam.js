// Exam and Practise fixtures, shaped like js/units/u4/text/u4-2-2.js: maths in ask/answer, a "(N marks)" tail,
// numeric parts with a check (steps with {{key}} and $...$), a nested expected list, and a 4-part trainer with tex and inWords.
const T = String.raw;

// Numbers the checks compare against. Steps fill from the scalar keys; expected lists come from out and scaled.
export const examValues = {
  dk: 2,
  s1: 2,
  s2: 1,
  w1: 0.6698,
  w2: 0.3302,
  out: [2.3395, 2.6605],
  scaled: [[0.7071, 0], [0, 0.7071]],
};

export const examItems = [
  {
    prompt: "Worked example: attention with two keys. (10 marks)",
    parts: [
      {
        ask: "Explain why scaled dot-product attention divides the scores by $\\sqrt{d_k}$.",
        marks: 4,
        answer: "If q and k have mean 0 and variance 1, then $\\operatorname{Var}(q\\cdot k)=d_k$, so scores grow like $\\sqrt{d_k}$.",
      },
      {
        ask: "Given Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]] and $d_k$ = {{dk}}, compute the attention output $z$.",
        marks: 2,
        answer: "Output [2.3396, 2.6604] with weights rounded to 4 decimals first (exact arithmetic gives [2.3395, 2.6605]).",
        check: {
          label: "Output $z$, two numbers",
          expectedKey: "out",
          tol: 1e-3,
          steps: ["Scores $QK^{\\top}$ = [{{s1}}, {{s2}}].", "Weights $a_1$ = {{w1}}, $a_2$ = {{w2}}."],
        },
      },
      {
        ask: "Name the step that turns each row of scores into weights.",
        marks: 2,
        answer: "The row-wise softmax, so each row of weights adds up to 1.",
      },
      {
        ask: "Say which matrix holds the keys in $QK^{\\top}$.",
        marks: 2,
        answer: "The rows of K are the keys, so the scores are $QK^{\\top}$.",
      },
    ],
  },
  {
    prompt: "Scaled attention with other numbers. (10 marks)",
    parts: [
      {
        ask: "What goes wrong if the scores are not scaled when $d_k$ is large? Give two effects.",
        marks: 4,
        answer: "Softmax saturates, so one weight is near 1. The slope $a(1-a)$ is near 0 and gradients vanish.",
      },
      {
        ask: "Scale the score matrix $QK^{\\top}/\\sqrt{d_k}$ for $Q = K = [[1,0],[0,1]]$ and $d_k$ = {{dk}}, row by row.",
        marks: 3,
        answer: "Scaled by $\\sqrt{2}$: [[0.7071, 0], [0, 0.7071]].",
        check: {
          label: "Scaled scores, row by row",
          expectedKey: "scaled",
          tol: 1e-3,
          steps: ["Unscaled scores are the identity matrix."],
        },
      },
      {
        ask: "Compute the weights from the scaled scores.",
        marks: 3,
        answer: "Row 1 is softmax([0.7071, 0]) = [0.6698, 0.3302]. Row 2 is symmetric.",
      },
    ],
  },
  {
    prompt: "Two queries at once: Alice and smiles. (10 marks)",
    parts: [
      {
        ask: "Compute the score matrix $QK^{\\top}$ for $Q = K = [[1,0],[0,1]]$.",
        marks: 3,
        answer: "$QK^{\\top}$ = [[1,0],[0,1]].",
      },
      {
        ask: "Compute the weight matrix $A$ with $d_k$ = {{dk}}.",
        marks: 3,
        answer: "Each row is a softmax over the scaled scores. Each row adds up to 1.",
      },
      {
        ask: "Compute $Z = AV$ for $V = [[2,0],[0,4]]$.",
        marks: 4,
        answer: "z1 = 0.6698·[2,0] + 0.3302·[0,4] = [1.3395, 1.3210].",
      },
    ],
  },
];

export const practiseTrainer = {
  question:
    "Explain why transformers use scaled dot-product attention. Compute the attention output, given Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]] and $d_k$ = {{dk}}.",
  marks: 10,
  parts: [
    {
      name: "Definition",
      marks: 2,
      answer: "Attention gives each token a weighted blend of value vectors, with weights from query-key scores divided by $\\sqrt{d_k}$.",
      earn: "1 mark for the weighted blend. 1 mark for scores divided by $\\sqrt{d_k}$.",
    },
    {
      name: "Formula",
      marks: 2,
      tex: T`\mathrm{Attention}(Q,K,V)=\mathrm{softmax}\!\left(\dfrac{QK^{\top}}{\sqrt{d_k}}\right)V`,
      inWords: "score, scale by $\\sqrt{d_k}$, softmax each row, blend the values.",
      answer: "Attention(Q,K,V) = softmax(QKᵀ/$\\sqrt{d_k}$) V.",
      earn: "1 mark for softmax of the scaled scores. 1 mark for multiplying by V.",
    },
    {
      name: "Why $\\sqrt{d_k}$", // copy of u4-2-2.js: maths in the part name
      marks: 3,
      answer: "Var(q·k) = $d_k$, so scores grow like $\\sqrt{d_k}$. Large scores saturate softmax and the gradient vanishes.",
      earn: "1 mark for Var(q·k) = $d_k$. 1 mark for saturation. 1 mark for dividing by $\\sqrt{d_k}$.",
    },
    {
      name: "Worked numeric",
      marks: 3,
      answer: "Scores [2,1]. Scaled [1.4142,0.7071]. Weights [0.6698,0.3302]. Output [2.3396,2.6604] (exact [2.3395,2.6605]).",
      earn: "1 mark for the weights. 2 marks for the output within 0.001.",
    },
  ],
  mistakes: [
    "Dividing by $d_k$ instead of $\\sqrt{d_k}$.",
    "Quoting weights rounded to 2 decimals, so the output is off by more than 0.001.",
    "Writing the formula but not saying why.",
  ],
};
