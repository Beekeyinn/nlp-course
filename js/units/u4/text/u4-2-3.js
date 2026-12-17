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
      symbols: [
        { sym: "$\\mathrm{head}_i$", means: "output of head number i" },
        { sym: "$\\mathrm{Attention}$", means: "one full attention operation" },
        { sym: "$\\q{Q}, \\k{K}, \\v{V}$", means: "queries, keys and values of the layer" },
        { sym: "$W_q^{(i)}, W_k^{(i)}, W_v^{(i)}$", means: "head i's own learned matrices for Q, K and V" },
        { sym: "$\\mathrm{MultiHead}$", means: "final output of the multi-head layer" },
        { sym: "$\\mathrm{Concat}$", means: "join the head outputs side by side" },
        { sym: "$h$", means: "number of heads" },
        { sym: "$W_O$", means: "learned matrix that mixes the joined head outputs" },
      ],
      pitfalls: [
        {
          lead: "Concatenate, do not add.",
          text: "The answer is [3, 9], not 12. Adding the heads would lose which head said what.",
        },
        {
          lead: "Each head has its own softmax.",
          text: "Do not take one softmax across the two heads' scores. Each head has its own projection matrices (multi-query attention shares K and V across heads).",
        },
        {
          lead: "Another common formulation",
          text: "Some texts sum the head outputs instead of concatenating them. This site concatenates and mixes with $W_O$.",
        },
      ],
      figure: "Input splits into h lanes, each a small attention box with its own W_q, W_k, W_v; the lane outputs join into one wide row, then W_O mixes it.",
    },
    {
      label: "Shapes with matrices and $W_O$",
      points: [
        "X is n by $d_{\\mathrm{model}}$. Each head has $W_q$, $W_k$, $W_v$ of size $d_{\\mathrm{model}}$ by $d_k$ and returns an n by $d_v$ matrix.",
        "h heads side by side give n by h · $d_v$. $W_O$ is (h · $d_v$) by $d_{\\mathrm{model}}$, so the layer output is n by $d_{\\mathrm{model}}$ again.",
        "Each output row is its concatenated row times $W_O$, so $W_O$ is where the heads mix.",
      ],
      pitfalls: [
        {
          lead: "Check the shapes before you multiply.",
          text: "The concatenated width must equal the number of rows of $W_O$. If it does not, the product cannot be formed.",
        },
      ],
      figure: "Three boxes in a row: h head matrices (n by d_v each), the joined n by h·d_v matrix, then W_O turning it into n by d_model; the shapes are printed.",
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
      symbols: [
        { sym: "$\\mathrm{softmax}$", means: "turns scores into shares that add up to 1" },
        { sym: "$[s]$", means: "a list holding one score" },
        { sym: "$s$", means: "the single score" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$\\Rightarrow$", means: "which leads to" },
        { sym: "$\\v{v}$", means: "the token's value vector" },
        { sym: "$x$", means: "the token's embedding, one number in this example" },
        { sym: "$W_Q, W_K, W_V$", means: "one head's weights for the query, key and value" },
        { sym: "$\\q{q}, \\k{k}$", means: "the head's query and key for the token" },
      ],
      pitfalls: [
        {
          lead: "One token means weight 1.",
          text: "The scores 18 and 18 are decoys: they never reach the output.",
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
      label: "Worked example: two tokens, two heads, $W_O$",
      points: [
        "X = {{m.woX}}, h = {{f.wo.h}}, $d_k$ = 1, and token {{f.wo.queryNumber}} is the query.",
        "Head 1: scores [{{f.wo.heads.0.scores.0}}, {{f.wo.heads.0.scores.1}}], weights [{{f.wo.heads.0.weights.0}}, {{f.wo.heads.0.weights.1}}], output {{f.wo.heads.0.output}}.",
        "Head 2: scores [{{f.wo.heads.1.scores.0}}, {{f.wo.heads.1.scores.1}}], weights [{{f.wo.heads.1.weights.0}}, {{f.wo.heads.1.weights.1}}], output {{f.wo.heads.1.output}}.",
        "Join [{{f.wo.concat.0}}, {{f.wo.concat.1}}] and multiply by $W_O$ = {{m.woWo}} to get [{{f.wo.out.0}}, {{f.wo.out.1}}].",
      ],
      figure: "Two lanes each with a purple weight pair, their outputs joined into a row, then a small W_O matrix turning the row into the layer output; every number printed.",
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
        "So h heads match one full-width head in parameters and FLOPs, but score memory is multiplied by h.",
        "$W_O$ maps the h · $d_v$ concatenated numbers back to $d_{\\mathrm{model}}$.",
      ],
      pitfalls: [
        {
          lead: "Parameters and FLOPs stay the same; score memory grows.",
          text: "Because $d_k$ = $d_{\\mathrm{model}}$ / h, the parameter count and the multiply-add work stay about the same. Only the score tables grow: h heads store h tables of n by n numbers.",
        },
      ],
      figure: "Bar of width 512 cut into 8 slices of 64 for the heads, then joined again; a label shows the same total width before and after.",
    },
    {
      label: "Remember",
      points: [
        "Each head has its own $W_Q$, $W_K$, $W_V$ and softmax.",
        "Join the head outputs side by side; apply $W_O$ only if given.",
        "One token: softmax over one score is 1, so the output is the value.",
        "Parameters stay the same for any h; score memory grows with h.",
        "Say heads may learn different roles, never that they do.",
      ],
      figure: "Not drawn: a short revision list.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-2-3.js.
  intuition: {
    text: T`One token has nothing to compete with. Each head scores it against itself, here {{q3Heads.0.score}} and {{q3Heads.1.score}}, and softmax over that single score is exactly {{q3Heads.0.weight}}. Whatever the score is, each head hands back its own value, {{head1}} and {{head2}}. Join them side by side: [{{concat.0}}, {{concat.1}}].`,
    figure: "Slider for the token x. Two cards, one per head: tiles q, k, v (blue, orange, green), a grey score bar that grows and shrinks with x, a purple weight bar that stays full at 1, and the head output. Below them the joined output. Every number is printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A transformer has 2 attention heads of dimension 1. The token embedding is the scalar $x$ = {{x}}. Head 1 has $W_Q$ = {{heads.0.wq}}, $W_K$ = {{heads.0.wk}}, $W_V$ = {{heads.0.wv}}. Head 2 has $W_Q$ = {{heads.1.wq}}, $W_K$ = {{heads.1.wk}}, $W_V$ = {{heads.1.wv}}. Compute each head's attention output, then concatenate them. No $W_O$ is given. The token attends only to itself, so say what softmax gives.`,
    steps: [
      {
        label: "Pick the token and the head weights",
        calc: T`$x$ = {{x}}
head 1: $W_Q$ = {{heads.0.wq}}, $W_K$ = {{heads.0.wk}}, $W_V$ = {{heads.0.wv}}
head 2: $W_Q$ = {{heads.1.wq}}, $W_K$ = {{heads.1.wk}}, $W_V$ = {{heads.1.wv}}`,
        why: "Every head has its own three weights and sees the same token.",
      },
      {
        label: "Project x in each head",
        formula: T`\q{q}=xW_Q,\qquad \k{k}=xW_K,\qquad \v{v}=xW_V`,
        inWords: "multiply the token by the head's three weights to get its query, key and value.",
        calc: T`head 1: $\q{q}$ = {{x}}·{{heads.0.wq}} = {{q3Heads.0.q}}
head 1: $\k{k}$ = {{x}}·{{heads.0.wk}} = {{q3Heads.0.k}}
head 1: $\v{v}$ = {{x}}·{{heads.0.wv}} = {{q3Heads.0.v}}
head 2: $\q{q}$ = {{x}}·{{heads.1.wq}} = {{q3Heads.1.q}}
head 2: $\k{k}$ = {{x}}·{{heads.1.wk}} = {{q3Heads.1.k}}
head 2: $\v{v}$ = {{x}}·{{heads.1.wv}} = {{q3Heads.1.v}}`,
        why: "The same x gives a different q, k and v in each head, because the weights differ.",
      },
      {
        label: "Score each head",
        formula: T`s=\q{q}\cdot\k{k}`,
        inWords: T`multiply the query by the key. With dimension 1, dividing by $\sqrt{d_k}$ = 1 changes nothing.`,
        calc: T`head 1: $\q{q}\cdot\k{k}$ = {{q3Heads.0.q}}·{{q3Heads.0.k}} = {{q3Heads.0.score}}
head 2: $\q{q}\cdot\k{k}$ = {{q3Heads.1.q}}·{{q3Heads.1.k}} = {{q3Heads.1.score}}`,
        why: "The token is scored against itself, because it is the only key.",
      },
      {
        label: "Softmax over the single score",
        formula: T`\mathrm{softmax}([s])=\dfrac{e^{s}}{e^{s}}`,
        inWords: "one number divided by itself is 1, whatever the score is.",
        calc: T`head 1: $e^{{{q3Heads.0.score}}}$ / $e^{{{q3Heads.0.score}}}$ = {{q3Heads.0.weight}}
head 2: $e^{{{q3Heads.1.score}}}$ / $e^{{{q3Heads.1.score}}}$ = {{q3Heads.1.weight}}`,
        why: "One number divided by itself is one, so the size of the score does not matter.",
      },
      {
        label: "Blend the value",
        formula: T`\mathrm{head}=\mathrm{softmax}([s])\cdot\v{v}`,
        inWords: "the weight times the value. A weight of 1 keeps the whole value.",
        calc: T`head 1: {{q3Heads.0.weight}}·{{q3Heads.0.v}} = {{q3Heads.0.output}}
head 2: {{q3Heads.1.weight}}·{{q3Heads.1.v}} = {{q3Heads.1.output}}`,
        why: "Weight one keeps the whole value, so each head returns its own v.",
      },
      {
        label: "Join the head outputs",
        formula: T`\mathrm{Concat}(\mathrm{head}_1,\mathrm{head}_2)=[\mathrm{head}_1,\mathrm{head}_2]`,
        inWords: "place the head outputs side by side in one row.",
        calc: T`Concat({{head1}}, {{head2}}) = [{{concat.0}}, {{concat.1}}]`,
        why: "The outputs sit side by side. No $W_O$ is given, so nothing mixes them.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Each head multiplies x = {{x}} by its own weights: head 1 gives q = {{q3Heads.0.q}}, k = {{q3Heads.0.k}}, v = {{q3Heads.0.v}}; head 2 gives q = {{q3Heads.1.q}}, k = {{q3Heads.1.k}}, v = {{q3Heads.1.v}}." },
      { caption: "Each head scores its one token against itself: the scores are {{q3Heads.0.score}} and {{q3Heads.1.score}}." },
      { caption: "Softmax over a single score gives the weight {{q3Heads.0.weight}} in both heads, whatever the score was." },
      { caption: "Weight times value gives each head's output: {{head1}} and {{head2}}." },
      { caption: "Place the head outputs side by side: [{{concat.0}}, {{concat.1}}]." },
    ],
  },
  check: [
    {
      q: T`Single token: x = {{x}}, head 1 has $W_Q$ = {{heads.0.wq}}, $W_K$ = {{heads.0.wk}} and $W_V$ = {{heads.0.wv}}, and there is one token. What is head 1's output?`,
      options: [
        "{{q3Heads.0.score}}, the score q·k",
        "{{q3Heads.0.q}}, the query q",
        "{{q3Heads.0.output}}, the value v",
        "0, because one token has nothing to attend to",
      ],
      answer: 2,
      why: [
        "Not correct: {{q3Heads.0.score}} is the score q·k = {{q3Heads.0.q}}·{{q3Heads.0.k}}, but the score only feeds softmax. It is never the output.",
        "Not correct: {{q3Heads.0.q}} is the query. The output is built from the value, not from the query.",
        "Correct: the score is {{q3Heads.0.score}}, but softmax over one score is exactly {{q3Heads.0.weight}}, so the output is {{q3Heads.0.weight}}·{{q3Heads.0.v}} = {{q3Heads.0.output}}.",
        "Not correct: softmax shares out a total of one and a single token takes all of it, so the weight is {{q3Heads.0.weight}}, not 0, and the value passes through.",
      ],
    },
    {
      q: T`Head 1 outputs {{head1}} and head 2 outputs {{head2}}. When the problem gives no $W_O$, what is the combined output of the two heads?`,
      options: [
        "{{sumHeads}}, the two outputs added together",
        "[{{concat.0}}, {{concat.1}}], the two outputs side by side",
        "{{maxHeads}}, only the larger of the two outputs",
        "[{{q3Heads.0.score}}, {{q3Heads.1.score}}], the two attention scores",
      ],
      answer: 1,
      why: [
        "Not correct: adding gives {{sumHeads}} and loses which head said what. Heads are joined, not added.",
        "Correct: the layer places the head outputs side by side, so the result keeps one slot per head.",
        "Not correct: heads do not compete. Each one keeps its own slot in the result.",
        "Not correct: the scores {{q3Heads.0.score}} and {{q3Heads.1.score}} only feed each head's softmax. They are not the outputs.",
      ],
    },
    {
      q: T`Why does a transformer give each head its own $W_Q$, $W_K$ and $W_V$ instead of reusing one set?`,
      options: [
        "So the heads can share one softmax and agree on a single set of attention weights.",
        "So the layer holds many more weights than a single full-width head would hold.",
        "So every head produces the same weights, and averaging them removes the noise.",
        "So each head can compare the tokens in its own way and give a different pattern.",
      ],
      answer: 3,
      why: [
        "Not correct: each head has its own softmax. Each head has its own projection matrices (multi-query attention shares K and V across heads).",
        "Not correct: the heads are thinner, so the total number of weights matches one full-width head (only the score memory grows with h).",
        "Not correct: identical heads would add nothing. The point is that separate projections give different weights.",
        "Correct: separate projections let each head look at the tokens differently, so one layer gives several patterns at once.",
      ],
    },
    {
      q: T`A model has $d_{\mathrm{model}}$ = {{dModel}} and {{h}} heads, each with $d_k$ = {{dk}}. How many weights do $W_q$, $W_k$, $W_v$ and $W_O$ hold in total?`,
      options: [
        "{{c.paramsAll}}, the same as one head of full width",
        "{{c.paramsTimesH}}, because every head has its own full-size set",
        "{{c.paramsPerMatrix}}, because only one matrix is counted",
        "{{c.threeMatrices}}, because $W_O$ is not counted",
      ],
      answer: 0,
      why: [
        "Correct: each of the four matrices is {{dModel}} by {{dModel}} in total, because the {{h}} slices of width {{dk}} add back up to {{dModel}}. That gives {{c.paramsAll}} however many heads there are.",
        "Not correct: each head's matrices are only {{dk}} wide, not {{dModel}}, so the {{h}} heads do not multiply the count by {{h}}.",
        "Not correct: {{c.paramsPerMatrix}} is the size of one matrix. There are four of them, which gives {{c.paramsAll}}.",
        "Not correct: {{c.threeMatrices}} leaves out $W_O$. All four matrices count, which gives {{c.paramsAll}}.",
      ],
    },
    {
      q: T`Two tokens have x = {{input.x1}} and x = {{input.x2}}. One head has $W_Q$ = {{input.wq}}, $W_K$ = {{input.wk}} and $W_V$ = {{input.wv}}, with attention dimension 1. The second token is the query. What is the head's output?`,
      compute: true,
      options: [
        "Only the query token's own value",
        "The values blended with the two weights swapped",
        "The values blended with the softmax weights",
        "The value of the best-matching token only",
      ],
      answer: 2,
      why: [
        "Not correct: this is the query token's own value, {{alt.v.1}}, which is the answer only when it is alone. With two tokens the weights are {{f.alt.weights.0}} and {{f.alt.weights.1}}, so both values count.",
        "Not correct: this gives the larger weight to the key that matches less. The scores are {{alt.scores.0}} and {{alt.scores.1}}, so the first token gets {{f.alt.weights.0}}.",
        "Correct: the scores {{alt.scores.0}} and {{alt.scores.1}} give the weights {{f.alt.weights.0}} and {{f.alt.weights.1}}, and {{f.alt.weights.0}}·{{alt.v.0}} + {{f.alt.weights.1}}·{{alt.v.1}} = {{f.alt.out}}.",
        "Not correct: this puts all the weight on one token, but softmax keeps {{f.alt.weights.1}} for the other, so the output is below {{alt.v.0}}.",
      ],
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
            "1 mark: one head makes one softmax, so each token gets a single blend of values and one attention pattern. 1 mark: each head has its own $W_Q$, $W_K$, $W_V$, so it compares tokens in a different subspace, for example syntax in one head and meaning in another. 1 mark: the concatenation keeps all the views and $W_O$ mixes them. 1 mark: with $d_k$ = $d_{\\mathrm{model}}$ / h the parameters and FLOPs match one full-width head.",
        },
        {
          ask: "A transformer has 2 attention heads (attention dimension 1), x = 3. Head 1: $W_Q$ = 2, $W_K$ = 1, $W_V$ = 1. Head 2: $W_Q$ = 1, $W_K$ = 2, $W_V$ = 3. Compute q, k, v and the score of each head.",
          marks: 3,
          answer: "Head 1: q = 6, k = 3, v = 3, score 18. Head 2: q = 3, k = 6, v = 9, score 18.",
          check: {
            label: "Per head: q, k, v, score (8 numbers)",
            expectedKey: "q3PerHead",
            steps: ["Multiply x = {{x}} by each weight to get q, k and v, then multiply q by k for the score."],
          },
        },
        {
          ask: "Compute each head's output and concatenate.",
          marks: 3,
          answer: "1 mark: with one token, softmax over one score is 1 for both heads. 1 mark: head 1 output = 1 · 3 = 3 and head 2 output = 1 · 9 = 9. 1 mark: concatenation [3, 9].",
          check: {
            label: "Concatenated output (2 numbers)",
            expectedKey: "concat",
            steps: ["With one token, softmax over its single score is {{q3Heads.0.weight}}, so each head returns its own value."],
          },
        },
      ],
    },
    {
      prompt: "Two heads with other weights. (10 marks)",
      parts: [
        {
          ask: "State why the attention weight of each head is 1 when there is only one token.",
          marks: 2,
          answer: "1 mark: softmax over a single score is $e^s$ / $e^s$ = 1. 1 mark: so the score value does not matter and the head returns its value.",
        },
        {
          ask: "x = 2. Head 1: $W_Q$ = 1, $W_K$ = 3, $W_V$ = 2. Head 2: $W_Q$ = 2, $W_K$ = 1, $W_V$ = 5. Compute q, k, v and the score of each head.",
          marks: 4,
          answer: "Head 1: q = 2, k = 6, v = 4, score 12. Head 2: q = 4, k = 2, v = 10, score 8.",
          check: { label: "Per head: q, k, v, score (8 numbers)", expectedKey: "var3PerHead" },
        },
        {
          ask: "Compute the concatenated output.",
          marks: 4,
          answer: "2 marks: both weights are 1, so the outputs are the values: head 1 gives 4, head 2 gives 10. 2 marks: concatenation [4, 10].",
          check: { label: "Concatenated output (2 numbers)", expectedKey: "var3Concat" },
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
          check: { label: "Head 1: query, then the two keys, then the two values (5 numbers)", expectedKey: "twoHead1Qkv" },
        },
        {
          ask: "Compute the scores and weights of head 1 (attention dimension 1, so $\\sqrt{d_k}$ = 1).",
          marks: 3,
          answer: "Scores [4 · 1, 4 · 2] = [4, 8]. Softmax: [0.0180, 0.9820].",
          check: { label: "Head 1: scores, then weights (4 numbers)", expectedKey: "twoHead1Scores" },
        },
        {
          ask: "Compute the output of head 1 and of head 2, and concatenate.",
          marks: 4,
          answer: "Head 1: 0.0180 · 1 + 0.9820 · 2 = 1.9820. Head 2: q = 2, keys [2, 4], values [3, 6]; scores [4, 8], same weights; output 0.0180 · 3 + 0.9820 · 6 = 5.9460. Concatenation: [1.9820, 5.9460].",
          check: { label: "Output of head 1, then of head 2 (2 numbers)", expectedKey: "twoOutputs" },
        },
      ],
    },
    {
      prompt: "Shapes and parameters. (10 marks)",
      parts: [
        {
          ask: "A model has $d_{\\mathrm{model}}$ = 512 and h = 8 heads. Give $d_k$, assuming $d_k$ = $d_{\\mathrm{model}}$ / h.",
          marks: 2,
          answer: "$d_k$ = 512 / 8 = 64.",
          check: { label: "Size of each key vector", expectedKey: "dk" },
        },
        {
          ask: "Count the weights in $W_q$, $W_k$, $W_v$ and $W_O$ (no biases).",
          marks: 4,
          answer: "2 marks: the 8 heads' $W_q$ pieces are 512 by 64 each, so 8 · 512 · 64 = 262,144 per matrix for Q, K and V, and $W_O$ is (8 · 64) by 512 = 262,144. 2 marks: total 4 · 262,144 = 1,048,576.",
          check: { label: "Total weights (no biases)", expectedKey: "paramsAll" },
        },
        {
          ask: "What would the count be with one head of width 512? What does that tell you?",
          marks: 4,
          answer: "2 marks: also 4 · 512 · 512 = 1,048,576. 2 marks: splitting into heads does not add parameters; it only divides the same width into several views.",
        },
      ],
    },
    {
      prompt: "One token with matrices and an output matrix. (10 marks)",
      parts: [
        {
          ask: "One token x = {{m.woneX}} ($d_{\\mathrm{model}}$ = 2), two heads with $d_k$ = $d_v$ = 1. Head 1: $W_Q$ = {{m.woneHead0Wq}}, $W_K$ = {{m.woneHead0Wk}}, $W_V$ = {{m.woneHead0Wv}}. Head 2: $W_Q$ = {{m.woneHead1Wq}}, $W_K$ = {{m.woneHead1Wk}}, $W_V$ = {{m.woneHead1Wv}}. Give the output of each head.",
          marks: 3,
          answer: "1 mark: one token, so each softmax is over one score and the weight is 1. 1 mark: head 1 value = x · $W_V$ = {{f.wone.heads.0.output}}. 1 mark: head 2 value = {{f.wone.heads.1.output}}, so the head outputs are {{f.wone.heads.0.output}} and {{f.wone.heads.1.output}}.",
          check: { label: "Output of head 1, then of head 2 (2 numbers)", expectedKey: "woneOutputs", steps: ["With one token the weight is 1, so each head returns its own value x · $W_V$."] },
        },
        {
          ask: "Concatenate the heads and multiply by $W_O$ = {{m.woneWo}}. Give the layer output.",
          marks: 4,
          answer: "2 marks: concatenation [{{f.wone.concat.0}}, {{f.wone.concat.1}}]. 2 marks: [{{f.wone.concat.0}}, {{f.wone.concat.1}}] · $W_O$ = [{{f.wone.concat.0}} · {{f.wone.Wo.0.0}} + {{f.wone.concat.1}} · {{f.wone.Wo.1.0}}, {{f.wone.concat.0}} · {{f.wone.Wo.0.1}} + {{f.wone.concat.1}} · {{f.wone.Wo.1.1}}] = [{{f.wone.out.0}}, {{f.wone.out.1}}].",
          check: { label: "Layer output (2 numbers)", expectedKey: "woneOut", steps: ["Multiply the row [{{f.wone.concat.0}}, {{f.wone.concat.1}}] by $W_O$: each output entry mixes both heads."] },
        },
        {
          ask: "State the shape of the concatenated row and of $W_O$, and say why the product is defined.",
          marks: 3,
          answer: "1 mark: the concatenated row is 1 by 2 (h · $d_v$ = 2 · 1). 1 mark: $W_O$ is 2 by 2, (h · $d_v$) by $d_{\\mathrm{model}}$. 1 mark: the inner sizes match (2 and 2), and the result is 1 by $d_{\\mathrm{model}}$.",
        },
      ],
    },
    {
      prompt: "Two tokens with matrices and an output matrix. (10 marks)",
      parts: [
        {
          ask: "X = {{m.woX}} (two tokens, $d_{\\mathrm{model}}$ = 2). Two heads with $d_k$ = 1. Head 1: $W_Q$ = {{m.woHead0Wq}}, $W_K$ = {{m.woHead0Wk}}, $W_V$ = {{m.woHead0Wv}}. Token 2 is the query. Give the scores and the weights of head 1.",
          marks: 3,
          answer: "1 mark: q = [0, 1] · $W_Q$ = {{f.wo.heads.0.q}}. 1 mark: keys {{m.woHead0K}}, so the scores are [{{f.wo.heads.0.scores.0}}, {{f.wo.heads.0.scores.1}}] (no scaling since $d_k$ = 1). 1 mark: softmax gives [{{f.wo.heads.0.weights.0}}, {{f.wo.heads.0.weights.1}}].",
          check: { label: "Head 1: scores, then weights (4 numbers)", expectedKey: "woHead1Scores", steps: ["The scores are q times each key; softmax turns the two scores into weights."] },
        },
        {
          ask: "Head 2: $W_Q$ = {{m.woHead1Wq}}, $W_K$ = {{m.woHead1Wk}}, $W_V$ = {{m.woHead1Wv}}. Give the output of head 1 and of head 2 for the query token.",
          marks: 4,
          answer: "2 marks: head 1 = {{f.wo.heads.0.weights.0}} · {{f.wo.heads.0.v.0}} + {{f.wo.heads.0.weights.1}} · {{f.wo.heads.0.v.1}} = {{f.wo.heads.0.output}}. 2 marks: head 2 has scores [{{f.wo.heads.1.scores.0}}, {{f.wo.heads.1.scores.1}}] and weights [{{f.wo.heads.1.weights.0}}, {{f.wo.heads.1.weights.1}}], so its output is {{f.wo.heads.1.output}}.",
          check: { label: "Output of head 1, then of head 2 (2 numbers)", expectedKey: "woOutputs" },
        },
        {
          ask: "Concatenate and multiply by $W_O$ = {{m.woWo}}. Give the output for token 2.",
          marks: 3,
          answer: "1 mark: concatenation [{{f.wo.concat.0}}, {{f.wo.concat.1}}]. 2 marks: times $W_O$ gives [{{f.wo.out.0}}, {{f.wo.out.1}}].",
          check: { label: "Output row of token 2 (2 numbers)", expectedKey: "woOut" },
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
        tex: T`\begin{aligned}
\mathrm{head}_i&=\mathrm{Attention}(QW_Q^{(i)},KW_K^{(i)},VW_V^{(i)}),\\
\mathrm{MultiHead}&=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)W_O
\end{aligned}`,
        inWords: "each head attends in its own subspace, then the results are joined and mixed.",
        answer: "$\\mathrm{head}_i$ = $\\mathrm{Attention}(QW_Q^{(i)}, KW_K^{(i)}, VW_V^{(i)})$; MultiHead = Concat($\\mathrm{head}_1$, …, $\\mathrm{head}_h$) $W_O$.",
        earn: "1 mark for $\\mathrm{head}_i$. 1 mark for Concat and $W_O$.",
      },
      {
        name: "Why several heads",
        marks: 3,
        answer:
          "One head makes one softmax, so each token gets a single blend of values and one attention pattern. Separate projections let each head compare tokens in a different subspace, for example syntax in one head and meaning in another, and the concatenation keeps them all. With $d_k$ = $d_{\\mathrm{model}}$ / h the parameters and FLOPs match one full-width head (score memory grows with h), but the model can represent more relations at once. $W_O$ lets later layers combine them.",
        earn: "1 mark for one head giving one pattern. 1 mark for different subspaces and relations. 1 mark for the same parameters and FLOPs with more representational power.",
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
        answer: "Several heads give several views of the same tokens at the same parameter and FLOP cost, which raises representational power.",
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
      // Matrix examples with W_O (O4): one token, then two tokens with token 2 as the query.
      wone: {
        X: [[1, 2]],
        heads: [
          { Wq: [[1], [0]], Wk: [[1], [1]], Wv: [[1], [0]] },
          { Wq: [[0], [1]], Wk: [[1], [0]], Wv: [[0], [1]] },
        ],
        Wo: [[1, 2], [3, 1]],
        queryIndex: 0,
      },
      wo: {
        X: [[1, 0], [0, 1]],
        heads: [
          { Wq: [[1], [2]], Wk: [[2], [1]], Wv: [[1], [3]] },
          { Wq: [[1], [1]], Wk: [[1], [0]], Wv: [[2], [1]] },
        ],
        Wo: [[1, 0], [1, 2]],
        queryIndex: 1,
      },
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
