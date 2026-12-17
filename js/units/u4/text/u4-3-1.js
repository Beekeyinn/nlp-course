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
      formula: T`\mathrm{Attention}(\q{Q},\k{K},\v{V})
=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V}`,
      inWords: "score, scale, then add M so blocked pairs become -infinity; softmax then gives them weight 0 and shares the rest among the allowed keys.",
      symbols: [
        { sym: "$\\mathrm{Attention}$", means: "the attention function that returns one blended vector per query" },
        { sym: "$\\q{Q}$", means: "queries, what each token is looking for" },
        { sym: "$\\k{K}$", means: "keys, how each token labels itself for matching" },
        { sym: "$\\v{V}$", means: "values, the content each token passes on" },
        { sym: "$\\mathrm{softmax}$", means: "turns each row of scores into shares that add up to one" },
        { sym: "$K^{\\top}$", means: "K with rows and columns swapped, so each query meets every key" },
        { sym: "$\\sqrt{d_k}$", means: "square root of the key width, used to shrink the scores" },
        { sym: "$\\mask{M}$", means: "mask added to the scores: zero where allowed, minus infinity where blocked" },
        { sym: "$s_i, s_j$", means: "raw score of key i or key j: the query dotted with that key" },
        { sym: "$\\mask{M}_j$", means: "mask entry for key j: 0 if allowed, minus infinity if blocked" },
        { sym: "$\\tilde s_i, \\tilde s_j$", means: "masked score of key i or key j: the scaled score plus its mask entry" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$\\attn{a}_i, \\attn{a}_j$", means: "attention weight on key i or key j" },
        { sym: "$\\sum_i$", means: "add up the terms over every key i" },
      ],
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
          text: "A mask value of 0 blocks nothing. In code a large negative number such as -1e9 stands in for -infinity. With -1e9 a fully blocked row still comes out uniform, whereas a true -infinity row gives a not-a-number result.",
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
          text: "Zeroing afterwards leaves a row below 1. Mask first.",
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
      symbols: [
        { sym: "$\\mask{M}$", means: "mask added to the scores: zero where allowed, minus infinity where blocked" },
        { sym: "$\\mask{M}_{\\text{causal}}$", means: "mask that blocks every future position" },
        { sym: "$\\mask{M}_{\\text{padding}}$", means: "mask that blocks the filler positions added to pad short sentences" },
      ],
      figure: "Causal triangle grid plus padding column grid combined into one grid with both hatched regions.",
    },
    {
      label: "Worked example: causal and padding together",
      points: [
        "Scores {{m.combS}} with $d_k$ = {{comb.dk}}, so $\\sqrt{d_k}$ = {{comb.sqrtDk}}. Key {{comb.padKey}} is padding.",
        "Row 1 may use key 1. Rows 2 and 3 may use keys 1 and 2.",
        "Row 2: softmax([{{comb.scaled.1.0}}, {{comb.scaled.1.1}}]) = [{{f.comb.weights.1.0}}, {{f.comb.weights.1.1}}].",
        "Row 3: softmax([{{comb.scaled.2.0}}, {{comb.scaled.2.1}}]) = [{{f.comb.weights.2.0}}, {{f.comb.weights.2.1}}].",
      ],
      figure: "Three 3 by 3 grids: causal, padding, and their sum with both hatched regions; the weights of rows 2 and 3 printed beside the sum.",
    },
    {
      label: "Masked output uses only allowed values",
      points: [
        "The output is the weights times V, so a blocked key adds nothing, whatever its value is.",
        "With q = {{m.outQ}}, keys {{m.outK}} and values {{m.outV}}, blocking key 3 gives weights [{{f.outEx.weights.0}}, {{f.outEx.weights.1}}, {{f.outEx.weights.2}}] and output [{{f.outEx.output.0}}, {{f.outEx.output.1}}].",
        "Left open, the padding value would pull the output to [{{f.outEx.free.0}}, {{f.outEx.free.1}}].",
      ],
      figure: "The weight bars of the example above two value tiles; the blocked bar is hatched at 0 and its value tile is greyed.",
    },
    {
      label: "A fully masked row",
      points: [
        "If every key in a row is blocked, softmax divides 0 by 0 and returns no valid number (not a number; a -1e9 stand-in would instead give a uniform row).",
        "Keep at least one allowed key per row.",
        "In a causal decoder the diagonal always is allowed, which guarantees this.",
      ],
      pitfalls: [
        {
          lead: "Never block a whole row.",
          text: "However many masks you add, keep one open key in every row.",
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
    {
      label: "Remember",
      points: [
        "Add 0 to allowed scores and −infinity to blocked ones, after scaling and before softmax.",
        "A blocked weight is exactly 0 and the rest still add up to 1.",
        "Masks add: a pair is blocked if any mask blocks it.",
        "Never block a whole row. Attention masks are not BERT's [MASK].",
      ],
      figure: "Not drawn: a short revision list.",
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
            "1 mark: a decoder must not see future tokens. 1 mark: blocked entries receive -infinity before softmax. 1 mark: $e^{-\\infty}$ = 0, so their weight is exactly 0 and the remaining weights still add up to 1.",
        },
        {
          ask: "The raw scores of 3 tokens are S = [[2,1,0],[1,2,0],[0,1,3]], $d_k$ = 2, with a causal mask (a token sees itself and earlier tokens). Give the masked scaled scores of row 2.",
          marks: 2,
          answer: "1 mark: row 2 scaled is [1/√2, 2/√2, 0/√2] = [0.7071, 1.4142, 0]. 1 mark: key 3 is blocked: [0.7071, 1.4142, -infinity].",
        },
        {
          ask: "Compute the masked attention weights of rows 2 and 3.",
          marks: 5,
          answer:
            "2 marks: row 2 is softmax([0.7071, 1.4142, -infinity]) = [0.3302, 0.6698, 0]. 2 marks: row 3 blocks nothing, so softmax([0, 0.7071, 2.1213]) = [0.0879, 0.1784, 0.7337]. 1 mark: both rows add up to 1.",
          check: {
            label: "Weights of row 2 (first two entries), then of row 3 (5 numbers)",
            expectedKey: "causalRows23",
            steps: [
              "Scale every score by $\\sqrt{d_k}$ = {{f.sqrtDk}}, then give each blocked key $-\\infty$: row 2 blocks its third key and row 3 blocks nothing.",
              "Take e to each allowed scaled score and divide by that row's sum, so each row adds up to 1.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Padding mask. (10 marks)",
      parts: [
        {
          ask: "A query has raw scores [2, 1, 0] against three keys, and the third key is a padding token. $d_k$ = 2. Compute the weights without a mask.",
          marks: 3,
          answer: "1 mark: scaled [1.4142, 0.7071, 0]. 2 marks: softmax [0.5760, 0.2840, 0.1400].",
          check: {
            label: "Weights with no mask (3 numbers)",
            expectedKey: "rowFree",
            steps: [
              "Divide each score by $\\sqrt{d_k}$ = {{f.sqrtDk}}: {{f.rowScaled.0}}, {{f.rowScaled.1}} and {{f.rowScaled.2}}.",
              "Take e to each scaled score, then divide each by their sum.",
            ],
          },
        },
        {
          ask: "Compute the weights with a padding mask on key 3. How much attention would be wasted without it?",
          marks: 4,
          answer: "2 marks: with the mask, softmax([1.4142, 0.7071, -infinity]) = [0.6698, 0.3302, 0]. 1 mark: the blocked weight is exactly 0. 1 mark: without the mask 0.1400 of the attention goes to the padding token.",
          check: {
            label: "Weights with the padding mask (3 numbers)",
            expectedKey: "rowMasked",
            steps: [
              "Add $-\\infty$ to the scaled score of key {{padKey}} and 0 to the others.",
              "A blocked key has weight exactly 0, so only the other two keys share the row.",
            ],
          },
        },
        {
          ask: "Someone sets the third weight to 0 after the softmax and does nothing else. What is wrong?",
          marks: 3,
          answer: "1 mark: the row becomes [0.5760, 0.2840, 0], which adds up to 0.8600, not 1. 1 mark: it must be renormalised, and dividing by 0.8600 gives [0.6698, 0.3302]. 1 mark: that is the same as masking before softmax.",
        },
      ],
    },
    {
      prompt: "Causal and padding masks together. (10 marks)",
      parts: [
        {
          ask: "Three tokens have the score table {{m.combS}} (row = query, column = key) with $d_k$ = {{comb.dk}}. The decoder is causal and key {{comb.padKey}} is padding. Say which keys each row may use.",
          marks: 2,
          answer: "1 mark: causal lets row i use keys 1 to i. 1 mark: padding also removes key {{comb.padKey}}, so row 1 uses key 1 and rows 2 and 3 use keys 1 and 2.",
        },
        {
          ask: "Scale row 2 and give its masked weights.",
          marks: 4,
          answer: "1 mark: divide by $\\sqrt{d_k}$ = {{comb.sqrtDk}}. 1 mark: the allowed scaled scores are [{{comb.scaled.1.0}}, {{comb.scaled.1.1}}]. 2 marks: softmax gives [{{f.comb.weights.1.0}}, {{f.comb.weights.1.1}}], and key 3 gets 0.",
          check: { label: "Row 2: the two allowed scaled scores, then their weights (4 numbers)", expectedKey: "combRow2", steps: ["Scale by $\\sqrt{d_k}$ = {{comb.sqrtDk}}, keep keys 1 and 2, then take softmax over those two."] },
        },
        {
          ask: "Give the masked weights of row 3, the padding token's own row, for the allowed keys.",
          marks: 4,
          answer: "1 mark: row 3 may use keys 1 and 2, because the padding mask blocks key 3 for every row. 1 mark: the scaled scores are [{{comb.scaled.2.0}}, {{comb.scaled.2.1}}]. 2 marks: softmax gives [{{f.comb.weights.2.0}}, {{f.comb.weights.2.1}}].",
          check: { label: "Row 3: weights of keys 1 and 2 (2 numbers)", expectedKey: "combRow3" },
        },
      ],
    },
    {
      prompt: "Masked attention output. (10 marks)",
      parts: [
        {
          ask: "One query q = {{m.outQ}}, keys {{m.outK}} and values {{m.outV}}, with $d_k$ = {{outEx.dk}}. Key 3 is padding. Give the attention weights.",
          marks: 4,
          answer: "1 mark: scores [{{outEx.scores.0}}, {{outEx.scores.1}}, {{outEx.scores.2}}]. 1 mark: scaled by $\\sqrt{d_k}$ and key 3 blocked. 2 marks: weights [{{f.outEx.weights.0}}, {{f.outEx.weights.1}}, {{f.outEx.weights.2}}].",
          check: { label: "Masked weights (3 numbers)", expectedKey: "outWeights" },
        },
        {
          ask: "Give the attention output.",
          marks: 3,
          answer: "1 mark: weights times values. 2 marks: [{{f.outEx.output.0}}, {{f.outEx.output.1}}]. With weights hand-rounded to 4 decimals first the result is [{{f.outEx.hand.0}}, {{f.outEx.hand.1}}]; the two differ only in the last digit.",
          check: { label: "Masked output (2 numbers)", expectedKey: "outVector", steps: ["Add the weights times the rows of V: only keys 1 and 2 contribute."] },
        },
        {
          ask: "What would the output be with no mask, and what has gone wrong?",
          marks: 3,
          answer: "2 marks: the free weights [{{f.outEx.freeWeights.0}}, {{f.outEx.freeWeights.1}}, {{f.outEx.freeWeights.2}}] give the output [{{f.outEx.free.0}}, {{f.outEx.free.1}}]. 1 mark: the padding value leaks in with weight {{f.outEx.freeWeights.2}}.",
          check: { label: "Output with no mask (2 numbers)", expectedKey: "outFree" },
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
        tex: T`\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V},
\mask{M}_{ij}\in\{0,-\infty\}`,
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-3-1.js.
  intuition: {
    text: "A mask is a gate on each query and key pair. A gate of 0 leaves the pair open, and a gate of minus infinity shuts it. Take one query and {{n}} keys. With nothing blocked, key {{padKey}} would take {{f.padFreeWeight}} of the attention. Shut it and its weight is exactly 0, while the other keys share the whole 1: {{f.rowMasked.0}} and {{f.rowMasked.1}}.",
    figure: "A 3 by 3 mask grid (0 = allowed, minus infinity = blocked, hatched) with the chosen query row outlined, above a table for that query: raw score, scaled score, mask, scaled plus mask, weight with no mask and weight with the chosen mask, one column per key. Radio buttons pick the query (1 to 3) and the mask (none, padding, causal, both). Blocked cells are hatched and print minus infinity or 0; weights are purple from pale (0) to deep (1) with every number printed. A live line lists the allowed and blocked keys and the weights.",
  },
  workItOut: {
    kind: "calc",
    question: T`One query is scored against {{n}} keys, giving the raw scores [{{rowScores.0}}, {{rowScores.1}}, {{rowScores.2}}], and $d_k$ = {{dk}}. Key {{padKey}} is a padding token, so a padding mask blocks it. Find the scaled scores, then the masked weights, to four decimals. Then zero key {{padKey}} after the softmax instead, divide by the new total, and show that the weights agree.`,
    steps: [
      {
        label: "Read the scores and the padded key",
        calc: T`$s_j$ = [{{rowScores.0}}, {{rowScores.1}}, {{rowScores.2}}], one raw score per key
key {{padKey}} is a padding token`,
        why: "One query gives one raw score per key, and a padding key still gets a score.",
      },
      {
        label: "Scale the scores",
        formula: T`\dfrac{s_j}{\sqrt{d_k}}`,
        inWords: "divide every raw score by the square root of the key size.",
        calc: T`$d_k$ = {{dk}}, so $\sqrt{d_k}$ = {{f.sqrtDk}}
{{rowScores.0}} / {{f.sqrtDk}} = {{f.rowScaled.0}}
{{rowScores.1}} / {{f.sqrtDk}} = {{f.rowScaled.1}}
{{rowScores.2}} / {{f.sqrtDk}} = {{f.rowScaled.2}}`,
        why: "Scale first, so every allowed score is divided exactly once.",
      },
      {
        label: "Add the mask",
        formula: T`\tilde s_j=\dfrac{s_j}{\sqrt{d_k}}+\mask{M}_j`,
        inWords: "add the mask entry of each key to its scaled score: 0 keeps it, minus infinity blocks it.",
        calc: T`$\mask{M}$ = $[{{maskTex}}]$
key 1: {{f.rowScaled.0}} + 0 = {{f.rowScaled.0}}
key 2: {{f.rowScaled.1}} + 0 = {{f.rowScaled.1}}
key {{padKey}}: {{f.rowScaled.2}} + $(-\infty)$ = $-\infty$`,
        why: "An allowed key gets 0 added and keeps its score; the blocked key gets minus infinity.",
      },
      {
        label: "Take e to each score",
        formula: T`e^{\tilde s_j}`,
        inWords: "raise e to each masked score; minus infinity gives exactly 0.",
        // $e^{{{x}}}$ is safe: the `$` is followed by `e`, not `{`.
        calc: T`$e^{{{f.rowScaled.0}}}$ = {{f.maskedExps.0}}
$e^{{{f.rowScaled.1}}}$ = {{f.maskedExps.1}}
$e^{-\infty}$ = {{f.maskedExps.2}}
sum = {{f.maskedExps.0}} + {{f.maskedExps.1}} + {{f.maskedExps.2}} = {{f.maskedSum}}`,
        why: "e to the power minus infinity is 0, so the blocked key adds nothing to the sum.",
      },
      {
        label: "Divide by the sum",
        formula: T`\attn{a}_j=\dfrac{e^{\tilde s_j}}{\sum_i e^{\tilde s_i}}`,
        inWords: "divide each e-power by the total of all of them, so the weights add up to 1.",
        calc: T`$\attn{a}_1$ = {{f.maskedExps.0}} / {{f.maskedSum}} = {{f.rowMasked.0}}
$\attn{a}_2$ = {{f.maskedExps.1}} / {{f.maskedSum}} = {{f.rowMasked.1}}
$\attn{a}_3$ = {{f.maskedExps.2}} / {{f.maskedSum}} = {{f.rowMasked.2}}`,
        why: "The blocked weight is exactly 0, so the other weights share the whole 1.",
      },
      {
        label: "Compare with zeroing afterwards",
        formula: T`\dfrac{\attn{a}_j}{\sum_i\attn{a}_i}`,
        inWords: "divide each kept weight by the total of the kept weights, so the row adds up to 1 again.",
        calc: T`no mask: sum = {{freeExpText.0}} + {{freeExpText.1}} + {{freeExpText.2}} = {{f.freeSum}}; weights = [{{f.rowFree.0}}, {{f.rowFree.1}}, {{f.rowFree.2}}]
zero key {{padKey}} afterwards: [{{f.rowZeroAfter.0}}, {{f.rowZeroAfter.1}}, {{f.rowZeroAfter.2}}], sum = {{f.zeroSum}}
divide each by {{f.zeroSum}}: [{{f.rowRenormalised.0}}, {{f.rowRenormalised.1}}, 0]`,
        why: "Zeroing afterwards leaves a row below 1; dividing by its sum repairs it and matches masking first.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Dot one query with each of {{n}} keys to get the raw scores [{{rowScores.0}}, {{rowScores.1}}, {{rowScores.2}}]." },
      { caption: T`Divide each score by $\sqrt{d_k}$ = {{f.sqrtDk}}: the scores become {{f.rowScaled.0}}, {{f.rowScaled.1}} and {{f.rowScaled.2}}.` },
      { caption: T`Add 0 to the keys that stay open and $-\infty$ to key {{padKey}}, the padding token, so its score cannot be used.` },
      { caption: "Run the softmax on the row: the weights are {{f.rowMasked.0}}, {{f.rowMasked.1}} and {{f.rowMasked.2}}, and they add up to 1." },
      { caption: "Compare with no mask: key {{padKey}} would have taken {{f.padFreeWeight}} of the attention, and now takes 0." },
    ],
  },
  check: [
    {
      q: "What value is added to a blocked score, and when, so that its attention weight becomes exactly 0?",
      options: [
        "Add 0 to the blocked scores, after the softmax has run.",
        "Add 1 to the blocked scores, before the softmax runs.",
        "Add minus infinity to blocked scores, before the softmax.",
        "Add minus infinity to blocked scores, after the softmax runs.",
      ],
      answer: 2,
      why: [
        "Not correct: adding 0 changes no score, so the blocked pair keeps its weight.",
        "Not correct: adding 1 lifts the score, so the blocked key takes more weight, not exactly 0.",
        T`Correct: $e^{-\infty}$ = 0, so the blocked weight is exactly 0, and the softmax then shares the whole 1 among the allowed keys.`,
        "Not correct: minus infinity is the right value, but the softmax has already run. Added to a weight it gives minus infinity, not 0, and the row stops adding up to 1.",
      ],
    },
    {
      q: T`The raw scores [{{rowScores.0}}, {{rowScores.1}}, {{rowScores.2}}] have $d_k$ = {{dk}}, and key {{padKey}} is a padding token. Which attention weights does the padding mask give?`,
      options: [
        "[{{f.rowFree.0}}, {{f.rowFree.1}}, {{f.rowFree.2}}], softmax with no key blocked",
        "[{{f.rowMasked.0}}, {{f.rowMasked.1}}, {{f.rowMasked.2}}], softmax with key {{padKey}} blocked",
        "[{{f.rowZeroAfter.0}}, {{f.rowZeroAfter.1}}, {{f.rowZeroAfter.2}}], the no-mask weights zeroed after",
        "[{{f.rowEven.0}}, {{f.rowEven.1}}, {{f.rowEven.2}}], the two open keys sharing equally",
      ],
      answer: 1,
      why: [
        "Not correct: this is the result with nothing blocked, so key {{padKey}} still takes {{f.padFreeWeight}} of the attention.",
        T`Correct: the scaled scores [{{f.rowScaled.0}}, {{f.rowScaled.1}}, $-\infty$] give {{f.rowMasked.0}} and {{f.rowMasked.1}}, and the blocked key gets exactly 0.`,
        "Not correct: zeroing key {{padKey}} after the softmax leaves a row that adds up to {{f.zeroSum}}, not 1.",
        "Not correct: an equal share ignores the scores. The weights must follow the scaled scores {{f.rowScaled.0}} and {{f.rowScaled.1}}, so key 1 gets more than key 2.",
      ],
    },
    {
      q: "Every key in one row is blocked with exactly minus infinity. What does the softmax give for that row?",
      options: [
        "The softmax divides 0 by 0, so the row has no valid weights.",
        "Every weight becomes 0, so the row adds up to 0 instead of 1.",
        "Every weight becomes 1, because no other key is left to compete.",
        "The weights share the whole equally, one over the number of keys.",
      ],
      answer: 0,
      why: [
        T`Correct: every term $e^{-\infty}$ is 0, so the sum is 0 and each weight is 0 / 0, which is not a number. Keep at least one allowed key in every row.`,
        "Not correct: a weight is a term divided by the sum, and with both 0 it is 0 / 0, not 0. A weight of 0 is possible only when another key stays allowed.",
        "Not correct: a weight of 1 needs a nonzero term to divide by itself. Here every term is 0, so no weight reaches 1.",
        "Not correct: an equal share needs finite scores that are equal. Every blocked score is minus infinity, so there is nothing to share.",
      ],
    },
    {
      q: "A learner takes the weights with nothing blocked, [{{f.rowFree.0}}, {{f.rowFree.1}}, {{f.rowFree.2}}], and sets key {{padKey}} to 0 after the softmax. What is wrong with the result?",
      options: [
        "Nothing is wrong: the blocked weight is 0 and the rest are unchanged.",
        "The row adds up to more than 1, because zeroing adds weight to the rest.",
        "The blocked weight should be minus infinity, so that the row adds up to 1.",
        "The row adds up to {{f.zeroSum}}, not 1, so it needs dividing by its sum.",
      ],
      answer: 3,
      why: [
        "Not correct: the rest being unchanged is the problem. They still add up to only {{f.zeroSum}}, so the row is not a set of weights.",
        "Not correct: zeroing takes weight away and adds none, so the row adds up to {{f.zeroSum}}, which is less than 1.",
        "Not correct: a weight of minus infinity is not a weight, and it would drag the whole sum to minus infinity. Minus infinity belongs on the score before the softmax.",
        "Correct: the kept weights add up to {{f.zeroSum}}, and dividing each by it gives {{f.rowRenormalised.0}} and {{f.rowRenormalised.1}}, the same as masking before the softmax.",
      ],
    },
    {
      q: T`A query has the raw scores [{{input.scores.0}}, {{input.scores.1}}, {{input.scores.2}}] against three keys, with $d_k$ = {{input.dk}}, and key {{input.blockedKey}} is padding. After scaling, masking and softmax, what weight does key 1 get?`,
      compute: true,
      // Inert text (the displayed options come from bind().compute.options, same order); kept free of 2+ digit runs.
      options: [
        "Softmax of all the scores, with no mask",
        T`Softmax of the masked scores divided by $d_k$`,
        T`Softmax of the masked scores divided by $\sqrt{d_k}$`,
        "Softmax of the masked scores, with no scaling",
      ],
      answer: 2,
      why: [
        "Not correct: this is the weight with nothing blocked, {{f.alt.free.0}}. The padding key still takes a share, so key 1 gets too little.",
        T`Not correct: this divides by $d_k$ = {{input.dk}} instead of $\sqrt{d_k}$ = {{alt.sqrtDk}}, which squeezes the gap between the open keys too far.`,
        T`Correct: dividing by $\sqrt{d_k}$ = {{alt.sqrtDk}} gives {{f.alt.scaled.0}} and {{f.alt.scaled.1}} for the open keys, key {{input.blockedKey}} is $-\infty$, and softmax gives {{f.alt.weights.0}} to key 1.`,
        "Not correct: this skips the scaling, so the gap between the open keys stays {{alt.rawGapText}} instead of {{f.alt.scaledGap}}, and key 1 takes nearly everything.",
      ],
    },
  ],
  data: {
    examples: {
      row: { scores: [[2, 1, 0]], dk: 2, padMask: [[0, 0, -Infinity]] },
      causal3: { S: [[2, 1, 0], [1, 2, 0], [0, 1, 3]], dk: 2 },
      // O4: causal + padding together, and a masked output with values.
      comb: { S: [[4, 2, 6], [2, 6, 4], [4, 0, 2]], dk: 4, padKey: 3 },
      outEx: { Q: [2, 1], K: [[1, 0], [0, 1], [0, 0]], V: [[3, 2], [1, 4], [9, 9]], dk: 2, padKey: 3 },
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
