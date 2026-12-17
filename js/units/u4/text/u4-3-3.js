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
      symbols: [
        { sym: "$\\q{Q}$", means: "queries, what each token is looking for" },
        { sym: "$Y$", means: "the decoder's current states, one row per target token" },
        { sym: "$W_q, W_k, W_v$", means: "learned matrices that turn their input into Q, K and V" },
        { sym: "$\\k{K}$", means: "keys, how each token labels itself for matching" },
        { sym: "$H_{\\text{enc}}$", means: "the encoder's output, one row per source token" },
        { sym: "$\\v{V}$", means: "values, the content each token passes on" },
      ],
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
      formula: T`\q{Q}\in\mathbb R^{n_q\times d_k},
\k{K}\in\mathbb R^{n_k\times d_k},
\v{V}\in\mathbb R^{n_k\times d_v},
\attn{A}\in\mathbb R^{n_q\times n_k}`,
      inWords: "rows follow the decoder, columns follow the source, and the output is one $d_v$ vector per decoder token.",
      symbols: [
        { sym: "$\\mathbb R$", means: "the real numbers, so a matrix of ordinary decimals" },
        { sym: "$n_q$", means: "number of query rows, one per decoder token" },
        { sym: "$n_k$", means: "number of key rows, one per source token" },
        { sym: "$d_k$", means: "width of each key and query vector" },
        { sym: "$d_v$", means: "width of each value vector" },
        { sym: "$\\attn{A}$", means: "attention weights: one row of shares per decoder token" },
        { sym: "$\\q{Q}$", means: "queries, what each token is looking for" },
        { sym: "$\\k{K}$", means: "keys, how each token labels itself for matching" },
        { sym: "$\\v{V}$", means: "values, the content each token passes on" },
      ],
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
      symbols: [
        { sym: "$\\text{context}$", means: "the blended source vector handed to the decoder token" },
        { sym: "$\\attn{A}$", means: "attention weights over the source words" },
        { sym: "$\\v{V}$", means: "values, the content each token passes on" },
        { sym: "$\\q{q}, \\k{k}_j$", means: "query vector of the decoder word and key vector of source word j" },
        { sym: "$\\cdot$", means: "dot product: multiply entry by entry, then add" },
        { sym: "$s_j, s_l$", means: "raw score of source word j or l: the query dotted with its key" },
        { sym: "$d_k$", means: "width of each key and query vector" },
        { sym: "$e$", means: "Euler's number, used to turn scores into positive numbers" },
        { sym: "$\\attn{a}_j$", means: "attention weight on source word j" },
        { sym: "$\\sum_j, \\sum_l$", means: "add up the terms over every source word j or l" },
        { sym: "$\\v{v}_j$", means: "value vector of source word j" },
      ],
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
      label: "Worked example: a padded source",
      points: [
        "Let source key {{padded.keyNumber}} ({{source.2}}) be padding, and ask again with the query {{decoder.0}}.",
        "Scaled scores [{{f.chatScaled.0}}, {{f.chatScaled.1}}, −infinity], so the weights are [{{f.padded.weights.0}}, {{f.padded.weights.1}}, {{f.padded.weights.2}}].",
        "Context = [{{f.padded.context.0}}, {{f.padded.context.1}}], instead of [{{f.chatContext.0}}, {{f.chatContext.1}}] with the pad left open.",
      ],
      figure: "The three source tokens with the third hatched; the weight bars re-share over the first two; the two context vectors side by side.",
    },
    {
      label: "Shapes with a small example",
      points: [
        "{{shape3.nq}} decoder tokens, {{shape3.nk}} source tokens, $d_k$ = {{shape3.dk}}, $d_v$ = {{shape3.dv}}.",
        "Q is {{shape3.nq}} by {{shape3.dk}}, K is {{shape3.nk}} by {{shape3.dk}}, V is {{shape3.nk}} by {{shape3.dv}}; the weight table is {{shape3.nq}} by {{shape3.nk}} and the output {{shape3.nq}} by {{shape3.dv}}.",
        "Multiply-adds: {{shape3.nq}} · {{shape3.nk}} · {{shape3.dk}} = {{shape3.macScores}} for the scores, {{shape3.nq}} · {{shape3.nk}} · {{shape3.dv}} = {{shape3.macBlend}} for the blend.",
      ],
      figure: "Three matrices drawn as boxes with their sizes, multiplied into the weight table, then into the output.",
    },
    {
      label: "Masked, causal and cross attention",
      points: [
        "Padding-masked attention: any layer; −infinity on the keys of pad tokens.",
        "Causal self-attention: Q, K, V from the decoder's own tokens; −infinity above the diagonal; stops leakage.",
        "Cross-attention: Q from the decoder, K and V from the encoder; every source token is visible; no causal mask, though a padding mask may apply.",
      ],
      figure: "The comparison table in the Intuition figure: Q source, K and V source, table shape, mask, open pairs, where used.",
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
    {
      label: "Remember",
      points: [
        "Q from the decoder; K and V from the encoder output, computed once.",
        "The weight table is n_q by n_k. Rows add up to 1; columns need not.",
        "No causal mask over the source; only a padding mask if the source is padded.",
        "Causal self-attention reads the decoder's own past; cross-attention reads the whole source.",
      ],
      figure: "Not drawn: a short revision list.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-3-3.js.
  intuition: {
    text: "Each target word asks its own question of the whole source. The query {{decoder.0}} is compared with the keys of {{source.0}}, {{source.1}} and {{source.2}}, and the weights come out as {{f.chatWeights.0}}, {{f.chatWeights.1}} and {{f.chatWeights.2}}, so most of the reading goes to {{chatTop}}. The next target word, {{decoder.1}}, reads the same source with different shares. Each row adds up to {{f.chatSum}}.",
    figure: "The 2 by 3 table of cross-attention weights: one row per decoder word, one column per source word, each cell purple from pale (0) to deep (1) with its weight printed, plus a Sum column and a Sum row. Radio buttons pick the decoder word. The chosen row is outlined and labelled, its largest cell is marked, a bar splits the row across the source words, and a line gives its context vector. A spoken summary gives the weights, the largest and the context.",
  },
  workItOut: {
    kind: "calc",
    question: T`The decoder word {{decoder.0}} has query $\q{q}$ = {{m.q0}}. The source words {{source.0}}, {{source.1}}, {{source.2}} have keys $\k{K}$ = {{m.K}} and values $\v{V}$ = {{m.V}}, and $d_k$ = {{dk}}. Find its scores, weights and context vector to four decimals; round the weights first, then multiply by $\v{V}$. Repeat for {{decoder.1}}, with query {{m.q1}}, and give the shape of the weight table.`,
    steps: [
      {
        label: "Pick the query and the source keys",
        calc: T`$\q{q}$ = [{{Q.0.0}}, {{Q.0.1}}], the target word {{decoder.0}}
$\k{k}_1$ = [{{K.0.0}}, {{K.0.1}}] ({{source.0}})
$\k{k}_2$ = [{{K.1.0}}, {{K.1.1}}] ({{source.1}})
$\k{k}_3$ = [{{K.2.0}}, {{K.2.1}}] ({{source.2}})`,
        why: "The query comes from the decoder; the keys come from the encoder, one per source word.",
      },
      {
        label: "Score the query against every key",
        formula: T`s_j=\q{q}\cdot\k{k}_j`,
        inWords: "multiply the query by one key entry by entry, then add. Do it for each source key.",
        calc: T`$\q{q}\cdot\k{k}_1$ = {{Q.0.0}}·{{K.0.0}} + {{Q.0.1}}·{{K.0.1}} = {{chatScores.0}}
$\q{q}\cdot\k{k}_2$ = {{Q.0.0}}·{{K.1.0}} + {{Q.0.1}}·{{K.1.1}} = {{chatScores.1}}
$\q{q}\cdot\k{k}_3$ = {{Q.0.0}}·{{K.2.0}} + {{Q.0.1}}·{{K.2.1}} = {{chatScores.2}}`,
        why: "A bigger dot product means that source word matches the query better.",
      },
      {
        label: "Scale the scores",
        formula: T`\dfrac{s_j}{\sqrt{d_k}}`,
        inWords: "divide every score by the square root of the key size.",
        calc: T`$d_k$ = {{dk}}, so $\sqrt{d_k}$ = {{f.sqrtDk}}
{{chatScores.0}} / {{f.sqrtDk}} = {{f.chatScaled.0}}
{{chatScores.1}} / {{f.sqrtDk}} = {{f.chatScaled.1}}
{{chatScores.2}} / {{f.sqrtDk}} = {{f.chatScaled.2}}`,
        why: "Dividing by the square root of the key size keeps the gaps from growing with it.",
      },
      {
        label: "Turn the scores into weights",
        formula: T`\attn{a}_j=\dfrac{e^{s_j/\sqrt{d_k}}}{\sum_l e^{s_l/\sqrt{d_k}}}`,
        inWords: "raise e to each scaled score, then divide by the total of those, so the weights add up to 1.",
        calc: T`$e^{{{f.chatScaled.0}}}$ = {{f.exps.0}}
$e^{{{f.chatScaled.1}}}$ = {{f.exps.1}}
$e^{{{f.chatScaled.2}}}$ = {{f.exps.2}}
sum = {{f.expSum}}
$\attn{a}_1$ = {{f.exps.0}} / {{f.expSum}} = {{f.chatWeights.0}}
$\attn{a}_2$ = {{f.exps.1}} / {{f.expSum}} = {{f.chatWeights.1}}
$\attn{a}_3$ = {{f.exps.2}} / {{f.expSum}} = {{f.chatWeights.2}}`,
        why: "Softmax makes every weight positive, and the row over the source adds up to one.",
      },
      {
        label: "Blend the source values",
        formula: T`\text{context}=\sum_j\attn{a}_j\,\v{v}_j`,
        inWords: "multiply each source value by its weight and add the results.",
        calc: T`$\v{v}_1$ = [{{V.0.0}}, {{V.0.1}}] ({{source.0}})
$\v{v}_2$ = [{{V.1.0}}, {{V.1.1}}] ({{source.1}})
$\v{v}_3$ = [{{V.2.0}}, {{V.2.1}}] ({{source.2}})
context = {{f.chatWeights.0}}·[{{V.0.0}}, {{V.0.1}}] + {{f.chatWeights.1}}·[{{V.1.0}}, {{V.1.1}}] + {{f.chatWeights.2}}·[{{V.2.0}}, {{V.2.1}}] = [{{f.chatContext.0}}, {{f.chatContext.1}}]`,
        why: "Each source value counts in proportion to its weight, so {{chatTop}} counts most.",
      },
      {
        label: "Ask with the next target word",
        formula: T`\attn{a}_j=\mathrm{softmax}_j\!\left(\dfrac{\q{q}\cdot\k{k}_j}{\sqrt{d_k}}\right)`,
        inWords: "run the same scoring, scaling and softmax again with the new query over the same keys.",
        calc: T`$\q{q}$ = [{{Q.1.0}}, {{Q.1.1}}], the target word {{decoder.1}}
scores = [{{dortScores.0}}, {{dortScores.1}}, {{dortScores.2}}]
scaled scores = [{{f.dortScaled.0}}, {{f.dortScaled.1}}, {{f.dortScaled.2}}]
weights = [{{f.dortWeights.0}}, {{f.dortWeights.1}}, {{f.dortWeights.2}}]
exact context = [{{f.dortContext.0}}, {{f.dortContext.1}}]
by hand (weights rounded first): [{{f.dortContextHand.0}}, {{f.dortContextHand.1}}]`,
        why: "The keys and values stay the same; only the query changes, so the table gains a second row. The hand value uses weights rounded to four decimals, so it can differ from the exact one in the last digit.",
      },
      {
        label: "Read the table",
        formula: T`\sum_j\attn{a}_j=1`,
        inWords: "the weights of one decoder word add up to 1; a column total can be any size.",
        calc: T`{{decoder.0}}: {{f.chatWeights.0}} + {{f.chatWeights.1}} + {{f.chatWeights.2}} = {{f.mapRowSums.0}}
{{decoder.1}}: {{f.dortWeights.0}} + {{f.dortWeights.1}} + {{f.dortWeights.2}} = {{f.mapRowSums.1}}
column {{source.0}} over both rows: {{f.mapColSums.0}}
table shape: {{rows}} rows by {{cols}} columns`,
        why: "A row always adds up to one, but a column total can be any size, so read along the row.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The encoder states of {{source.0}}, {{source.1}} and {{source.2}} give the keys and the values, and the decoder state of {{decoder.0}} gives the query [{{Q.0.0}}, {{Q.0.1}}]." },
      { caption: "Dot the query {{decoder.0}}, [{{Q.0.0}}, {{Q.0.1}}], with each source key: the scores are {{chatScores.0}}, {{chatScores.1}} and {{chatScores.2}}." },
      { caption: T`Divide by $\sqrt{d_k}$ = {{f.sqrtDk}} to get {{f.chatScaled.0}}, {{f.chatScaled.1}} and {{f.chatScaled.2}}.` },
      { caption: "Softmax turns the row into the weights {{f.chatWeights.0}}, {{f.chatWeights.1}} and {{f.chatWeights.2}}, which add up to {{f.chatSum}}; {{chatTop}} takes the most." },
      { caption: "Weight the source values and add them up: the context of {{decoder.0}} is [{{f.chatContext.0}}, {{f.chatContext.1}}]." },
      { caption: "The next word, {{decoder.1}}, asks over the same keys and values with the weights {{f.dortWeights.0}}, {{f.dortWeights.1}} and {{f.dortWeights.2}}, which adds a second row to the table." },
    ],
  },
  // wide = the 5 by 7 shape of the exam; check 1 is the old Check question on shapes, check 2 the old one on sources and masks.
  check: [
    {
      q: "In cross-attention a decoder with {{wide.nq}} tokens reads an encoder output of {{wide.nk}} tokens. What is the shape of the attention weight table?",
      options: [
        "{{wide.nq}} by {{wide.nk}}",
        "{{wide.nq}} by {{wide.nq}}",
        "{{wide.nk}} by {{wide.nk}}",
        "{{wide.nk}} by {{wide.nq}}",
      ],
      answer: 0,
      why: [
        "Correct: one row per decoder query and one column per source key, so {{wide.nq}} by {{wide.nk}}. That is {{weightCount}} weights, and each row adds up to 1.",
        "Not correct: this is square, as in self-attention. The columns follow the source, which has {{wide.nk}} tokens, not {{wide.nq}}.",
        "Not correct: this is square too, with the source length on both sides. The rows follow the decoder, which has {{wide.nq}} tokens.",
        "Not correct: this swaps the sides, with one row per source token. The decoder asks, so the decoder owns the rows.",
      ],
    },
    {
      q: "Where do the queries, keys and values of cross-attention come from, and does the source need a causal mask?",
      options: [
        "All three from the decoder, with a causal mask over the source tokens.",
        "Queries from the encoder, keys and values from the decoder, with no mask.",
        "All three from the encoder, with a causal mask to keep the source in order.",
        "Queries from the decoder, keys and values from the encoder, no causal mask.",
      ],
      answer: 3,
      why: [
        "Not correct: the keys and values come from the encoder output, not from the decoder. The source is fully known, so a causal mask would hide words the decoder may read.",
        "Not correct: this swaps the roles. The decoder asks, so it makes the queries, and the encoder memory supplies the keys and values.",
        "Not correct: the queries come from the decoder, not the encoder. The source needs no causal mask either, because it is fully known before decoding.",
        "Correct: the decoder asks and the encoder memory answers. The whole source is known, so only a padding mask may apply.",
      ],
    },
    {
      q: "In the weight table, the row of {{decoder.0}} is {{f.chatWeights.0}}, {{f.chatWeights.1}} and {{f.chatWeights.2}} over {{source.0}}, {{source.1}} and {{source.2}}. What does that row say?",
      options: [
        "{{chatTop}} reads most from {{decoder.0}}, the target word it is paired with.",
        "{{decoder.0}} takes most of its context from {{chatTop}}, the largest weight.",
        "{{decoder.0}} is translated as {{chatTop}}, because weights are translation probabilities.",
        "{{decoder.0}} copies the value of {{chatTop}} alone, because {{chatTop}} has the largest weight.",
      ],
      answer: 1,
      why: [
        "Not correct: this swaps the roles. The row belongs to the decoder word {{decoder.0}}, so it shows what {{decoder.0}} reads, not what {{chatTop}} reads.",
        "Correct: the row is {{decoder.0}} asking, and its largest weight, {{f.chatTopWeight}}, is on {{chatTop}}. The context blends all the source values, with that word counting most.",
        "Not correct: the weights are shares of attention that add up to {{f.chatSum}}. They are not probabilities that a source word is the translation.",
        "Not correct: the context is a blend, [{{f.chatContext.0}}, {{f.chatContext.1}}], not the value [{{chatTopValue.0}}, {{chatTopValue.1}}] of {{chatTop}} alone. The other words still add their small shares.",
      ],
    },
    {
      q: "The decoder moves on from {{decoder.0}} to its next word, {{decoder.1}}, and reads the same source. Which part of the work can it reuse?",
      options: [
        "The scores, because both queries are compared with the same keys.",
        "The weights, because the softmax step is the same for both queries.",
        "The keys and values, since both queries read the same source.",
        "The context vector, because both queries blend the same values.",
      ],
      answer: 2,
      why: [
        "Not correct: a score is a query dotted with a key, so a new query gives new scores. {{decoder.1}} gets {{dortScores.0}}, {{dortScores.1}} and {{dortScores.2}}, not {{chatScores.0}}, {{chatScores.1}} and {{chatScores.2}}.",
        "Not correct: the weights come from the scores, so they change with the query too: {{f.dortWeights.0}}, {{f.dortWeights.1}} and {{f.dortWeights.2}} for {{decoder.1}}.",
        "Correct: the keys and values come from the encoder output, which is computed once. Only the query changes, so only a new row of weights and a new context are needed.",
        "Not correct: the context is the weights times the values, so new weights give a new context: [{{f.dortContext.0}}, {{f.dortContext.1}}] here.",
      ],
    },
    {
      q: T`A decoder query is [{{input.q.0}}, {{input.q.1}}] over three source keys [{{input.K.0.0}}, {{input.K.0.1}}], [{{input.K.1.0}}, {{input.K.1.1}}] and [{{input.K.2.0}}, {{input.K.2.1}}], with $d_k$ = {{input.dk}}. After scaling and softmax, what weight does the third source key get?`,
      compute: true,
      options: [
        "The weight of the first key instead",
        T`Softmax of the scores divided by $d_k$`,
        T`Softmax of the scores divided by $\sqrt{d_k}$`,
        "Softmax of the raw scores",
      ],
      answer: 2,
      why: [
        "Not correct: this is the first key's weight, {{f.alt.weights.0}}. The question asks for the third key, which has the largest score and so the largest weight.",
        T`Not correct: this divides by $d_k$ = {{input.dk}} instead of $\sqrt{d_k}$ = {{f.alt.sqrtDk}}, which shrinks the gaps too far and flattens the weights to {{f.alt.byDk.2}} for the third key.`,
        T`Correct: dividing by $\sqrt{d_k}$ = {{f.alt.sqrtDk}} gives {{f.alt.scaled.0}}, {{f.alt.scaled.1}} and {{f.alt.scaled.2}}, and softmax of those gives {{f.alt.weights.2}} for the third key.`,
        "Not correct: this skips the scaling, so softmax sees the full gaps and piles too much weight on the third key, {{f.alt.raw.2}}.",
      ],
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
            "1 mark: cross-attention connects two sequences. 1 mark: the queries come from the decoder's states, and the keys and values from the encoder's output (its memory). 1 mark: the decoder uses it to retrieve the source information it needs for each target token.",
        },
        {
          ask: "The target word chat has query Q = [2,0]. The source words The, cat, sleeps have keys [0,1], [2,0], [0.5,0.5] and values [0,1], [2,0], [0,2]; $d_k$ = 2. Compute the scores and the scaled scores.",
          marks: 3,
          answer: "1 mark: dot the query with each key. 1 mark: scores QKᵀ = [0, 4, 1]. 1 mark: scaled by √2: [0, 2.8284, 0.7071].",
          check: {
            label: "Scores, then scaled scores of the word chat (6 numbers)",
            expectedKey: "chatScoresScaled",
            steps: [
              "Dot the query [{{Q.0.0}}, {{Q.0.1}}] with each key: multiply the first entries, multiply the second entries, add.",
              "Divide each score by $\\sqrt{d_k}$ = {{f.sqrtDk}}.",
            ],
          },
        },
        {
          ask: "Compute the attention weights and the context vector.",
          marks: 4,
          answer:
            "2 marks: softmax gives [0.0501, 0.8482, 0.1017]. 1 mark: context = 0.0501·[0,1] + 0.8482·[2,0] + 0.1017·[0,2] = [1.6964, 0.2535]. 1 mark: the largest weight is on cat.",
          check: {
            label: "Attention weights, then the context vector of the word chat (5 numbers)",
            expectedKey: "chatWeightsContext",
            steps: [
              "Take e to each scaled score, then divide each by their sum to get the three weights.",
              "Multiply each source value by its weight and add the three results, one entry at a time.",
            ],
          },
        },
      ],
    },
    {
      prompt: "A second query on the same source. (10 marks)",
      parts: [
        {
          ask: "Using the same keys and values, compute the scores of the query dort, Q = [0,2].",
          marks: 3,
          answer: "1 mark: dot [0,2] with each key. 2 marks: scores = [0·0 + 2·1, 0·2 + 2·0, 0·0.5 + 2·0.5] = [2, 0, 1].",
          check: {
            label: "Scores of the word dort (3 numbers)",
            expectedKey: "dortScores",
            steps: ["Dot the query [{{Q.1.0}}, {{Q.1.1}}] with each key in turn."],
          },
        },
        {
          ask: "Compute the attention weights.",
          marks: 3,
          answer: "1 mark: scaled [1.4142, 0, 0.7071]. 2 marks: softmax [0.5760, 0.1400, 0.2840].",
          check: {
            label: "Attention weights of the word dort (3 numbers)",
            expectedKey: "dortWeights",
            steps: ["Divide each score by $\\sqrt{d_k}$ = {{f.sqrtDk}}, then take softmax."],
          },
        },
        {
          ask: "Compute the context vector and name the source word it draws on most.",
          marks: 4,
          answer: "3 marks: context = 0.5760·[0,1] + 0.1400·[2,0] + 0.2840·[0,2] = [0.2801, 1.1440] (0.2800 with weights rounded first). 1 mark: it draws most on The (weight 0.5760); the weights are hand-chosen for the exercise, not learned.",
          check: { label: "Context vector of the word dort (2 numbers)", expectedKey: "dortContext" },
        },
      ],
    },
    {
      prompt: "Shapes and masks. (10 marks)",
      parts: [
        {
          ask: "The decoder holds 5 tokens and the encoder output 7 tokens, with $d_k$ = 64. Give the shapes of Q, K and the weight table.",
          marks: 4,
          answer: "1 mark each for the shapes of Q (5 by 64) and K (7 by 64). 1 mark: QKᵀ and the weight table A are 5 by 7. 1 mark: 35 weights.",
        },
        {
          ask: "Does the weight table need a causal mask? Does it need any mask?",
          marks: 3,
          answer: "2 marks: no causal mask, because the whole source is available. 1 mark: a padding mask is needed only if the source is padded.",
        },
        {
          ask: "Give one difference between causal self-attention and cross-attention in the decoder.",
          marks: 3,
          answer: "1 mark: causal self-attention takes K and V from the decoder's own previous tokens, with a causal mask. 1 mark: cross-attention takes K and V from the encoder output. 1 mark: it sees all source tokens, with no causal mask.",
        },
      ],
    },
    {
      prompt: "A padded source. (10 marks)",
      parts: [
        {
          ask: "Use the query chat, Q = [2,0], and the same source as above, but now the third source word is padding. Give the attention weights.",
          marks: 4,
          answer: "1 mark: add −infinity to the third scaled score. 1 mark: softmax runs over [{{f.chatScaled.0}}, {{f.chatScaled.1}}] only. 2 marks: weights [{{f.padded.weights.0}}, {{f.padded.weights.1}}, {{f.padded.weights.2}}].",
          check: { label: "Weights over the three source words (3 numbers)", expectedKey: "paddedWeights", steps: ["The padding key gets weight exactly 0; the other two share the whole 1."] },
        },
        {
          ask: "Give the context vector.",
          marks: 4,
          answer: "2 marks: the weights times the values of the first two source words, {{f.padded.weights.0}}·[{{V.0.0}}, {{V.0.1}}] + {{f.padded.weights.1}}·[{{V.1.0}}, {{V.1.1}}]. 2 marks: = [{{f.padded.context.0}}, {{f.padded.context.1}}].",
          check: { label: "Context vector (2 numbers)", expectedKey: "paddedContext" },
        },
        {
          ask: "What would the weight on the padding word have been without the mask?",
          marks: 2,
          answer: "1 mark: the free softmax gives the third word {{f.chatWeights.2}}. 1 mark: so the pad would have leaked into the context.",
        },
      ],
    },
    {
      prompt: "Shapes and cost of cross-attention. (10 marks)",
      parts: [
        {
          ask: "A decoder has {{shape3.nq}} tokens and the encoder output {{shape3.nk}} tokens, with $d_k$ = {{shape3.dk}} and $d_v$ = {{shape3.dv}}. Give the number of rows and columns of the weight table, then of the output.",
          marks: 3,
          answer: "1 mark: rows follow the decoder, columns the source. 1 mark: the weight table is {{shape3.nq}} by {{shape3.nk}}. 1 mark: the output is {{shape3.nq}} by {{shape3.dv}}.",
          check: { label: "Weight table rows and columns, then output rows and columns (4 numbers)", expectedKey: "shapeDims" },
        },
        {
          ask: "Count the multiply-adds of the scores QKᵀ and of the blend A V.",
          marks: 4,
          answer: "2 marks: QKᵀ gives {{shape3.nq}} · {{shape3.nk}} entries, each a dot product of length {{shape3.dk}}, so {{shape3.macScores}}. 2 marks: A V gives {{shape3.nq}} · {{shape3.dv}} entries, each a sum over {{shape3.nk}} terms, so {{shape3.macBlend}}.",
          check: { label: "Multiply-adds of the scores, then of the blend (2 numbers)", expectedKey: "shapeMacs" },
        },
        {
          ask: "How many keys does the decoder's token 2 read in cross-attention, and how many in causal self-attention over the decoder tokens?",
          marks: 3,
          answer: "2 marks: cross-attention lets every decoder token read all {{shape3.nk}} source tokens. 1 mark: causal self-attention lets token 2 read tokens 1 and 2, so {{shape3.causalReads}}.",
          check: { label: "Keys read in cross-attention, then in causal self-attention (2 numbers)", expectedKey: "shapeReads" },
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
        tex: T`\mathrm{softmax}\!\left(\dfrac{\q{Q}_dK_e^{\top}}{\sqrt{d_k}}\right)\v{V}_e,
\q{Q}_d=YW_q,
K_e=H_{\text{enc}}W_k,
\v{V}_e=H_{\text{enc}}W_v`,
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
      // O4: a padded source, and a small shape and cost example.
      padded: { keyNumber: 3 },
      shape3: {
        Q: [[1, 0], [0, 1], [1, 1]],
        K: [[1, 0], [0, 1], [1, 1], [2, 0]],
        V: [[1, 0, 2], [0, 1, 0], [1, 1, 1], [2, 0, 0]],
        tokenIndex: 1,
      },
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
