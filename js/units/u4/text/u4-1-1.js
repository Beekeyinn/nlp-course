// 4.1.1 Limits of recurrent architectures. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-1-1",
  title: "Limits of recurrent architectures",
  theory: [
    {
      label: "A chain of states",
      points: [
        "A recurrent network reads one token at a time.",
        "The state at step t is built from the token and the previous state.",
        "So step t cannot start until step t-1 has finished.",
      ],
      formula: T`h_t=f(x_t,\;h_{t-1})`,
      inWords: "every state needs the one before it, so the steps form a line, not a grid that runs side by side.",
      figure: "Chain of boxes I, love, deep, learning with an arrow from each state to the next; a step counter lights one box at a time (1, 2, 3, 4).",
    },
    {
      label: "Training cannot run side by side",
      points: [
        "A GPU is fast when it does many things at once.",
        "A recurrent layer over n tokens needs n steps in a row, whatever the hardware.",
        "A self-attention layer handles all n tokens in one matrix product, so long texts train much faster.",
      ],
      pitfalls: [
        {
          lead: "Parallel does not mean the whole answer at once.",
          text: "Attention parallelises the positions within a layer while training with the target text known (teacher forcing). Generating text still produces one token at a time.",
        },
      ],
      figure: "Two timelines: the recurrent one is n short blocks in a row; the attention one is a single wide block of the same total width stacked in parallel.",
    },
    {
      label: "Long paths lose the signal",
      points: [
        "For token 1 to reach token n, information crosses n-1 transitions, and the gradient crosses them backwards.",
        "A factor of 0.9 per step leaves 0.3487 after 10 steps and 0.0052 after 50.",
        "A factor of 1.1 grows to 117.3909 after 50 steps.",
      ],
      formula: T`\text{signal after }n-1\text{ steps}\;\approx\;\lambda^{\,n-1}`,
      inWords: "a factor below 1 at every step shrinks the signal exponentially with distance (vanishing gradient); above 1 it blows up (exploding gradient).",
      figure: "Bar chart of lambda to the power k for k = 1..50 with lambda 0.9 (falling curve) and 1.1 (rising curve); the values at k = 10 and 50 labelled.",
    },
    {
      label: "LSTM helps but stays sequential",
      points: [
        "LSTM gates let information and gradient pass with less loss, so an LSTM remembers longer than a plain RNN.",
        "The state is still computed one step at a time, so training stays sequential.",
        "Very long ranges remain hard.",
      ],
      pitfalls: [
        {
          lead: "An LSTM does not remove the chain.",
          text: "Gates ease the vanishing gradient, but the state still depends on the previous state. Say sequential dependence remains, not that the problem is solved.",
        },
      ],
      figure: "LSTM chain with its gates faded, and the unavoidable arrow from each cell to the next drawn heavy.",
    },
    {
      label: "One fixed-size summary",
      points: [
        "In a basic sequence-to-sequence model the encoder squeezes the whole source into one fixed-length vector for the decoder.",
        "A long sentence loses detail in that vector.",
        "This bottleneck problem led to the attention mechanism.",
      ],
      pitfalls: [
        {
          lead: "Two bottlenecks, not one.",
          text: "The sequential chain slows training. The fixed-size summary loses information in a sequence-to-sequence model. Name the one the question asks about.",
        },
      ],
      figure: "Source tokens funnel into a single small box, which then fans out to the decoder; detail drops away at the funnel neck.",
    },
    {
      label: "Attention gives direct paths",
      points: [
        "In self-attention every token is compared with every other token inside one layer.",
        "The path between any two tokens has length 1 instead of up to n-1.",
        "All comparisons are one matrix product; the price is n squared scores.",
      ],
      formula: T`\text{path length: }O(n)\;\to\;O(1),\qquad \text{scores per layer: }n^{2}`,
      inWords: "any token can read any other token directly, at the cost of a table with one score for every pair.",
      pitfalls: [
        {
          lead: "Attention does not fix every long-range problem.",
          text: "Paths become short, but full attention costs n squared in time and memory, so very long inputs become expensive. Do not claim it is free.",
        },
      ],
      figure: "The cat is sleepy drawn twice: left as a chain of arrows, right as all-to-all arcs between the four tokens (n = 4 gives 16 pairs).",
    },
  ],
  data: {
    examples: {
      decay: { fast: 0.9, grow: 1.1, near: 10, far: 50 },
    },
    computed: {
      decayNear: "decay.fast ** decay.near",
      decayFar: "decay.fast ** decay.far",
      growFar: "decay.grow ** decay.far",
      pairs4: "4 * 4",
    },
  },
};
