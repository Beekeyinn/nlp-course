// 4.3.1 Masked attention. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-3-1",
  title: "Masked attention",
  theory: [
    {
      label: "A mask blocks pairs",
      points: [
        "A mask M is a table added to the scaled scores before softmax.",
        "An entry 0 leaves a pair allowed; an entry of -infinity blocks it.",
        "The same attention formula then works for encoders, decoders and padded batches.",
      ],
      formula: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V}`,
      inWords: "score, scale, then add M so blocked pairs become -infinity; softmax then gives them weight 0 and shares the rest among the allowed keys.",
      pitfalls: [
        {
          lead: "Scale first, then add the mask.",
          text: "Dividing -infinity by $\\sqrt{d_k}$ still gives -infinity, so the order does not matter for blocked cells, but the allowed scores must be scaled once.",
        },
      ],
      figure: "Score grid with a mask grid added: allowed cells (0) stay coloured, blocked cells (-infinity) hatched grey; the weight grid below has hatched cells at exactly 0.",
    },
    {
      label: "Why -infinity works",
      points: [
        "e raised to -infinity is 0, so a blocked key gets weight exactly 0 and the other weights share the whole 1.",
        "For the scores [2, 1, 0] with $d_k$ = 2, the scaled scores are [1.4142, 0.7071, 0].",
        "With nothing blocked the weights are [0.5760, 0.2840, 0.1400]. Blocking key 3 gives [0.6698, 0.3302, 0].",
      ],
      pitfalls: [
        {
          lead: "Add -infinity, not 0.",
          text: "A mask value of 0 blocks nothing. In code a large negative number such as -1e9 stands in for -infinity.",
        },
      ],
      figure: "Three weight bars before the mask; the third bar is crossed out and the other two grow to fill the bar of length 1.",
    },
    {
      label: "Mask before softmax",
      points: [
        "Blocking after softmax is wrong unless you renormalise.",
        "Zeroing key 3 afterwards leaves [0.5760, 0.2840, 0], which adds up to only 0.8600.",
        "Dividing by that total gives [0.6698, 0.3302], the same as masking first.",
      ],
      pitfalls: [
        {
          lead: "Mask before softmax.",
          text: "If you zero weights afterwards the row no longer adds up to 1. Zero them and renormalise, or better, mask first.",
        },
      ],
      figure: "Two pipelines side by side: mask then softmax, softmax then zero (row sum 0.86, flagged) then renormalise; both end at the same weights.",
    },
    {
      label: "Padding masks",
      points: [
        "Sentences in a batch are padded to one length.",
        "Pad tokens carry no information, so every query must ignore pad keys.",
        "Without a padding mask, 0.1400 of the attention in the example would flow to a padding token.",
        "The padding mask puts -infinity in every pad column.",
      ],
      figure: "Two sentences of different length padded with grey PAD tokens; the pad columns of the mask are hatched for every row.",
    },
    {
      label: "Combining masks",
      points: [
        "Different masks add: the causal mask (next subject) blocks future tokens, the padding mask blocks pad tokens, and their sum blocks both.",
        "Since -infinity plus anything is -infinity, a pair is blocked if any mask blocks it.",
      ],
      formula: T`\mask{M}=\mask{M}_{\text{causal}}+\mask{M}_{\text{padding}}`,
      inWords: "a pair survives only if every mask allows it.",
      figure: "Causal triangle grid plus padding column grid combined into one grid with both hatched regions.",
    },
    {
      label: "A fully masked row",
      points: [
        "If every key in a row is blocked, softmax divides 0 by 0 and returns no valid number.",
        "Keep at least one allowed key per row.",
        "In a causal decoder the diagonal always is allowed, which guarantees this.",
      ],
      pitfalls: [
        {
          lead: "Never block a whole row.",
          text: "An all -infinity row gives no valid number. Padding rows and causal rows keep at least one allowed key.",
        },
      ],
      figure: "A row of three hatched cells with a NaN badge, next to a normal row with one open cell.",
    },
    {
      label: "Not masked language modelling",
      points: [
        "Masked attention hides pairs inside the score table.",
        "Masked language modelling (BERT) hides input words by replacing them with a [MASK] token and asks the model to predict them.",
        "Same word, different idea.",
      ],
      pitfalls: [
        {
          lead: "Do not mix up the two masks.",
          text: "Attention masks hide token pairs in the scores. The [MASK] of BERT hides a word in the input. They are unrelated mechanisms.",
        },
      ],
      figure: "Left: a score grid with hatched cells. Right: a sentence with one word replaced by a [MASK] chip. A label on each says what is hidden.",
    },
  ],
  exam: [
    {
      prompt: "Masked weights. (10 marks)",
      parts: [
        {
          ask: "Explain why a decoder adds a mask to the scores before the softmax, and which value blocked entries receive.",
          marks: 3,
          answer:
            "A decoder must not see future tokens. Blocked entries receive -infinity before softmax, so $e^{-\\infty}$ = 0: their weight is exactly 0 and the remaining weights still add up to 1.",
        },
        {
          ask: "The raw scores of 3 tokens are S = [[2,1,0],[1,2,0],[0,1,3]], $d_k$ = 2, with a causal mask (a token sees itself and earlier tokens). Give the masked scaled scores of row 2.",
          marks: 2,
          answer: "Row 2 scaled: [1/√2, 2/√2, 0/√2] = [0.7071, 1.4142, 0]. Key 3 is blocked: [0.7071, 1.4142, -infinity].",
        },
        {
          ask: "Compute the masked attention weights of rows 2 and 3.",
          marks: 5,
          answer:
            "Row 2: softmax([0.7071, 1.4142, -infinity]) = [0.3302, 0.6698, 0]. Row 3 blocks nothing: softmax([0, 0.7071, 2.1213]) = [0.0879, 0.1784, 0.7337]. Both rows add up to 1.",
        },
      ],
    },
    {
      prompt: "Padding mask. (10 marks)",
      parts: [
        {
          ask: "A query has raw scores [2, 1, 0] against three keys, and the third key is a padding token. $d_k$ = 2. Compute the weights without a mask.",
          marks: 3,
          answer: "Scaled: [1.4142, 0.7071, 0]. Softmax: [0.5760, 0.2840, 0.1400].",
        },
        {
          ask: "Compute the weights with a padding mask on key 3. How much attention would be wasted without it?",
          marks: 4,
          answer: "With the mask: softmax([1.4142, 0.7071, -infinity]) = [0.6698, 0.3302, 0]. Without it 0.1400 of the attention goes to the padding token.",
        },
        {
          ask: "Someone sets the third weight to 0 after the softmax and does nothing else. What is wrong?",
          marks: 3,
          answer: "The row becomes [0.5760, 0.2840, 0], which adds up to 0.8600, not 1. It must be renormalised (dividing by 0.8600 gives [0.6698, 0.3302]), which is the same as masking before softmax.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain masked attention in transformers: why masks are needed, how a mask is applied, and compute the weights for the raw scores [2, 1, 0] with $d_k$ = 2 when the third key is blocked.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Masked attention adds a mask to the attention scores so that some query-key pairs cannot attend to each other. Blocked pairs get weight 0 and the other weights still add up to 1.",
        earn: "1 mark for blocking some pairs. 1 mark for blocked weights 0 with the rest summing to 1.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V},\qquad \mask{M}_{ij}\in\{0,-\infty\}`,
        inWords: "add 0 to allowed scores and -infinity to blocked ones, before softmax.",
        answer: "Attention = softmax(QKᵀ/$\\sqrt{d_k}$ + M) V, with $M_{\\text{ij}}$ = 0 if allowed and -infinity if blocked.",
        earn: "1 mark for adding M before softmax. 1 mark for the 0 and -infinity values.",
      },
      {
        name: "Why masks are needed",
        marks: 3,
        answer:
          "A causal mask stops a decoder from reading future tokens, which would leak the answer during training. A padding mask stops queries attending to pad tokens in a padded batch. Both are applied before softmax, because $e^{-\\infty}$ = 0 gives exact zero weights while the remaining weights renormalise; zeroing after softmax would leave a row that does not add up to 1.",
        earn: "1 mark for causal leakage. 1 mark for padding. 1 mark for masking before softmax and why.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Scaled scores [2, 1, 0] / √2 = [1.4142, 0.7071, 0]. Block key 3: [1.4142, 0.7071, -infinity]. Softmax: [0.6698, 0.3302, 0]. Without the mask the weights would be [0.5760, 0.2840, 0.1400].",
        earn: "1 mark for the scaled and masked scores. 1 mark for the weights.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Masks let one attention formula serve encoders, decoders and padded batches by switching allowed pairs on and off before softmax.",
        earn: "1 mark for a conclusion tying masks to controlled visibility.",
      },
    ],
    mistakes: [
      "Adding 0 instead of -infinity, so nothing is blocked.",
      "Masking after the softmax without renormalising, so the row sums to less than 1.",
      "Confusing the attention mask with BERT's [MASK] token.",
      "Blocking every key in a row, which gives no valid number.",
      "Writing the mask but not saying what it is for (future leakage or padding).",
    ],
  },
  data: {
    examples: {
      row: { scores: [[2, 1, 0]], dk: 2, padMask: [[0, 0, -Infinity]] },
      causal3: { S: [[2, 1, 0], [1, 2, 0], [0, 1, 3]], dk: 2 },
    },
    computed: {
      rowScaled: "scoresToWeights(row.scores, row.dk).scaled",
      rowFree: "scoresToWeights(row.scores, row.dk).weights",
      rowMasked: "scoresToWeights(row.scores, row.dk, { mask: row.padMask }).weights",
      rowZeroAfter: "[scoresToWeights(row.scores, row.dk).weights[0][0], scoresToWeights(row.scores, row.dk).weights[0][1], 0]",
      rowZeroAfterSum: "scoresToWeights(row.scores, row.dk).weights[0][0] + scoresToWeights(row.scores, row.dk).weights[0][1]",
      rowRenormalised: "softmax(scoresToWeights(row.scores, row.dk).scaled[0].slice(0, 2))",
      causalScaled: "scoresToWeights(causal3.S, causal3.dk, { mask: causalMask(3) }).scaled",
      causalWeights: "scoresToWeights(causal3.S, causal3.dk, { mask: causalMask(3) }).weights",
      causalRow2Scaled: "[causal3.S[1][0] / Math.SQRT2, causal3.S[1][1] / Math.SQRT2, causal3.S[1][2] / Math.SQRT2]",
      fullyMasked: "softmax([-Infinity, -Infinity])",
    },
    steps: [
      { label: "Scores", caption: "Raw scores of one query against three keys: [2, 1, 0].", latex: T`S=[2,\,1,\,0]`, values: [], highlight: "score bars" },
      { label: "Scale", caption: "Divide by the square root of $d_k$ = 2: [1.4142, 0.7071, 0].", latex: T`S/\sqrt{d_k}`, values: ["rowScaled"], highlight: "score bars" },
      { label: "Add the mask", caption: "Key 3 is padding: add -infinity to it and 0 to the others.", latex: T`S/\sqrt{d_k}+\mask{M}`, values: [], highlight: "key 3 hatched" },
      { label: "Softmax", caption: "Weights [0.6698, 0.3302, 0]: key 3 is exactly 0 and the rest add up to 1.", latex: T`\attn{a}=\mathrm{softmax}(\cdot)`, values: ["rowMasked"], highlight: "weight bars" },
      { label: "Compare", caption: "Compare with the unmasked weight on key 3: 0.1400.", latex: T`[0.5760,\,0.2840,\,0.1400]`, values: ["rowFree"], highlight: "third bar" },
    ],
  },
};
