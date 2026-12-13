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
      figure: "Two timelines: n small blocks in a row for the recurrent layer, one wide block for attention; a clock shows the difference.",
    },
    {
      label: "The cost per layer",
      points: [
        "For length n and width d, self-attention costs about n²d: one score per pair, each over d numbers.",
        "A recurrent layer costs about nd².",
        "A convolutional layer with kernel k costs about knd².",
      ],
      formula: T`\text{self-attention }O(n^{2}d),\qquad\text{recurrent }O(nd^{2}),\qquad\text{convolutional }O(knd^{2})`,
      inWords: "attention grows with the square of the length; recurrence grows with the square of the width.",
      pitfalls: [
        {
          lead: "O(n squared), not O(n).",
          text: "Full self-attention has one score per pair of tokens. Say quadratic in sequence length for time and memory.",
        },
      ],
      figure: "A three-row table: layer type, complexity per layer, sequential operations, maximum path length; the self-attention row highlighted.",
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
          text: "Attention is cheaper per layer only when n < d. For very long inputs it costs more, which is why efficient attention methods exist.",
        },
      ],
      figure: "Two curves n squared times d and n times d squared against n, crossing at n = d = 512; points marked at n = 100 and n = 4096.",
    },
    {
      label: "Quadratic memory",
      points: [
        "Attention stores a score table of n by n entries for each head.",
        "With n = 4096, 32 heads and 2 bytes per number, one layer needs 1.0 GiB for the tables. Doubling n quadruples it.",
        "FlashAttention computes the same result in tiles and never stores the full table.",
      ],
      formula: T`\text{score memory}=n^{2}\cdot h\cdot b\ \text{bytes}`,
      inWords: "one n by n table per head, b bytes per number.",
      figure: "A square of side n that grows when n doubles to four times the area; a small tile sweeping across it for FlashAttention.",
    },
    {
      label: "Generation and the KV cache",
      points: [
        "Training is parallel, but generation is still one token at a time.",
        "A KV cache stores the keys and values so each new token costs one new row.",
        "The price is memory: for 4096 tokens, 32 layers and $d_{\\mathrm{model}}$ = 4096 the cache holds 2.0 GiB at 2 bytes per number.",
      ],
      formula: T`\text{KV cache}=2\cdot L\cdot n\cdot d_{\text{model}}\cdot b\ \text{bytes}`,
      inWords: "keys and values (the 2), for each of L layers and n tokens, $d_{\\text{model}}$ numbers each.",
      pitfalls: [
        {
          lead: "Parallelism applies to training.",
          text: "Generation still runs one token at a time. The KV cache saves recomputation but does not make generation parallel.",
        },
      ],
      figure: "A growing stack of cached key-value rows, one row added per generated token, with a memory meter rising.",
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
            "Parallelism: all positions are computed in one batch of matrix products, so there are O(1) sequential operations instead of O(n). Short paths: any two tokens interact in one step, a maximum path length of O(1) instead of O(n), which helps long-range dependencies.",
        },
        {
          ask: "Compute the per-layer cost n²d and nd² for n = 100 and d = 512. Which is smaller?",
          marks: 4,
          answer: "n²d = 100 · 100 · 512 = 5,120,000. nd² = 100 · 512 · 512 = 26,214,400. Self-attention is smaller, because n < d.",
        },
        {
          ask: "Name the main limitation of full self-attention.",
          marks: 2,
          answer: "Time and memory grow with the square of the sequence length, because every pair of tokens has a score.",
        },
      ],
    },
    {
      prompt: "Memory of the score tables. (10 marks)",
      parts: [
        {
          ask: "A layer has 8 heads and processes n = 1024 tokens, with 2 bytes per number. Compute the memory of the score tables.",
          marks: 4,
          answer: "1024 · 1024 · 8 · 2 = 16,777,216 bytes = 16 MiB.",
        },
        {
          ask: "What happens to this memory if n doubles to 2048?",
          marks: 3,
          answer: "It becomes 4 times larger: 67,108,864 bytes (64 MiB), because it grows with n².",
        },
        {
          ask: "How does FlashAttention help, and does it change the output?",
          marks: 3,
          answer: "It computes attention in small tiles in fast memory and never stores the full n by n table, reducing memory and memory traffic. The output is identical.",
        },
      ],
    },
  ],
  data: {
    examples: {
      cost: { d: 512, nShort: 100, nLong: 4096 },
      mem: { n: 4096, heads: 32, layers: 32, dModel: 4096, bytes: 2 },
      small: { n: 1024, heads: 8, layers: 6, dModel: 512, bytes: 2 },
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
