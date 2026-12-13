// 4.2.3 Multi-head attention. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-2-3",
  title: "Multi-head attention",
  theory: [
    {
      label: "One head, one view",
      points: [
        "A single attention head makes one softmax, so each token gets one blend of values and one pattern of weights.",
        "Several heads, each with its own projections, let the model compare tokens in different ways at the same time.",
      ],
      pitfalls: [
        {
          lead: "Specialisation is an intuition.",
          text: "Heads may pick up syntax, meaning or neighbours, but this is not guaranteed. Say may learn, not does learn, and give separate projections as the reason.",
        },
      ],
      figure: "One sentence with three sets of arcs in three colours of the same hue family, one set per head, over the same tokens.",
    },
    {
      label: "Heads in parallel, then concatenate",
      points: [
        "Each head projects Q, K and V with its own matrices and runs attention.",
        "The head outputs are placed side by side and mixed by $W_O$.",
        "Usually $d_k$ = $d_{\\mathrm{model}}$ / h.",
      ],
      formula: T`\mathrm{head}_i=\mathrm{Attention}(\q{Q}W_q^{(i)},\k{K}W_k^{(i)},\v{V}W_v^{(i)}),\quad \mathrm{MultiHead}=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)\,W_O`,
      inWords: "each head attends in its own subspace; the outputs are joined side by side and mixed by $W_O$.",
      pitfalls: [
        {
          lead: "Concatenate, do not add.",
          text: "The answer is [3, 9], not 12. Adding the heads would lose which head said what.",
        },
        {
          lead: "Each head has its own softmax.",
          text: "Do not take one softmax across the two heads' scores. Heads never share weights.",
        },
        {
          lead: "Another common formulation",
          text: "Some texts sum the head outputs instead of concatenating them. This site concatenates and mixes with $W_O$.",
        },
      ],
      figure: "Input splits into h lanes, each a small attention box with its own W_q, W_k, W_v; the lane outputs join into one wide row, then W_O mixes it.",
    },
    {
      label: "Worked example: two scalar heads",
      points: [
        "x = 3, with attention dimension 1.",
        "Head 1 ($W_Q$ 2, $W_K$ 1, $W_V$ 1): q = 6, k = 3, v = 3, score 18.",
        "Head 2 ($W_Q$ 1, $W_K$ 2, $W_V$ 3): q = 3, k = 6, v = 9, score 18.",
        "Each head has one token, so its weight is 1.",
      ],
      pitfalls: [
        {
          lead: "Do not add a $W_O$ the question does not give.",
          text: "The problem gives scalar tokens and scalar weights with attention dimension 1, and no $W_O$.",
        },
      ],
      figure: "Two lanes with the scalar 3 entering; each lane shows q, k, v as small blue, orange, green tiles and a single weight tile showing 1.",
    },
    {
      label: "The single-score trap",
      points: [
        "Softmax over one score is $e^s$ / $e^s$ = 1, whatever s is: 18, -100 or 1000.",
        "So each head returns its own value: head 1 gives 3 and head 2 gives 9.",
        "The scores 18 and 18 do not matter. Concatenate: [3, 9].",
      ],
      formula: T`\mathrm{softmax}([s])=\dfrac{e^{s}}{e^{s}}=1\;\Rightarrow\;\text{output}=1\cdot\v{v}=\v{v}`,
      inWords: "one token has nothing to compete with, so it takes all the attention and its output is its own value.",
      pitfalls: [
        {
          lead: "One token means weight 1.",
          text: "Here the scores 18 and 18 are decoys. Softmax over a single score is exactly 1, so the head output is its value: 3 and 9.",
        },
      ],
      figure: "A single score bar of any length (slider) always turning into a weight bar of full length 1; the output equals the green value tile.",
    },
    {
      label: "Two tokens: the weights come alive",
      points: [
        "Take tokens x = [1, 2] with the same heads and let token 2 be the query.",
        "Head 1: scores [4, 8], weights [0.0180, 0.9820], output 1.9820.",
        "Head 2: scores [4, 8] again, weights [0.0180, 0.9820], output 5.9460.",
        "Concatenate: [1.9820, 5.9460].",
      ],
      figure: "Two lanes, each with two key tiles; weights drawn as purple bars of heights 0.0180 and 0.9820; outputs 1.9820 and 5.9460 join into one row.",
    },
    {
      label: "Heads can look at different things",
      points: [
        "Let X = [[1,0],[0,1],[1,1]] with $d_k$ = 1. Head 1 reads only feature 1, head 2 only feature 2.",
        "For token 1, head 1 weights are [0.4223, 0.1554, 0.4223].",
        "Head 2 weights are [0.3333, 0.3333, 0.3333]. Same tokens, two different maps.",
      ],
      figure: "Two small 3 by 3 weight maps (purple) side by side: head 1 bright on tokens that have feature 1, head 2 flat in row 1; token labels on both axes.",
    },
    {
      label: "Cost and shapes",
      points: [
        "With $d_{\\mathrm{model}}$ = 512 and h = 8, each head has $d_k$ = 64.",
        "The matrices $W_q$, $W_k$, $W_v$ and $W_O$ hold 4 · 512 · 512 = 1,048,576 weights whether h is 1 or 8.",
        "So several heads cost about the same as one full-width head.",
        "$W_O$ maps the h · $d_v$ concatenated numbers back to $d_{\\mathrm{model}}$.",
      ],
      pitfalls: [
        {
          lead: "More heads do not cost more.",
          text: "Because $d_k$ = $d_{\\mathrm{model}}$ / h, the total work and the parameter count stay about the same. Do not argue that heads are costly.",
        },
      ],
      figure: "Bar of width 512 cut into 8 slices of 64 for the heads, then joined again; a label shows the same total width before and after.",
    },
  ],
  exam: [
    {
      prompt: "Worked example: two scalar heads. (10 marks)",
      parts: [
        {
          ask: "Why do transformers use multi-head attention instead of a single head? Explain how multiple heads improve representational power.",
          marks: 4,
          answer:
            "One head makes one softmax, so each token gets a single blend of values and one attention pattern. Each head has its own $W_Q$, $W_K$, $W_V$, so it compares tokens in a different subspace, for example syntax in one head and meaning in another. The concatenation keeps all views and $W_O$ mixes them. With $d_k$ = $d_{\\text{model}}$ / h the cost matches one full-width head.",
        },
        {
          ask: "A transformer has 2 attention heads (attention dimension 1), x = 3. Head 1: $W_Q$ = 2, $W_K$ = 1, $W_V$ = 1. Head 2: $W_Q$ = 1, $W_K$ = 2, $W_V$ = 3. Compute q, k, v and the score of each head.",
          marks: 3,
          answer: "Head 1: q = 6, k = 3, v = 3, score 18. Head 2: q = 3, k = 6, v = 9, score 18.",
        },
        {
          ask: "Compute each head's output and concatenate.",
          marks: 3,
          answer: "There is one token, so softmax over one score is 1 for both heads. Head 1 output = 1 · 3 = 3. Head 2 output = 1 · 9 = 9. Concatenation: [3, 9].",
        },
      ],
    },
    {
      prompt: "Two heads with other weights. (10 marks)",
      parts: [
        {
          ask: "State why the attention weight of each head is 1 when there is only one token.",
          marks: 2,
          answer: "Softmax over a single score is $e^s$ / $e^s$ = 1, so the score value does not matter.",
        },
        {
          ask: "x = 2. Head 1: $W_Q$ = 1, $W_K$ = 3, $W_V$ = 2. Head 2: $W_Q$ = 2, $W_K$ = 1, $W_V$ = 5. Compute q, k, v and the score of each head.",
          marks: 4,
          answer: "Head 1: q = 2, k = 6, v = 4, score 12. Head 2: q = 4, k = 2, v = 10, score 8.",
        },
        {
          ask: "Compute the concatenated output.",
          marks: 4,
          answer: "Both weights are 1, so the outputs are the values: head 1 gives 4, head 2 gives 10. Concatenation: [4, 10].",
        },
      ],
    },
    {
      prompt: "Two tokens, two heads. (10 marks)",
      parts: [
        {
          ask: "Tokens x = [1, 2]; the same two heads as above (head 1: $W_Q$ 2, $W_K$ 1, $W_V$ 1; head 2: $W_Q$ 1, $W_K$ 2, $W_V$ 3). Token 2 is the query. Compute the query, the keys and the values of head 1.",
          marks: 3,
          answer: "Head 1: q = 2 · 2 = 4. Keys [1 · 1, 2 · 1] = [1, 2]. Values [1, 2].",
        },
        {
          ask: "Compute the scores and weights of head 1 (attention dimension 1, so $\\sqrt{d_k}$ = 1).",
          marks: 3,
          answer: "Scores [4 · 1, 4 · 2] = [4, 8]. Softmax: [0.0180, 0.9820].",
        },
        {
          ask: "Compute the output of head 1 and of head 2, and concatenate.",
          marks: 4,
          answer: "Head 1: 0.0180 · 1 + 0.9820 · 2 = 1.9820. Head 2: q = 2, keys [2, 4], values [3, 6]; scores [4, 8], same weights; output 0.0180 · 3 + 0.9820 · 6 = 5.9460. Concatenation: [1.9820, 5.9460].",
        },
      ],
    },
    {
      prompt: "Shapes and parameters. (10 marks)",
      parts: [
        {
          ask: "A model has $d_{\\text{model}}$ = 512 and h = 8 heads. Give $d_k$, assuming $d_k$ = $d_{\\text{model}}$ / h.",
          marks: 2,
          answer: "$d_k$ = 512 / 8 = 64.",
        },
        {
          ask: "Count the weights in $W_q$, $W_k$, $W_v$ and $W_O$ (no biases).",
          marks: 4,
          answer: "Each is 512 by 512 in total: the 8 heads' $W_q$ pieces are 512 by 64 each, so 8 · 512 · 64 = 262,144 per matrix for Q, K and V, and $W_O$ is (8 · 64) by 512 = 262,144. Total 4 · 262,144 = 1,048,576.",
        },
        {
          ask: "What would the count be with one head of width 512? What does that tell you?",
          marks: 4,
          answer: "Also 4 · 512 · 512 = 1,048,576. Splitting into heads does not add parameters; it only divides the same width into several views.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Why do transformers use multi-head attention instead of a single head? Explain how multiple heads improve representational power. A transformer has 2 attention heads (attention dimension 1) and a scalar token x = 3. Head 1: $W_Q$ = 2, $W_K$ = 1, $W_V$ = 1. Head 2: $W_Q$ = 1, $W_K$ = 2, $W_V$ = 3. Compute each head's attention output and concatenate.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Multi-head attention runs several attentions (heads) in parallel. Each head has its own projection matrices $W_Q$, $W_K$, $W_V$. Their outputs are concatenated and mixed by $W_O$.",
        earn: "1 mark for parallel heads with separate projections. 1 mark for concatenation and $W_O$.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\mathrm{head}_i=\mathrm{Attention}(QW_Q^{(i)},KW_K^{(i)},VW_V^{(i)}),\quad \mathrm{MultiHead}=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)W_O`,
        inWords: "each head attends in its own subspace, then the results are joined and mixed.",
        answer: "$\\mathrm{head}_i$ = $\\mathrm{Attention}(QW_Q^{(i)}, KW_K^{(i)}, VW_V^{(i)})$; MultiHead = Concat($\\mathrm{head}_1$, …, $\\mathrm{head}_h$) $W_O$.",
        earn: "1 mark for $\\mathrm{head}_i$. 1 mark for Concat and $W_O$.",
      },
      {
        name: "Why several heads",
        marks: 3,
        answer:
          "One head makes one softmax, so each token gets a single blend of values and one attention pattern. Separate projections let each head compare tokens in a different subspace, for example syntax in one head and meaning in another, and the concatenation keeps them all. With $d_k$ = $d_{\\text{model}}$ / h the cost matches one full-width head, but the model can represent more relations at once. $W_O$ lets later layers combine them.",
        earn: "1 mark for one head giving one pattern. 1 mark for different subspaces and relations. 1 mark for the same cost with more representational power.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "x = 3. Head 1: q = 6, k = 3, v = 3. There is one token, so softmax over the single score 18 is exactly 1 and the output is 3. Head 2: q = 3, k = 6, v = 9, score 18, weight 1, output 9. Concatenate: [3, 9].",
        earn: "1 mark for each head's output. State that the single-token softmax is 1.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Several heads give several views of the same tokens at the same cost, which raises representational power.",
        earn: "1 mark for the link to representational power.",
      },
    ],
    mistakes: [
      "Treating the scores 18 and 18 as the answer. With one token, the weight is 1 and the output is v.",
      "Taking a softmax across the two heads. Each head has its own softmax.",
      "Adding the head outputs (12) instead of concatenating them ([3, 9]).",
      "Applying a $W_O$ that the question does not give.",
      "Giving only 'different heads learn different things' with no reason such as separate projections.",
    ],
  },
  data: {
    examples: {
      q3: { x: 3, heads: [{ wq: 2, wk: 1, wv: 1 }, { wq: 1, wk: 2, wv: 3 }] },
      var3: { x: 2, heads: [{ wq: 1, wk: 3, wv: 2 }, { wq: 2, wk: 1, wv: 5 }] },
      two: { xs: [1, 2], queryIndex: 1 },
      map3: {
        X: [[1, 0], [0, 1], [1, 1]],
        head1: { Wq: [[1], [0]], Wk: [[1], [0]], Wv: [[1], [0]] },
        head2: { Wq: [[0], [1]], Wk: [[0], [1]], Wv: [[0], [1]] },
      },
      size: { dModel: 512, h: 8 },
    },
    computed: {
      q3Heads: "multiHeadScalar(q3.x, q3.heads).heads",
      q3Concat: "multiHeadScalar(q3.x, q3.heads).concat",
      softmaxOne18: "softmax([18])",
      softmaxOneNeg100: "softmax([-100])",
      softmaxOne1000: "softmax([1000])",
      var3Heads: "multiHeadScalar(var3.x, var3.heads).heads",
      var3Concat: "multiHeadScalar(var3.x, var3.heads).concat",
      twoHead1: "multiHeadScalarSeq(two.xs, two.queryIndex, q3.heads).heads[0]",
      twoHead2: "multiHeadScalarSeq(two.xs, two.queryIndex, q3.heads).heads[1]",
      twoConcat: "multiHeadScalarSeq(two.xs, two.queryIndex, q3.heads).concat",
      mapHead1Weights: "multiHead(map3.X, [map3.head1, map3.head2]).heads[0].weights",
      mapHead2Weights: "multiHead(map3.X, [map3.head1, map3.head2]).heads[1].weights",
      dk: "size.dModel / size.h",
      paramsAll: "4 * size.dModel * size.dModel",
      paramsPerMatrix: "size.h * size.dModel * (size.dModel / size.h)",
    },
    steps: [
      { label: "Project", caption: "Each head multiplies x by its own $W_Q$, $W_K$, $W_V$: head 1 gives q = 6, k = 3, v = 3; head 2 gives q = 3, k = 6, v = 9.", latex: T`q=xW_Q,\;k=xW_K,\;v=xW_V`, values: ["q3Heads"], highlight: "q, k, v tiles" },
      { label: "Score", caption: "One token has one score per head: q times k = 18 for both heads.", latex: T`s=q\cdot k`, values: ["q3Heads"], highlight: "score tile" },
      { label: "Softmax", caption: "Softmax over the single score gives weight 1.", latex: T`\mathrm{softmax}([s])=1`, values: ["softmaxOne18"], highlight: "weight tile" },
      { label: "Blend", caption: "Weight 1 times the value gives the head output: 3 and 9.", latex: T`\text{head}=1\cdot v`, values: ["q3Heads"], highlight: "output tiles" },
      { label: "Concatenate", caption: "Place the head outputs side by side: [3, 9].", latex: T`\mathrm{Concat}(3,\,9)=[3,\,9]`, values: ["q3Concat"], highlight: "joined row" },
    ],
  },
};
