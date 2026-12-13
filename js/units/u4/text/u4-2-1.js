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
      formula: T`\q{Q}=XW_q,\qquad \k{K}=XW_k,\qquad \v{V}=XW_v,\qquad X\in\mathbb R^{n\times d_{\text{model}}},\; W_q,W_k\in\mathbb R^{d_{\text{model}}\times d_k},\; W_v\in\mathbb R^{d_{\text{model}}\times d_v}`,
      inWords: "one token vector is multiplied by three different matrices, so the same token plays three roles: asker, label and content.",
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
  ],
  exam: [
    {
      prompt: "Query, key and value. (10 marks)",
      parts: [
        {
          ask: "Define query, key and value in self-attention and say what each is used for.",
          marks: 4,
          answer:
            "The query is the vector a token sends out to ask what it needs. The key is the vector each token offers so queries can be matched against it. The value is the content a token passes on when chosen. Query and key give the scores (QKᵀ); softmax turns scores into weights; the weights blend the values.",
        },
        {
          ask: "Given X = [[1,0],[1,1]], $W_q$ = [[1,1],[0,1]], $W_k$ = [[1,0],[0,1]], $W_v$ = [[1,0],[1,1]], compute Q, K and V.",
          marks: 3,
          answer: "Q = $XW_q$ = [[1,1],[1,2]]. K = $XW_k$ = [[1,0],[1,1]]. V = $XW_v$ = [[1,0],[2,1]].",
        },
        {
          ask: "With $d_k$ = 2, compute the attention weights of token 2.",
          marks: 3,
          answer: "Scores of token 2: [1,3]. Divided by √2: [0.7071,2.1213]. Softmax: [0.1956,0.8044].",
        },
      ],
    },
    {
      prompt: "Shapes in self-attention. (10 marks)",
      parts: [
        {
          ask: "A sentence has n = 4 tokens, $d_{\\text{model}}$ = 512 and $d_k$ = $d_v$ = 64. Give the shapes of X, $W_q$, Q, K and V.",
          marks: 3,
          answer: "X is 4 by 512. $W_q$, $W_k$ and $W_v$ are 512 by 64. Q, K and V are each 4 by 64.",
        },
        {
          ask: "Give the shape of QKᵀ, the number of scores, and say what entry (i, j) means.",
          marks: 3,
          answer: "QKᵀ is 4 by 4, so there are 16 scores. Entry (i, j) is the dot product of query i with key j: how well token i matches token j.",
        },
        {
          ask: "Give the shape of the output Z.",
          marks: 2,
          answer: "Z = AV is 4 by 64: one new $d_v$-sized vector per token.",
        },
        {
          ask: "Tokens 1 and 2 are swapped in X. What happens to Z, and what does this show?",
          marks: 2,
          answer: "Rows 1 and 2 of Z swap and nothing else changes. Self-attention is permutation equivariant: it cannot tell word order, so positional encoding must be added.",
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
        tex: T`\q{Q}=XW_q,\;\k{K}=XW_k,\;\v{V}=XW_v,\qquad Z=\mathrm{softmax}\!\left(\dfrac{\q{Q}\k{K}^{\top}}{\sqrt{d_k}}\right)\v{V}`,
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
