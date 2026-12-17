// 4.3.2 Causal attention for autoregressive models. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-3-2",
  title: "Causal attention for autoregressive models",
  theory: [
    {
      label: "Predict the next token",
      points: [
        "An autoregressive model writes one token at a time, each chosen from the tokens before it.",
        "The probability of a text is the product of one next-token probability per position.",
        "A position must therefore never read the tokens that come after it.",
      ],
      formula: T`P(x_1,\dots,x_n)=\prod_{i=1}^{n}P(x_i\mid x_1,\dots,x_{i-1})`,
      inWords: "the chance of the whole text is the chance of each token given everything before it, multiplied together.",
      symbols: [
        { sym: "$P(\\cdot)$", means: "probability of the text or token inside the brackets" },
        { sym: "$x_i$", means: "the token at position i" },
        { sym: "$x_1,\\dots,x_n$", means: "the whole sequence, from the first token to the last" },
        { sym: "$n$", means: "number of tokens in the sequence" },
        { sym: "$\\prod$", means: "multiply the terms for every i together" },
        { sym: "$\\mid$", means: "read as given: the condition that follows is already known" },
        { sym: "$x_{i-1}$", means: "the token just before position i" },
      ],
      figure: "Tokens I, like, NLP appear one at a time; at each step an arrow reads only the tokens to its left and predicts the next one.",
    },
    {
      label: "Worked example: probability and loss of a text",
      points: [
        "The model gives I, like, NLP the next-token probabilities {{f.lm.probs.0}}, {{f.lm.probs.1}} and {{f.lm.probs.2}}.",
        "P(text) = {{f.lm.probs.0}} · {{f.lm.probs.1}} · {{f.lm.probs.2}} = {{f.lm.prob}}.",
        "Loss per token is −ln p: [{{f.lm.nll.0}}, {{f.lm.nll.1}}, {{f.lm.nll.2}}], total {{f.lm.total}}.",
        "Training lowers the mean, {{f.lm.mean}}; its exponent, the perplexity, is {{f.lm.pp}}.",
      ],
      figure: "Three tokens, each with its probability above and its loss bar below; the bars add into one total.",
    },
    {
      label: "The causal mask",
      points: [
        "Causal attention lets token i attend to tokens j with j ≤ i: itself and the past.",
        "The mask is -infinity above the diagonal.",
        "For 4 tokens, 10 of the 16 pairs are visible; in general n(n+1)/2 of n squared.",
      ],
      formula: T`\mask{M}_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases},\qquad \text{visible pairs}=\dfrac{n(n+1)}{2}`,
      inWords: "a word may see itself and the past; the future is blocked before softmax, so its weight is exactly 0.",
      symbols: [
        { sym: "$\\mask{M}_{ij}$", means: "mask entry for query position i looking at key position j" },
        { sym: "$i$", means: "position of the query word" },
        { sym: "$j$", means: "position of the key word being looked at" },
        { sym: "$-\\infty$", means: "minus infinity: softmax turns it into weight exactly zero" },
        { sym: "$n$", means: "number of tokens in the sequence" },
        { sym: "$\\text{visible pairs}$", means: "count of query-key pairs the mask lets through" },
        { sym: "$\\q{q}, \\k{k}_j$", means: "query vector of the token and key vector of token j" },
        { sym: "$\\cdot$", means: "dot product: multiply entry by entry, then add" },
        { sym: "$s_j$", means: "raw score of key j: the query dotted with that key" },
        { sym: "$d_k$", means: "width of each key vector" },
        { sym: "$\\tilde s_j, \\tilde s_l$", means: "masked score of key j or key l: the scaled score plus its mask entry" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$\\attn{a}_j$", means: "attention weight on key j" },
        { sym: "$\\sum_j, \\sum_l$", means: "add up the terms over every key j or l" },
        { sym: "$z$", means: "output vector of the token" },
        { sym: "$\\v{v}_j$", means: "value vector of token j" },
      ],
      pitfalls: [
        {
          lead: "The diagonal is allowed.",
          text: "A token may attend to itself (j ≤ i). Blocking the diagonal would leave row 1 with no key at all and produce no valid number.",
        },
        {
          lead: "Mask with -infinity before softmax.",
          text: "Adding 0 hides nothing, and zeroing weights afterwards leaves rows that do not add up to 1.",
        },
      ],
      figure: "A 4 by 4 grid, row = query, column = key: ticks on and below the diagonal, crosses above it; counters 10 visible and 6 blocked.",
    },
    {
      label: "Worked example: three tokens",
      points: [
        "Tokens I, like, NLP with Q = K = [[1,0],[0,1],[1,1]], V = [[1,0],[0,2],[2,2]], $d_k$ = 2.",
        "Weights: [[1, 0, 0], [0.3302, 0.6698, 0], [0.2483, 0.2483, 0.5035]].",
        "Output: [[1, 0], [0.3302, 1.3395], [1.2552, 1.5035]].",
        "Row 1 can only see itself, so its weight is exactly 1.",
      ],
      pitfalls: [
        {
          lead: "Row 1 is always [1, 0, 0].",
          text: "The first token sees only itself, so its weight is exactly 1 whatever the scores are.",
        },
      ],
      figure: "A lower-triangular purple weight grid; row 1 is a single full cell, rows 2 and 3 fan out leftwards over the green value rows.",
    },
    {
      label: "The future cannot change the past",
      points: [
        "Change token 3 to x = [3,0] with value [5,5].",
        "With the mask, rows 1 and 2 stay [1, 0] and [0.3302, 1.3395]; only row 3 changes.",
        "Without the mask, row 1 jumps from [1.2033, 1.1978] to [3.8468, 3.8443]: the earlier tokens would peek at the answer.",
      ],
      figure: "Two stacks of output rows before and after editing token 3; with the mask only the third row changes colour, without it every row changes.",
    },
    {
      label: "Training versus generation",
      points: [
        "In training the whole text is known, so all positions are computed in one parallel pass.",
        "The mask hides each position's own future (teacher forcing).",
        "In generation the model predicts one token, appends it and repeats, so the steps cannot run in parallel.",
      ],
      pitfalls: [
        {
          lead: "Parallel training, sequential generation.",
          text: "Causal masking allows a parallel training pass. It does not allow parallel generation, because each new token depends on the previous one.",
        },
      ],
      figure: "Left: a full lower-triangular grid filled in one sweep. Right: the same grid revealed row by row over four time steps, one new token each.",
    },
    {
      label: "The KV cache",
      points: [
        "Under the causal mask the keys and values of earlier tokens never change.",
        "A decoder stores them, so each step adds only one new query.",
        "At step 4 that is 4 dot products with the cache, against 10 if everything is recomputed.",
        "The price is memory: 2 · 4 · 64 = 512 numbers per head per layer.",
      ],
      figure: "Four steps drawn as a growing stack of key-value pairs; only the newest row is recomputed (lit), older rows are reused (grey).",
    },
    {
      label: "Worked example: the KV cache over {{kv.steps}} steps",
      points: [
        "At step {{kv.steps}} the cache needs {{kv.last.withCache}} dot products; recomputing everything needs {{kv.last.withoutCache}}.",
        "Over steps 1 to {{kv.steps}}: {{kv.totalWith}} dot products with the cache, {{kv.totalWithout}} without it.",
        "With $d_k$ = {{kv.dk}} the cache holds 2 · {{kv.steps}} · {{kv.dk}} = {{kv.last.cachedFloats}} numbers per head per layer.",
      ],
      figure: "A table of steps with paired bars: dot products with the cache and without it.",
    },
    {
      label: "Causal versus cross-attention",
      points: [
        "Both live in the decoder.",
        "Causal self-attention takes Q, K and V from the decoder's own tokens and sees only the current and earlier ones.",
        "Cross-attention takes Q from the decoder and K and V from the encoder and sees every source token.",
        "Its purpose is to retrieve source information, not to stop leakage.",
      ],
      pitfalls: [
        {
          lead: "Causal is not cross.",
          text: "A decoder can still attend to every encoded source token in cross-attention. The causal restriction applies only to the target tokens the decoder has written.",
        },
      ],
      figure: "Two columns: causal (decoder to decoder, triangle) and cross (decoder to encoder, full rectangle); Q, K, V arrows coloured by origin.",
    },
    {
      label: "Remember",
      points: [
        "Token i sees j ≤ i; the mask is −infinity above the diagonal and the diagonal stays open.",
        "Visible pairs: n(n+1)/2 of n². Row 1 is always [1, 0, …].",
        "The future cannot change the past, so one masked pass trains every position.",
        "Generation is sequential; the KV cache stores keys and values already computed.",
      ],
      figure: "Not drawn: a short revision list.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-3-2.js.
  intuition: {
    text: "Read one row at a time. With the causal mask, {{tokens.1}} reads only {{tokens.0}} and itself, so {{tokens.2}} is blocked and gets a weight of exactly {{triWeights.1.2}}. The two open weights, {{f.triWeights.1.0}} and {{f.triWeights.1.1}}, still add up to {{f.rowSums.1}}. With the mask off, {{tokens.2}} would take {{f.triWeightsFree.1.2}} of the attention.",
    figure: "The 3 by 3 attention weight table, each cell purple from pale (0) to deep (1) with its weight printed. Radio buttons pick the token whose row is read and turn the causal mask on or off. With the mask on, the cells after the diagonal print 0 and are tagged blocked; with it off every cell has weight. A line lists the tokens the row reads and the ones hidden, a bar splits the row between the past (with itself) and the future, and a spoken summary gives the weights and the share on later tokens.",
  },
  workItOut: {
    kind: "calc",
    question: T`A decoder reads the tokens {{tokens.0}}, {{tokens.1}}, {{tokens.2}} with $\q{Q}$ = $\k{K}$ = {{m.Q}}, $\v{V}$ = {{m.V}} and $d_k$ = {{dk}}. Using a causal mask, find the attention weights and the output of the token {{tokens.1}}, then the weights of the token {{tokens.0}}. Give weights and output to four decimals; round the weights first, then multiply by $\v{V}$.`,
    steps: [
      {
        label: "Score the token against every key",
        formula: T`s_j=\q{q}\cdot\k{k}_j`,
        inWords: "multiply the token's query by one key entry by entry, then add. Do it for every key, later ones too.",
        calc: T`$\q{q}_2$ = [{{Q.1.0}}, {{Q.1.1}}], the token {{tokens.1}}
$\q{q}_2\cdot\k{k}_1$ = {{Q.1.0}}·{{K.0.0}} + {{Q.1.1}}·{{K.0.1}} = {{triScores.1.0}}
$\q{q}_2\cdot\k{k}_2$ = {{Q.1.0}}·{{K.1.0}} + {{Q.1.1}}·{{K.1.1}} = {{triScores.1.1}}
$\q{q}_2\cdot\k{k}_3$ = {{Q.1.0}}·{{K.2.0}} + {{Q.1.1}}·{{K.2.1}} = {{triScores.1.2}}`,
        why: "Every key gets a score first, including the key that comes after this token.",
      },
      {
        label: "Scale the scores",
        formula: T`\dfrac{s_j}{\sqrt{d_k}}`,
        inWords: "divide every score by the square root of the key size.",
        calc: T`$d_k$ = {{dk}}, so $\sqrt{d_k}$ = {{f.sqrtDk}}
{{triScores.1.0}} / {{f.sqrtDk}} = {{f.triScaledFree.1.0}}
{{triScores.1.1}} / {{f.sqrtDk}} = {{f.triScaledFree.1.1}}
{{triScores.1.2}} / {{f.sqrtDk}} = {{f.triScaledFree.1.2}}`,
        why: "Dividing by the square root of the key size keeps the gaps from growing with it.",
      },
      {
        label: "Block the keys after this token",
        formula: T`\tilde s_j=\dfrac{s_j}{\sqrt{d_k}}+\mask{M}_{ij}`,
        inWords: "add the mask entry to each scaled score: 0 for the token itself and the past, minus infinity for the future.",
        calc: T`key 1 ({{tokens.0}}): {{f.triScaledFree.1.0}} + 0 = {{f.triScaledFree.1.0}}
key 2 ({{tokens.1}}): {{f.triScaledFree.1.1}} + 0 = {{f.triScaledFree.1.1}}
key 3 ({{tokens.2}}): {{f.triScaledFree.1.2}} + $-\infty$ = $-\infty$`,
        why: "A token may read itself and the past, so only the later key is hidden.",
      },
      {
        label: "Softmax over the open keys",
        formula: T`\attn{a}_j=\dfrac{e^{\tilde s_j}}{\sum_l e^{\tilde s_l}}`,
        inWords: "raise e to each masked score and divide by the total, so the open weights add up to 1.",
        calc: T`$e^{{{f.triScaledFree.1.0}}}$ = {{f.row2Exps.0}}
$e^{{{f.triScaledFree.1.1}}}$ = {{f.row2Exps.1}}
$e^{-\infty}$ = 0
sum = {{f.row2ExpSum}}
$\attn{a}_1$ = {{f.row2Exps.0}} / {{f.row2ExpSum}} = {{f.triWeights.1.0}}
$\attn{a}_2$ = {{f.row2Exps.1}} / {{f.row2ExpSum}} = {{f.triWeights.1.1}}
$\attn{a}_3$ = {{triWeights.1.2}}`,
        why: "Softmax gives the open keys positive weights that add up to one, and the blocked key exactly zero.",
      },
      {
        label: "Check the row, then the first token",
        formula: T`\sum_j\attn{a}_j=1`,
        inWords: "the weights of one token add up to 1.",
        calc: T`{{f.triWeights.1.0}} + {{f.triWeights.1.1}} + {{triWeights.1.2}} = {{f.rowSums.1}}
first token {{tokens.0}}: [{{triWeights.0.0}}, {{triWeights.0.1}}, {{triWeights.0.2}}]`,
        why: "A row always adds up to one, and the first token has a single open key, so its weight is one.",
      },
      {
        label: "Blend the visible values",
        formula: T`z=\sum_j\attn{a}_j\,\v{v}_j`,
        inWords: "multiply each value row by its weight and add the rows.",
        calc: T`$\v{v}_1$ = [{{V.0.0}}, {{V.0.1}}], $\v{v}_2$ = [{{V.1.0}}, {{V.1.1}}]
{{f.triWeights.1.0}}·{{V.0.0}} + {{f.triWeights.1.1}}·{{V.1.0}} = {{f.triOutputHand.1.0}}
{{f.triWeights.1.0}}·{{V.0.1}} + {{f.triWeights.1.1}}·{{V.1.1}} = {{f.triOutputHand.1.1}}
unrounded weights give [{{f.triOutput.1.0}}, {{f.triOutput.1.1}}]
$z$ = [{{f.triOutputHand.1.0}}, {{f.triOutputHand.1.1}}] by hand (weights rounded first)`,
        why: "Value 3 is not used: its weight is zero, so the future cannot reach this output.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Dot every query with every key: the grid of scores has {{n}} rows and {{n}} columns, and its last row is [{{triScores.2.0}}, {{triScores.2.1}}, {{triScores.2.2}}]." },
      { caption: T`Divide by $\sqrt{d_k}$ = {{f.sqrtDk}} and put minus infinity after the diagonal: row {{tokens.1}} keeps {{f.triScaledFree.1.0}} and {{f.triScaledFree.1.1}} and loses its last key.` },
      { caption: "Softmax each row: row {{tokens.0}} becomes [{{triWeights.0.0}}, {{triWeights.0.1}}, {{triWeights.0.2}}], row {{tokens.1}} becomes [{{f.triWeights.1.0}}, {{f.triWeights.1.1}}, {{triWeights.1.2}}], and every row adds up to {{f.rowSums.0}}." },
      { caption: "Multiply the weights by V: row {{tokens.1}} uses only the first two values and gives [{{f.triOutput.1.0}}, {{f.triOutput.1.1}}]." },
      { caption: "Edit {{tokens.2}} and run again: with the mask only row 3 moves, from [{{f.triOutput.2.0}}, {{f.triOutput.2.1}}] to [{{f.editedCausalOutput.2.0}}, {{f.editedCausalOutput.2.1}}], but without it row 1 jumps to [{{f.editedFreeOutput.0.0}}, {{f.editedFreeOutput.0.1}}]." },
    ],
  },
  check: [
    {
      q: "A decoder layer with causal self-attention processes {{countN}} tokens. How many query-key pairs are visible?",
      options: ["{{pairsBlocked}}", "{{pairsVisible}}", "{{pairsOffDiagonal}}", "{{pairsFull}}"],
      answer: 1,
      why: [
        "Not correct: {{pairsBlocked}} is the number of blocked pairs, the ones after the diagonal, not the visible ones.",
        "Correct: token i sees i tokens, so the visible pairs are 1 + 2 + ... + {{countN}} = n(n+1)/2 = {{pairsVisible}}. The other {{pairsBlocked}} of {{pairsFull}} pairs are blocked.",
        "Not correct: {{pairsOffDiagonal}} counts every pair off the diagonal, in both triangles. The diagonal is visible and the upper triangle is not.",
        "Not correct: {{pairsFull}} counts every pair, which is what a layer with no mask sees.",
      ],
    },
    {
      q: "Under a causal mask, what are the attention weights of the first token, {{tokens.0}}, in a sentence of three tokens?",
      options: [
        "[{{triWeights.0.0}}, {{triWeights.0.1}}, {{triWeights.0.2}}]: it sees only itself, because every later key is blocked.",
        "An even split between itself and the second token, which comes next.",
        "They depend on the scores against all three tokens, later ones too.",
        "All zero, because the first token has no earlier token to read.",
      ],
      answer: 0,
      why: [
        "Correct: row 1 allows only its own key, so softmax over one open score gives exactly {{triWeights.0.0}}, whatever the score is. The other two keys are blocked and get {{triWeights.0.1}}.",
        "Not correct: the second token comes after the first one, so its key is blocked. Only the first token's own key stays open.",
        "Not correct: the scores against the later tokens are blocked before softmax, so they cannot change this row.",
        "Not correct: a token may attend to itself, so the diagonal stays open. With no open key at all, softmax would give no valid number.",
      ],
    },
    {
      q: "The last token, {{tokens.2}}, is edited and the decoder runs again with the causal mask. Which output rows change?",
      options: [
        "Every row, because each row's softmax reads all the tokens.",
        "Only the first row, because it is the start of the text.",
        "Only the last row, because no earlier token can read it.",
        "The rows before it, because they have to agree with it.",
      ],
      answer: 2,
      why: [
        "Not correct: with the mask, a row never reads the tokens after it. Without the mask every row would change, and row 1 would move from [{{f.triFreeOutput.0.0}}, {{f.triFreeOutput.0.1}}] to [{{f.editedFreeOutput.0.0}}, {{f.editedFreeOutput.0.1}}].",
        "Not correct: the first row sees only itself, so it stays [{{triOutput.0.0}}, {{triOutput.0.1}}] after the edit. Being first gives it no extra weight.",
        "Correct: only the last row reads the edited token. Rows 1 and 2 keep their outputs, and row 3 moves from [{{f.triOutput.2.0}}, {{f.triOutput.2.1}}] to [{{f.editedCausalOutput.2.0}}, {{f.editedCausalOutput.2.1}}].",
        "Not correct: nothing flows backwards. Row 2 stays [{{f.triOutput.1.0}}, {{f.triOutput.1.1}}] because it never reads the later token, so it cannot disagree with it.",
      ],
    },
    {
      q: "Why can training run every position at once, while generation must go one token at a time?",
      options: [
        "Generation needs a larger mask than training, and that mask can only be built one token at a time.",
        "Training removes the mask, so no position has to wait for any other position to finish.",
        "Generation switches to cross-attention, and that cannot be run in parallel at all.",
        "Training knows the whole text, but a new token must exist before the next step can read it.",
      ],
      answer: 3,
      why: [
        "Not correct: the mask is the same triangle in both cases. What differs is that the future tokens do not exist yet at generation time.",
        "Not correct: training keeps the mask on. The mask stops each position reading its own future, which is what lets one parallel pass work without leaking the answer.",
        "Not correct: a decoder-only model keeps using causal self-attention while it generates. The one-by-one order comes from needing the previous token, not from the attention type.",
        "Correct: training has the whole target text, so one masked pass computes every position. Generation picks a token, appends it and repeats, so each step waits for the one before it.",
      ],
    },
    {
      q: T`The second token of a sentence has scores [{{input.scores.0}}, {{input.scores.1}}, {{input.scores.2}}] against keys one, two and three, and $d_k$ = {{input.dk}}. With a causal mask, what weight does key one get?`,
      compute: true,
      options: [
        "Softmax over all three keys, with no mask",
        T`Softmax over keys one and two, scores divided by $d_k$`,
        T`Softmax over keys one and two, scores divided by $\sqrt{d_k}$`,
        "Softmax over keys one and two, with no scaling",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.noMask}} is softmax over all three keys, so the later key still takes weight. The causal mask must block key three first.",
        T`Not correct: this divides by $d_k$ = {{input.dk}} instead of $\sqrt{d_k}$ = {{alt.sqrtDk}}, which flattens the weights to {{f.alt.byDk}} for the first key.`,
        T`Correct: dividing by $\sqrt{d_k}$ = {{alt.sqrtDk}} gives {{alt.scaled.0}} and {{alt.scaled.1}} for the two open keys, and softmax of those gives {{f.alt.right}} for the first key.`,
        "Not correct: {{f.alt.noScale}} skips the scaling, so softmax sees the full gaps and gives the first key too much weight.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Causal attention with three tokens. (10 marks)",
      parts: [
        {
          ask: "Explain why a decoder uses a causal mask, and what the mask looks like for 3 tokens.",
          marks: 3,
          answer:
            "1 mark: the decoder predicts each next token, so position i must not see tokens after it. 1 mark: otherwise training would leak the answer. 1 mark: the mask is 0 on and below the diagonal and -infinity above: row 1 [0, -inf, -inf], row 2 [0, 0, -inf], row 3 [0, 0, 0].",
        },
        {
          ask: "Given Q = K = [[1,0],[0,1],[1,1]], V = [[1,0],[0,2],[2,2]], $d_k$ = 2, compute the scores QKᵀ.",
          marks: 2,
          answer: "1 mark: entry (i, j) is row i of Q dotted with row j of K. 1 mark: QKᵀ = [[1,0,1],[0,1,1],[1,1,2]].",
          check: {
            label: "Scores of each query against each key, row by row (9 numbers)",
            expectedKey: "triScores",
            steps: ["Entry (i, j) is row i of Q dotted with row j of K: multiply the matching entries and add."],
          },
        },
        {
          ask: "Compute the causal weights of rows 2 and 3.",
          marks: 3,
          answer:
            "1 mark: row 2 is scaled to [0, 0.7071] with key 3 blocked. 1 mark: its weights are [0.3302, 0.6698, 0]. 1 mark: row 3 is scaled to [0.7071, 0.7071, 1.4142] and gives [0.2483, 0.2483, 0.5035].",
          check: {
            label: "Weights of row 2 (its two open keys), then row 3 (3 numbers)",
            expectedKey: "rows23Weights",
            steps: [
              "Row 2 keeps keys 1 and 2: divide their scores by $\\sqrt{d_k}$ = {{f.sqrtDk}} and run softmax over those two only.",
              "Row 3 keeps all three keys, so run softmax over its three scaled scores.",
            ],
          },
        },
        {
          ask: "Compute the output of row 2.",
          marks: 2,
          answer: "1 mark: weights times values, 0.3302·[1,0] + 0.6698·[0,2]. 1 mark: [0.3302, 1.3396] with weights rounded first (exact arithmetic [0.3302, 1.3395]).",
          check: {
            label: "Output of row 2 (2 numbers)",
            expectedKey: "triOutputRow2",
            steps: ["Multiply each open weight by its value row and add the rows: only values 1 and 2 take part."],
          },
        },
      ],
    },
    {
      prompt: "Counting and generation. (10 marks)",
      parts: [
        {
          ask: "A decoder layer processes n = 5 tokens. How many query-key pairs are visible under a causal mask, and how many are blocked?",
          marks: 3,
          answer: "2 marks: visible n(n+1)/2 = 15 of 25. 1 mark: blocked 25 − 15 = 10.",
          check: {
            label: "Visible pairs, then blocked pairs (2 numbers)",
            expectedKey: "pairsPair",
            steps: ["Token i sees i tokens, so add 1 + 2 + ... up to n; the blocked pairs are what is left of n times n."],
          },
        },
        {
          ask: "Why can training run in parallel while generation cannot?",
          marks: 4,
          answer:
            "2 marks: in training the whole target text is known, so every position can be computed in one pass, with the mask hiding each position's future. 2 marks: in generation the next token is not known until it is chosen, so the model predicts one token, appends it and repeats.",
        },
        {
          ask: "What is the KV cache and why is it valid here?",
          marks: 3,
          answer:
            "1 mark: it stores the keys and values of earlier tokens so each step only computes the new token. 2 marks: it is valid because under a causal mask earlier tokens never attend to later ones, so their keys and values never change.",
        },
      ],
    },
    {
      prompt: "Alice and smiles with a causal mask. (10 marks)",
      parts: [
        {
          ask: "Given Q = K = [[1,0],[0,1]], V = [[2,0],[0,4]], $d_k$ = 2, apply a causal mask. Give the weight matrix.",
          marks: 4,
          answer: "1 mark: row 1 sees only itself: [1, 0]. 2 marks: row 2 is softmax([0, 0.7071]) = [0.3302, 0.6698]. 1 mark: A = [[1, 0], [0.3302, 0.6698]].",
          check: {
            label: "Causal weight matrix (4 numbers)",
            expectedKey: "aliceWeights",
            steps: ["Row 1 has one open key, so its weight is exactly {{aliceWeights.0.0}}. Row 2 runs softmax over its two scaled scores."],
          },
        },
        {
          ask: "Compute the output Z = AV.",
          marks: 3,
          answer: "1 mark: z₁ = [2, 0]. 2 marks: z₂ = 0.3302·[2,0] + 0.6698·[0,4]: with the unrounded weights this is [0.6605, 2.6790], and with the weights rounded to 4 decimals first it is [0.6604, 2.6792].",
          check: {
            label: "Output Z (4 numbers)",
            expectedKey: "aliceOut",
            steps: ["Multiply the weight matrix by V: row 1 is [1, 0] times V, so it copies the first value row."],
          },
        },
        {
          ask: "Compare with unmasked attention. Which row changes, and why?",
          marks: 3,
          answer: "1 mark: unmasked Z = [[1.3395, 1.3210], [0.6605, 2.6790]]. 1 mark: row 1 changes, from [1.3395, 1.3210] to [2, 0], because it can no longer read token 2. 1 mark: row 2 is unchanged because it already saw all tokens up to itself.",
        },
      ],
    },
    {
      prompt: "Probability and loss of a text. (10 marks)",
      parts: [
        {
          ask: "A causal model gives the three tokens of a text the next-token probabilities {{m.lmProbs}}. What is the probability of the whole text?",
          marks: 3,
          answer: "1 mark: the probability of the text is the product of the next-token probabilities. 2 marks: {{f.lm.probs.0}} · {{f.lm.probs.1}} · {{f.lm.probs.2}} = {{f.lm.prob}}.",
          check: { label: "Probability of the text (1 number)", expectedKey: "lmProb" },
        },
        {
          ask: "Give the loss −ln p of each token and their total.",
          marks: 4,
          answer: "3 marks: −ln {{f.lm.probs.0}} = {{f.lm.nll.0}}, −ln {{f.lm.probs.1}} = {{f.lm.nll.1}} and −ln {{f.lm.probs.2}} = {{f.lm.nll.2}}. 1 mark: the total is {{f.lm.total}}.",
          check: { label: "The three losses, then their total (4 numbers)", expectedKey: "lmLosses", steps: ["Take the natural log of each probability and change its sign; add the three losses for the total."] },
        },
        {
          ask: "Give the mean loss per token and the perplexity.",
          marks: 3,
          answer: "1 mark: mean loss = {{f.lm.total}} / 3 = {{f.lm.mean}}. 1 mark: perplexity = e to the mean loss. 1 mark: = {{f.lm.pp}}.",
          check: { label: "Mean loss, then perplexity (2 numbers)", expectedKey: "lmMeanPp" },
        },
      ],
    },
    {
      prompt: "KV cache work and memory. (10 marks)",
      parts: [
        {
          ask: "A decoder is at step {{kv.steps}}. How many query-key dot products does it need with a KV cache, and how many if it recomputes every pair under the causal mask?",
          marks: 3,
          answer: "1 mark: with the cache only the new query meets the {{kv.steps}} cached keys, so {{kv.last.withCache}} dot products. 2 marks: recomputing every visible pair gives {{kv.steps}}({{kv.steps}} + 1)/2 = {{kv.last.withoutCache}}.",
          check: { label: "With the cache, then without (2 numbers)", expectedKey: "kvLast" },
        },
        {
          ask: "Add up the dot products over steps 1 to {{kv.steps}} with and without the cache.",
          marks: 4,
          answer: "2 marks: with the cache 1 + 2 + … + {{kv.steps}} = {{kv.totalWith}}. 2 marks: without it 1 + 3 + 6 + … + {{kv.last.withoutCache}} = {{kv.totalWithout}}.",
          check: { label: "Total with the cache, then without (2 numbers)", expectedKey: "kvTotals" },
        },
        {
          ask: "With $d_k$ = {{kv.dk}}, how many numbers does the cache hold at step {{kv.steps}} for one head in one layer?",
          marks: 3,
          answer: "1 mark: each cached token stores a key and a value, 2 · {{kv.dk}} numbers. 2 marks: 2 · {{kv.steps}} · {{kv.dk}} = {{kv.last.cachedFloats}}.",
          check: { label: "Cached numbers (1 number)", expectedKey: "kvFloats" },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain causal attention in autoregressive language models: why the mask is needed, how it is applied, and what it means for training and generation. Illustrate with three tokens.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Causal attention lets each token attend only to itself and earlier tokens. It is used in decoder-only models such as GPT, which predict the next token from the tokens before it.",
        earn: "1 mark for attending to the past only. 1 mark for the use in next-token prediction.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\begin{aligned}
&\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V},\\
&\mask{M}_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases}
\end{aligned}`,
        inWords: "add -infinity above the diagonal before softmax so future tokens get weight 0.",
        answer: "softmax(QKᵀ/$\\sqrt{d_k}$ + M) V, with $M_{\\text{ij}}$ = 0 for j ≤ i and -infinity for j > i.",
        earn: "1 mark for the mask added before softmax. 1 mark for the lower-triangular rule.",
      },
      {
        name: "Why and what it means",
        marks: 3,
        answer:
          "Without the mask a position could read the token it must predict, so training would be trivial and generation would fail, because the future does not exist at generation time. With the mask all positions train in one parallel pass (teacher forcing), but generation is one token at a time. Because earlier keys and values never change, a KV cache avoids recomputing them.",
        earn: "1 mark for future leakage. 1 mark for parallel training versus sequential generation. 1 mark for the KV cache.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Q = K = [[1,0],[0,1],[1,1]], V = [[1,0],[0,2],[2,2]], $d_k$ = 2. Weights [[1,0,0],[0.3302,0.6698,0],[0.2483,0.2483,0.5035]]. Output [[1,0],[0.3302,1.3395],[1.2552,1.5035]]. Row 1 sees only itself.",
        earn: "1 mark for the triangular weights. 1 mark for the outputs.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "The causal mask makes the model autoregressive while keeping training parallel.",
        earn: "1 mark for the link between the mask and autoregressive modelling.",
      },
    ],
    mistakes: [
      "Blocking the diagonal, so the first token sees nothing.",
      "Applying the mask after the softmax.",
      "Saying generation is parallel because training is.",
      "Confusing causal self-attention with cross-attention (the decoder reads the whole source).",
      "Describing the mask as zeros above the diagonal in the weights but not saying it is -infinity in the scores.",
    ],
  },
  data: {
    examples: {
      tri: { tokens: ["I", "like", "NLP"], Q: [[1, 0], [0, 1], [1, 1]], K: [[1, 0], [0, 1], [1, 1]], V: [[1, 0], [0, 2], [2, 2]], dk: 2 },
      edit: { Q: [[1, 0], [0, 1], [3, 0]], K: [[1, 0], [0, 1], [3, 0]], V: [[1, 0], [0, 2], [5, 5]] },
      alice: { Q: [[1, 0], [0, 1]], K: [[1, 0], [0, 1]], V: [[2, 0], [0, 4]] },
      count: { n: 5, cache: 4, dk: 64 },
      // O4: probability and loss of a text, and the KV cache over several steps.
      lm: { probs: [0.5, 0.4, 0.25] },
      kv: { steps: 6, dk: 4 },
    },
    computed: {
      triScores: "attention(tri.Q, tri.K, tri.V).scores",
      triScaled: "attention(tri.Q, tri.K, tri.V, { mask: causalMask(3) }).scaled",
      triWeights: "attention(tri.Q, tri.K, tri.V, { mask: causalMask(3) }).weights",
      triOutput: "attention(tri.Q, tri.K, tri.V, { mask: causalMask(3) }).output",
      triOutputHand: "attention(tri.Q, tri.K, tri.V, { mask: causalMask(3), roundDigits: 4 }).output",
      triFreeOutput: "attention(tri.Q, tri.K, tri.V).output",
      editedCausalOutput: "attention(edit.Q, edit.K, edit.V, { mask: causalMask(3) }).output",
      editedFreeOutput: "attention(edit.Q, edit.K, edit.V).output",
      pairs4: "visiblePairs(4, 'causal')",
      pairs4Full: "visiblePairs(4, 'full')",
      pairs5: "visiblePairs(count.n, 'causal')",
      blocked5: "count.n * count.n - visiblePairs(count.n, 'causal')",
      cacheStep4: "kvCache(count.cache, count.dk)",
      aliceMasked: "attention(alice.Q, alice.K, alice.V, { mask: causalMask(2) })",
      aliceFree: "attention(alice.Q, alice.K, alice.V)",
    },
    steps: [
      { label: "Scores", caption: "QKᵀ for the three tokens: [[1,0,1],[0,1,1],[1,1,2]].", latex: T`S=\q{Q}\k{K}^{\top}`, values: ["triScores"], highlight: "score grid" },
      { label: "Scale and mask", caption: "Divide by √2, then put -infinity above the diagonal.", latex: T`S/\sqrt{d_k}+\mask{M}`, values: [], highlight: "upper triangle hatched" },
      { label: "Softmax", caption: "Row 1 becomes [1, 0, 0]; row 2 [0.3302, 0.6698, 0]; row 3 [0.2483, 0.2483, 0.5035].", latex: T`\attn{A}=\mathrm{softmax}(\cdot)`, values: ["triWeights"], highlight: "weight grid" },
      { label: "Blend", caption: "Multiply by V: row i uses only values 1 to i.", latex: T`Z=\attn{A}\v{V}`, values: ["triOutput"], highlight: "output rows" },
      { label: "Edit the future", caption: "Change token 3: with the mask rows 1 and 2 stay put.", latex: T`Z_{1,2}\text{ unchanged}`, values: ["editedCausalOutput", "editedFreeOutput"], highlight: "output rows 1 and 2" },
    ],
  },
};
