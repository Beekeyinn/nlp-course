// 4.2.2 Scaled dot-product attention. Plain data, no DOM. Numbers in text are listed in data.computed.
// Hand-rounded and exact outputs are both shown on purpose (DECISIONS.md D1).
const T = String.raw;

export const subject = {
  id: "u4-2-2",
  title: "Scaled dot-product attention",
  theory: [
    {
      label: "Five steps",
      points: [
        "Project, compare, scale, normalise, aggregate.",
        "Scores are dot products of every query with every key, divided by $\\sqrt{d_k}$.",
        "A row-wise softmax turns each row of scores into shares, and the shares blend the values.",
      ],
      formula: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V}`,
      inWords: "score every query against every key, shrink by $\\sqrt{d_k}$, block forbidden pairs with M, turn each row into shares that add up to 1, then blend the value rows with those shares.",
      pitfalls: [
        {
          lead: "Another common notation",
          text: "Some texts put tokens in columns and fold $1/\\sqrt{D}$ into the weights. This site uses rows and an explicit $\\sqrt{d_k}$.",
        },
      ],
      figure: "Five labelled boxes in a row (Project, Compare, Scale+mask, Normalise, Aggregate) with a packet carrying the matrix shapes; Q blue, K orange, V green, weights purple.",
    },
    {
      label: "Worked example: scores and weights",
      points: [
        "Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]], $d_k$ = 2.",
        "Scores QKᵀ = [2,1]. Divide by √2 = 1.4142: [1.4142,0.7071].",
        "Softmax gives the weights [0.6698,0.3302].",
      ],
      formula: T`\attn{a}_1=\dfrac{e^{1.4142}}{e^{1.4142}+e^{0.7071}}=0.6698,\qquad \attn{a}_2=0.3302`,
      inWords: "the larger score takes the larger share, and the two shares add up to 1.",
      pitfalls: [
        {
          lead: "The rows of K are the keys.",
          text: "Scores are QKᵀ. With K = [[1,0],[0,1]] the first key is [1,0]. Using K without the transpose mixes up the keys when K is not symmetric.",
        },
        {
          lead: "Softmax runs over keys.",
          text: "Each query row of weights adds up to 1. Weights that add to something else mean softmax was taken down a column or skipped.",
        },
      ],
      figure: "The two scores as bars; after scaling the bars shrink; the softmax turns them into two purple shares 0.6698 and 0.3302 that fill one bar of length 1.",
    },
    {
      label: "Worked example: the output",
      points: [
        "Output = 0.6698·[3,2] + 0.3302·[1,4] = [2.3396,2.6604] when the weights are rounded to 4 decimals first, as a student does by hand.",
        "Exact arithmetic gives [2.3395,2.6605].",
        "Both are right to within 0.001.",
      ],
      formula: T`z=\attn{a}_1\,\v{v}_1+\attn{a}_2\,\v{v}_2`,
      inWords: "multiply each value row by its weight and add the rows.",
      pitfalls: [
        {
          lead: "Round the weights to 4 decimals, not 2.",
          text: "Weights of 0.67 and 0.33 give an output of [2.34,2.66], which is off by more than 0.001. Keep 4 decimals, then multiply by V.",
        },
        {
          lead: "Hand value and exact value differ in the last digit",
          text: "The hand value [2.3396,2.6604] comes from rounding the weights before multiplying by V; exact arithmetic gives [2.3395,2.6605]. Show your method and give the hand value; either is within 0.001.",
        },
      ],
      figure: "Two green value rows scaled by purple weights and summed; the hand-rounded result and the exact result shown side by side, differing in the last digit.",
    },
    {
      label: "Why divide by √dₖ",
      points: [
        "If the entries of q and k are independent with mean 0 and variance 1, then q·k has variance $d_k$.",
        "For $d_k$ = 64 the scores have a standard deviation of 8, so one score often towers over the others.",
        "Dividing by $\\sqrt{d_k}$ brings the variance back to 1.",
      ],
      formula: T`\operatorname{Var}(\q{q}\cdot\k{k})=\sum_{i=1}^{d_k}\operatorname{Var}(q_ik_i)=d_k\;\Rightarrow\;\operatorname{Var}\!\left(\dfrac{\q{q}\cdot\k{k}}{\sqrt{d_k}}\right)=1`,
      inWords: "adding $d_k$ independent unit-variance terms gives variance $d_k$; dividing by $\\sqrt{d_k}$ gives variance 1 again.",
      figure: "Two histograms of scores for $d_k$ = 64 from the same random draws: wide (spread 8) before scaling, narrow (spread 1) after.",
    },
    {
      label: "What goes wrong without it",
      points: [
        "Large scores saturate softmax: scores [8,0] give weights [0.9997,0.0003].",
        "The slope of a weight is a(1-a), here 0.0003, so almost no gradient flows back and learning stalls.",
        "Scaling keeps softmax where it still responds.",
      ],
      formula: T`\dfrac{\partial a_i}{\partial z_j}=a_i(\delta_{ij}-a_j)`,
      inWords: "when one weight is near 1 or near 0, this slope is near 0, so no learning signal gets through.",
      pitfalls: [
        {
          lead: "At $d_k$ = 2 scaling changes little.",
          text: "Without it this example gives weights [0.7311,0.2689], close to [0.6698,0.3302]. The effect grows with $d_k$; explain why in words; the number alone will not show it.",
        },
      ],
      figure: "Curve of the weight a against the score gap with its slope a(1-a) below it; the slope is large near gap 0 and almost flat at gap 8.",
    },
    {
      label: "Why √dₖ and not dₖ",
      points: [
        "Variance $d_k$ means a spread of $\\sqrt{d_k}$, so $\\sqrt{d_k}$ is the right divisor.",
        "Dividing by $d_k$ over-shrinks: here it gives weights [0.6225,0.3775], flatter than the correct [0.6698,0.3302].",
      ],
      pitfalls: [
        {
          lead: "Divide by $\\sqrt{d_k}$, not $d_k$.",
          text: "Here $d_k$ = 2, so the divisor is 1.4142, not 2. Dividing by $d_k$ gives weights [0.6225,0.3775] and a wrong answer.",
        },
      ],
      figure: "Three weight bars for the same scores: no scaling [0.7311,0.2689], divide by $\\sqrt{d_k}$ [0.6698,0.3302], divide by $d_k$ [0.6225,0.3775].",
    },
    {
      label: "Matrix form: two queries",
      points: [
        "With n queries, QKᵀ is a table with one row per query, and softmax runs along each row.",
        "Take Q = K = [[1,0],[0,1]] and V = [[2,0],[0,4]].",
        "Then A = [[0.6698,0.3302],[0.3302,0.6698]] and Z = [[1.3395,1.3210],[0.6605,2.6790]].",
      ],
      pitfalls: [
        {
          lead: "Another common print rounds earlier",
          text: "Rounding the weights to 3 decimals (0.670 and 0.330) prints the output as [1.340,1.320] and [0.660,2.680]. Exact values are [1.3395,1.3210] and [0.6605,2.6790].",
        },
      ],
      figure: "Two query rows, two key columns: a 2 by 2 weight grid in purple, then each output row built from the green value rows.",
    },
  ],
  exam: [
    {
      prompt: "Worked example: attention with two keys. (10 marks)",
      parts: [
        {
          ask: "Explain why transformers use scaled dot-product attention instead of simple dot-product attention, and the role of the scaling factor $\\sqrt{d_k}$.",
          marks: 4,
          answer:
            "If the entries of q and k have mean 0 and variance 1, q·k has variance $d_k$, so scores grow like $\\sqrt{d_k}$. Large scores push softmax into saturation: one weight near 1, the others near 0. Dividing by $\\sqrt{d_k}$ restores variance 1, so softmax stays sensitive.",
        },
        {
          ask: "Explain the effect of the scaling factor on gradient stability.",
          marks: 2,
          answer:
            "The softmax slope is $a_i$(δ_ij − $a_j$). In saturation it is near 0, so the gradient vanishes and learning stalls. Scaling keeps the weights away from 0 and 1 so gradients stay usable.",
        },
        {
          ask: "Given Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]], $d_k$ = 2, compute the scores, the scaled scores and the attention weights.",
          marks: 2,
          answer: "Scores [2,1]. Scaled [1.4142,0.7071]. Weights [0.6698,0.3302].",
        },
        {
          ask: "Compute the attention output.",
          marks: 2,
          answer: "Output = 0.6698·[3,2] + 0.3302·[1,4] = [2.3396,2.6604] with weights rounded to 4 decimals (exact arithmetic gives [2.3395,2.6605]).",
        },
      ],
    },
    {
      prompt: "Scaled attention with other numbers. (10 marks)",
      parts: [
        {
          ask: "What goes wrong if the scores are not scaled when $d_k$ is large? Give two effects.",
          marks: 4,
          answer: "Scores become large, so softmax saturates: one weight near 1 and the rest near 0. The slope a(1−a) is then near 0, so gradients vanish. Attention also becomes nearly a hard choice of one token, which is hard to train.",
        },
        {
          ask: "Given Q = [1,3], K = [[1,0],[0,1]], V = [[2,1],[4,3]], $d_k$ = 2, compute the scores and the scaled scores.",
          marks: 2,
          answer: "Scores QKᵀ = [1,3]. Scaled by √2: [0.7071,2.1213].",
        },
        {
          ask: "Compute the weights and the output.",
          marks: 4,
          answer: "Weights [0.1956,0.8044]. Output = 0.1956·[2,1] + 0.8044·[4,3] = [3.6088,2.6088] with weights rounded first (exact arithmetic gives [3.6089,2.6089]).",
        },
      ],
    },
    {
      prompt: "Two queries at once: Alice and smiles. (10 marks)",
      parts: [
        {
          ask: "Given Q = K = [[1,0],[0,1]], V = [[2,0],[0,4]] and $d_k$ = 2, compute the score matrix QKᵀ and the scaled scores.",
          marks: 3,
          answer: "QKᵀ = [[1,0],[0,1]]. Scaled by √2: [[0.7071,0],[0,0.7071]].",
        },
        {
          ask: "Compute the weight matrix A.",
          marks: 3,
          answer: "Row 1: softmax([0.7071,0]) = [0.6698,0.3302]. Row 2 is symmetric: [0.3302,0.6698]. Each row adds up to 1.",
        },
        {
          ask: "Compute Z = AV.",
          marks: 4,
          answer: "z₁ = 0.6698·[2,0] + 0.3302·[0,4] = [1.3395,1.3210]. z₂ = 0.3302·[2,0] + 0.6698·[0,4] = [0.6605,2.6790]. (Rounding the weights to 3 decimals prints [1.340,1.320] and [0.660,2.680].)",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain why transformers use scaled dot-product attention instead of simple dot-product attention. Discuss the role of the scaling factor $\\sqrt{d_k}$ and its effect on gradient stability. Compute the attention output, given Q = [2,1], K = [[1,0],[0,1]], V = [[3,2],[1,4]], $d_k$ = 2.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Attention gives each token a weighted blend of value vectors, with weights set by how well its query matches each key. In scaled dot-product attention the match score is the dot product q·k divided by $\\sqrt{d_k}$.",
        earn: "1 mark for the weighted-blend idea. 1 mark for dot-product scores divided by $\\sqrt{d_k}$.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)\v{V}`,
        inWords: "score, scale by $\\sqrt{d_k}$, softmax each row, blend the values.",
        answer: "Attention(Q,K,V) = softmax(QKᵀ/$\\sqrt{d_k}$) V.",
        earn: "1 mark for softmax of the scaled scores. 1 mark for multiplying by V and naming $d_k$.",
      },
      {
        name: "Why $\\sqrt{d_k}$",
        marks: 3,
        answer:
          "If the entries of q and k are independent with mean 0 and variance 1, then Var(q·k) = $d_k$, so scores grow like $\\sqrt{d_k}$. Large scores push softmax into saturation: one weight near 1, the rest near 0. The softmax slope $a_i$(δ_ij − $a_j$) is then near 0, so the gradient vanishes and learning stalls. Dividing by $\\sqrt{d_k}$ brings the variance back to 1, keeps softmax sensitive and gradients usable.",
        earn: "1 mark for Var(q·k) = $d_k$. 1 mark for saturation and the vanishing gradient. 1 mark for $\\sqrt{d_k}$ restoring unit variance and stable gradients.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "$d_k$ = 2. Scores QKᵀ = [2,1]. Scaled by √2 = 1.4142: [1.4142,0.7071]. Softmax: [0.6698,0.3302]. Output = weights·V = [2.3396,2.6604] (exact value [2.3395,2.6605]).",
        earn: "1 mark for the weights. 1 mark for the output within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Scaling by $\\sqrt{d_k}$ keeps scores at unit scale, so softmax stays out of saturation and training gradients stay stable.",
        earn: "1 mark for linking $\\sqrt{d_k}$ to gradient stability.",
      },
    ],
    mistakes: [
      "Dividing by $d_k$ instead of $\\sqrt{d_k}$.",
      "Writing the formula but not saying why: 'for stability' alone earns nothing without the variance argument.",
      "Forgetting that the rows of K are the keys, so the scores are QKᵀ.",
      "Leaving softmax out, or not normalising so the weights add up to 1.",
      "Quoting weights rounded to 2 decimals, so the output is off by more than 0.001.",
    ],
  },
  data: {
    examples: {
      q1: { Q: [2, 1], K: [[1, 0], [0, 1]], V: [[3, 2], [1, 4]] },
      var1: { Q: [1, 3], K: [[1, 0], [0, 1]], V: [[2, 1], [4, 3]] },
      alice: { Q: [[1, 0], [0, 1]], K: [[1, 0], [0, 1]], V: [[2, 0], [0, 4]] },
      scale: { dk: 64, big: [8, 0] },
    },
    computed: {
      q1Scores: "attention(q1.Q, q1.K, q1.V).scores",
      q1Scaled: "attention(q1.Q, q1.K, q1.V).scaled",
      q1Weights: "attention(q1.Q, q1.K, q1.V).weights",
      q1OutputExact: "attention(q1.Q, q1.K, q1.V).output",
      q1OutputHand: "attention(q1.Q, q1.K, q1.V, { roundDigits: 4 }).output",
      q1Unscaled: "attention(q1.Q, q1.K, q1.V, { scale: false }).weights",
      q1DividedByDk: "scoresToWeights([2, 1], 2, { scale: false, temperature: 2 }).weights",
      sqrtDk64: "Math.sqrt(scale.dk)",
      bigWeights: "softmax(scale.big)",
      bigSlope: "softmaxJacobian(softmax(scale.big))[0][0]",
      var1Scores: "attention(var1.Q, var1.K, var1.V).scores",
      var1Scaled: "attention(var1.Q, var1.K, var1.V).scaled",
      var1Weights: "attention(var1.Q, var1.K, var1.V).weights",
      var1OutputExact: "attention(var1.Q, var1.K, var1.V).output",
      var1OutputHand: "attention(var1.Q, var1.K, var1.V, { roundDigits: 4 }).output",
      aliceScaled: "attention(alice.Q, alice.K, alice.V).scaled",
      aliceWeights: "attention(alice.Q, alice.K, alice.V).weights",
      aliceOutputExact: "attention(alice.Q, alice.K, alice.V).output",
      aliceOutput3dp: "attention(alice.Q, alice.K, alice.V, { roundDigits: 3 }).output",
      hand2dp: "attention(q1.Q, q1.K, q1.V, { roundDigits: 2 }).output",
    },
    steps: [
      { label: "Compare", caption: "Dot the query with each key: scores [2, 1].", latex: T`S=\q{Q}\k{K}^{\top}`, values: ["q1Scores"], highlight: "score bars" },
      { label: "Scale", caption: "Divide by the square root of $d_k$ = 2, which is 1.4142.", latex: T`S/\sqrt{d_k}`, values: ["q1Scaled"], highlight: "score bars" },
      { label: "Normalise", caption: "Softmax turns the scaled scores into weights that add up to 1.", latex: T`\attn{A}=\mathrm{softmax}(S/\sqrt{d_k})`, values: ["q1Weights"], highlight: "weight bar" },
      { label: "Blend (hand method)", caption: "Round the weights to 4 decimals, then multiply by V, as on paper.", latex: T`z=0.6698\,\v{v}_1+0.3302\,\v{v}_2`, values: ["q1OutputHand"], highlight: "output" },
      { label: "Blend (exact)", caption: "Unrounded weights give the exact output, one digit different.", latex: T`z=\attn{A}\v{V}`, values: ["q1OutputExact"], highlight: "output" },
    ],
  },
};
