// 4.3.3 Cross-attention. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-3-3",
  title: "Cross-attention",
  theory: [
    {
      label: "Two sequences",
      points: [
        "In cross-attention the queries come from one sequence and the keys and values from another.",
        "In an encoder-decoder translator the decoder asks (queries) and the encoder's output, its memory, answers (keys and values).",
      ],
      formula: T`\q{Q}=Y W_q,\qquad \k{K}=H_{\text{enc}}W_k,\qquad \v{V}=H_{\text{enc}}W_v`,
      inWords: "Y is the decoder's current states; $H_{\\text{enc}}$ is the encoder's output; the same attention formula then runs on these three.",
      pitfalls: [
        {
          lead: "Q is from the decoder; K and V are from the encoder.",
          text: "Swapping them gives a different question: which target tokens does each source token attend to. In translation the decoder is the one asking.",
        },
      ],
      figure: "Encoder column on the left with tokens The, cat, sleeps each showing a K and V tile (orange, green); decoder column on the right with Le, chat, dort each showing a Q tile (blue); arcs from queries to keys.",
    },
    {
      label: "Rectangular shapes",
      points: [
        "The decoder may have $n_q$ tokens and the source $n_k$ tokens, so the weight table is $n_q$ by $n_k$, not square.",
        "Each decoder token gets one row of weights over the source tokens.",
        "The output has one row per decoder token.",
      ],
      formula: T`\q{Q}\in\mathbb R^{n_q\times d_k},\;\k{K}\in\mathbb R^{n_k\times d_k},\;\v{V}\in\mathbb R^{n_k\times d_v},\;\attn{A}\in\mathbb R^{n_q\times n_k}`,
      inWords: "rows follow the decoder, columns follow the source, and the output is one $d_v$ vector per decoder token.",
      pitfalls: [
        {
          lead: "The map is rectangular.",
          text: "A 3-token decoder reading a 4-token source gives a 3 by 4 table, not 3 by 3. Rows (decoder) sum to 1; columns (source) need not.",
        },
        {
          lead: "K and V must have the same number of rows.",
          text: "Both come from the encoder output, so $n_k$ is the same. The query count $n_q$ can differ.",
        },
      ],
      figure: "A wide rectangular weight grid with 3 decoder rows by 4 source columns, dimensions written on its edges.",
    },
    {
      label: "Worked example: chat looks at the source",
      points: [
        "Query chat: Q = [2,0]. Source keys The [0,1], cat [2,0], sleeps [0.5,0.5]; values [0,1], [2,0], [0,2]; $d_k$ = 2.",
        "Scores [0, 4, 1]; scaled [0, 2.8284, 0.7071].",
        "Weights [0.0501, 0.8482, 0.1017]. Context = [1.6964, 0.2535].",
      ],
      formula: T`\text{context}=\attn{A}\v{V}=0.0501\,[0,1]+0.8482\,[2,0]+0.1017\,[0,2]`,
      inWords: "blend the three source values, with most of the share on the source word whose key best matches the query.",
      figure: "Three source tokens with purple arcs of widths 0.05, 0.85, 0.10 from Q(chat); the green values flow into one context vector.",
    },
    {
      label: "What the weights say",
      points: [
        "The weight on cat is 0.8482, so while producing chat the decoder retrieves mostly from cat.",
        "This is the learned alignment between languages, but in real models it is often spread over several heads and tokens.",
        "Here Q, K and V are chosen by hand for clear arithmetic.",
      ],
      pitfalls: [
        {
          lead: "Alignment is a picture, not a rule.",
          text: "A bright chat-to-cat cell is a typical pattern, but real alignments can be diffuse across tokens and heads.",
        },
      ],
      figure: "The translation pair Le chat dort and The cat sleeps with a bold arc chat to cat and faint arcs elsewhere; caption: schematic, not measured.",
    },
    {
      label: "A second target token",
      points: [
        "Each decoder token makes its own query, with the same keys and values.",
        "For dort, Q = [0,2]: scores [2, 0, 1], weights [0.5760, 0.1400, 0.2840], context [0.2801, 1.1440].",
        "The map has one row per target word, so two target words give two rows.",
      ],
      figure: "The rectangular map grows a second row for dort; both rows sum to 1 and have different brightest cells.",
    },
    {
      label: "Causal versus cross-attention",
      points: [
        "Causal self-attention: Q, K, V from the decoder; sees the current and earlier target tokens; causal mask; prevents leakage.",
        "Cross-attention: Q from the decoder, K and V from the encoder; sees all source tokens; retrieves source information.",
        "Cross-attention has no causal mask, though a padding mask may apply.",
      ],
      figure: "A two-column table with the rows Query, Key and Value, Scope, Mask, Purpose; Q, K, V cells coloured by origin.",
    },
    {
      label: "No causal mask on the source",
      points: [
        "The whole source is known before decoding starts, so every source token may be read at every step.",
        "The encoder output is computed once, and its keys and values are reused at each decoding step.",
        "A padding mask blocks pad tokens in the source.",
      ],
      pitfalls: [
        {
          lead: "No causal mask over the source.",
          text: "Cross-attention may read every source token. Applying a causal mask to the source would hide words the decoder is allowed to use.",
        },
      ],
      figure: "A fixed block labelled encoder memory with K and V computed once; at each of four decode steps a new query row reads it.",
    },
    {
      label: "Where it is used",
      points: [
        "Cross-attention is the middle sub-layer of every decoder layer in the original Transformer, between masked self-attention and the feed-forward network.",
        "It also fuses modalities: text queries can read keys and values made from image features.",
      ],
      figure: "A decoder layer stack with the cross-attention box highlighted and an arrow from the encoder memory; a second small panel with image patches as the memory.",
    },
  ],
  exam: [
    {
      prompt: "Cross-attention worked example. (10 marks)",
      parts: [
        {
          ask: "Explain what cross-attention is and where Q, K and V come from.",
          marks: 3,
          answer:
            "Cross-attention connects two sequences. The queries come from the decoder's states; the keys and values come from the encoder's output (its memory). The decoder uses it to retrieve the source information it needs for each target token.",
        },
        {
          ask: "The target word chat has query Q = [2,0]. The source words The, cat, sleeps have keys [0,1], [2,0], [0.5,0.5] and values [0,1], [2,0], [0,2]; $d_k$ = 2. Compute the scores and the scaled scores.",
          marks: 3,
          answer: "Scores QKᵀ = [0, 4, 1]. Scaled by √2: [0, 2.8284, 0.7071].",
        },
        {
          ask: "Compute the attention weights and the context vector.",
          marks: 4,
          answer:
            "Softmax: [0.0501, 0.8482, 0.1017]. Context = 0.0501·[0,1] + 0.8482·[2,0] + 0.1017·[0,2] = [1.6964, 0.2535]. The largest weight is on cat.",
        },
      ],
    },
    {
      prompt: "A second query on the same source. (10 marks)",
      parts: [
        {
          ask: "Using the same keys and values, compute the scores of the query dort, Q = [0,2].",
          marks: 3,
          answer: "Scores = [0·0 + 2·1, 0·2 + 2·0, 0·0.5 + 2·0.5] = [2, 0, 1].",
        },
        {
          ask: "Compute the attention weights.",
          marks: 3,
          answer: "Scaled [1.4142, 0, 0.7071]; softmax [0.5760, 0.1400, 0.2840].",
        },
        {
          ask: "Compute the context vector and name the source word it draws on most.",
          marks: 4,
          answer: "Context = 0.5760·[0,1] + 0.1400·[2,0] + 0.2840·[0,2] = [0.2801, 1.1440] (0.2800 with weights rounded first). It draws most on The (weight 0.5760).",
        },
      ],
    },
    {
      prompt: "Shapes and masks. (10 marks)",
      parts: [
        {
          ask: "The decoder holds 5 tokens and the encoder output 7 tokens, with $d_k$ = 64. Give the shapes of Q, K and the weight table.",
          marks: 4,
          answer: "Q is 5 by 64, K is 7 by 64, QKᵀ and the weight table A are 5 by 7: 35 weights.",
        },
        {
          ask: "Does the weight table need a causal mask? Does it need any mask?",
          marks: 3,
          answer: "No causal mask: the whole source is available. A padding mask is needed only if the source is padded.",
        },
        {
          ask: "Give one difference between causal self-attention and cross-attention in the decoder.",
          marks: 3,
          answer: "Causal self-attention takes K and V from the decoder's own previous tokens, with a mask. Cross-attention takes K and V from the encoder output and sees all source tokens, with no causal mask.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain cross-attention in an encoder-decoder transformer and how it differs from causal self-attention. Compute the context vector for the query Q = [2,0] over the source keys [0,1], [2,0], [0.5,0.5] with values [0,1], [2,0], [0,2], $d_k$ = 2.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Cross-attention lets the decoder read the encoder's output. The queries come from the decoder; the keys and values come from the encoder memory, so each target token retrieves the source information it needs.",
        earn: "1 mark for queries from the decoder. 1 mark for keys and values from the encoder.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\mathrm{softmax}\!\left(\dfrac{\q{Q}_dK_e^{\top}}{\sqrt{d_k}}\right)\v{V}_e,\qquad \q{Q}_d=YW_q,\;K_e=H_{\text{enc}}W_k,\;\v{V}_e=H_{\text{enc}}W_v`,
        inWords: "queries from the decoder states Y, keys and values from the encoder output H.",
        answer: "$\\mathrm{softmax}(Q_d K_e^{\\top} / \\sqrt{d_k})\\, V_e$ with Q from the decoder and K, V from the encoder. The weight table is $n_q$ by $n_k$.",
        earn: "1 mark for the formula. 1 mark for the sources of Q, K, V.",
      },
      {
        name: "Difference from causal attention",
        marks: 3,
        answer:
          "Causal self-attention takes Q, K, V from the decoder's own tokens and only sees the current and earlier ones, using a causal mask to prevent leakage. Cross-attention takes K and V from the encoder, sees all source tokens, needs no causal mask (only a padding mask) and has the purpose of retrieving source information.",
        earn: "1 mark for the different K and V sources. 1 mark for scope and masking. 1 mark for the different purposes.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Scores [0, 4, 1]. Scaled by √2: [0, 2.8284, 0.7071]. Softmax: [0.0501, 0.8482, 0.1017]. Context = 0.0501·[0,1] + 0.8482·[2,0] + 0.1017·[0,2] = [1.6964, 0.2535]. Most weight is on the key [2,0].",
        earn: "1 mark for the weights. 1 mark for the context vector.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Cross-attention is the bridge between the encoded source and the generated target in encoder-decoder models.",
        earn: "1 mark for the bridge role.",
      },
    ],
    mistakes: [
      "Taking K and V from the decoder instead of the encoder.",
      "Applying a causal mask over the source.",
      "Writing a square weight table when the decoder and the source have different lengths.",
      "Dropping the division by $\\sqrt{d_k}$ in the worked example.",
      "Stating the context vector without the weights that produce it.",
    ],
  },
  data: {
    examples: {
      chat: { Q: [2, 0], K: [[0, 1], [2, 0], [0.5, 0.5]], V: [[0, 1], [2, 0], [0, 2]], source: ["The", "cat", "sleeps"] },
      dort: { Q: [0, 2] },
      shape: { nq: 5, nk: 7, dk: 64 },
    },
    computed: {
      chatScores: "attention(chat.Q, chat.K, chat.V).scores",
      chatScaled: "attention(chat.Q, chat.K, chat.V).scaled",
      chatWeights: "attention(chat.Q, chat.K, chat.V).weights",
      chatContext: "attention(chat.Q, chat.K, chat.V).output",
      chatContext3dp: "attention(chat.Q, chat.K, chat.V, { roundDigits: 3 }).output",
      dortScores: "attention(dort.Q, chat.K, chat.V).scores",
      dortScaled: "attention(dort.Q, chat.K, chat.V).scaled",
      dortWeights: "attention(dort.Q, chat.K, chat.V).weights",
      dortContext: "attention(dort.Q, chat.K, chat.V).output",
      dortContextHand: "attention(dort.Q, chat.K, chat.V, { roundDigits: 4 }).output",
      weightCount: "shape.nq * shape.nk",
    },
    steps: [
      { label: "Query and keys", caption: "Q(chat) = [2,0] is compared with the keys of The, cat, sleeps.", latex: T`S=\q{q}\k{K}^{\top}`, values: ["chatScores"], highlight: "scores" },
      { label: "Scale", caption: "Divide by the square root of $d_k$ = 2: [0, 2.8284, 0.7071].", latex: T`S/\sqrt{d_k}`, values: ["chatScaled"], highlight: "scaled scores" },
      { label: "Softmax", caption: "Weights [0.0501, 0.8482, 0.1017]: cat takes most of the attention.", latex: T`\attn{a}=\mathrm{softmax}(S/\sqrt{d_k})`, values: ["chatWeights"], highlight: "weight on cat" },
      { label: "Blend the values", caption: "Context = weights times the source values: [1.6964, 0.2535].", latex: T`\text{context}=\attn{a}\,\v{V}`, values: ["chatContext"], highlight: "context vector" },
      { label: "Next target token", caption: "The next target word makes its own query over the same keys and values.", latex: T`\q{q}=[0,2]`, values: ["dortWeights", "dortContext"], highlight: "second row" },
    ],
  },
};
