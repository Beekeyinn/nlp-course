// 4.2.1 Self-attention: query, key and value. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-2-1",
  title: "Self-attention: query, key and value",
  theory: [
    {
      label: "Each token asks and answers",
      points: [
        "In self-attention a sentence is compared with itself.",
        "Each token makes a query (what am I looking for?), a key (how relevant am I?) and a value (what do I pass on?).",
        "In The dog barked because it heard thunder, the query of it can match the key of dog, so the value of dog flows into it.",
      ],
      figure: "The sentence as a row of tokens; an arc from it (blue query dot) to dog (orange key dot), and a green value arrow flowing back from dog into it. Caption: an illustration of possible learned behaviour, not measured weights.",
    },
    {
      label: "Three projections of one input",
      points: [
        "Q, K and V come from the same input X through three learned matrices.",
        "X has one row per token and $d_{\\mathrm{model}}$ columns; the projections have $d_k$ or $d_v$ columns.",
      ],
      formula: T`\q{Q}=XW_q,\qquad \k{K}=XW_k,\qquad \v{V}=XW_v,
X\in\mathbb R^{n\times d_{\mathrm{model}}},
W_q,W_k\in\mathbb R^{d_{\mathrm{model}}\times d_k},
W_v\in\mathbb R^{d_{\mathrm{model}}\times d_v}`,
      inWords: "one token vector is multiplied by three different matrices, so the same token plays three roles: asker, label and content.",
      symbols: [
        { sym: "$X$", means: "the input: one row per token" },
        { sym: "$\\q{Q}$", means: "queries, what each token is looking for" },
        { sym: "$\\k{K}$", means: "keys, how each token labels itself for matching" },
        { sym: "$\\v{V}$", means: "values, the content each token passes on" },
        { sym: "$W_q, W_k, W_v$", means: "learned matrices that turn X into Q, K and V" },
        { sym: "$x_i, \\q{q}_i$", means: "row i of X and of Q: the vectors of token i" },
        { sym: "$\\k{k}_j, \\v{v}_j$", means: "row j of K and of V: the vectors of token j" },
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$d_{\\mathrm{model}}$", means: "width of each input token vector" },
        { sym: "$d_k$", means: "width of each query and key vector" },
        { sym: "$d_v$", means: "width of each value vector" },
        { sym: "$\\mathbb R$", means: "real numbers, so the shape reads: n rows by d columns of real numbers" },
      ],
      pitfalls: [
        {
          lead: "Q, K and V are three different vectors.",
          text: "They come from the same X but through different learned matrices. They coincide only in toy examples where each matrix is the identity.",
        },
        {
          lead: "Another common layout",
          text: "Some texts put one token per column (X is D by N) and softmax down columns. Same maths, transposed. This site puts one token per row and softmaxes along each row.",
        },
        {
          lead: "Another common notation",
          text: "$W_Q$, $W_K$, $W_V$ and $W_q$, $W_k$, $W_v$ name the same matrices, and $d_{\\mathrm{model}}$ is the embedding width.",
        },
      ],
      figure: "X drawn as a stack of token rows, three matrices fan out to a blue Q, an orange K and a green V of the same number of rows.",
    },
    {
      label: "Worked example: make Q, K, V",
      points: [
        "Take X = [[1,0],[1,1]], $W_q$ = [[1,1],[0,1]], $W_k$ = [[1,0],[0,1]], $W_v$ = [[1,0],[1,1]].",
        "Then Q = [[1,1],[1,2]], K = [[1,0],[1,1]] and V = [[1,0],[2,1]].",
        "Row i of each belongs to token i.",
      ],
      figure: "Matrix products drawn as small grids: X times each W gives Q (blue), K (orange), V (green); row 2 highlighted through all three.",
    },
    {
      label: "Worked example: compare and blend",
      points: [
        "Scores QKᵀ = [[1,2],[1,3]]. Divided by √2: [[0.7071,1.4142],[0.7071,2.1213]].",
        "Softmax per row: A = [[0.3302,0.6698],[0.1956,0.8044]].",
        "Token 2's query [1,2] matches its own key [1,1] best, so it puts 0.8044 on itself.",
      ],
      formula: T`\attn{A}=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)`,
      inWords: "score every query against every key, shrink by $\\sqrt{d_k}$, turn each row into shares that add up to 1.",
      symbols: [
        { sym: "$\\attn{A}$", means: "attention weights: one row of shares per token" },
        { sym: "$\\mathrm{softmax}$", means: "turns each row of scores into shares that add up to one" },
        { sym: "$\\q{Q}, \\k{K}$", means: "the queries and keys from the step above" },
        { sym: "$K^{\\top}$", means: "K with rows and columns swapped, so each query meets every key" },
        { sym: "$\\sqrt{d_k}$", means: "square root of the key width, used to shrink the scores" },
        { sym: "$s_{ij}, s_{il}$", means: "score of query i against key j, or against key l" },
        { sym: "$\\attn{a}_{ij}$", means: "weight that query i gives key j" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$\\sum_{l}$", means: "add up over every key l" },
      ],
      pitfalls: [
        {
          lead: "Transpose K, not Q.",
          text: "The scores are $QK^\\top$. Q is n by $d_k$ and $K^\\top$ is $d_k$ by n, so the table is n by n. Without the transpose the shapes do not match.",
        },
        {
          lead: "Rows are tokens.",
          text: "Row i of QKᵀ holds the scores of query i against every key. Softmax runs along that row, not down a column.",
        },
        {
          lead: "A token attends to itself too.",
          text: "The diagonal counts. In the example token 2 puts 0.8044 on its own key.",
        },
      ],
      figure: "Score grid scaled and turned into a purple weight grid; row sums 1 shown at the right edge.",
    },
    {
      label: "The output is a new token vector",
      points: [
        "Output Z = AV = [[1.6698,0.6698],[1.8044,0.8044]].",
        "Row i is a new vector for token i that mixes the whole sentence, weighted by relevance.",
        "Z has as many rows as X, so layers can be stacked.",
      ],
      formula: T`Z=\attn{A}\,\v{V}`,
      inWords: "each output row is the weights of one token times the value rows, added up.",
      symbols: [
        { sym: "$Z$", means: "the output: one new vector per token" },
        { sym: "$\\attn{A}$", means: "attention weights from the step above" },
        { sym: "$\\v{V}$", means: "the value rows that get blended" },
        { sym: "$z_i$", means: "output vector of token i, row i of Z" },
        { sym: "$\\sum_{j}$", means: "add up over every token j" },
      ],
      figure: "Row 2 of A (purple) fans out over the two value rows (green) and sums into row 2 of Z.",
    },
    {
      label: "Order is invisible",
      points: [
        "Nothing above uses position.",
        "Swap two rows of X and the output rows swap in the same way: self-attention is permutation equivariant.",
        "Word order must be added by hand. That is the job of positional encoding (4.2.4).",
      ],
      pitfalls: [
        {
          lead: "Attention alone has no order.",
          text: "Do not describe self-attention as reading left to right. Without positional encoding a shuffled sentence gives shuffled outputs.",
        },
      ],
      figure: "Two copies of the same sentence with tokens swapped; the outputs are the same vectors in swapped order, nothing else changes.",
    },
    {
      label: "Remember",
      points: [
        "Q, K and V are X times three different learned matrices.",
        "Scores are Q times K transposed: one row per query, softmax along each row.",
        "Divide the scores by the square root of $d_k$ before softmax.",
        "Output Z is the weights times V: one new vector per token.",
        "Attention alone has no sense of order; positional encoding adds it.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-2-1.js.
  intuition: {
    text: T`Every token plays three roles. Its query asks, every key says how well it matches, and the values are what gets passed on. Token 2 asks with the query [{{Q.1.0}}, {{Q.1.1}}]. It scores {{scores.1.0}} against key 1 and {{scores.1.1}} against key 2, so after scaling and softmax it gives weights {{f.weights.1.0}} and {{f.weights.1.1}}, and blends the values into the new vector [{{f.output.1.0}}, {{f.output.1.1}}].`,
    figure: "Pick which token asks (two radio buttons). For that token: its query (blue tag), then one row per key with the key (orange tag), the raw score, a purple weight bar with the weight printed, and the value row (green tag) it would contribute. Below, the blended new vector. Every vector and weight is printed as text beside its bar.",
  },
  workItOut: {
    kind: "calc",
    question: T`Self-attention runs on two tokens with $X$ = {{m.X}}, $W_q$ = {{m.Wq}}, $W_k$ = {{m.Wk}} and $W_v$ = {{m.Wv}}, so $d_k$ = {{dk}}. Find $\q{Q}$, $\k{K}$ and $\v{V}$. Then find the scores, the weights and the output $Z$, working token 2 in full. Give four decimals, score with $\q{Q}\k{K}^\top$, and divide the scores by $\sqrt{d_k}$ before the softmax.`,
    steps: [
      {
        label: "Project token 2 into a query",
        formula: T`\q{q}_i=x_iW_q`,
        inWords: "multiply the token's row of X by the query matrix. Each entry is that row times one column of the matrix.",
        calc: T`$x_2$ = [{{X.1.0}}, {{X.1.1}}]
$\q{q}_2 = x_2 W_q$ = [{{X.1.0}}·{{Wq.0.0}} + {{X.1.1}}·{{Wq.1.0}}, {{X.1.0}}·{{Wq.0.1}} + {{X.1.1}}·{{Wq.1.1}}] = [{{Q.1.0}}, {{Q.1.1}}]`,
        why: "Each entry of the query is a row of X times one column of the weight matrix.",
      },
      {
        label: "Do the same for every row and for K and V",
        formula: T`\q{Q}=XW_q,\qquad \k{K}=XW_k,\qquad \v{V}=XW_v`,
        inWords: "the same row-times-matrix step, once with each of the three matrices, gives one query, key and value row per token.",
        calc: T`$\q{Q}$ = $XW_q$ = {{m.Q}}
$\k{K}$ = $XW_k$ = {{m.K}}
$\v{V}$ = $XW_v$ = {{m.V}}`,
        why: "One input row becomes a query, a key and a value, one row of each per token.",
      },
      {
        label: "Score every query against every key",
        formula: T`s_{ij}=\q{q}_i\cdot\k{k}_j`,
        inWords: "multiply query i by key j entry by entry, then add. Do it for every key.",
        calc: T`$\q{q}_2\cdot\k{k}_1$ = {{Q.1.0}}·{{K.0.0}} + {{Q.1.1}}·{{K.0.1}} = {{scores.1.0}}
$\q{q}_2\cdot\k{k}_2$ = {{Q.1.0}}·{{K.1.0}} + {{Q.1.1}}·{{K.1.1}} = {{scores.1.1}}
$\q{Q}\k{K}^\top$ = {{m.scores}}`,
        why: "A bigger dot product means that key matches the query better.",
      },
      {
        label: "Scale the scores",
        formula: T`\dfrac{s_{ij}}{\sqrt{d_k}}`,
        inWords: "divide every score by the square root of the key size.",
        calc: T`$d_k$ = {{dk}}, so $\sqrt{d_k}$ = {{f.sqrtDk}}
{{scores.1.0}} / {{f.sqrtDk}} = {{f.scaled.1.0}}   {{scores.1.1}} / {{f.sqrtDk}} = {{f.scaled.1.1}}
all rows: {{m.scaled}}`,
        why: "Dividing by the square root of the key size keeps scores from growing with it.",
      },
      {
        label: "Turn each row into weights",
        formula: T`\attn{a}_{ij}=\dfrac{e^{s_{ij}/\sqrt{d_k}}}{\sum_{l}e^{s_{il}/\sqrt{d_k}}}`,
        inWords: "raise e to each scaled score in the row, then divide by the row total, so the row of weights adds up to 1.",
        calc: T`$e^{{{f.scaled.1.0}}}$ = {{f.exps.1.0}}   $e^{{{f.scaled.1.1}}}$ = {{f.exps.1.1}}
sum = {{f.expSums.1}}
$\attn{a}_{2,1}$ = {{f.exps.1.0}} / {{f.expSums.1}} = {{f.weights.1.0}}
$\attn{a}_{2,2}$ = {{f.exps.1.1}} / {{f.expSums.1}} = {{f.weights.1.1}}
$\attn{A}$ = {{m.weights}}`,
        why: "Softmax runs along each row, so every row of weights adds up to one.",
      },
      {
        label: "Blend the values",
        formula: T`z_i=\sum_{j}\attn{a}_{ij}\,\v{v}_j`,
        inWords: "multiply each value row by the weight that token i gives it, then add the rows.",
        calc: T`$z_2$ = {{f.weights.1.0}}·[{{V.0.0}}, {{V.0.1}}] + {{f.weights.1.1}}·[{{V.1.0}}, {{V.1.1}}] = [{{f.output.1.0}}, {{f.output.1.1}}]
$Z$ = {{m.output}}`,
        why: "Each output row is the weights of one token times the value rows, added up.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: T`Multiply each row of X by $W_q$, $W_k$ and $W_v$ to get Q = {{m.Q}}, K = {{m.K}} and V = {{m.V}}.` },
      { caption: "Dot every query row with every key row: the scores are {{m.scores}}." },
      { caption: T`Divide by $\sqrt{d_k}$ = {{f.sqrtDk}}: the scaled scores are {{m.scaled}}.` },
      { caption: "Softmax along each row turns the scaled scores into the weights {{m.weights}}." },
      { caption: "Blend the value rows with those weights: the output is {{m.output}}." },
    ],
  },
  check: [
    {
      q: "In self-attention, what do the query, key and value of a token each do?",
      options: [
        "The query is the token's final output, the key is the raw input it was built from, and the value is its position in the sentence.",
        "All three are one and the same vector, copied three times so the model can run faster on a GPU.",
        "The key and the value ask the other tokens for information, and the query supplies it back.",
        "The query asks what the token needs, the key labels it for matching, and the value is the content it passes on.",
      ],
      answer: 3,
      why: [
        "Not correct: the output is built from the weights and the values, the key is not the input, and the value carries content, not position.",
        "Not correct: all three come from the same X, but through three different learned matrices, so they are different vectors with different jobs.",
        "Not correct: this swaps the roles. The query is the one that asks; the keys are matched against it and the values are passed on.",
        "Correct: query-key matches give the weights, and the weights blend the values. All three come from the same X through different matrices.",
      ],
    },
    {
      q: "In the example, token 2 gives more weight to itself ({{f.weights.1.1}}) than to token 1 ({{f.weights.1.0}}). What causes that?",
      options: [
        "Softmax always gives the largest weight to the last token.",
        "Its query matches its own key better: the score is {{scores.1.1}} against {{scores.1.0}} for token 1.",
        "Its value row is larger, and the weights are taken from the values.",
        "A token must give most of its weight to itself; that is how self-attention is defined.",
      ],
      answer: 1,
      why: [
        "Not correct: softmax favours the largest score, not a position. The order of the tokens plays no part in the weights.",
        "Correct: the weights come from the query-key scores, and a higher score gives a higher weight after softmax.",
        "Not correct: the weights come only from the queries and keys. The values are blended afterwards and do not choose the weights.",
        "Not correct: a token often attends to itself, but nothing forces it. A query that matched another key better would put its weight there.",
      ],
    },
    {
      q: "The two rows of X are swapped, so the tokens arrive in the other order. What happens to the output Z?",
      options: [
        "Every output row turns into a new vector, because the model reads the first token before the second.",
        "The output is unchanged, because every token still sees the same sentence.",
        "The two output rows swap places and keep their values, so attention cannot tell the order.",
        "Only the weights change; the output rows stay where they were.",
      ],
      answer: 2,
      why: [
        "Not correct: the reason is wrong. Self-attention does not read left to right; each row is built from all tokens at once, so a swap cannot create new vectors, it only moves the rows.",
        "Not correct: row i of Z belongs to token i, so when the tokens swap, their output rows swap with them.",
        "Correct: Q, K and V swap rows with the tokens, so the weights swap too and the output rows swap. Order must be added by positional encoding.",
        "Not correct: the weights swap along with the tokens, and so do the output rows; nothing stays in place.",
      ],
    },
    {
      q: "What does row 2 of the output Z hold?",
      options: [
        "A new vector for token 2: a blend of the value rows, using its weights.",
        "The attention weights of token 2: how much it listens to each token.",
        T`The query vector of token 2 after it has been divided by $\sqrt{d_k}$.`,
        "The value row of the one token that token 2 listens to most strongly.",
      ],
      answer: 0,
      why: [
        "Correct: row 2 of Z is token 2's weights times the value rows, so it mixes the whole sentence, weighted by relevance. Here it is [{{f.output.1.0}}, {{f.output.1.1}}].",
        "Not correct: the weights are the table A; for token 2 they are [{{f.weights.1.0}}, {{f.weights.1.1}}]. Multiplying them by V gives the output.",
        "Not correct: the query is only used to make scores. The output is made from the weights and the values.",
        "Not correct: attention is a soft blend, not a hard pick; every value row contributes in proportion to its weight.",
      ],
    },
    {
      q: T`Two tokens have X = {{input.X}}, $W_q$ = {{input.Wq}} and $W_k$ = {{input.Wk}}, so $d_k$ = {{input.dk}}. After scaling and softmax, what weight does token 1 give to itself?`,
      compute: true,
      options: [
        "Multiply Q by K without the transpose, then scale and softmax",
        T`Divide the scores by $d_k$ instead of $\sqrt{d_k}$, then softmax`,
        T`Divide the scores by $\sqrt{d_k}$, then softmax`,
        "Softmax of the raw scores",
      ],
      answer: 2,
      why: [
        T`Not correct: this multiplies Q by K without the transpose, which pairs the wrong entries: the rows of K meet the columns of Q. The scores must be $QK^\top$.`,
        T`Not correct: this divides by $d_k$ = {{input.dk}} instead of $\sqrt{d_k}$ = {{f.alt.sqrtDk}}, which shrinks the gap too far.`,
        T`Correct: the scores of token 1 are {{alt.scores.0}} and {{alt.scores.1}}; dividing by $\sqrt{d_k}$ = {{f.alt.sqrtDk}} gives {{f.alt.scaled.0}} and {{f.alt.scaled.1}}, and softmax of those gives {{f.alt.weights.0}} on itself.`,
        "Not correct: this skips the division, so softmax sees the full gap and gives token 1 too much weight.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Query, key and value. (10 marks)",
      parts: [
        {
          ask: "Define query, key and value in self-attention and say what each is used for.",
          marks: 4,
          answer:
            "1 mark: the query is the vector a token sends out to ask what it needs. 1 mark: the key is the vector each token offers so queries can be matched against it. 1 mark: the value is the content a token passes on when chosen. 1 mark: query and key give the scores (QKᵀ); softmax turns scores into weights; the weights blend the values.",
        },
        {
          ask: "Given X = [[1,0],[1,1]], $W_q$ = [[1,1],[0,1]], $W_k$ = [[1,0],[0,1]], $W_v$ = [[1,0],[1,1]], compute Q, K and V.",
          marks: 3,
          answer: "1 mark: Q = $XW_q$ = [[1,1],[1,2]]. 1 mark: K = $XW_k$ = [[1,0],[1,1]]. 1 mark: V = $XW_v$ = [[1,0],[2,1]].",
          check: {
            label: "Q, K and V, row by row (12 numbers)",
            expectedKey: "qkvAll",
            steps: ["Multiply X by each weight matrix: row i of the product is token i's vector."],
          },
        },
        {
          ask: "With $d_k$ = 2, compute the attention weights of token 2.",
          marks: 3,
          answer: "1 mark: scores of token 2: [1,3]. 1 mark: divided by √2: [0.7071,2.1213]. 1 mark: softmax: [0.1956,0.8044].",
          check: {
            label: "Attention weights of token 2 (2 numbers)",
            expectedKey: "weightsRow2",
            steps: [
              "Token 2's scores are {{scores.1.0}} and {{scores.1.1}}.",
              "Divide each by $\\sqrt{d_k}$ = {{f.sqrtDk}}: {{f.scaled.1.0}} and {{f.scaled.1.1}}, then softmax.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Shapes in self-attention. (10 marks)",
      parts: [
        {
          ask: "A sentence has n = 4 tokens, $d_{\\mathrm{model}}$ = 512 and $d_k$ = $d_v$ = 64. Give the shapes of X, $W_q$, Q, K and V.",
          marks: 3,
          answer: "1 mark: X is 4 by 512. 1 mark: $W_q$, $W_k$ and $W_v$ are 512 by 64. 1 mark: Q, K and V are each 4 by 64.",
        },
        {
          ask: "Give the shape of QKᵀ, the number of scores, and say what entry (i, j) means.",
          marks: 3,
          answer: "1 mark: QKᵀ is 4 by 4. 1 mark: so there are 16 scores. 1 mark: entry (i, j) is the dot product of query i with key j: how well token i matches token j.",
          check: { label: "Number of scores in QKᵀ", expectedKey: "scoreCount", steps: ["QKᵀ has one row per query and one column per key."] },
        },
        {
          ask: "Give the shape of the output Z.",
          marks: 2,
          answer: "1 mark: Z = AV is 4 by 64. 1 mark: one new $d_v$-sized vector per token.",
        },
        {
          ask: "Tokens 1 and 2 are swapped in X. What happens to Z, and what does this show?",
          marks: 2,
          answer: "1 mark: rows 1 and 2 of Z swap and nothing else changes. 1 mark: self-attention is permutation equivariant: it cannot tell word order, so positional encoding must be added.",
        },
      ],
    },
    {
      prompt: "Self-attention on new numbers. (10 marks)",
      parts: [
        {
          ask: "Given X = {{m.ex3.X}}, $W_q$ = {{m.ex3.Wq}}, $W_k$ = {{m.ex3.Wk}} and $W_v$ = {{m.ex3.Wv}}, compute Q, K and V.",
          marks: 3,
          answer: "1 mark: Q = $XW_q$ = {{m.ex3.Q}}. 1 mark: K = $XW_k$ = {{m.ex3.K}}. 1 mark: V = $XW_v$ = {{m.ex3.V}}.",
          check: {
            label: "Q, K and V, row by row (12 numbers)",
            expectedKey: "ex3QKV",
            steps: ["Multiply X by each weight matrix: row i of the product is token i's vector."],
          },
        },
        {
          ask: "Compute QKᵀ and the scaled scores, with $d_k$ = {{ex3.dk}}.",
          marks: 2,
          answer: "1 mark: QKᵀ = {{m.ex3.scores}}. 1 mark: divided by $\\sqrt{d_k}$ = {{f.ex3.sqrtDk}}: {{m.ex3.scaled}}.",
          check: {
            label: "QKᵀ, then scaled scores (8 numbers)",
            expectedKey: "ex3ScoresScaled",
            steps: ["Entry (i, j) is query i dotted with key j. Divide every entry by $\\sqrt{d_k}$ = {{f.ex3.sqrtDk}}."],
          },
        },
        {
          ask: "Compute the attention weights A. What do you notice about token 2?",
          marks: 2,
          answer: "1 mark: A = {{m.ex3.weights}}. 1 mark: the two scores of token 2 are equal, so token 2 splits its weight evenly between the two tokens.",
          check: {
            label: "Attention weights (4 numbers)",
            expectedKey: "ex3Weights",
            steps: ["Softmax along each row of the scaled scores."],
          },
        },
        {
          ask: "Compute the output Z.",
          marks: 3,
          answer: "1 mark: row 1 of Z is the weights of token 1 times V. 1 mark: row 2 likewise. 1 mark: Z = AV = {{m.ex3.output}}.",
          check: {
            label: "Output Z (4 numbers)",
            expectedKey: "ex3Out",
            steps: ["Each output row is the row of weights times the value rows, added up."],
          },
        },
      ],
    },
    {
      prompt: "Three tokens, one number each. (10 marks)",
      parts: [
        {
          ask: "Given X = {{m.ex4.X}}, $W_q$ = {{m.ex4.Wq}}, $W_k$ = {{m.ex4.Wk}} and $W_v$ = {{m.ex4.Wv}}, so $d_k$ = {{ex4.dk}}, compute V.",
          marks: 2,
          answer: "1 mark: V = $XW_v$, each entry of X times {{ex4.wv}}. 1 mark: V = {{m.ex4.V}}.",
          check: { label: "V (3 numbers)", expectedKey: "ex4V", steps: ["Multiply every entry of X by the single entry of $W_v$."] },
        },
        {
          ask: "Compute the scores of token 1 against all three tokens.",
          marks: 2,
          answer: "1 mark: here Q = K = X, so the score of token 1 with token j is 1 times the entry j. 1 mark: the scores are {{m.ex4.scores1}}, and dividing by $\\sqrt{d_k}$ = {{ex4.sqrtDk}} changes nothing.",
          check: { label: "Scores of token 1 (3 numbers)", expectedKey: "ex4Scores1", steps: ["Query 1 times each key; the key size is 1, so there is no scaling."] },
        },
        {
          ask: "Compute the attention weights of token 1.",
          marks: 3,
          answer: "1 mark: raise e to each score. 1 mark: divide by the sum. 1 mark: the weights are {{m.ex4.weights1}}; the last token gets the most.",
          check: { label: "Weights of token 1 (3 numbers)", expectedKey: "ex4Weights1", steps: ["Softmax of the three scores."] },
        },
        {
          ask: "Compute the new vector for token 1.",
          marks: 3,
          answer: "1 mark: the weights times V. 1 mark: the sum of weight times value over the three tokens. 1 mark: z = {{m.ex4.out1}}, between the smallest and the largest value.",
          check: { label: "New vector of token 1 (1 number)", expectedKey: "ex4Out1", steps: ["Weight each entry of V by its weight and add."] },
        },
      ],
    },
  ],
  trainer: {
    question: "Explain self-attention and the roles of query, key and value. Show with a small example how an output is computed.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Self-attention lets every token build its new vector as a weighted blend of the vectors of all tokens in the same sentence. The weights come from how well its query matches each token's key.",
        earn: "1 mark for the weighted blend of all tokens. 1 mark for weights set by query-key match.",
      },
      {
        name: "Roles",
        marks: 3,
        answer:
          "Query: what this token is looking for. Key: how relevant this token is to a query, its label. Value: the content the token passes on if it is chosen. In The dog barked because it heard thunder, the query of it matches the key of dog, so the value of dog flows into it.",
        earn: "1 mark for each of query, key and value, each with its role.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\q{Q}=XW_q,\;\k{K}=XW_k,\;\v{V}=XW_v,
Z=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)\v{V}`,
        inWords: "make Q, K and V from X, score every pair, scale, softmax each row, blend the values.",
        answer: "Q = $XW_q$, K = $XW_k$, V = $XW_v$, then Z = softmax(QKᵀ/$\\sqrt{d_k}$) V.",
        earn: "1 mark for the three projections. 1 mark for softmax of the scaled scores times V.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "X = [[1,0],[1,1]] gives Q = [[1,1],[1,2]], K = [[1,0],[1,1]], V = [[1,0],[2,1]]. Scores QKᵀ = [[1,2],[1,3]]; divided by √2 and softmaxed: A = [[0.3302,0.6698],[0.1956,0.8044]]. Output Z = AV = [[1.6698,0.6698],[1.8044,0.8044]].",
        earn: "1 mark for Q, K, V. 1 mark for the weights and the output.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Each output row is a context-aware vector for one token, built from the whole sentence in one parallel step.",
        earn: "1 mark for the context-aware output and parallelism.",
      },
    ],
    mistakes: [
      "Saying Q, K and V are the same thing because they come from the same X.",
      "Forgetting to transpose K, or taking the softmax down a column.",
      "Leaving out the division by $\\sqrt{d_k}$.",
      "Describing the output as the weights; the output is the weights times V.",
      "Not saying that self-attention has no sense of order by itself.",
    ],
  },
  data: {
    examples: {
      qkv: {
        X: [[1, 0], [1, 1]],
        Wq: [[1, 1], [0, 1]],
        Wk: [[1, 0], [0, 1]],
        Wv: [[1, 0], [1, 1]],
      },
      // Two more hand-sized inputs for the extra exam problems.
      qkv3: { X: [[2, 0], [1, 1]], Wq: [[1, 0], [0, 1]], Wk: [[0, 1], [1, 0]], Wv: [[1, 1], [0, 1]] },
      qkv4: { X: [[1], [2], [3]], Wq: [[1]], Wk: [[1]], Wv: [[2]] },
    },
    computed: {
      Q: "matmul(qkv.X, qkv.Wq)",
      K: "matmul(qkv.X, qkv.Wk)",
      V: "matmul(qkv.X, qkv.Wv)",
      scores: "attention(matmul(qkv.X, qkv.Wq), matmul(qkv.X, qkv.Wk), matmul(qkv.X, qkv.Wv)).scores",
      scaled: "attention(matmul(qkv.X, qkv.Wq), matmul(qkv.X, qkv.Wk), matmul(qkv.X, qkv.Wv)).scaled",
      weights: "attention(matmul(qkv.X, qkv.Wq), matmul(qkv.X, qkv.Wk), matmul(qkv.X, qkv.Wv)).weights",
      output: "attention(matmul(qkv.X, qkv.Wq), matmul(qkv.X, qkv.Wk), matmul(qkv.X, qkv.Wv)).output",
    },
    steps: [
      { label: "Project", caption: "Multiply X by $W_q$, $W_k$ and $W_v$ to get one query, key and value row per token.", latex: T`\q{Q}=XW_q,\;\k{K}=XW_k,\;\v{V}=XW_v`, values: ["Q", "K", "V"], highlight: "X rows into Q, K, V" },
      { label: "Compare", caption: "Dot every query row with every key row: an n by n table of scores.", latex: T`S=\q{Q}\k{K}^{\top}`, values: ["scores"], highlight: "score table" },
      { label: "Scale", caption: "Divide by the square root of $d_k$ (here the square root of 2).", latex: T`S/\sqrt{d_k}`, values: ["scaled"], highlight: "score table" },
      { label: "Normalise", caption: "Softmax along each row so the row becomes shares that add up to 1.", latex: T`\attn{A}=\mathrm{softmax}(S/\sqrt{d_k})`, values: ["weights"], highlight: "weight rows" },
      { label: "Blend", caption: "Multiply the weights by V: each output row is a weighted average of the value rows.", latex: T`Z=\attn{A}\v{V}`, values: ["output"], highlight: "output rows" },
    ],
  },
};
