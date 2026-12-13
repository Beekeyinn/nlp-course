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
      figure: "Tokens I, like, NLP appear one at a time; at each step an arrow reads only the tokens to its left and predicts the next one.",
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
        "The price is memory: 2 · 4 · 64 = 512 numbers cached for $d_k$ = 64.",
      ],
      figure: "Four steps drawn as a growing stack of key-value pairs; only the newest row is recomputed (lit), older rows are reused (grey).",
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
  ],
  exam: [
    {
      prompt: "Causal attention with three tokens. (10 marks)",
      parts: [
        {
          ask: "Explain why a decoder uses a causal mask, and what the mask looks like for 3 tokens.",
          marks: 3,
          answer:
            "The decoder predicts each next token, so position i must not see tokens after it; otherwise training would leak the answer. The mask is 0 on and below the diagonal and -infinity above: row 1 [0, -inf, -inf], row 2 [0, 0, -inf], row 3 [0, 0, 0].",
        },
        {
          ask: "Given Q = K = [[1,0],[0,1],[1,1]], V = [[1,0],[0,2],[2,2]], $d_k$ = 2, compute the scores QKᵀ.",
          marks: 2,
          answer: "QKᵀ = [[1,0,1],[0,1,1],[1,1,2]].",
        },
        {
          ask: "Compute the causal weights of rows 2 and 3.",
          marks: 3,
          answer:
            "Row 2: scaled [0, 0.7071], key 3 blocked: weights [0.3302, 0.6698, 0]. Row 3: scaled [0.7071, 0.7071, 1.4142]: weights [0.2483, 0.2483, 0.5035].",
        },
        {
          ask: "Compute the output of row 2.",
          marks: 2,
          answer: "0.3302·[1,0] + 0.6698·[0,2] = [0.3302, 1.3396] with weights rounded first (exact arithmetic [0.3302, 1.3395]).",
        },
      ],
    },
    {
      prompt: "Counting and generation. (10 marks)",
      parts: [
        {
          ask: "A decoder layer processes n = 5 tokens. How many query-key pairs are visible under a causal mask, and how many are blocked?",
          marks: 3,
          answer: "Visible n(n+1)/2 = 15 of 25. Blocked 25 − 15 = 10.",
        },
        {
          ask: "Why can training run in parallel while generation cannot?",
          marks: 4,
          answer:
            "In training the whole target text is known, so every position can be computed in one pass, with the mask hiding each position's future. In generation the next token is not known until it is chosen, so the model predicts one token, appends it and repeats.",
        },
        {
          ask: "What is the KV cache and why is it valid here?",
          marks: 3,
          answer:
            "It stores the keys and values of earlier tokens so each step only computes the new token. It is valid because under a causal mask earlier tokens never attend to later ones, so their keys and values never change.",
        },
      ],
    },
    {
      prompt: "Alice and smiles with a causal mask. (10 marks)",
      parts: [
        {
          ask: "Given Q = K = [[1,0],[0,1]], V = [[2,0],[0,4]], $d_k$ = 2, apply a causal mask. Give the weight matrix.",
          marks: 4,
          answer: "Row 1 sees only itself: [1, 0]. Row 2: softmax([0, 0.7071]) = [0.3302, 0.6698]. A = [[1, 0], [0.3302, 0.6698]].",
        },
        {
          ask: "Compute the output Z = AV.",
          marks: 3,
          answer: "z₁ = [2, 0]. z₂ = 0.3302·[2,0] + 0.6698·[0,4] = [0.6605, 2.6790].",
        },
        {
          ask: "Compare with unmasked attention. Which row changes, and why?",
          marks: 3,
          answer: "Unmasked Z = [[1.3395, 1.3210], [0.6605, 2.6790]]. Row 1 changes, from [1.3395, 1.3210] to [2, 0], because it can no longer read token 2. Row 2 is unchanged because it already saw all tokens up to itself.",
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
        tex: T`\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}+\mask{M}\right)\v{V},\qquad \mask{M}_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases}`,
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
