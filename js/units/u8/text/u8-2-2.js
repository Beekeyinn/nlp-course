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
      formula: T`t_{ij}=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}_{ij}=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}`,
      inWords: "find how far the value sits between the smallest and the largest, then go that share of the way from the low colour to the high colour.",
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
      formula: T`A=\operatorname{softmax}\!\left(\dfrac{QK^{\top}}{\sqrt{d_k}}\right),\qquad \sum_{j}A_{ij}=1`,
      inWords: "each query's scores against all keys are turned into shares that sum to 1; the brightest cell in a row is the key that query leans on most.",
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
  ],
  exam: [
    {
      prompt: "Describe the concept of a heatmap and its applications in representing data intensity or relationships. (10 marks)",
      parts: [
        { ask: "Describe a heatmap and say how a number becomes a colour.", marks: 3, answer: "A heatmap draws a matrix as a grid of coloured cells. Each value is rescaled with t = (v - v min) / (v max - v min) and the colour is the blend (1 - t) c low + t c high. Rows and columns are labelled and a legend (colour bar) tells the reader which colour means which value." },
        { ask: "Give one application for data intensity and two for relationships, saying what a cell means in each.", marks: 3, answer: "Intensity: word counts per document, where a cell is how often the word occurs and brighter means more. Relationships: a correlation matrix (cell = correlation between two features, diverging scale from -1 to +1); an attention map (row = query word, column = key word, cell = attention weight, each row sums to 1); also a confusion matrix or a cosine-similarity matrix of embeddings." },
        { ask: "Ten emails have true labels S S S S N N N N N N and predictions S S N S N N S N N N. Build the confusion matrix and row-normalise it.", marks: 4, answer: "Counts, rows true S, N and columns predicted S, N: [[3, 1], [1, 5]]. Row sums are 4 and 6, so the row-normalised matrix is [[0.75, 0.25], [0.1667, 0.8333]]. The darkest cell is true N predicted N at 0.8333." },
      ],
    },
    {
      prompt: "Reading an attention map. Q = K = [[1, 0], [0, 1]] and V = [[2, 0], [0, 4]], $d_k$ = 2. (10 marks)",
      parts: [
        { ask: "Compute the scaled scores and the attention weights for token 1.", marks: 4, answer: "Scores QKᵀ = [[1, 0], [0, 1]]. Divide by √2 = 1.4142: row 1 is [0.7071, 0]. Softmax: e⁰·⁷⁰⁷¹ = 2.0281, e⁰ = 1, sum 3.0281, so the weights are [0.6698, 0.3302]." },
        { ask: "Compute the output for token 1.", marks: 3, answer: "Output = 0.6698 × [2, 0] + 0.3302 × [0, 4] = [1.3396, 1.3208] with weights rounded to 4 decimals; exact arithmetic gives [1.3395, 1.3210]." },
        { ask: "What do the row sums and the brightest cell tell you?", marks: 3, answer: "Each row sums to 1 because of softmax, so a row is a set of shares. The brightest cell in row 1 is column 1 (0.6698): token 1 attends mostly to itself. The map shows where weight went, not why the model decided." },
      ],
    },
    {
      prompt: "Attention is not explanation. Value rows are A = [2, 0], B = [0, 2] and D = [1, 1]. (5 marks)",
      parts: [
        { ask: "Compute the output for weights [0.5, 0.5, 0] and for weights [0, 0, 1] on (A, B, D).", marks: 3, answer: "First: 0.5 × [2, 0] + 0.5 × [0, 2] = [1, 1]. Second: 1 × [1, 1] = [1, 1]. The outputs are identical." },
        { ask: "What does this show about reading attention maps as explanations?", marks: 2, answer: "Two very different attention maps can produce the same output, so a bright cell does not prove that a token caused the answer. Use perturbation or gradient tests to check importance." },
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
        formula: T`t_{ij}=\dfrac{v_{ij}-v_{\min}}{v_{\max}-v_{\min}},\qquad \text{colour}_{ij}=(1-t_{ij})\,c_{\text{low}}+t_{ij}\,c_{\text{high}}`,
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
  data: {
    colourScale: { range: [0, 12], value: 3, diverging: { range: [-0.2, 0.2], value: -0.1 } },
    confusion: { classes: ["S", "N"], truth: "S S S S N N N N N N", pred: "S S N S N N S N N N" },
    selfAttention: { tokens: ["token 1", "token 2"], Q: [[1, 0], [0, 1]], K: [[1, 0], [0, 1]], V: [[2, 0], [0, 4]], dk: 2 },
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
