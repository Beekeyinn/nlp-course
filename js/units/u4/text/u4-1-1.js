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
      symbols: [
        { sym: "$h_t$", means: "hidden state (the running summary) after reading token t" },
        { sym: "$f$", means: "the update function that mixes the new input with the old state" },
        { sym: "$x_t$", means: "input at step t, the t-th token" },
        { sym: "$h_{t-1}$", means: "hidden state from the previous step" },
      ],
      figure: "Chain of boxes I, love, deep, learning with an arrow from each state to the next; a step counter lights one box at a time (1, 2, 3, 4).",
    },
    {
      label: "Training cannot run side by side",
      points: [
        "A GPU is fast when it does many things at once.",
        "A recurrent layer over n tokens needs n steps in a row, whatever the hardware.",
        "A self-attention layer handles all n tokens in one matrix product, so the GPU is used better. The total work still grows with the length.",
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
      symbols: [
        { sym: "$n$", means: "number of tokens, or steps, in the sequence" },
        { sym: "$\\lambda$", means: "factor the signal is multiplied by at each step" },
        { sym: "$k$", means: "number of steps taken so far" },
        { sym: "$s_k$", means: "signal left after k steps, starting from 1" },
        { sym: "$\\approx$", means: "roughly equal to" },
      ],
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
      symbols: [
        { sym: "$O(\\cdot)$", means: "how the cost grows with sequence length, ignoring constants" },
        { sym: "$n$", means: "number of tokens in the sequence" },
        { sym: "$\\to$", means: "changes to" },
      ],
      pitfalls: [
        {
          lead: "Attention does not fix every long-range problem.",
          text: "Paths become short, but full attention costs n squared in time and memory, so very long inputs become expensive. Do not claim it is free.",
        },
      ],
      figure: "The cat is sleepy drawn twice: left as a chain of arrows, right as all-to-all arcs between the four tokens (n = 4 gives 16 pairs).",
    },
    {
      label: "Recurrent and attention side by side",
      points: [
        "Steps that must run one after another: n for a recurrent layer, 1 for self-attention.",
        "Longest path between two tokens: n-1 steps against 1.",
        "Work per layer: about $n\\,d^{2}$ for a recurrent layer and $n^{2}d$ for self-attention, with d the state width.",
        "Self-attention does less work per layer than a recurrent layer when n is below d.",
      ],
      formula: T`\text{recurrent: }O(n\,d^{2}),\qquad \text{self-attention: }O(n^{2}d)`,
      inWords: "a recurrent layer applies a d-by-d matrix at each of n steps; attention scores n-by-n pairs, each over d numbers.",
      symbols: [
        { sym: "$O(\\cdot)$", means: "how the cost grows with the sizes inside, ignoring constants" },
        { sym: "$n$", means: "number of tokens in the sequence" },
        { sym: "$d$", means: "width of each token vector" },
      ],
      pitfalls: [
        {
          tag: "Note",
          lead: "Orders of growth, not exact counts.",
          text: "A real layer also has input projections and a feed-forward part, so use these to compare how the cost grows, not to predict run time.",
        },
      ],
      figure: "Two rows of bars for n = 4, 8, 16: path length (n-1 against 1) and number of scores (n squared).",
    },
    {
      label: "Remember",
      points: [
        "Each recurrent step needs the previous state, so steps run in a row.",
        "A signal crossing n-1 steps is multiplied n-1 times: it fades or blows up.",
        "An LSTM eases fading but stays sequential.",
        "A fixed-size summary loses detail; attention reads every source token.",
        "Self-attention: path length 1, n squared scores.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-1-1.js.
  // Calc strings with inline maths that starts "${{" are plain quotes: a template literal would read "${" as interpolation.
  intuition: {
    text: T`A note is passed along a line of people, {{far}} hand-offs in all. Each hand-off keeps only {{fast}} of the note, so {{f.decayFar}} of it arrives at the end. A recurrent network treats its learning signal the same way, because every step multiplies it by a factor. A factor below 1 makes the signal fade. A factor above 1 makes it blow up: {{grow}} over {{far}} steps gives {{f.growFar}}.`,
    figure: "Slider for the number of steps. Two rows, factor 0.9 and factor 1.1, each with a bar on a log scale that starts at the middle mark (signal 1): the fading row grows leftwards, the growing row rightwards. The remaining signal is printed beside each bar.",
  },
  workItOut: {
    kind: "calc",
    question: T`A signal starts at 1 and every step of a recurrent chain multiplies it by a factor $\lambda$. Take $\lambda$ = {{fast}}, then $\lambda$ = {{grow}}. Find the signal after {{near}} steps and after {{far}} steps for the first factor, and after {{far}} steps for the second. Give four decimals and say which factor fades the signal and which blows it up.`,
    steps: [
      {
        label: "Pick the factor and the length",
        calc: T`$\lambda$ = {{fast}} and $\lambda$ = {{grow}}
the signal starts at 1; the chain is {{near}} steps, then {{far}} steps long`,
        why: "Every step of the chain multiplies the signal by the same factor.",
      },
      {
        label: "Multiply once, then again",
        formula: T`s_k=\lambda\,s_{k-1}`,
        inWords: "each step multiplies the signal by the factor, so the new signal is the old signal times the factor.",
        calc: T`after one step: 1 · {{f.fast}} = {{f.fast}}
after two steps: {{f.fast}} · {{f.fast}} = {{f.decay2}}`,
        why: "Each extra step multiplies by the factor one more time.",
      },
      {
        label: "Jump to the near end",
        formula: T`s_k=\lambda^{k}`,
        inWords: "k steps multiply by the factor k times, which is the factor to the power k.",
        calc: "${{fast}}^{{{near}}}$ = {{f.decayNear}}\nthat is {{fast}} multiplied {{near}} times",
        why: "Repeated multiplication is a power of the factor, so there is no need to multiply step by step.",
      },
      {
        label: "Jump to the far end",
        formula: T`s_k=\lambda^{k}`,
        inWords: "raise each factor to the far chain length. The same rule gives the fading value and the growing one.",
        calc: "${{fast}}^{{{far}}}$ = {{f.decayFar}}\n${{grow}}^{{{far}}}$ = {{f.growFar}}",
        why: "The same power rule works for any chain length and for either factor.",
      },
      {
        label: "Read the result",
        calc: T`$\lambda$ = {{f.fast}} fades: {{f.decayFar}} of the signal is left, so the first token hardly reaches the last one
$\lambda$ = {{f.grow}} blows up: the signal is {{f.growFar}} times its start`,
        why: "A factor below 1 gives a vanishing gradient and a factor above 1 an exploding one.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with a signal of 1 at the first token." },
      { caption: "One step multiplies it by {{fast}}, so {{f.fade.1}} is left." },
      { caption: "A second step gives {{fast}} times {{fast}}, which is {{f.fade.2}}." },
      { caption: "After {{near}} steps the fading signal is {{f.fade.3}}; with {{grow}} it would be {{f.rise.3}}." },
      { caption: "After {{far}} steps only {{f.fade.4}} is left; with {{grow}} it has exploded to {{f.rise.4}}." },
    ],
  },
  check: [
    {
      q: "Why can a recurrent layer not process all the positions of a sentence at the same time?",
      options: [
        "It has too few parameters to handle several positions in parallel.",
        "It relies on softmax, which can only handle a single token at a time.",
        T`Each $h_t$ needs the previous $h_{t-1}$, so each step waits for the one before it.`,
        "It needs the whole sentence to be shorter than the layer's hidden size.",
      ],
      answer: 2,
      why: [
        "Not correct: the number of parameters does not set the order of the steps. The wait comes from each state needing the one before it.",
        "Not correct: softmax works on a whole vector at once, and a recurrent layer does not rely on it to move from step to step.",
        T`Correct: the recurrence $h_t = f(x_t, h_{t-1})$ makes each state depend on the previous one, so the steps form a chain.`,
        "Not correct: the sentence length and the hidden size are unrelated, and neither changes the fact that each step needs the last state.",
      ],
    },
    {
      q: "A gradient is multiplied by {{f.fast}} at each of {{far}} steps along a recurrent chain. About how much of it is left?",
      options: [
        "{{f.fast}}: the factor applied once",
        "{{f.perStep}}: the factor divided by the number of steps",
        "{{f.decayNear}}: the signal after only {{near}} steps",
        "{{f.decayFar}}: the factor multiplied {{far}} times",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.fast}} is the factor applied once. The chain applies it again at every one of the {{far}} steps.",
        "Not correct: {{f.perStep}} comes from dividing the factor by the number of steps. Steps combine by repeated multiplication, not by division.",
        "Not correct: {{f.decayNear}} is what is left after {{near}} steps. The chain is {{far}} steps long, so more of the signal is lost.",
        "Correct: {{f.fast}} multiplied {{far}} times is {{f.decayFar}}, so the signal has almost vanished.",
      ],
    },
    {
      q: "A basic sequence-to-sequence model compresses the whole source sentence into one fixed-length vector. What problem does this cause, and what fixed it?",
      options: [
        "The decoder runs too fast to read the vector at all; masking fixed it.",
        "Long sentences lose detail; attention lets the decoder look back at them.",
        "The encoder cannot be trained properly at all; teacher forcing fixed it.",
        "Words are repeated in the output text; layer normalisation fixed it.",
      ],
      answer: 1,
      why: [
        "Not correct: the vector does not speed the decoder up, and masking hides future tokens; it does not give the decoder more of the source.",
        "Correct: this is the bottleneck problem. Attention lets the decoder read every source token directly instead of one summary.",
        "Not correct: the encoder trains normally. Teacher forcing feeds the true previous word to the decoder and does not widen the summary.",
        "Not correct: the loss is detail, not repeated words, and layer normalisation steadies the numbers inside a layer; it does not restore lost detail.",
      ],
    },
    {
      q: "A sentence has {{tokens}} tokens. How many query-key scores does full self-attention compute in one head?",
      options: [
        "{{pairs4}}: one score for every pair of tokens",
        "{{tokens}}: one score for each token",
        "{{twice}}: one score for each neighbour on either side",
        "{{triangle}}: only the pairs where the key is not after the query",
      ],
      answer: 0,
      why: [
        "Correct: every one of the {{tokens}} tokens is scored against every one of the {{tokens}} tokens, so {{tokens}} times {{tokens}} is {{pairs4}}. That is why the cost grows with n squared.",
        "Not correct: {{tokens}} counts the tokens, but each token is scored against all {{tokens}} tokens, not against one.",
        "Not correct: {{twice}} would link each token to two neighbours only. Full self-attention has no neighbour limit.",
        "Not correct: {{triangle}} counts only the lower triangle. Full self-attention scores every pair; only a mask removes some.",
      ],
    },
    {
      q: T`A chain multiplies the signal by {{input.factor}} at every step. The signal starts at 1. How much is left after {{input.steps}} steps?`,
      compute: true,
      options: [
        "The factor multiplied one time too many",
        "The factor multiplied once for each step",
        "The factor multiplied one time too few",
        "The factor multiplied only once",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.over}} is {{input.factor}} multiplied {{alt.plus}} times, one more than the {{input.steps}} steps asked.",
        "Correct: {{input.steps}} steps mean {{input.steps}} multiplications, and {{input.factor}} multiplied {{input.steps}} times is {{f.alt.right}}.",
        "Not correct: {{f.alt.under}} is {{input.factor}} multiplied {{alt.minus}} times, one fewer than the {{input.steps}} steps asked.",
        "Not correct: {{f.alt.once}} multiplies the signal only once, but every step multiplies it again.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Limits of recurrent networks. (10 marks)",
      parts: [
        {
          ask: "Give two limits of recurrent networks and say how self-attention answers each.",
          marks: 4,
          answer:
            "1 mark: step t needs the state of step t-1, so the n steps cannot run side by side. 1 mark: self-attention handles all n positions in one matrix product, so training uses a GPU better. 1 mark: a signal from token 1 to token n crosses n-1 steps and is multiplied at each, so it vanishes or explodes. 1 mark: self-attention links any two tokens directly, a path of length 1.",
        },
        {
          ask: "A gradient is multiplied by {{exam.factor}} at every step of a recurrent chain. How much of it is left after {{exam.near}} steps and after {{exam.far}} steps?",
          marks: 3,
          answer:
            "1 mark: after k steps the signal is the factor to the power k. 1 mark: after {{exam.near}} steps it is {{f.exam.left.0}}. 1 mark: after {{exam.far}} steps it is {{f.exam.left.1}}, so almost nothing reaches the first token.",
          check: {
            label: "Signal left after the two chain lengths (2 numbers)",
            expectedKey: "examDecay",
            steps: ["Multiply the factor by itself once for each step: the factor to the power of the number of steps."],
          },
        },
        {
          ask: "A sentence has {{exam.n}} tokens. How many query-key scores does full self-attention compute, and what is the longest path between two tokens in a recurrent network and in self-attention?",
          marks: 3,
          answer:
            "1 mark: every token is scored against every token, so n times n = {{exam.pairs}} scores. 1 mark: a recurrent network needs up to n-1 = {{exam.rnnPath}} steps. 1 mark: self-attention links any two tokens directly, a path of length {{exam.attnPath}}.",
          check: {
            label: "Scores, recurrent path, attention path (3 numbers)",
            expectedKey: "examPaths",
            steps: ["Scores: tokens times tokens. Recurrent path: tokens minus one. Attention path: one step."],
          },
        },
      ],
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
