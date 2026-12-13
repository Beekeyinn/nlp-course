// 4.2.5 Attention maps and heatmaps. Plain data, no DOM. Numbers in text are listed in data.computed.
// General heatmap material (confusion, correlation scales) is Unit 8; this page covers the attention map and the heatmap concept.
const T = String.raw;

export const subject = {
  id: "u4-2-5",
  title: "Attention maps and heatmaps",
  theory: [
    {
      label: "A map is a table of weights",
      points: [
        "An attention map is the weight matrix A drawn as a heatmap: one coloured cell for each query-key pair.",
        "Row i is token i asking, column j is token j answering, and a darker cell means more of j flows into i.",
        "The colour is purple, the weight colour on this site.",
      ],
      pitfalls: [
        {
          lead: "Rows are queries.",
          text: "Row 3 of the map belongs to the token it. Reading down a column instead of along a row answers a different question: who attends to this token.",
        },
        {
          lead: "Another common table puts classes on the rows",
          text: "A confusion matrix puts the true class on the rows. Always read the axis labels first.",
        },
      ],
      figure: "A 3 by 3 grid with token names on both axes; cells filled with purple from pale (0) to deep (1); a legend bar from 0 to 1 beside it.",
    },
    {
      label: "Each row adds up to 1",
      points: [
        "Softmax runs along each query row, so every row of the map sums to 1.",
        "Read a row left to right as how one token splits its attention.",
        "The brightest cell in the row is the token it looks at most.",
      ],
      formula: T`\sum_{j}\attn{A}_{ij}=1\quad\text{for every row }i`,
      inWords: "every query has one unit of attention to share out among the keys.",
      figure: "One row highlighted, its three cells shown as segments of a bar that always fills to exactly 1.",
    },
    {
      label: "Worked example: it looks at dog",
      points: [
        "Tokens dog, barked, it with Q = [[1,0],[0,1],[2,0]] and K = [[1,0],[0,1],[0.5,0.5]], $d_k$ = 2.",
        "Row 3 (it): scores [2, 0, 1], weights [0.5760, 0.1400, 0.2840].",
        "The brightest cell is dog, 0.5760, so the model reads it mostly from dog. These rows are chosen by hand, not trained.",
      ],
      figure: "The 3 by 3 map with row 3 outlined; an arc from it to dog drawn thick and arcs to barked and it thin, matching the weights.",
    },
    {
      label: "Rows add to 1, columns do not",
      points: [
        "The full map is [[0.4555, 0.2246, 0.3199], [0.2246, 0.4555, 0.3199], [0.5760, 0.1400, 0.2840]]. Rows sum to 1.",
        "Columns sum to [1.2561, 0.8202, 0.9237]: a column total says how much attention the whole sentence pays to that token.",
        "All cells add up to 3, the number of tokens.",
      ],
      pitfalls: [
        {
          lead: "Rows sum to 1; columns need not.",
          text: "If a row does not add up to 1, softmax was skipped or taken down the column. Column sums are not constrained: here they are 1.2561, 0.8202 and 0.9237.",
        },
      ],
      figure: "The map with row sums (all 1) printed at the right and column sums printed under it; the largest column total, dog, outlined.",
    },
    {
      label: "Shapes of maps",
      points: [
        "Self-attention gives a square map.",
        "A causal decoder has zeros above the diagonal (a lower triangle).",
        "Cross-attention gives a rectangle: rows are target tokens, columns are source tokens.",
        "Multi-head attention gives one map per head, and averaging them hides their different patterns.",
      ],
      figure: "Four small maps in a row: square, lower-triangular, rectangular (3 rows by 4 columns) and a stack of three head maps.",
    },
    {
      label: "A heatmap in general",
      points: [
        "A heatmap draws each cell of a matrix as a colour, so size is seen at a glance.",
        "Use one hue from pale to deep for amounts such as attention, and two hues meeting at a blank middle for values around 0 such as correlations.",
        "Always show the legend and print the numbers.",
      ],
      formula: T`t_{ij}=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}_{ij}=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}`,
      inWords: "find how far the value sits between the smallest and the largest, then go that share of the way from the low colour to the high colour.",
      pitfalls: [
        {
          lead: "No legend, no meaning.",
          text: "The same colour can mean 0.5 on one map and 0.05 on another. State whether the scale is fixed from 0 to 1 or fitted to the data, and print the numbers.",
        },
        {
          lead: "Do not use a diverging scale for weights.",
          text: "Weights run from 0 to 1 and have no natural middle. A blank middle at 0.5 would paint a weight of 0.5 as nothing. An embedding heatmap, by contrast, often uses a diverging bar such as -0.2 to +0.2.",
        },
      ],
      figure: "A value strip from 0.14 to 0.576 mapped to a colour bar; one cell and its legend position linked by a line. Other uses (confusion, correlation, embeddings) shown as three tiny thumbnails.",
    },
    {
      label: "Evidence, not explanation",
      points: [
        "A bright cell shows where weight went, not why the model decided.",
        "Different weights can give the same output, later layers mix everything again, and one head is a small slice.",
        "Treat a map as a clue and test it with gradients or by changing the input.",
      ],
      pitfalls: [
        {
          lead: "Do not read attention as a reason.",
          text: "The map shows where weight went. It does not prove which words caused the answer. Say evidence, not explanation.",
        },
      ],
      figure: "Two different maps with the same output vector beside them; a caption: same answer, different pictures.",
    },
  ],
  exam: [
    {
      prompt: "Reading an attention map. (10 marks)",
      parts: [
        {
          ask: "Tokens dog, barked, it. Q = [[1,0],[0,1],[2,0]], K = [[1,0],[0,1],[0.5,0.5]], $d_k$ = 2. Compute the scores of the query it (row 3) against the three keys.",
          marks: 3,
          answer: "Scores = [2·1 + 0·0, 2·0 + 0·1, 2·0.5 + 0·0.5] = [2, 0, 1].",
        },
        {
          ask: "Compute the attention weights of row 3.",
          marks: 4,
          answer: "Scaled by √2: [1.4142, 0, 0.7071]. Softmax: [0.5760, 0.1400, 0.2840]. They add up to 1.",
        },
        {
          ask: "Which token does it attend to most, and what colour pattern would row 3 of the heatmap show?",
          marks: 3,
          answer: "dog, with weight 0.5760. In the heatmap the cell (it, dog) is the deepest purple of the row, (it, it) is middle, (it, barked) is palest.",
        },
      ],
    },
    {
      prompt: "Completing and reading a map. (10 marks)",
      parts: [
        {
          ask: "A 3 by 3 attention map has rows [0.7, 0.2, 0.1], [0.1, 0.8, a] and [0.3, b, 0.4]. Find a and b, and explain how you know.",
          marks: 4,
          answer: "Each row of an attention map sums to 1. Row 2: a = 1 − 0.1 − 0.8 = 0.1. Row 3: b = 1 − 0.3 − 0.4 = 0.3.",
        },
        {
          ask: "Compute the column sums and say whether they must equal 1.",
          marks: 3,
          answer: "Column sums: 0.7 + 0.1 + 0.3 = 1.1, 0.2 + 0.8 + 0.3 = 1.3, 0.1 + 0.1 + 0.4 = 0.6. They need not equal 1; only the rows are normalised. The total is 3.",
        },
        {
          ask: "Which token does token 1 attend to most, and which token receives the most attention overall?",
          marks: 3,
          answer: "Token 1 attends most to itself (0.7). Token 2 has the largest column sum, 1.3, so it receives the most attention overall.",
        },
      ],
    },
    {
      prompt: "Heatmaps: concept and reading an attention map. (10 marks)",
      parts: [
        {
          ask: "Describe the concept of a heatmap.",
          marks: 3,
          answer:
            "A heatmap is a matrix of numbers drawn as a grid of coloured cells. Each value is rescaled to a position between 0 and 1 and mapped to a colour between a low colour and a high colour, so intensity is seen at a glance. A legend shows the colour-to-number scale.",
        },
        {
          ask: "Give applications of heatmaps in representing data intensity or relationships.",
          marks: 4,
          answer:
            "Confusion matrices (class against predicted class), correlation or cosine-similarity matrices (relationships between features or words), word-embedding values (words against dimensions) and attention maps (query token against key token, each row adding up to 1). Intensity is shown by colour strength; relationships by which cells are bright.",
        },
        {
          ask: "Explain how an attention heatmap is read, and its limit.",
          marks: 3,
          answer:
            "Rows are query tokens and columns are key tokens; the brightest cell in a row is the token it attends to most, and every row sums to 1. The limit: a map shows where weight went, not why the model decided, so it is evidence, not explanation.",
        },
      ],
    },
  ],
  trainer: {
    question: "Describe the concept of a heatmap and its applications in representing data intensity or relationships.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "A heatmap draws the cells of a matrix as colours, so that large and small values can be seen without reading the numbers. A legend ties each colour back to a value.",
        earn: "1 mark for matrix drawn as colours. 1 mark for the legend or scale.",
      },
      {
        name: "How the colour is chosen",
        marks: 2,
        tex: T`t_{ij}=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}_{ij}=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}`,
        inWords: "rescale each value to between 0 and 1, then blend the low and high colours by that amount.",
        answer: "Each value is rescaled to t between 0 and 1 and mapped to a blend of a low colour and a high colour. A one-hue scale fits amounts; a two-hue diverging scale fits values around a middle such as 0.",
        earn: "1 mark for rescaling to 0 to 1. 1 mark for mapping to colours and naming a scale type.",
      },
      {
        name: "Applications",
        marks: 3,
        answer:
          "Intensity: counts and weights, for example word frequencies or attention weights. Relationships: a correlation or cosine-similarity matrix shows which features or words go together; a confusion matrix shows which classes are mistaken for which; an embedding heatmap shows words against dimensions.",
        earn: "1 mark for intensity. 1 mark for relationships. 1 mark for at least two named applications.",
      },
      {
        name: "Worked example",
        marks: 2,
        answer:
          "In an attention map the rows are query tokens and the columns key tokens. For dog, barked, it the row of it is [0.5760, 0.1400, 0.2840]: the deepest cell is dog, so it attends mostly to dog. Every row adds up to 1.",
        earn: "1 mark for rows as queries and columns as keys. 1 mark for reading one row with numbers.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Heatmaps turn a matrix into a picture of intensity and relationship; always show the legend, and treat attention maps as evidence, not explanation.",
        earn: "1 mark for the legend or the limit on attention.",
      },
    ],
    mistakes: [
      "Describing a heatmap as only a geographic or temperature map. The concept is any matrix drawn as colours.",
      "Giving applications without saying what the rows and columns are.",
      "Forgetting the legend, so the colours have no scale.",
      "Reading down a column when the question is about one token's attention. Rows are queries.",
      "Claiming a bright attention cell explains the model's decision.",
    ],
  },
  data: {
    examples: {
      map: {
        tokens: ["dog", "barked", "it"],
        Q: [[1, 0], [0, 1], [2, 0]],
        K: [[1, 0], [0, 1], [0.5, 0.5]],
        V: [[1, 0], [0, 1], [1, 1]],
      },
      partial: { rows: [[0.7, 0.2, 0.1], [0.1, 0.8, null], [0.3, null, 0.4]] },
    },
    computed: {
      row3Scores: "attention(map.Q, map.K, map.V).scores[2]",
      row3Scaled: "attention(map.Q, map.K, map.V).scaled[2]",
      row3Weights: "attention(map.Q, map.K, map.V).weights[2]",
      mapWeights: "attention(map.Q, map.K, map.V).weights",
      mapRowSums: "rowSums(attention(map.Q, map.K, map.V).weights)",
      mapColSums: "[0, 1, 2].map((j) => attention(map.Q, map.K, map.V).weights.reduce((t, r) => t + r[j], 0))",
      mapTotal: "attention(map.Q, map.K, map.V).weights.flat().reduce((t, x) => t + x, 0)",
      missingA: "1 - partial.rows[1][0] - partial.rows[1][1]",
      missingB: "1 - partial.rows[2][0] - partial.rows[2][2]",
      partialFilled: "partial.rows.map((r) => r.map((x) => x ?? 1 - r.reduce((t, y) => t + (y ?? 0), 0)))",
      partialColSums: "[0, 1, 2].map((j) => partial.rows.map((r) => r.map((x) => x ?? 1 - r.reduce((t, y) => t + (y ?? 0), 0))).reduce((t, r) => t + r[j], 0))",
    },
    steps: [
      { label: "Score", caption: "Dot the query it, [2, 0], with each key: scores [2, 0, 1].", latex: T`S_{3j}=\q{q}_3\cdot\k{k}_j`, values: ["row3Scores"], highlight: "row 3 of the score grid" },
      { label: "Scale", caption: "Divide by the square root of $d_k$ = 2.", latex: T`S/\sqrt{d_k}`, values: ["row3Scaled"], highlight: "row 3" },
      { label: "Normalise", caption: "Softmax: row 3 becomes [0.5760, 0.1400, 0.2840], which adds up to 1.", latex: T`\attn{A}_{3j}=\mathrm{softmax}(S_{3j}/\sqrt{d_k})`, values: ["row3Weights"], highlight: "row 3 of the weight grid" },
      { label: "Colour", caption: "Draw each weight as purple from pale (0) to deep (1); dog is deepest.", latex: T`\text{colour}=(1-t)\,c_{\text{low}}+t\,c_{\text{high}}`, values: ["mapWeights"], highlight: "whole map" },
      { label: "Read", caption: "Sum each row (1 each) and each column (total attention received).", latex: T`\textstyle\sum_j\attn{A}_{ij}=1`, values: ["mapRowSums", "mapColSums"], highlight: "row and column sums" },
    ],
  },
};
