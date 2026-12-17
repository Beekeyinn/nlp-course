// 4.4.3 Computational advantages of transformers. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-4-3",
  title: "Computational advantages of transformers",
  theory: [
    {
      label: "Short paths",
      points: [
        "In a recurrent network the signal between token 1 and token n crosses n-1 steps.",
        "In self-attention every token reads every other in one layer, so the path length is 1.",
        "Short paths make long-range links easier to learn.",
      ],
      formula: T`\text{maximum path length: recurrent }O(n),\qquad\text{self-attention }O(1)`,
      inWords: "any two tokens are one attention step apart, however far they sit in the sentence.",
      symbols: [
        { sym: "$O(\\cdot)$", means: "big-O: how the cost grows with the quantity inside" },
        { sym: "$n$", means: "number of tokens in the sentence" },
      ],
      pitfalls: [
        {
          lead: "Short paths do not mean perfect memory.",
          text: "A single attention step can reach any token, but attention weights must still be learned and spread thin over long inputs.",
        },
      ],
      figure: "A chain of n tokens with a long highlighted path from first to last; beside it the all-to-all arcs with a single arc between the same two tokens.",
    },
    {
      label: "Parallel in training",
      points: [
        "A recurrent layer needs n sequential operations.",
        "A self-attention layer computes every position in one batch of matrix products, so a GPU keeps busy.",
        "This is why transformers train on far more data in the same time.",
      ],
      formula: T`\text{sequential operations per layer: recurrent }O(n),\qquad\text{self-attention }O(1)`,
      inWords: "attention does all positions at once; recurrence must wait for the previous step.",
      symbols: [
        { sym: "$O(\\cdot)$", means: "big-O: how the cost grows with the quantity inside" },
        { sym: "$n$", means: "number of tokens in the sentence" },
      ],
      figure: "Two timelines: n small blocks in a row for the recurrent layer, one wide block for attention; a clock shows the difference.",
    },
    {
      label: "The cost per layer",
      points: [
        "For length n and width d, the attention operation costs about n²d: one score per pair, each over d numbers.",
        "A recurrent layer costs about nd².",
        "A convolutional layer with kernel k costs about knd².",
      ],
      formula: T`\text{self-attention }O(n^{2}d),\qquad\text{recurrent }O(nd^{2}),\qquad\text{convolutional }O(knd^{2})`,
      inWords: "the attention operation grows with the square of the length; recurrence grows with the square of the width.",
      symbols: [
        { sym: "$O(\\cdot)$", means: "big-O: how the cost grows with the quantity inside" },
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$d$", means: "width of each token vector" },
        { sym: "$k$", means: "width of the convolution window, how many neighbours it reads" },
      ],
      pitfalls: [
        {
          lead: "O(n squared), not O(n).",
          text: "Full self-attention has one score per pair of tokens. Say quadratic in sequence length for time and memory.",
        },
      ],
      figure: "A three-row table: layer type, complexity per layer, sequential operations, maximum path length; the self-attention row highlighted.",
    },
    {
      label: "The cost of a full layer",
      points: [
        "A Transformer layer adds the attention operation to the dense work of the projections and the feed-forward network.",
        "At n = {{nShort}} and d = {{d}} the total is {{c.fullShort}}, and attention is {{pctShort}}% of it.",
        "At n = {{nLong}} the total is {{c.fullLong}}, and attention is {{pctLong}}%.",
      ],
      formula: T`\text{full layer }O(n^{2}d+nd^{2}),\qquad \text{attention share}=\dfrac{n^{2}d}{n^{2}d+nd^{2}}=\dfrac{n}{n+d}`,
      inWords: "the attention operation plus the dense work; attention's share of the layer is n over n plus d, so it dominates once n passes d.",
      symbols: [
        { sym: "$O(\\cdot)$", means: "big-O: how the cost grows with the quantity inside" },
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$d$", means: "width of each token vector" },
        { sym: "$\\text{attention share}$", means: "fraction of the layer's work spent on attention" },
      ],
      figure: "A stacked bar for one layer at n = 100 and at n = 4096: the attention part grows from a sixth to nearly nine tenths.",
    },
    {
      label: "When attention is cheaper",
      points: [
        "n²d is smaller than nd² exactly when n is smaller than d.",
        "For d = 512 and n = 100 the counts are 5,120,000 against 26,214,400, and attention is cheaper.",
        "For n = 4096 they are 8,589,934,592 against 1,073,741,824, and attention costs 8 times more.",
      ],
      pitfalls: [
        {
          lead: "Not always cheaper than recurrence.",
          text: "The attention operation is cheaper than a recurrent step only when n < d. For very long inputs it costs more, which is why efficient attention methods exist.",
        },
      ],
      figure: "Two curves n squared times d and n times d squared against n, crossing at n = d = 512; points marked at n = 100 and n = 4096.",
    },
    {
      label: "Quadratic memory",
      points: [
        "Attention stores a score table of n by n entries for each head.",
        "With n = 4096, 32 heads and 2 bytes per number, one layer needs 1.0 GiB for the tables. Doubling n quadruples it.",
      ],
      formula: T`\text{score memory}=n^{2}\cdot h\cdot b\ \text{bytes}`,
      inWords: "one n by n table per head, b bytes per number.",
      symbols: [
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$h$", means: "number of attention heads" },
        { sym: "$b$", means: "bytes used to store one number" },
        { sym: "$\\text{score memory}$", means: "memory needed to hold all the attention score tables" },
      ],
      figure: "A square of side n that grows when n doubles to four times the area; a small tile sweeping across it for FlashAttention.",
    },
    {
      label: "Cheaper attention: sliding window and sparse",
      points: [
        "Sliding-window attention: each token reads only its w nearest tokens, so the cost is about $nwd$.",
        "Sparse attention adds a few global tokens or fixed strides to the window.",
        "With n = {{winN}} and w = {{winW}} a causal window keeps {{winPairs}} pairs, against {{winCausal}} for full causal attention.",
        "The output changes, because far tokens are no longer read directly.",
      ],
      formula: T`\text{window cost}\approx n\,w\,d\quad\text{instead of}\quad n^{2}d`,
      inWords: "each of the n tokens reads w tokens of width d, instead of all n tokens.",
      symbols: [
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$w$", means: "window size: how many tokens each token may read" },
        { sym: "$d$", means: "width of each token vector" },
        { sym: "$\\text{window cost}$", means: "work done when each token reads only its window" },
        { sym: "$i$", means: "position of the query token, counted from 1" },
      ],
      figure: "An 8 by 8 grid with a band of three cells along the diagonal.",
    },
    {
      label: "Cheaper attention: linear attention",
      points: [
        "Linear attention replaces the softmax by a feature map $\\phi$, so $(\\phi(Q)\\phi(K)^{\\top})V$ can be regrouped as $\\phi(Q)(\\phi(K)^{\\top}V)$.",
        "The $d$ by $d$ summary $\\phi(K)^{\\top}V$ is built once, so the cost is about $nd^{2}$ and no $n$ by $n$ table is stored.",
        "At n = {{nLong}} that is about {{c.recLong}} operations instead of {{c.attnLong}}.",
        "It approximates softmax attention, so the output differs.",
      ],
      figure: "Two bracketings of the same product, one of which never builds an n by n matrix.",
    },
    {
      label: "Smaller key-value cache: multi-query and grouped-query",
      points: [
        "Multi-query attention (MQA): all heads share one set of keys and values.",
        "Grouped-query attention (GQA): the {{memHeads}} heads form g groups, each sharing one set.",
        "The cache holds g sets, not h, so it shrinks by the factor h over g.",
        "For {{memLayers}} layers and n = {{memN}}: {{c.kvMiB.0}} MiB with {{kvGroups.0}} sets, {{c.kvMiB.1}} with {{kvGroups.1}}, {{c.kvMiB.2}} with {{kvGroups.2}}.",
      ],
      formula: T`\text{KV cache}=2\cdot L\cdot n\cdot g\cdot d_k\cdot b\ \text{bytes}`,
      inWords: "keys and values (the 2), for L layers and n tokens, g sets of width $d_k$, b bytes each; g = h is full multi-head attention.",
      symbols: [
        { sym: "$\\text{KV cache}$", means: "memory used to store keys and values of earlier tokens" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$n$", means: "number of tokens stored" },
        { sym: "$g$", means: "number of key-value sets kept per layer" },
        { sym: "$d_k$", means: "width of each key vector" },
        { sym: "$b$", means: "bytes used to store one number" },
      ],
      figure: "Eight query heads reading one shared key-value set, then two groups, then full multi-head.",
    },
    {
      label: "FlashAttention: exact and IO-aware",
      points: [
        "FlashAttention gives the same output as full attention, up to floating-point differences.",
        "It is IO-aware: it splits Q, K and V into tiles that fit in fast on-chip memory and combines the softmax tile by tile.",
        "The n by n table is never written to the slow GPU memory, so memory grows with n, not n², and memory traffic falls.",
      ],
      pitfalls: [
        {
          lead: "FlashAttention is not an approximation.",
          text: "It does not skip any pair, so the arithmetic is still quadratic in n. It saves memory and memory traffic, not operations.",
        },
      ],
      figure: "A square score table cut into tiles, with one tile at a time held in a small fast box.",
    },
    {
      label: "Generation and the KV cache",
      points: [
        "Training is parallel, but generation is still one token at a time.",
        "A KV cache stores the keys and values so each new token costs one new row.",
        "The price is memory: 4096 tokens, 32 layers and $d_{\\mathrm{model}}$ = 4096 hold 2.0 GiB at 2 bytes.",
        "Full multi-head attention is assumed; multi-query and grouped-query attention shrink it.",
      ],
      formula: T`\text{KV cache}=2\cdot L\cdot n\cdot d_{\text{model}}\cdot b\ \text{bytes}`,
      inWords: "keys and values (the 2), for each of L layers and n tokens, $d_{\\text{model}}$ numbers each.",
      symbols: [
        { sym: "$\\text{KV cache}$", means: "memory used to store keys and values of earlier tokens" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$n$", means: "number of tokens stored" },
        { sym: "$d_{\\text{model}}$", means: "width of the token vectors" },
        { sym: "$b$", means: "bytes used to store one number" },
      ],
      pitfalls: [
        {
          lead: "Parallelism applies to training.",
          text: "Generation still runs one token at a time. The KV cache saves recomputation but does not make generation parallel.",
        },
      ],
      figure: "A growing stack of cached key-value rows, one row added per generated token, with a memory meter rising.",
    },
    {
      label: "Remember",
      points: [
        "Attention: O(1) steps and path length, but about $n^2 d$ operations and $n^2$ memory.",
        "Full layer: $n^2 d + nd^2$; attention dominates once n passes d.",
        "Window, sparse and linear attention change the output.",
        "MQA and GQA shrink the KV cache by sharing keys and values.",
        "FlashAttention is exact: tiles in fast memory, no stored n by n table.",
      ],
      figure: "A short checklist.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-4-3.js.
  intuition: {
    text: "Recurrence reads one token after another, so {{nShort}} tokens mean {{nShort}} steps that cannot overlap. Attention scores every pair at once: one step, but {{c.pairsShort}} scores. At width {{d}}, attention does {{c.attnShort}} operations and recurrence {{c.recShort}}. Stretch n to {{nLong}} and attention does {{c.attnLong}}, {{ratioLong}} times more than recurrence's {{c.recLong}}.",
    figure: "Slider for the sequence length n in powers of two, with a number box. Three groups of labelled bars on one log scale with printed numbers: sequential steps (recurrent n, attention 1), pair scores in attention (n squared), and operations per layer (attention n squared times d, recurrent n times d squared). A sentence names which layer costs more and by what factor. Below it: a table of five attention variants (full, sliding window, linear, multi-query or grouped-query, FlashAttention) costed at the same n, and an 8 by 8 grid for a causal window of 3.",
  },
  workItOut: {
    kind: "calc",
    question: T`A layer reads $n$ = {{nShort}} tokens of width $d$ = {{d}}. Count the sequential steps and the operations of self-attention ($n^2 d$) and of recurrence ($nd^2$), and say which is cheaper. Find the attention share of a full layer to four decimals. Repeat the operations at $n$ = {{nLong}} and give the ratio attention : recurrence. Further parts follow.`,
    steps: [
      {
        label: "Pick the sizes",
        calc: `$n$ = {{nShort}} tokens
$d$ = {{d}} numbers per token`,
        why: "n is how many tokens the layer reads and d is how wide each token vector is.",
      },
      {
        label: "Count the steps",
        formula: T`\text{longest path}=n-1\ \text{(recurrent)},\qquad 1\ \text{(attention)}`,
        inWords: "a recurrent signal crosses n minus 1 steps between the first and last token; attention reaches any token in one.",
        calc: `recurrent: {{nShort}} sequential steps, longest path {{pathShort}}
attention: 1 step, longest path 1`,
        why: "Recurrence must finish one token before the next, but attention reads all tokens together.",
      },
      {
        label: "Cost of attention",
        formula: T`n^{2}d`,
        inWords: "one score for each of the n by n pairs, each built from d numbers.",
        calc: `$n^2 d$ = {{nShort}}·{{nShort}}·{{d}} = {{c.attnShort}}`,
        why: "One score for every pair of tokens, each built from d numbers.",
      },
      {
        label: "Cost of recurrence",
        formula: T`nd^{2}`,
        inWords: "n steps, each multiplying a width d vector by a d by d matrix.",
        calc: `$n d^2$ = {{nShort}}·{{d}}·{{d}} = {{c.recShort}}`,
        why: "Each of the n steps multiplies a width d vector by a d by d matrix.",
      },
      {
        label: "Compare at this length",
        formula: T`n^{2}d<nd^{2}\ \text{exactly when}\ n<d`,
        inWords: "attention is cheaper than recurrence exactly when n is below d.",
        calc: `{{c.attnShort}} against {{c.recShort}}
$n$ = {{nShort}} is below $d$ = {{d}}`,
        why: "Attention is cheaper only while n is below d.",
      },
      {
        label: "Stretch the length",
        formula: T`\dfrac{n^{2}d}{nd^{2}}=\dfrac{n}{d}`,
        inWords: "attention over recurrence is n divided by d.",
        calc: `$n$ = {{nLong}}: $n^2 d$ = {{c.attnLong}}, $n d^2$ = {{c.recLong}}
{{nLong}}·{{nLong}}·{{d}} = {{c.attnLong}}, {{nLong}}·{{d}}·{{d}} = {{c.recLong}}
{{c.attnLong}} / {{c.recLong}} = {{ratioLong}}, so attention : recurrence = {{ratioLong}} : 1`,
        why: "Now n is above d, so attention costs more than recurrence.",
      },
      {
        ask: T`Find the memory of the score tables for $n$ = {{memN}} tokens, $h$ = {{memHeads}} heads and $b$ = {{memBytes}} bytes per number.`,
        label: "Memory of the score tables",
        formula: T`n^{2}\cdot h\cdot b\ \text{bytes}`,
        inWords: "one n by n table per head, b bytes per number.",
        calc: `$n$ = {{memN}}, $h$ = {{memHeads}} heads, $b$ = {{memBytes}} bytes per number
$n^2 h b$ = {{memN}}·{{memN}}·{{memHeads}}·{{memBytes}} = {{c.scoreBytesBig}} bytes
{{c.scoreBytesBig}} bytes = {{f.scoreGiBBig}} GiB`,
        why: "One n by n table for each head, b bytes for each number.",
      },
      {
        label: "A full layer: both terms and the attention share",
        formula: T`\text{attention share}=\dfrac{n^{2}d}{n^{2}d+nd^{2}}=\dfrac{n}{n+d}`,
        inWords: "attention's part of the layer total; it passes one half when n passes d.",
        calc: `$n^2 d$ = {{c.attnShort}} and $n d^2$ = {{c.recShort}}
total = {{c.attnShort}} + {{c.recShort}} = {{c.fullShort}}
share = {{c.attnShort}} / {{c.fullShort}} = {{f.shareShort}}, the same as $n/(n+d)$ = {{nShort}} / ({{nShort}} + {{d}})`,
        why: "Attention's share of the layer grows with n and reaches one half when n equals d.",
      },
      {
        ask: T`Count the pairs a causal sliding window reads, for $n$ = {{winN}} tokens and window $w$ = {{winW}}, then compare with the full causal and full grids.`,
        label: "Sliding window: count the pairs",
        formula: T`\sum_{i=1}^{n}\min(i,w)`,
        inWords: "token i reads the smaller of i and w tokens in a causal window; add the rows.",
        calc: `$n$ = {{winN}} tokens, window $w$ = {{winW}}
tokens read per row: {{winRows.0}}, {{winRows.1}}, {{winRows.2}}, {{winRows.3}}, {{winRows.4}}, {{winRows.5}}, {{winRows.6}}, {{winRows.7}}
sum = {{winPairs}}; full causal $n(n+1)/2$ = {{winCausal}}; full $n^2$ = {{winFull}}`,
        why: "The first rows have fewer than w tokens before them, so the window only fills from row w on.",
      },
      {
        ask: T`Find the key-value cache for $L$ = {{memLayers}} layers, $n$ = {{memN}}, $d_k$ = {{kvHeadDim}} and $b$ = {{memBytes}}, with {{kvGroups.0}}, {{kvGroups.1}} and {{kvGroups.2}} key-value sets.`,
        label: "Grouped-query attention: the key-value cache",
        formula: T`\text{KV cache}=2\cdot L\cdot n\cdot g\cdot d_k\cdot b\ \text{bytes}`,
        inWords: "keys and values, for L layers and n tokens, g sets of width d_k, b bytes each.",
        calc: `$2 L n g d_k b$ with $L$ = {{memLayers}}, $n$ = {{memN}}, $d_k$ = {{kvHeadDim}}, $b$ = {{memBytes}}
{{kvGroups.0}} sets: {{c.kvBytes.0}} bytes = {{c.kvMiB.0}} MiB
{{kvGroups.1}} sets: {{c.kvBytes.1}} bytes = {{c.kvMiB.1}} MiB
{{kvGroups.2}} set: {{c.kvBytes.2}} bytes = {{c.kvMiB.2}} MiB`,
        why: "Only the number of key-value sets g changes, so the cache falls in step with g.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "A recurrent layer takes {{nShort}} sequential steps for {{nShort}} tokens and its longest path is {{pathShort}}; attention takes 1 step and its longest path is 1." },
      { caption: "Attention scores every pair: {{nShort}}·{{nShort}}·{{d}} = {{c.attnShort}} operations." },
      { caption: "Recurrence does {{nShort}}·{{d}}·{{d}} = {{c.recShort}} operations, so attention is cheaper here because n is below d." },
      { caption: "At n = {{nLong}} attention needs {{c.attnLong}} operations and recurrence {{c.recLong}}, so attention costs {{ratioLong}} times more." },
      { caption: "With {{memHeads}} heads and {{memBytes}} bytes per number, the score tables for n = {{memN}} hold {{c.scoreBytesBig}} bytes, {{f.scoreGiBBig}} GiB; doubling n gives {{f.scoreGiBBigDoubled}} GiB." },
    ],
  },
  check: [
    {
      q: "For width d = {{d}}, which is cheaper per layer at n = {{nShort}} tokens: self-attention (about $n^2 d$) or recurrence (about $n d^2$)?",
      options: [
        "Recurrence, with {{c.attnShort}} against {{c.recShort}} operations",
        "Self-attention, with {{c.attnShort}} against {{c.recShort}} operations",
        "Neither, because both layers cost about the same at this length",
        "Self-attention, with {{c.recShort}} against {{c.attnShort}} operations",
      ],
      answer: 1,
      why: [
        "Not correct: this gives recurrence the count {{c.attnShort}}, but that is $n^2 d$, the attention cost. Recurrence costs $n d^2$ = {{c.recShort}}.",
        "Correct: $n^2 d$ = {{c.attnShort}} and $n d^2$ = {{c.recShort}}. Attention is cheaper because n is below d. At n = {{nLong}} the order reverses.",
        "Not correct: the counts {{c.attnShort}} and {{c.recShort}} are far apart. Recurrence does {{p.invShort}} times as many operations.",
        "Not correct: the counts are right but in the wrong places. {{c.attnShort}} is the attention cost, so attention is the smaller one.",
      ],
    },
    {
      q: "Why can a transformer layer compute all positions of a sentence together while a recurrent layer cannot?",
      options: [
        "Attention needs fewer operations in total, so it finishes sooner at every length.",
        "Attention writes every output token at once, so generation never waits for a token.",
        "No position waits for another, so one batch of matrix products covers them all.",
        "A recurrent layer has more weights, so each of its steps takes far longer to run.",
      ],
      answer: 2,
      why: [
        "Not correct: attention does not always do less work. At n = {{nLong}} it needs {{c.attnLong}} operations against {{c.recLong}}. Its gain is that the work runs in parallel.",
        "Not correct: generation still produces one token at a time. The parallel gain applies to training, where every position is already known.",
        "Correct: a recurrent layer must finish one step before the next, so {{nShort}} tokens need {{nShort}} sequential steps. Attention reads all positions from the same inputs, so it needs 1 step.",
        "Not correct: the number of weights does not set the order of the work. The wait comes from each step needing the previous hidden state.",
      ],
    },
    {
      q: "A sentence has {{nShort}} tokens. What is the longest path a signal crosses between the first and last token in a recurrent layer and in self-attention?",
      options: [
        "1 step in a recurrent layer, {{pathShort}} steps in self-attention",
        "{{pathShort}} steps in both, since attention also walks along the text",
        "{{nShort}} steps in a recurrent layer, 1 step in self-attention",
        "{{pathShort}} steps in a recurrent layer, 1 step in self-attention",
      ],
      answer: 3,
      why: [
        "Not correct: this swaps the layers. Recurrence passes through every token in between, which is {{pathShort}} steps, while attention links the two tokens directly.",
        "Not correct: attention does not walk along the sentence. Every token reads every other token in the same layer, so its path is 1 step.",
        "Not correct: {{nShort}} counts tokens, but the signal crosses the gaps between them. Between the first and last of {{nShort}} tokens there are {{pathShort}} gaps.",
        "Correct: a recurrent signal crosses {{pathShort}} steps, one for each gap between neighbours. Attention joins the two tokens directly in 1 step, which makes long-range links easier to learn.",
      ],
    },
    {
      q: "Which change leaves the attention output exactly the same as full attention?",
      options: [
        "FlashAttention, which computes the same output in tiles without storing the table.",
        "A sliding window, which keeps the output and reads only the nearest tokens.",
        "Linear attention, which keeps the output and never builds the n by n table.",
        "Grouped-query attention, which keeps the output while heads share keys and values.",
      ],
      answer: 0,
      why: [
        "Correct: FlashAttention only reorders the computation into tiles, so the output is the same up to floating-point differences. It saves memory and memory traffic, not operations.",
        "Not correct: with w = {{winW}} a causal window keeps {{winPairs}} of the {{winCausal}} pairs, so far tokens are not read and the output changes.",
        "Not correct: linear attention swaps the softmax for a feature map. It reaches about $nd^{2}$ operations but only approximates softmax attention.",
        "Not correct: grouped-query attention uses {{kvGroups.1}} key-value sets where full attention has {{kvGroups.0}}. That is a different model, trained to work that way.",
      ],
    },
    {
      q: "A layer reads n = {{input.n}} tokens at width d = {{input.d}}. How many times more operations does self-attention (about $n^2 d$) need than recurrence (about $n d^2$)?",
      compute: true,
      options: [
        "The ratio turned upside down",
        "The ratio of the two counts",
        "The ratio with both sides squared",
        "The ratio of the sequential steps",
      ],
      answer: 1,
      why: [
        "Not correct: this divides recurrence by attention, {{c.altRec}} / {{c.altAttn}} = {{f.alt.inverse}}. The question asks for attention over recurrence.",
        "Correct: $n^2 d$ = {{c.altAttn}} and $n d^2$ = {{c.altRec}}, so the ratio is {{c.altAttn}} / {{c.altRec}} = {{f.alt.ratio}}, which is n over d.",
        "Not correct: this squares the ratio, giving {{f.alt.squared}}. The squares are already counted inside $n^2 d$ and $n d^2$, so the ratio is only n over d.",
        "Not correct: {{alt.steps}} is the ratio of sequential steps, n against 1. That compares order, not the operation counts.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Advantages and limits. (10 marks)",
      parts: [
        {
          ask: "State two computational advantages of self-attention over recurrent layers.",
          marks: 4,
          answer:
            "2 marks: parallelism, since all positions are computed in one batch of matrix products, so there are O(1) sequential operations instead of O(n). 2 marks: short paths, since any two tokens interact in one step, a maximum path length of O(1) instead of O(n), which helps long-range dependencies.",
        },
        {
          ask: "Compute the per-layer cost n²d and nd² for n = 100 and d = 512. Which is smaller?",
          marks: 4,
          answer: "1 mark: n²d = 100 · 100 · 512 = 5,120,000. 1 mark: nd² = 100 · 512 · 512 = 26,214,400. 2 marks: self-attention is smaller, because n < d.",
          check: {
            label: "Per-layer cost: attention first, then recurrence (2 numbers)",
            expectedKey: "costShort",
            steps: ["Attention costs n·n·d = {{nShort}}·{{nShort}}·{{d}}. Recurrence costs n·d·d = {{nShort}}·{{d}}·{{d}}."],
          },
        },
        {
          ask: "Name the main limitation of full self-attention and one way to reduce it.",
          marks: 2,
          answer: "1 mark: time and memory grow with the square of the sequence length, because every pair of tokens has a score. 1 mark: a sliding window, linear attention or FlashAttention reduces the cost or the memory.",
        },
      ],
    },
    {
      prompt: "Memory of the score tables. (10 marks)",
      parts: [
        {
          ask: "A layer has 8 heads and processes n = 1024 tokens, with 2 bytes per number. Compute the memory of the score tables.",
          marks: 4,
          answer: "1 mark: one table per head, n · n · h · b. 2 marks: 1024 · 1024 · 8 · 2 = 16,777,216 bytes. 1 mark: = 16 MiB.",
          check: {
            label: "Memory of the score tables in bytes",
            expectedKey: "scoreBytesSmall",
            steps: ["Multiply the n by n entries of one table by the number of heads and by the bytes per number."],
          },
        },
        {
          ask: "What happens to this memory if n doubles to 2048?",
          marks: 3,
          answer: "1 mark: it grows with n², so doubling n gives 4 times as much. 2 marks: 67,108,864 bytes (64 MiB).",
          check: {
            label: "Memory of the score tables in bytes after n doubles",
            expectedKey: "scoreBytesDoubled",
            steps: ["Doubling n multiplies n² by 4, so the memory is 4 times the first answer."],
          },
        },
        {
          ask: "How does FlashAttention help, and does it change the output?",
          marks: 3,
          answer:
            "1 mark: it computes attention in small tiles held in fast memory. 1 mark: it never stores the full n by n table, which reduces memory and memory traffic. 1 mark: it gives the same result, up to floating-point rounding, and the work is still quadratic.",
        },
      ],
    },
    {
      prompt: "Efficient attention by hand. (10 marks)",
      parts: [
        {
          ask: "A causal sliding window of w = {{winW}} tokens is used on n = {{winN}} tokens. How many query-key pairs does it keep, and how many does full causal attention keep?",
          marks: 3,
          answer: "1 mark: the rows keep {{winRows.0}}, {{winRows.1}}, {{winRows.2}} and then {{winW}} each. 1 mark: the window keeps {{winPairs}} pairs. 1 mark: full causal attention keeps n(n+1)/2 = {{winCausal}}.",
          check: {
            label: "Pairs kept by the window, then by full causal attention (2 numbers)",
            expectedKey: "winKey",
            steps: ["Row i can read min(i, w) tokens, counting itself.", "Full causal attention reads i tokens in row i, so add 1 up to n."],
          },
        },
        {
          ask: "A full layer has n = {{layerN}} and d = {{layerD}}. Compute n²d, nd² and their sum, then the share of the total that is attention.",
          marks: 4,
          answer: "1 mark: n²d = {{c.layerAttn}}. 1 mark: nd² = {{c.layerDense}}. 1 mark: total {{c.layerTotal}}. 1 mark: share n / (n + d) = {{layerN}} / {{layerSum}} = {{layerShare}}.",
          check: {
            label: "n²d, nd², their sum, then the attention share (4 numbers)",
            expectedKey: "layerKey",
            steps: ["Attention costs n·n·d and the dense work costs n·d·d.", "The share is the attention cost divided by the sum, which equals n over n plus d."],
          },
        },
        {
          ask: "A model has {{kvLayers}} layers, n = {{kvN}} tokens, key width {{kvDk}} and {{kvB}} bytes per number. How large is the key-value cache with {{kvG.0}} key-value sets (full multi-head), {{kvG.1}} (GQA) and {{kvG.2}} (MQA)?",
          marks: 3,
          answer: "1 mark: cache = 2 · L · n · g · d_k · b bytes. 1 mark: {{kvG.0}} sets: {{c.kvExBytes.0}} bytes. 1 mark: {{kvG.1}} sets: {{c.kvExBytes.1}} bytes; one set: {{c.kvExBytes.2}} bytes.",
          check: {
            label: "Cache bytes with the three numbers of sets (3 numbers)",
            expectedKey: "kvExBytes",
            steps: ["Multiply 2 by the layers, the tokens, the number of sets, the key width and the bytes.", "Only the number of sets changes between the three answers."],
          },
        },
      ],
    },
  ],
  data: {
    examples: {
      cost: { d: 512, nShort: 100, nLong: 4096 },
      mem: { n: 4096, heads: 32, layers: 32, dModel: 4096, bytes: 2 },
      small: { n: 1024, heads: 8, layers: 6, dModel: 512, bytes: 2 },
      // Efficient attention: a causal window on 8 tokens, the table window of 128, the cache with 32, 8 and 1 key-value sets, a full layer for the exam, and a small model for the exam cache.
      win: { n: 8, w: 3, tableW: 128 },
      gqa: { groups: [32, 8, 1] },
      layerEx: { n: 256, d: 64 },
      kvEx: { layers: 4, n: 1000, headDim: 64, groups: [8, 2, 1], bytes: 2 },
    },
    computed: {
      attnShort: "cost.nShort * cost.nShort * cost.d",
      recShort: "cost.nShort * cost.d * cost.d",
      attnLong: "cost.nLong * cost.nLong * cost.d",
      recLong: "cost.nLong * cost.d * cost.d",
      ratioLong: "cost.nLong * cost.nLong * cost.d / (cost.nLong * cost.d * cost.d)",
      scoreBytesBig: "attentionCost(mem.n, mem).scoreMatrixBytes",
      scoreGiBBig: "attentionCost(mem.n, mem).scoreMatrixBytes / 2 ** 30",
      kvBytesBig: "attentionCost(mem.n, mem).kvCacheBytes",
      kvGiBBig: "attentionCost(mem.n, mem).kvCacheBytes / 2 ** 30",
      scoreBytesSmall: "attentionCost(small.n, small).scoreMatrixBytes",
      scoreMiBSmall: "attentionCost(small.n, small).scoreMatrixBytes / 2 ** 20",
      scoreBytesDoubled: "attentionCost(2 * small.n, small).scoreMatrixBytes",
      scoreMiBDoubled: "attentionCost(2 * small.n, small).scoreMatrixBytes / 2 ** 20",
    },
  },
};
