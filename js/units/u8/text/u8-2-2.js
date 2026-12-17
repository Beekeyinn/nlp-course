// 8.2.2 Attention visualization. Focus topic: heatmaps (sample exam Q6). Reuses js/core/heatmaps.js and attention.js.
const T = String.raw;

export const subject = {
  id: "u8-2-2",
  title: "Attention visualization",
  theory: [
    {
      label: "A heatmap is a matrix drawn in colour",
      points: [
        "A heatmap draws a matrix as a grid of coloured cells.",
        "The number in each cell sets its colour, so bigger values look stronger and patterns show at a glance.",
        "Rows and columns carry labels, and a legend, the colour bar, says which colour stands for which value.",
      ],
      pitfalls: [
        { lead: "No legend, no meaning.", text: "The same colour can mean 0.8 on one map and 80 on another. Always show the scale, and say whether it is fitted to the data or fixed." },
      ],
      figure: "A small word-by-document count table turning into a grid of shaded cells; a colour bar with end values appears beside it and a hover shows one cell's number.",
    },
    {
      label: "From number to colour",
      points: [
        "Each value is first rescaled to a strength t between 0 and 1.",
        "Then t blends a low colour and a high colour.",
        "On a range 0 to 12, the value 3 gives t = 3/12 = 0.25, a quarter of the way from low to high colour.",
      ],
      formula: T`t=\dfrac{v-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}=(1-t)\,c_{\text{low}}+t\,c_{\text{high}}`,
      inWords: "find how far the value sits between the smallest and the largest, then go that share of the way from the low colour to the high colour.",
      symbols: [
        { sym: "$t$", means: "the strength of one cell: how far its value sits between the lowest and highest end of the scale" },
        { sym: "$v$", means: "the value of the cell" },
        { sym: "$v_{\\min}$", means: "the smallest value on the scale" },
        { sym: "$v_{\\max}$", means: "the largest value on the scale" },
        { sym: "$\\text{colour}$", means: "the shade of the cell, a blend of the low and high colours" },
        { sym: "$c_{\\text{low}}$", means: "the colour for the smallest value" },
        { sym: "$c_{\\text{high}}$", means: "the colour for the largest value" },
      ],
      figure: "A number line from 0 to 12 with a marker at 3; below it the colour bar with a matching marker at one quarter; the cell colour is shown as the blend.",
    },
    {
      label: "Choose the right scale",
      points: [
        "Use a sequential scale (light to dark in one hue) for amounts and a diverging scale for values around a middle such as 0.",
        "A categorical scale is only for labels.",
        "A diverging scale uses $t = |v| / \\max|v|$ and two hues.",
        "Do not rely on red against green, and print the numbers as well.",
      ],
      pitfalls: [
        { lead: "A diverging scale needs a real middle.", text: "Attention weights run from 0 to 1 and have no natural middle. Use a sequential scale for them." },
      ],
      figure: "Three colour bars labelled sequential, diverging with a blank middle at zero, and categorical; a colour-blind simulation toggle shows red-green failing.",
    },
    {
      label: "What heatmaps are used for",
      points: [
        "For data intensity: word counts per document, where brighter means more.",
        "For relationships: a correlation matrix, a cosine-similarity matrix of embeddings, a confusion matrix of true against predicted class, and an attention map.",
        "In each, say what a cell means, such as row = true class, column = predicted class.",
      ],
      pitfalls: [
        { lead: "Rows against columns.", text: "In a confusion matrix rows are the true class. In an attention map rows are the query words. Read the axis labels first." },
        { lead: "Layouts differ between maps.", text: "An embedding heatmap puts words on rows and dimensions on columns, with a diverging bar from -0.2 to +0.2. An attention heatmap puts decoder tokens on rows and source tokens on columns, with a 0 to 1 sequential bar." },
      ],
      figure: "Five mini heatmaps in a row, each with a one-line caption of what its rows, columns and cells mean.",
    },
    {
      label: "A confusion matrix as a heatmap",
      points: [
        "Ten emails: true labels S S S S N N N N N N, predictions S S N S N N S N N N.",
        "Counts, rows true and columns predicted: [[3, 1], [1, 5]].",
        "Dividing each row by its total puts recall on the diagonal: [[0.75, 0.25], [0.1667, 0.8333]].",
        "Compare row shares when class sizes differ.",
      ],
      formula: T`R_{ab}=\dfrac{C_{ab}}{\sum_{b'}C_{ab'}}`,
      inWords: "each cell becomes the share of a true class that landed in each predicted class, so every row adds up to 1.",
      symbols: [
        { sym: "$R_{ab}$", means: "the row share: the part of true class a that was predicted as class b" },
        { sym: "$C_{ab}$", means: "the count of items whose true class is a and predicted class is b" },
        { sym: "$a$", means: "the true class, which names the row" },
        { sym: "$b$", means: "the predicted class, which names the column" },
        { sym: "$\\sum_{b'}C_{ab'}$", means: "the row total: how many items are truly in class a" },
      ],
      pitfalls: [
        { lead: "Raw counts across unequal classes.", text: "Normalise each row before comparing: [[3, 1], [1, 5]] becomes [[0.75, 0.25], [0.1667, 0.8333]]." },
        { lead: "Axis conventions.", text: "This site puts the true class on the rows and the predicted class on the columns, as scikit-learn does. Some textbooks transpose it, so always read the axis labels." },
      ],
      figure: "The ten label pairs drop one by one into a 2 by 2 grid whose cells darken; then each row rescales and the diagonal brightens.",
    },
    {
      label: "Reading an attention map",
      points: [
        "An attention map has one row per query word and one column per key word.",
        "Each cell is a softmax weight, so every row adds up to 1.",
        "With two tokens and Q = K = identity, row one is [0.6698, 0.3302]: the first token looks mostly at itself.",
        "A causal model shows zeros above the diagonal.",
      ],
      formula: T`A=\text{softmax}\left(\dfrac{QK^{\top}}{\sqrt{d_k}}\right),\qquad \sum_{j}A_{ij}=1,\qquad z_i=\sum_{j}A_{ij}\,v_j`,
      inWords: "each query's scores against all keys are turned into shares that sum to 1; the brightest cell in a row is the key that query leans on most. The output row mixes the value rows with those shares.",
      symbols: [
        { sym: "$A$", means: "the attention map: one row of weights for each query token" },
        { sym: "$Q$", means: "the query matrix, one row per token" },
        { sym: "$K^{\\top}$", means: "the key matrix turned on its side, so each query can be multiplied with every key" },
        { sym: "$d_k$", means: "the length of a key vector" },
        { sym: "$\\sqrt{d_k}$", means: "the scale that keeps the scores from growing with the key length" },
        { sym: "$\\text{softmax}$", means: "turns each row of scores into positive shares that add up to one" },
        { sym: "$A_{ij}$", means: "the weight that query token i puts on key token j" },
        { sym: "$\\sum_{j}$", means: "add up over every key token j in the row" },
        { sym: "$v_j$", means: "value row j: the content that key token j hands on" },
        { sym: "$z_i$", means: "the output row of query token i: its weights times the value rows, added up" },
      ],
      pitfalls: [
        { lead: "Rounded weights.", text: "Some write-ups print these weights as 0.670 and 0.330 and the output as [1.340, 1.320]. Exact arithmetic gives 0.6698, 0.3302 and [1.3395, 1.3210]." },
      ],
      figure: "A 2 by 2 attention map with token labels on both axes; row sums displayed on the right edge; a second 4 by 4 map shows a lower-triangular causal pattern.",
    },
    {
      label: "Patterns worth looking for",
      points: [
        "Bright diagonal: tokens attend to themselves.",
        "A bright vertical stripe: many tokens attend to one token, often the first or a separator.",
        "Bright cells next to the diagonal: local context.",
        "Different heads show different patterns, so one head's map is a small slice of the computation, not the whole model.",
      ],
      figure: "Three attention maps labelled diagonal, vertical stripe and near-diagonal band; a head selector flips between several heads of the same layer.",
    },
    {
      label: "A map is not an explanation",
      points: [
        "Take value rows A = [2, 0], B = [0, 2] and D = [1, 1].",
        "Weights 0.5 on A and 0.5 on B give the output [1, 1]; weight 1 on D gives the same [1, 1].",
        "Different maps, identical output.",
        "So a bright cell shows where weight went, not why the model decided.",
      ],
      pitfalls: [
        { lead: "A bright cell is not a reason.", text: "Attention maps show where weight went. Do not claim they prove which words caused the output." },
      ],
      figure: "Two attention rows with different weights over A, B, D shown beside one identical output vector; a slider moves the weights and the output stays still.",
    },
    {
      label: "Columns give precision",
      reactOnly: true,
      points: [
        "Divide each column by its total instead of each row, and the diagonal gives precision instead of recall.",
        "For the same ten emails the column-normalised matrix is {{t.conf.cols}}.",
        "Row S, column N now reads {{n.conf.cols.0.1}}: of the emails predicted N, that share were truly S.",
        "Rows give recall and columns give precision, so say which one a picture shows.",
      ],
      figure: "The ten-email matrix drawn twice in greyscale: once with each row rescaled, once with each column rescaled, a caption naming which metric the diagonal shows.",
    },
    {
      label: "Heatmap applications compared",
      reactOnly: true,
      points: [
        "Each heatmap answers a different question, so read its rows, columns and scale before its colours.",
        "Treat the table as a guide: layouts differ between tools.",
      ],
      table: {
        caption: "Five common heatmaps",
        cols: ["Map", "Rows", "Columns", "A cell means", "Scale kind"],
        rows: [
          ["Word counts", "Words", "Documents", "How often the word occurs in the document", "Sequential"],
          ["Correlation matrix", "Features", "Features", "How strongly two features rise and fall together", "Diverging around zero"],
          ["Embedding similarity", "Words", "Words", "How close two word vectors point", "Diverging around zero"],
          ["Confusion matrix", "True class", "Predicted class", "How many items of a true class got that prediction", "Sequential"],
          ["Attention map", "Query words", "Key words", "The share of the query's attention on that key", "Sequential"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "A heatmap shades cells by value; a legend gives the scale.",
        "A value becomes a strength t, then a blend of two colours.",
        "Confusion rows are the true class: rows give recall, columns precision.",
        "Attention rows are shares that sum to one: use a sequential scale.",
        "Different maps can give one output, so a bright cell is only a clue.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "Describe the concept of a heatmap and its applications in representing data intensity or relationships. (10 marks)",
      parts: [
        { ask: "Describe a heatmap and say how a number becomes a colour.", marks: 3, answer: "1 mark: a heatmap draws a matrix as a grid of coloured cells. 1 mark: each value is rescaled with t = (v - v min) / (v max - v min) and the colour is the blend (1 - t) c low + t c high. 1 mark: rows and columns are labelled and a legend (colour bar) tells the reader which colour means which value." },
        { ask: "Give one application for data intensity and two for relationships, saying what a cell means in each.", marks: 3, answer: "1 mark: for data intensity, word counts per document: a cell is how often the word occurs and brighter means more. 1 mark: for relationships, a correlation matrix (a cell is the correlation between two features, on a diverging scale from -1 to +1) or a cosine-similarity matrix of embeddings. 1 mark: an attention map (row = query word, column = key word, cell = attention weight, each row sums to 1) or a confusion matrix (row = true class, column = predicted class)." },
        {
          ask: "Ten emails have true labels S S S S N N N N N N and predictions S S N S N N S N N N. Build the confusion matrix and row-normalise it.",
          marks: 4,
          answer: "1 mark: counts, rows true S, N and columns predicted S, N: {{t.conf.counts}}. 1 mark: row sums are {{conf.rowSums.0}} and {{conf.rowSums.1}}. 1 mark: dividing each row by its total gives {{t.conf.rows}}. 1 mark: the darkest cell is true N predicted N at {{n.conf.rows.1.1}}.",
          check: {
            label: "Row-normalised matrix, row by row (4 numbers)",
            expectedKey: "exConfusion",
            steps: ["Count each pair of true and predicted labels.", "Divide each row by its total."],
          },
        },
      ],
    },
    {
      prompt: "Reading an attention map. Q = K = [[1, 0], [0, 1]] and V = [[2, 0], [0, 4]], $d_k$ = 2. (10 marks)",
      parts: [
        {
          ask: "Compute the scaled scores and the attention weights for token 1.",
          marks: 4,
          answer: "1 mark: scores $QK^{\\top}$ = {{t.att.scores}}. 1 mark: divide by √{{att.dk}} = {{f.att.sqrtDk}}: row 1 is {{t.att.scaled0}}. 1 mark: softmax needs exp({{n.att.scaled.0.0}}) = {{n.att.exps.0}} and exp({{n.att.scaled.0.1}}) = {{n.att.exps.1}}, which sum to {{n.att.expSum}}. 1 mark: the weights are {{t.att.w0}}.",
          check: {
            label: "Attention weights of token 1 (2 numbers)",
            expectedKey: "exWeights",
            steps: ["Divide each score of row 1 by the square root of the key length.", "Take the softmax of that row."],
          },
        },
        {
          ask: "Compute the output for token 1.",
          marks: 3,
          answer: "1 mark: output = w1 × V1 + w2 × V2 = {{f.att.weights.0.0}} × {{t.att.V.0}} + {{f.att.weights.0.1}} × {{t.att.V.1}}. 1 mark: with the weights rounded to 4 decimals this is {{t.att.rounded0}}. 1 mark: exact arithmetic gives {{t.att.out0}}, so the two values can differ in the third or fourth decimal.",
          check: {
            label: "Output of token 1 (2 numbers)",
            expectedKey: "exOutput",
            steps: ["Multiply each weight by its row of V.", "Add the two rows."],
          },
        },
        { ask: "What do the row sums and the brightest cell tell you?", marks: 3, answer: "1 mark: each row sums to {{att.rowSums.0}} because of softmax, so a row is a set of shares. 1 mark: the brightest cell in row 1 is column 1 ({{f.att.weights.0.0}}): token 1 attends mostly to itself. 1 mark: the map shows where weight went, not why the model decided." },
      ],
    },
    {
      prompt: "Attention is not explanation. Value rows are A = [2, 0], B = [0, 2] and D = [1, 1]. (5 marks)",
      parts: [
        {
          ask: "Compute the output for weights [0.5, 0.5, 0] and for weights [0, 0, 1] on (A, B, D).",
          marks: 3,
          answer: "1 mark: first, {{n.ne.w1.0}} × {{t.ne.a}} + {{n.ne.w1.1}} × {{t.ne.b}} = {{t.ne.out1}}. 1 mark: second, {{n.ne.w2.2}} × {{t.ne.d}} = {{t.ne.out2}}. 1 mark: the outputs are identical.",
          check: {
            label: "Output for each set of weights (4 numbers)",
            expectedKey: "exNotExp",
            steps: ["Mix A, B and D with the first weights.", "Do the same with the second weights."],
          },
        },
        { ask: "What does this show about reading attention maps as explanations?", marks: 2, answer: "1 mark: two very different attention maps can produce the same output, so a bright cell does not prove that a token caused the answer. 1 mark: use perturbation or gradient tests to check importance." },
      ],
    },
  ],
  trainer: {
    question: "Describe the concept of a heatmap and its applications in representing data intensity or relationships. Show a worked example on a confusion matrix. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "A heatmap draws a matrix as a grid of coloured cells. The number in each cell is turned into a colour, so a bigger value looks stronger. Rows and columns are labelled, and a legend (colour bar) tells the reader which colour means which value.",
        earn: "1 mark for a matrix drawn as coloured cells with value mapped to colour. 1 mark for labelled axes and a colour legend.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "Each value is rescaled: t = (v - v min) / (v max - v min), then colour = (1 - t) c low + t c high. A diverging scale uses t = |v| / max |v| and two hues either side of zero.",
        formula: T`t=\dfrac{v-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}=(1-t)\,c_{\text{low}}+t\,c_{\text{high}}`,
        inWords: "find where the value sits between the smallest and the largest, then take that share of the way from the low colour to the high colour.",
        earn: "1 mark for the min-max rescaling to t. 1 mark for the colour as a blend of low and high, or two hues for a diverging scale.",
      },
      {
        name: "Why and applications",
        marks: 3,
        answer: "The eye compares colours much faster than dozens of numbers, so patterns, clusters and outliers show at once. For data intensity: word counts per document, brightness = frequency. For relationships: a correlation matrix (diverging, -1 to +1), a cosine-similarity matrix of embeddings, a confusion matrix (true against predicted class) and an attention map (query word against key word, each row sums to 1). The scale must suit the data, and normalisation changes what the picture says.",
        earn: "1 mark for an intensity example. 1 mark for at least two relationship examples. 1 mark for why it helps (fast pattern spotting) with a scale or normalisation caveat.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "True labels S S S S N N N N N N, predicted S S N S N N S N N N. Counts (rows true S, N; columns predicted S, N) = [[3, 1], [1, 5]]. Dividing each row by its total gives [[0.75, 0.25], [0.1667, 0.8333]]. The darkest cell is true N predicted N at 0.8333.",
        earn: "1 mark for the correct counts. 1 mark for the correct row-normalised values.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "A heatmap turns a table of numbers into a picture: brightness shows how much, and the matrix layout shows which items relate. It is only as honest as its colour scale, legend and normalisation.",
        earn: "1 mark for a one-line conclusion that mentions both uses and the scale caveat.",
      },
    ],
    mistakes: [
      "Describing only maps of temperature or geography. The question is about any matrix of numbers.",
      "Leaving out the colour legend: without it the colours mean nothing.",
      "Naming applications without saying what a cell means in each (for example, row = query word, column = key word).",
      "Using a rainbow scale for ordered data, or a sequential scale for values that can be negative.",
      "Calling an attention map an explanation. It shows where weight went, not why the model decided.",
      "Comparing raw counts of classes of very different sizes instead of row-normalised values.",
    ],
  },
  // New fields, old site ignores. {{numbers}} filled by app/src/subjects/u8-2-2.js.
  intuition: {
    text: "A heatmap turns numbers into shades. On the range {{scale.lo}} to {{scale.hi}}, the value {{scale.v}} has strength t = {{n.scale.t}}, so its cell sits that far along from the lightest shade. An attention map shades softmax weights the same way. Move weight from A and B onto D: the map changes, yet the output stays {{t.ne.out1}}. A bright cell shows where weight went, not why the model decided.",
    figure: "Two parts. First, a slider for the weight on D, from none to all, with the weights on A, B and D drawn as a one-row map in purple, each printed, and the output printed beneath, which does not change. Second, a slider for a value on the range, with its strength t printed and one cell shaded in grey to match. A printed note says the inputs are illustrative. A polite live line repeats both readings.",
  },
  workItOut: {
    kind: "calc",
    question: T`A heatmap cell holds the value $v$ = {{scale.v}} on a scale from {{scale.lo}} to {{scale.hi}}. Find its strength $t$, which picks its colour, to four decimals. Further parts follow: an email confusion matrix read as a heatmap, one row of an attention map (round the weights to four decimals before mixing the values), and two weightings that give one output.`,
    steps: [
      {
        label: "Turn a value into a strength",
        formula: T`t=\dfrac{v-v_{\min} }{v_{\max}-v_{\min} }`,
        inWords: "how far the value sits between the lowest and the highest value of the scale, as a share from 0 to 1.",
        calc: T`$v$ = {{scale.v}}, $v_{\min}$ = {{scale.lo}}, $v_{\max}$ = {{scale.hi}}
$t$ = ({{scale.v}} - {{scale.lo}}) / ({{scale.hi}} - {{scale.lo}}) = {{n.scale.t}}`,
        why: "The cell takes that share of the way from the low colour to the high colour, so the same value looks different on a different scale.",
      },
      {
        ask: T`Part 2: {{conf.total}} emails, true {{conf.truthRun}}, predicted {{conf.predRun}}. Build the confusion matrix, divide each row by its total, and read the diagonal.`,
        label: "Count the email labels",
        formula: T`C_{ab}=\text{number of emails}
\text{with true label a}
\text{and predicted label b}`,
        inWords: "each email adds one to the cell for its true class a and its predicted class b.",
        calc: T`true: {{conf.truth}}
predicted: {{conf.pred}}
counts (rows true, columns predicted): {{t.conf.counts}}`,
        why: "Reading the pairs email by email keeps the true label on the rows and the predicted label on the columns.",
      },
      {
        label: "Divide each row by its total",
        formula: T`R_{ab}=\dfrac{C_{ab} }{\sum_{b'}C_{ab'} }`,
        inWords: "each count divided by the total of its row, so every row adds up to 1.",
        calc: T`row S: {{conf.counts.0.0}} / {{conf.rowSums.0}} = {{n.conf.rows.0.0}}, {{conf.counts.0.1}} / {{conf.rowSums.0}} = {{n.conf.rows.0.1}}
row N: {{conf.counts.1.0}} / {{conf.rowSums.1}} = {{n.conf.rows.1.0}}, {{conf.counts.1.1}} / {{conf.rowSums.1}} = {{n.conf.rows.1.1}}`,
        why: "A class with few emails is not drowned out by a class with many, because each row is scaled by its own total.",
      },
      {
        label: "Read the diagonal",
        formula: T`R_{ab}=\dfrac{C_{ab} }{\sum_{b'}C_{ab'} }\qquad(\text{diagonal cell})`,
        inWords: "on the diagonal the true and predicted class are the same, so the row share is the recall of that class.",
        calc: T`recall of S = {{n.conf.rows.0.0}}
recall of N = {{n.conf.rows.1.1}}`,
        why: "This reading needs the true class on the rows; with the classes on the columns the same cell would be a precision.",
      },
      {
        ask: T`Part 3: for token 1, find the weights and the output from the matrices and the key length listed in this step.`,
        label: "Score token 1 against each key",
        formula: T`QK^{\top}`,
        inWords: "each entry is the dot product of one query with one key; row 1 holds the scores of token 1.",
        calc: T`Q = {{t.att.Q}}, K = {{t.att.K}}, V = {{t.att.Vm}}, $d_k$ = {{att.dk}}
QKᵀ = {{t.att.scores}}, row 1 = {{t.att.scores0}}`,
        why: "Token 1 scores {{n.att.scores.0.0}} against its own key and {{n.att.scores.0.1}} against key 2, so it leans toward itself before any softmax.",
      },
      {
        label: "Scale by the square root of the key length",
        formula: T`\dfrac{QK^{\top} }{\sqrt{d_k} }`,
        inWords: "divide every score by the square root of the key length.",
        calc: T`sqrt({{att.dk}}) = {{f.att.sqrtDk}}
row 1: {{t.att.scores0}} / {{f.att.sqrtDk}} = {{t.att.scaled0}}`,
        why: "Dividing keeps the scores small when the vectors are long, so the softmax does not saturate.",
      },
      {
        label: "Take the softmax of the row",
        formula: T`A=\text{softmax}\left(\dfrac{QK^{\top} }{\sqrt{d_k} }\right)`,
        inWords: "raise e to each scaled score and divide by the row total, so the row of weights adds up to 1.",
        calc: T`exp({{n.att.scaled.0.0}}) = {{n.att.exps.0}}, exp({{n.att.scaled.0.1}}) = {{n.att.exps.1}}
sum = {{n.att.expSum}}
weights = {{n.att.exps.0}} / {{n.att.expSum}}, {{n.att.exps.1}} / {{n.att.expSum}} = {{t.att.w0}}`,
        why: "The brightest cell is the largest share; the row sum is {{att.rowSums.0}} however large the scores are.",
      },
      {
        label: "Mix the value rows with the weights",
        formula: T`z_i=\sum_{j}A_{ij}\,v_j`,
        inWords: "multiply each value row by its weight and add the rows.",
        calc: T`V = {{t.att.Vm}}
{{f.att.weights.0.0}} × {{t.att.V.0}} + {{f.att.weights.0.1}} × {{t.att.V.1}} = [{{f.att.rounded0.0}}, {{f.att.rounded0.1}}] by hand
exact weights: [{{f.att.output.0.0}}, {{f.att.output.0.1}}]`,
        why: "The hand value uses weights rounded to four decimals, so it differs from the exact value in the last digit; keep exact values when you can.",
      },
      {
        ask: T`Part 4: from the value rows and the two weightings listed in this step, find the output under each weighting.`,
        label: "Show that a bright cell is not a reason",
        formula: T`z_i=\sum_{j}A_{ij}\,v_j`,
        inWords: "each weighting is one row of the weight matrix: multiply each value row by its weight and add, once per weighting.",
        calc: T`value rows: $v_1$ = {{t.ne.a}}, $v_2$ = {{t.ne.b}}, $v_3$ = {{t.ne.d}}
weightings: {{t.ne.w1}} and {{t.ne.w2}}
weights {{t.ne.w1}}: {{n.ne.w1.0}}·{{t.ne.a}} + {{n.ne.w1.1}}·{{t.ne.b}} + {{n.ne.w1.2}}·{{t.ne.d}} = {{t.ne.out1}}
weights {{t.ne.w2}}: {{n.ne.w2.0}}·{{t.ne.a}} + {{n.ne.w2.1}}·{{t.ne.b}} + {{n.ne.w2.2}}·{{t.ne.d}} = {{t.ne.out2}}`,
        why: "Very different maps give the same output, so a bright cell shows where weight went and not what caused the answer.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Ten emails each have a true label and a predicted label: {{conf.total}} pairs." },
      { caption: "Count each pair of labels, rows true and columns predicted: {{t.conf.counts}}." },
      { caption: "Divide each row by its total, {{conf.rowSums.0}} and {{conf.rowSums.1}}: {{t.conf.rows}}. Each row now adds up to {{conf.rowShareSums.0}}." },
      { caption: "A second example, an attention map. Score the queries against the keys: {{t.att.scores}}." },
      { caption: "Divide by the square root of the key length, {{f.att.sqrtDk}}: row 1 becomes {{t.att.scaled0}}." },
      { caption: "Take the softmax of row 1: the weights are {{t.att.w0}}, and the brightest cell is marked." },
      { caption: "Mix the value rows with those weights: the output for token 1 is {{t.att.out0}}." },
    ],
  },
  check: [
    {
      q: "In the email matrix, the cell in row S and column N shows {{n.conf.rows.0.1}} after each row is divided by its total. What does that cell mean?",
      options: [
        "The share of emails predicted N that were truly S, which is a column reading.",
        "The share of true S emails predicted as N, since each row is a true class.",
        "The share of all ten emails that are truly S but were predicted as N by the model.",
        "The share of true N emails that the model wrongly predicted as S, in the other row.",
      ],
      answer: 1,
      why: [
        "Not correct: that is a column reading and would be {{n.conf.cols.0.1}}. With the true class on the rows, this cell divides by the row total.",
        "Correct: the row is the true class S, so the cell is the part of true S emails that landed in column N: {{n.conf.rows.0.1}}.",
        "Not correct: that share divides by all ten emails and would be {{n.conf.all.1}}. The row total {{conf.rowSums.0}} is the divisor here.",
        "Not correct: that is another row, true N and predicted S, which reads {{n.conf.rows.1.0}}. This cell sits in the row of true S.",
      ],
    },
    {
      q: "The attention weights of token 1 over the two tokens are {{t.att.w0}}. Which check shows that this row is a valid softmax output?",
      options: [
        "Both weights are positive and they add up to one: {{n.att.weights.0.0}} + {{n.att.weights.0.1}} = {{n.att.rowSums.0}}.",
        "The weights must add up to the key length, {{att.dk}}, because the scores were scaled by it.",
        "Each weight must be at least one half, so that neither token is left out of the row.",
        "The row must contain a zero, because softmax sets the least likely token to zero.",
      ],
      answer: 0,
      why: [
        "Correct: softmax makes every weight positive and every row add up to one: {{n.att.weights.0.0}} + {{n.att.weights.0.1}} = {{n.att.rowSums.0}}. A row that does not add up to one was not normalised.",
        "Not correct: the scores are divided by the square root of the key length, {{n.att.sqrtDk}}, before the softmax. The softmax still makes the row add up to one, not {{att.dk}}.",
        "Not correct: there is no floor of one half. {{n.att.weights.0.1}} is below it and the row is still valid, because it adds up to {{n.att.rowSums.0}}.",
        "Not correct: every exponential is positive, so softmax never gives an exact zero. A zero appears only where a mask blocks a token.",
      ],
    },
    {
      q: "A query is scored against two keys, with the numbers below. The scores are scaled by the square root of the key length and passed through a softmax. What is the attention weight on the first key?",
      compute: true,
      options: [
        "The softmax of the raw scores, with no scaling",
        "The softmax after dividing the scores by the key length itself",
        "The softmax after dividing the scores by the square root of the key length",
        "The first score as a share of the two scores added together",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.noScale}} skips the scaling. The scores [{{alt.scores.0}}, {{alt.scores.1}}] must first be divided by the square root of the key length.",
        "Not correct: {{f.alt.byDk}} divides by the key length, {{alt.dk}}, instead of its square root. The scale is the square root.",
        "Correct: the scores are [{{alt.scores.0}}, {{alt.scores.1}}]. Divided by {{f.alt.sqrtDk}} they become [{{f.alt.scaled.0}}, {{f.alt.scaled.1}}], and the softmax gives {{f.alt.weights.0}} for the first key.",
        "Not correct: {{f.alt.share}} is a plain share of the scores. Softmax takes exponentials first, so the second key keeps some weight.",
      ],
    },
    {
      q: "Attention weights lie between zero and one, and each row adds up to one. Which colour scale suits an attention map?",
      options: [
        "A diverging scale of two hues, because the weights sit on both sides of a middle.",
        "A categorical scale, because each token is a separate label to tell apart.",
        "A red to green scale, because a high weight is good and a low one is bad.",
        "A sequential scale in one hue, since weights are amounts, not signed.",
      ],
      answer: 3,
      why: [
        "Not correct: a diverging scale is for signed values. For a value of {{n.scale.div.value}} on the range {{n.scale.div.lo}} to {{n.scale.div.hi}} it gives t = {{n.scale.div.t}}, a strength about a middle that weights do not have.",
        "Not correct: a categorical scale is only for labels. Weights are amounts, and their order matters.",
        "Not correct: a weight is not good or bad, and red against green fails for many readers. Print the numbers as well.",
        "Correct: weights are amounts that start at zero, so one hue running from light to dark shows more against less. A legend states the scale.",
      ],
    },
    {
      q: "With a causal mask, token 1 may see only itself. On the same two-token example, which is row 1 of the attention weights?",
      options: [
        "{{t.mask.unmasked}}, the same as without a mask, because the scores are unchanged.",
        "{{t.mask.row}}, because the hidden token gets zero and the row still adds up to one.",
        "{{t.mask.uniform}}, because a hidden token makes the row fall back to equal shares.",
        "{{t.mask.flipped}}, because the mask moves all the weight to the other token.",
      ],
      answer: 1,
      why: [
        "Not correct: {{t.mask.unmasked}} is the unmasked row. The mask adds minus infinity to the hidden score, so its weight becomes zero.",
        "Correct: the hidden score gives zero weight, and the softmax shares the whole row over what is left: {{t.mask.row}}. Zeros appear above the diagonal.",
        "Not correct: equal shares, {{t.mask.uniform}}, would need equal scores. The mask removes one score and does not equalise them.",
        "Not correct: {{t.mask.flipped}} puts all the weight on the hidden token, the one the mask blocks.",
      ],
    },
  ],
  data: {
    colourScale: { range: [0, 12], value: 3, diverging: { range: [-0.2, 0.2], value: -0.1 } },
    confusion: { classes: ["S", "N"], truth: "S S S S N N N N N N", pred: "S S N S N N S N N N" },
    selfAttention: { tokens: ["token 1", "token 2"], Q: [[1, 0], [0, 1]], K: [[1, 0], [0, 1]], V: [[2, 0], [0, 4]], dk: 2 },
    // illustrative: the weight slider moves in steps of 1/steps
    sweep: { steps: 20 },
    // illustrative Check compute input: one query, two keys, values are never read. Authored, not the worked tokens.
    alt: { query: [1, 1], keys: [[1, 1], [1, -1]] },
    notExplanation: { V: { A: [2, 0], B: [0, 2], D: [1, 1] }, weightsOne: [0.5, 0.5, 0], weightsTwo: [0, 0, 1], weightsThree: [0.25, 0.25, 0.5] },
    computed: {
      "colour.t": "valueToT(3, [0, 12]).t = 0.25",
      "colour.divergingT": "valueToT(-0.1, [-0.2, 0.2], { diverging: true }) = { t: 0.5, side: 'neg' }",
      "confusion.counts": "confusionMatrix(truth, pred, classes) = [[3, 1], [1, 5]]",
      "confusion.rowNormalised": "rowNormalise(counts) = [[0.75, 0.25], [0.1667, 0.8333]]",
      "attention.scaled": "attention(Q, K, V).scaled[0] = [0.7071, 0]",
      "attention.weights": "attention(Q, K, V).weights = [[0.6698, 0.3302], [0.3302, 0.6698]]",
      "attention.output": "attention(Q, K, V).output = [[1.3395, 1.3210], [0.6605, 2.6790]]",
      "attention.rowSums": "rowSums(weights) = [1, 1]",
      "notExplanation.outputOne": "0.5 * A + 0.5 * B + 0 * D = [1, 1]",
      "notExplanation.outputTwo": "1 * D = [1, 1]",
      "notExplanation.outputThree": "0.25 * A + 0.25 * B + 0.5 * D = [1, 1]",
    },
  },
};
