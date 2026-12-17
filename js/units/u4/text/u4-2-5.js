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
        "The colour is purple, the colour that always marks attention weights.",
      ],
      pitfalls: [
        {
          lead: "Rows are queries.",
          text: "Row 3 of the map belongs to the token it. Reading down a column instead of along a row answers a different question: who attends to this token.",
        },
        {
          lead: "Another common table puts classes on the rows",
          text: "A confusion matrix usually puts the true class on the rows, but some books and libraries swap them. Always read the axis labels first.",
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
      symbols: [
        { sym: "$\\sum_{j}, \\sum_{l}$", means: "add up over every key" },
        { sym: "$\\attn{A}_{ij}$", means: "attention weight from query i to key j" },
        { sym: "$i$", means: "row: the asking token" },
        { sym: "$\\q{q}_i, \\k{k}_j$", means: "query vector of token i and key vector of token j" },
        { sym: "$s_{ij}, s_{il}$", means: "score of query i against key j, or against key l" },
        { sym: "$d_k$", means: "width of each query and key vector" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
      ],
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
      symbols: [
        { sym: "$t_{ij}$", means: "where the value sits between the smallest and largest, from 0 to 1" },
        { sym: "$v_{ij}$", means: "the value in row i, column j" },
        { sym: "$v_{\\min}, v_{\\max}$", means: "smallest and largest value on the scale" },
        { sym: "$\\text{colour}_{ij}$", means: "colour painted in that cell" },
        { sym: "$c_{\\text{low} }, c_{\\text{high} }$", means: "colours for the smallest and largest value" },
      ],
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
      label: "Fixed scale or fitted scale",
      points: [
        "Fixed scale: 0 is always pale and 1 always deep, so a colour always means the same weight.",
        "Fitted scale: the smallest value in the data is pale and the largest deep, so a colour depends on the data.",
        "The row [{{f.row3Weights.0}}, {{f.row3Weights.1}}, {{f.row3Weights.2}}] gives t = [{{f.fitT.0}}, {{f.fitT.1}}, {{f.fitT.2}}] on a fitted scale.",
      ],
      figure: "Not drawn: the scale panel in the Intuition figure shows both rows of t.",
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
          text: "A map does not prove which words caused the answer. Say evidence, not explanation.",
        },
      ],
      figure: "Two different maps with the same output vector beside them; a caption: same answer, different pictures.",
    },
    {
      label: "Remember",
      points: [
        "Rows are queries and add up to 1; a column total can be any size.",
        "Colour t = (v − min) / (max − min); state the scale and print the numbers.",
        "Weights use one hue from pale to deep; values around 0 use two hues.",
        "A bright cell is evidence of where weight went, not an explanation.",
      ],
      figure: "Not drawn: a short revision list.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-2-5.js.
  intuition: {
    text: "Read the map one row at a time. Row 3 is the token {{tokens.2}} asking where to look, and its weights are {{f.row3Weights.0}} for {{tokens.0}}, {{f.row3Weights.1}} for {{tokens.1}} and {{f.row3Weights.2}} for {{tokens.2}}. Deeper purple means a larger share, so {{row3Top}} is the darkest cell in the row. Pick another row and its shares still add up to {{f.row3Sum}}.",
    figure: "The 3 by 3 attention map as a table, each cell purple from pale (0) to deep (1) with its weight printed. Radio buttons pick one token and whether to read along its row or down its column. The chosen line is outlined and labelled, a bar shows its total against the mark at 1, and a spoken summary gives the weights and the total.",
  },
  workItOut: {
    kind: "calc",
    question: T`A sentence has the tokens {{tokens.0}}, {{tokens.1}}, {{tokens.2}}, with $\q{Q}$ = {{m.Q}}, $\k{K}$ = {{m.K}} and $d_k$ = {{dk}}. For the token {{tokens.2}}, find the scores, the scaled scores and the softmax weights to four decimals. Shade each cell on a fixed 0-to-1 scale and name the deepest. Add the row, and total the {{tokens.0}} column over all rows.`,
    steps: [
      {
        label: "Pick the asking token and the keys",
        calc: T`$\q{q}_3$ = [{{Q.2.0}}, {{Q.2.1}}], the token {{tokens.2}}
$\k{k}_1$ = [{{K.0.0}}, {{K.0.1}}] ({{tokens.0}})
$\k{k}_2$ = [{{K.1.0}}, {{K.1.1}}] ({{tokens.1}})
$\k{k}_3$ = [{{K.2.0}}, {{K.2.1}}] ({{tokens.2}})`,
        why: "One row of the map belongs to one asking token, and every token is also a key.",
      },
      {
        label: "Score the query against every key",
        formula: T`s_{ij}=\q{q}_i\cdot\k{k}_j`,
        inWords: "multiply query i by key j entry by entry, then add. Do it for every key.",
        calc: T`$\q{q}_3\cdot\k{k}_1$ = {{Q.2.0}}·{{K.0.0}} + {{Q.2.1}}·{{K.0.1}} = {{row3Scores.0}}
$\q{q}_3\cdot\k{k}_2$ = {{Q.2.0}}·{{K.1.0}} + {{Q.2.1}}·{{K.1.1}} = {{row3Scores.1}}
$\q{q}_3\cdot\k{k}_3$ = {{Q.2.0}}·{{K.2.0}} + {{Q.2.1}}·{{K.2.1}} = {{row3Scores.2}}`,
        why: "A bigger dot product means that key matches the query better.",
      },
      {
        label: "Scale the scores",
        formula: T`\dfrac{s_{ij}}{\sqrt{d_k}}`,
        inWords: "divide every score by the square root of the key size.",
        calc: T`$d_k$ = {{dk}}, so $\sqrt{d_k}$ = {{f.sqrtDk}}
{{row3Scores.0}} / {{f.sqrtDk}} = {{f.row3Scaled.0}}
{{row3Scores.1}} / {{f.sqrtDk}} = {{f.row3Scaled.1}}
{{row3Scores.2}} / {{f.sqrtDk}} = {{f.row3Scaled.2}}`,
        why: "Dividing by the square root of the key size keeps the gaps from growing with it.",
      },
      {
        label: "Turn the row into weights",
        formula: T`\attn{A}_{ij}=\dfrac{e^{s_{ij}/\sqrt{d_k}}}{\sum_{l}e^{s_{il}/\sqrt{d_k}}}`,
        inWords: "raise e to each scaled score in the row, then divide by the row total, so the row adds up to 1.",
        calc: T`$e^{{{f.row3Scaled.0}}}$ = {{f.exps.0}}
$e^{{{f.row3Scaled.1}}}$ = {{f.exps.1}}
$e^{{{f.row3Scaled.2}}}$ = {{f.exps.2}}
sum = {{f.expSum}}
$\attn{a}_1$ = {{f.exps.0}} / {{f.expSum}} = {{f.row3Weights.0}}
$\attn{a}_2$ = {{f.exps.1}} / {{f.expSum}} = {{f.row3Weights.1}}
$\attn{a}_3$ = {{f.exps.2}} / {{f.expSum}} = {{f.row3Weights.2}}`,
        why: "Softmax makes every weight positive and the row adds up to one.",
      },
      {
        label: "Colour each cell",
        formula: T`t_{ij}=\attn{A}_{ij}`,
        inWords: "on a fixed scale from 0 to 1 the shade of a cell is its weight, so a deeper cell means more attention.",
        calc: T`$t$ = weight, on a scale from 0 (pale) to 1 (deep)
{{tokens.0}}: $t$ = {{f.row3Weights.0}}
{{tokens.1}}: $t$ = {{f.row3Weights.1}}
{{tokens.2}}: $t$ = {{f.row3Weights.2}}
deepest cell: {{row3Top}}`,
        why: "The scale is fixed, so the same colour always means the same weight.",
      },
      {
        label: "Read the row and the column",
        formula: T`\sum_{j}\attn{A}_{ij}=1`,
        inWords: "the weights of one row add up to 1. A column has no such rule, so its total can be any size.",
        calc: T`{{f.row3Weights.0}} + {{f.row3Weights.1}} + {{f.row3Weights.2}} = {{f.row3Sum}}
row {{tokens.2}}: most weight on {{row3Top}}
row 1 (q = [{{Q.0.0}}, {{Q.0.1}}]) and row 2 (q = [{{Q.1.0}}, {{Q.1.1}}]) are scored the same way against the same keys: {{tokens.0}} weights {{f.mapWeights.0.0}} and {{f.mapWeights.1.0}}
column {{tokens.0}} over all rows: row 1 {{f.mapWeights.0.0}} + row 2 {{f.mapWeights.1.0}} + row 3 {{f.mapWeights.2.0}} = {{f.mapColSums.0}}`,
        why: "A row always adds up to one, but a column total can be any size, so read along the row.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Dot the query {{tokens.2}}, [{{Q.2.0}}, {{Q.2.1}}], with each key: the scores are {{row3Scores.0}}, {{row3Scores.1}} and {{row3Scores.2}}." },
      { caption: T`Divide by $\sqrt{d_k}$ = {{f.sqrtDk}} to get {{f.row3Scaled.0}}, {{f.row3Scaled.1}} and {{f.row3Scaled.2}}.` },
      { caption: "Softmax turns the row into the weights {{f.row3Weights.0}}, {{f.row3Weights.1}} and {{f.row3Weights.2}}, which add up to {{f.row3Sum}}." },
      { caption: "Draw each weight as purple from pale at zero to deep at one: {{row3Top}} is the deepest cell." },
      { caption: "Add up each row to get {{f.mapRowSums.0}}; each column total is a different size: {{f.mapColSums.0}}, {{f.mapColSums.1}} and {{f.mapColSums.2}}." },
    ],
  },
  check: [
    {
      q: "A row of an attention map reads [0.5, 0.3, ?]. What is the missing weight, and why?",
      options: [
        "0.8, because the missing weight is the sum of the two known weights.",
        "0.2, because each row of attention weights adds up to 1.",
        "0.5, because the largest weight is repeated.",
        "It cannot be known without the keys.",
      ],
      answer: 1,
      why: [
        "Not correct: 0.5 + 0.3 = 0.8 is the weight already placed. The missing weight is what is left to reach 1, so it is not 0.8.",
        "Correct: softmax runs along each query row, so a row adds up to 1, and 1 - 0.5 - 0.3 = 0.2.",
        "Not correct: nothing makes weights repeat. A row only has to add up to 1, and 0.5 + 0.3 + 0.5 = 1.3.",
        "Not correct: you do not need the keys. The row already has to add up to 1, which fixes the missing weight.",
      ],
    },
    {
      q: "In the map for {{tokens.0}}, {{tokens.1}}, {{tokens.2}}, what does reading along the row of {{tokens.2}} tell you?",
      options: [
        "How much attention each other token pays to {{tokens.2}}.",
        "How close {{tokens.2}} is to each other token in meaning.",
        "The chance that each token comes next after {{tokens.2}}.",
        "How {{tokens.2}} splits its attention among all the tokens.",
      ],
      answer: 3,
      why: [
        "Not correct: that is reading down the column, which answers who attends to {{tokens.2}}. A row belongs to the asking token.",
        "Not correct: the weights come from query-key scores in this layer. They do not measure closeness in meaning.",
        "Not correct: attention weights are shares of attention that add up to one. They are not next-word probabilities.",
        "Correct: a row is one query, so its weights {{f.row3Weights.0}}, {{f.row3Weights.1}} and {{f.row3Weights.2}} show how {{tokens.2}} splits its attention, and they add up to {{f.row3Sum}}.",
      ],
    },
    {
      q: "The column of {{tokens.0}} in the map adds up to {{f.mapColSums.0}}, not 1. What does that mean?",
      options: [
        "Nothing is wrong: only rows are normalised, so a column total need not equal 1.",
        "Softmax was taken down the column, so it must be run again until each column adds up to 1.",
        "The whole map should add up to 1, so every weight must be scaled down until it does.",
        "The scores were never divided by $\\sqrt{d_k}$, which is why the column total is off.",
      ],
      answer: 0,
      why: [
        "Correct: softmax runs along each row, so each row adds up to {{f.mapRowSums.0}}, while a column total can be any size. Here it is {{f.mapColSums.0}}.",
        "Not correct: softmax runs along each row, over the keys. Running it down a column would break the row sums instead.",
        "Not correct: each row adds up to 1, so the whole map adds up to the number of tokens, {{n}}, not to 1.",
        "Not correct: scaling changes how sharp each row is, but every row still adds up to 1, so a column total still need not be 1.",
      ],
    },
    {
      q: "The cell for {{tokens.2}} looking at {{tokens.0}} is the deepest in its row, {{f.row3Weights.0}}. What can you safely say?",
      options: [
        "{{tokens.0}} is the reason the model decides about {{tokens.2}}, so the map explains the output.",
        "{{tokens.0}} pays the most attention to {{tokens.2}}, because that cell is the deepest in the row.",
        "{{tokens.2}} puts its largest share on {{tokens.0}}, which is a clue about where its weight went.",
        "{{tokens.2}} and {{tokens.0}} mean the same thing, because their cell is the deepest in the row.",
      ],
      answer: 2,
      why: [
        "Not correct: the map shows where weight went, not why the model decided. Later layers and other heads shape the answer too.",
        "Not correct: this swaps the roles. The row is the asking token, so the cell shows {{tokens.2}} looking at {{tokens.0}}.",
        "Correct: the row is {{tokens.2}} asking, and {{tokens.0}} gets the biggest share, {{f.row3Weights.0}}. That is a clue about where weight went, and it needs testing before it counts as a reason.",
        "Not correct: a large weight means a good query-key match in this layer, not that the two tokens mean the same.",
      ],
    },
    {
      q: T`A row of scores against three keys is [{{input.scores.0}}, {{input.scores.1}}, {{input.scores.2}}] and $d_k$ = {{input.dk}}. After scaling and softmax, what weight does the first key get?`,
      compute: true,
      options: [
        "The weight of the last key instead",
        T`Softmax of the scores divided by $d_k$`,
        T`Softmax of the scores divided by $\sqrt{d_k}$`,
        "Softmax of the raw scores",
      ],
      answer: 2,
      why: [
        "Not correct: this is the last key's weight, {{f.alt.weights.2}}. The first key has the largest score, so it gets the largest weight.",
        T`Not correct: this divides by $d_k$ = {{input.dk}} instead of $\sqrt{d_k}$ = {{alt.sqrtDk}}, which shrinks the gaps too far and flattens the weights.`,
        T`Correct: dividing by $\sqrt{d_k}$ = {{alt.sqrtDk}} gives {{f.alt.scaled.0}}, {{f.alt.scaled.1}} and {{f.alt.scaled.2}}, and softmax of those gives {{f.alt.weights.0}} for the first key.`,
        "Not correct: this skips the scaling, so softmax sees the full gaps and piles too much weight on the first key.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Reading an attention map. (10 marks)",
      parts: [
        {
          ask: "Tokens dog, barked, it. Q = [[1,0],[0,1],[2,0]], K = [[1,0],[0,1],[0.5,0.5]], $d_k$ = 2. Compute the scores of the query it (row 3) against the three keys.",
          marks: 3,
          answer: "1 mark: dot the query [2, 0] with each key. 2 marks: scores = [2·1 + 0·0, 2·0 + 0·1, 2·0.5 + 0·0.5] = [2, 0, 1].",
          check: {
            label: "Scores of it against the three keys (3 numbers)",
            expectedKey: "row3Scores",
            steps: ["Dot the query [{{Q.2.0}}, {{Q.2.1}}] with each key row in turn: multiply the first entries, multiply the second entries, add."],
          },
        },
        {
          ask: "Compute the attention weights of row 3.",
          marks: 4,
          answer: "1 mark: divide by √2 to get [1.4142, 0, 0.7071]. 2 marks: softmax gives [0.5760, 0.1400, 0.2840]. 1 mark: they add up to 1.",
          check: {
            label: "Attention weights of row 3 (3 numbers)",
            expectedKey: "row3Weights",
            steps: [
              "Divide each score by $\\sqrt{d_k}$ = {{f.sqrtDk}}: {{f.row3Scaled.0}}, {{f.row3Scaled.1}} and {{f.row3Scaled.2}}.",
              "Take e to each scaled score, then divide each by their sum.",
            ],
          },
        },
        {
          ask: "Which token does it attend to most, and what colour pattern would row 3 of the heatmap show?",
          marks: 3,
          answer: "1 mark: dog, with weight 0.5760. 2 marks: in the heatmap the cell (it, dog) is the deepest purple of the row, (it, it) is middle, (it, barked) is palest.",
        },
      ],
    },
    {
      prompt: "Completing and reading a map. (10 marks)",
      parts: [
        {
          ask: "A 3 by 3 attention map has rows [0.7, 0.2, 0.1], [0.1, 0.8, a] and [0.3, b, 0.4]. Find a and b, and explain how you know.",
          marks: 4,
          answer: "2 marks: each row of an attention map sums to 1, so a missing weight is 1 minus the other two in its row. 1 mark: row 2 gives a = 1 − 0.1 − 0.8 = 0.1. 1 mark: row 3 gives b = 1 − 0.3 − 0.4 = 0.3.",
          check: {
            label: "The missing a, then b (2 numbers)",
            expectedKey: "missingPair",
            steps: ["Every row adds up to 1, so each missing weight is 1 minus the other two weights in its row."],
          },
        },
        {
          ask: "Compute the column sums and say whether they must equal 1.",
          marks: 3,
          answer: "2 marks: column sums 0.7 + 0.1 + 0.3 = 1.1, 0.2 + 0.8 + 0.3 = 1.3, 0.1 + 0.1 + 0.4 = 0.6. 1 mark: they need not equal 1; only the rows are normalised, so the total is 3.",
          check: { label: "Column sums of the completed map (3 numbers)", expectedKey: "partialColSums" },
        },
        {
          ask: "Which token does token 1 attend to most, and which token receives the most attention overall?",
          marks: 3,
          answer: "1 mark: token 1 attends most to itself (0.7). 2 marks: token 2 has the largest column sum, 1.3, so it receives the most attention overall.",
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
            "1 mark: a heatmap is a matrix of numbers drawn as a grid of coloured cells. 1 mark: each value is rescaled to a position between 0 and 1 and mapped to a colour between a low colour and a high colour. 1 mark: a legend shows the colour-to-number scale.",
        },
        {
          ask: "Give applications of heatmaps in representing data intensity or relationships.",
          marks: 4,
          answer:
            "1 mark each for four applications with their axes: confusion matrices (class against predicted class), correlation or cosine-similarity matrices (features or words against each other), word-embedding values (words against dimensions) and attention maps (query token against key token, each row adding up to 1). Intensity is shown by colour strength; relationships by which cells are bright.",
        },
        {
          ask: "Explain how an attention heatmap is read, and its limit.",
          marks: 3,
          answer:
            "1 mark: rows are query tokens and columns are key tokens. 1 mark: the brightest cell in a row is the token it attends to most, and every row sums to 1. 1 mark: the limit is that a map shows where weight went, not why the model decided, so it is evidence, not explanation.",
        },
      ],
    },
    {
      prompt: "An attention map from a score table. (10 marks)",
      parts: [
        {
          ask: "Two tokens have the score table {{m.scoreTable}} (row = asking token, column = answering token) and $d_k$ = {{tab.dk}}. Scale the scores of row 1 and give its attention weights.",
          marks: 4,
          answer: "1 mark: $\\sqrt{d_k}$ = {{tab.sqrtDk}}. 1 mark: the scaled scores of row 1 are [{{tab.scaled.0.0}}, {{tab.scaled.0.1}}]. 2 marks: softmax gives [{{f.tab.weights.0.0}}, {{f.tab.weights.0.1}}].",
          check: { label: "Row 1: scaled scores, then weights (4 numbers)", expectedKey: "tabRow1", steps: ["Divide each score by $\\sqrt{d_k}$ = {{tab.sqrtDk}}, then take softmax over the row."] },
        },
        {
          ask: "Give the weights of row 2 and the sum of each column of the whole map.",
          marks: 3,
          answer: "1 mark: row 2 scales to [{{tab.scaled.1.0}}, {{tab.scaled.1.1}}], so its weights are [{{f.tab.weights.1.0}}, {{f.tab.weights.1.1}}]. 2 marks: the column sums are [{{f.tab.colSums.0}}, {{f.tab.colSums.1}}].",
          check: { label: "Row 2 weights, then the two column sums (4 numbers)", expectedKey: "tabRow2Cols" },
        },
        {
          ask: "Which token receives the most attention overall, and do the column sums have to equal 1?",
          marks: 3,
          answer: "1 mark: token {{tab.topColumn}} receives the most, since its column sum {{f.tab.topSum}} is the larger. 2 marks: the column sums need not equal 1, because only the rows are normalised; the whole map adds up to {{tab.n}}.",
        },
      ],
    },
    {
      prompt: "Colouring a heatmap. (10 marks)",
      parts: [
        {
          ask: "A correlation row is {{m.corrRow}}. On a fixed scale from {{corr.lo}} to {{corr.hi}}, give t = (v − min) / (max − min) for each value.",
          marks: 4,
          answer: "1 mark: the formula with min = {{corr.lo}} and max = {{corr.hi}}, so the range is 2. 3 marks: t = [{{f.corr.fixed.0}}, {{f.corr.fixed.1}}, {{f.corr.fixed.2}}].",
          check: { label: "t on the fixed scale (3 numbers)", expectedKey: "corrFixed" },
        },
        {
          ask: "Now fit the scale to the row itself. Give t for each value.",
          marks: 3,
          answer: "1 mark: min = {{corr.rowMin}} and max = {{corr.rowMax}} from the row. 2 marks: t = [{{f.corr.fit.0}}, {{f.corr.fit.1}}, {{f.corr.fit.2}}].",
          check: { label: "t on the fitted scale (3 numbers)", expectedKey: "corrFit" },
        },
        {
          ask: "Why must the legend say which scale was used?",
          marks: 3,
          answer: "1 mark: the same value, {{corr.mid}}, gets t = {{f.corr.fixed.1}} on one scale and {{f.corr.fit.1}} on the other. 1 mark: so the same colour would stand for different numbers. 1 mark: print the legend and the numbers.",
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
        tex: T`\begin{aligned}
t_{ij}&=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\\
\text{colour}_{ij}&=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}
\end{aligned}`,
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
      // O4: a score table, and a correlation row to colour.
      tab: { S: [[4, 0], [2, 2]], dk: 4 },
      corr: { row: [-0.6, 0.2, 0.8], lo: -1, hi: 1 },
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
