// 3.2.1 Recurrent neural networks. Step = scalar RNN over three inputs (three small inputs). Exam = memory fade and parameter count.
const T = String.raw;

export const subject = {
  id: "u3-2-1",
  title: "Recurrent neural networks",
  theory: [
    {
      label: "Memory by looping",
      points: [
        "A feedforward network treats each input independently.",
        "In The animal that I saw yesterday was very hungry, the word hungry depends on animal many words earlier.",
        "An RNN adds a loop so information persists across time steps and the network can use context.",
      ],
      figure: "A feedforward box forgets each word; an RNN box has a loop arrow, and a coloured thread from animal travels forward to hungry.",
    },
    {
      label: "The recurrence",
      points: [
        "At each step the RNN mixes the previous hidden state, its memory, with the current input.",
        "It squashes the sum with tanh to between −1 and 1.",
        "The hidden state starts at h₀ = 0.",
        "An output layer can read $h_t$ at any step.",
      ],
      formula: T`z_t=W_{hh}\,\hid{h_{t-1}}+W_{xh}\,x_t+b
\hid{h_t}=\tanh\!\left(z_t\right),\qquad y_t=\mathrm{softmax}(W_y\,\hid{h_t}+c)`,
      inWords: "the new memory is the old memory times one matrix, plus the new input times another, plus a bias, squashed by tanh.",
      symbols: [
        { sym: "$h_t$", means: "hidden state (the memory) at step t" },
        { sym: "${\\tanh}$", means: "squeezes a number to between −1 and 1" },
        { sym: "$W_{hh}$", means: "recurrent weights, from the old hidden state to the new one" },
        { sym: "$h_{t-1}$", means: "hidden state from the previous step" },
        { sym: "$W_{xh}$", means: "input weights, from the input to the hidden state" },
        { sym: "$x_t$", means: "input at step t" },
        { sym: "$b$", means: "hidden bias vector" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$y_t$", means: "output probabilities at step t" },
        { sym: "${\\mathrm{softmax}}$", means: "turns scores into probabilities that add up to 1" },
        { sym: "$W_y$", means: "output weights, from the hidden state to the scores" },
        { sym: "$c$", means: "output bias vector" },
        { sym: "$z_t$", means: "sum inside the tanh at step t, before the squashing" },
        { sym: "$w_{hh}, w_{xh}$", means: "the same two weights when the state and the input are single numbers" },
      ],
      figure: "One cell: xₜ and hₜ₋₁ enter, two weight boxes add together with the bias, a tanh box squashes, hₜ leaves to the right and loops back as hₜ₋₁.",
      pitfalls: [
        {
          lead: "Start from h₀ = 0.",
          text: "Unless the question gives an initial state, the first step uses h₀ = 0, so the $W_{hh}$ term vanishes at t = 1 and h₁ = tanh($w_{xh}$ x₁ + b).",
        },
        {
          lead: "Tanh keeps h between −1 and 1.",
          text: "The hidden state cannot reach 1.3. A result outside that range is an arithmetic slip. The sigmoid, which gives 0 to 1, belongs to gates, not to the plain RNN update.",
        },
      ],
    },
    {
      label: "Unrolling",
      points: [
        "Unrolled, an RNN is one copy of the same cell per time step, each passing a message to the next.",
        "h₁ = f(x₁, h₀), h₂ = f(x₂, h₁), and so on.",
        "The folded loop and the unrolled chain are the same network drawn two ways.",
      ],
      figure: "The loop picture unfolds like an accordion into a chain of identical boxes A, A, A with x₁, x₂, x₃ below and h₁, h₂, h₃ above.",
    },
    {
      label: "Why share weights",
      points: [
        "$W_{hh}$, $W_{xh}$ and b are identical in every copy.",
        "Separate weights per step would need many more parameters, so sharing is efficient.",
        "It helps generalisation, since a pattern is recognised wherever it occurs.",
        "It lets the same network read a sequence of any length.",
      ],
      figure: "Every copy in the unrolled chain carries the same coloured weight tags; changing one weight tag recolours all copies together.",
      pitfalls: [
        {
          lead: "The same weights at every step.",
          text: "There is one $W_{hh}$, one $W_{xh}$ and one b for the whole sequence. Unrolling draws copies, not new parameters, so the count is 4,800 for 3 words or 300 words.",
        },
      ],
    },
    {
      label: "Three steps by hand",
      points: [
        "Take $w_{hh}$ = 0.5, $w_{xh}$ = 1, b = 0, h₀ = 0 and inputs 1, 0.5, −1.",
        "h₁ = tanh(1) = 0.7616.",
        "h₂ = tanh(0.5×0.7616 + 0.5) = 0.7068.",
        "h₃ = tanh(0.5×0.7068 − 1) = −0.5694.",
      ],
      figure: "Three copies of the cell filled in with their numbers; h₁ flows into the next copy as the old memory and each pre-activation (1, 0.8808, −0.6466) is shown before its tanh.",
    },
    {
      label: "Hidden size and parameters",
      points: [
        "Hidden size is the number of values in $h_t$.",
        "For input size 10 and hidden size 64 the recurrence has 64×64 + 64×10 + 64 = 4,800 numbers.",
        "PyTorch nn.RNN keeps two bias vectors and reports 4,864.",
        "The count does not depend on sequence length.",
      ],
      formula: T`\#\text{params}=n_h^{2}+n_h n_x+n_h`,
      inWords: "one nₕ by nₕ recurrent matrix, one nₕ by nₓ input matrix and one bias per hidden unit.",
      symbols: [
        { sym: "${\\#\\text{params}}$", means: "total number of learnable numbers" },
        { sym: "$n_h^{2}$", means: "size of the recurrent matrix, hidden by hidden" },
        { sym: "$n_h n_x$", means: "size of the input matrix, hidden by input" },
        { sym: "$n_h$", means: "number of hidden units, also the bias count" },
        { sym: "$n_x$", means: "size of each input vector" },
      ],
      figure: "Three blocks sized to scale, 64 by 64, 64 by 10 and a 64-long strip, with their counts 4096, 640 and 64 adding up to 4,800.",
    },
    {
      label: "Input and output shapes",
      points: [
        "RNN tasks come in shapes: one-to-one, one-to-many, many-to-one (sentiment) and many-to-many.",
        "Many-to-many is either synced (a tag per word) or has different lengths (translation).",
        "No length is fixed in advance because the recurrent cell is applied as many times as needed.",
      ],
      figure: "Five mini chains: single dot to single dot, one input fanning to many outputs, many inputs to one output, synced rows and offset rows.",
    },
    {
      label: "Strengths and limits",
      points: [
        "RNNs capture temporal dependencies, read variable-length input and suit language modelling, translation and speech.",
        "Their limits are vanishing and exploding gradients.",
        "Training is slow because steps cannot run in parallel.",
        "Effective memory is short, with a bias toward recent inputs.",
      ],
      figure: "A bar of strengths in green on the left, a bar of limits in red on the right; the vanishing-gradient item is highlighted as the next page.",
      pitfalls: [
        {
          lead: "Hidden state is a vector, not a store.",
          text: "$h_t$ holds a compressed summary, not a copy of every earlier word. Older inputs fade, which is exactly the limit the next pages address.",
        },
      ],
    },
    {
      label: "Remember",
      points: [
        "Update: hₜ = tanh($w_{hh}$ hₜ₋₁ + $w_{xh}$ xₜ + b), starting from h₀ = 0.",
        "Unrolling draws copies of one cell; the weights are shared.",
        "Parameters: nₕ² + nₕnₓ + nₕ, whatever the sequence length.",
        "Tanh keeps every state between −1 and 1.",
        "Limits: fading memory, vanishing gradients, steps that cannot run in parallel.",
      ],
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-2-1.js.
  // Calc strings with inline maths that starts "${{" would be read as interpolation in a template literal: none here.
  intuition: {
    text: T`Read a sentence word by word and keep one running note. At every word you mix the old note with the new word, then squash the mix between -1 and 1. The input {{xs.0}} gives the note {{f.h.0}}. The input {{xs.1}} gives {{f.h.1}}, because the old note still counts. The input {{xs.2}} gives {{f.h.2}}. The same two weights, {{whh}} for the old note and {{wxh}} for the word, are used at every step.`,
    figure: "Three sliders for the inputs x1, x2, x3 and one for the recurrent weight w_hh, each with a number box. Below, three step cards in a row: input, old memory, the sum before tanh and the new memory with a bar from -1 to 1. A line under the cards shows what h3 would be if x1 were 0, so the memory of the first input is visible.",
  },
  workItOut: {
    kind: "calc",
    question: T`A scalar RNN has $w_{hh}$ = {{whh}}, $w_{xh}$ = {{wxh}} and $b$ = {{b}}. It starts at $h_0$ = {{h0}} and reads the inputs {{xs.0}}, {{xs.1}} and {{xs.2}}. Compute $h_1$, $h_2$ and $h_3$ to four decimals, and carry each four-decimal state into the next step. Trap: every step uses the previous state, not the previous input.`,
    steps: [
      {
        label: "Pick the weights and the inputs",
        calc: T`$w_{hh}$ = {{whh}}, $w_{xh}$ = {{wxh}}, b = {{b}}
start with $h_0$ = {{h0}}
inputs: {{xs.0}}, {{xs.1}}, {{xs.2}}`,
        why: "The same three numbers are used at every step; only the input and the old memory change.",
      },
      {
        label: "Token 1: the first input",
        formula: T`z_t=w_{hh}\,h_{t-1}+w_{xh}\,x_t+b,\qquad h_t=\tanh(z_t)`,
        inWords: "weigh the old memory and the input, add the bias, then apply tanh. At step 1 the old memory is the start value.",
        calc: T`$z_1$ = {{whh}}·{{h0}} + {{wxh}}·{{xs.0}} + {{b}} = {{f.a.0}}
$h_1$ = tanh({{f.a.0}}) = {{f.h.0}}`,
        why: "The memory starts at zero, so the first state comes from the input alone.",
      },
      {
        label: "Token 2: the old memory joins in",
        formula: T`z_t=w_{hh}\,h_{t-1}+w_{xh}\,x_t+b,\qquad h_t=\tanh(z_t)`,
        inWords: "the same rule again, with the state just computed as the old memory.",
        calc: T`$z_2$ = {{whh}}·{{f.h.0}} + {{wxh}}·{{xs.1}} + {{b}} = {{f.a.1}}
$h_2$ = tanh({{f.a.1}}) = {{f.h.1}}`,
        why: "The previous state is multiplied by the recurrent weight and added to the new input.",
      },
      {
        label: "Token 3: a negative input",
        formula: T`z_t=w_{hh}\,h_{t-1}+w_{xh}\,x_t+b,\qquad h_t=\tanh(z_t)`,
        inWords: "the same rule once more; the input is negative, so its term pulls the sum down.",
        calc: T`$z_3$ = {{whh}}·{{f.h.1}} + {{wxh}}·({{xs.2}}) + {{b}} = {{f.a.2}}
$h_3$ = tanh({{f.a.2}}) = {{f.h.2}}`,
        why: "The negative input pulls the sum below zero, so the memory changes sign.",
      },
      {
        label: "Count what the layer learns",
        ask: T`A recurrent layer has hidden size {{nh}} and input size {{nx}}, with one bias vector. How many numbers does it learn?`,
        formula: T`\#\text{params}=n_h^{2}+n_h n_x+n_h`,
        inWords: "the recurrent matrix is hidden by hidden, the input matrix is hidden by input, and there is one bias per hidden unit.",
        calc: T`$n_h^2$ = {{nh}}·{{nh}} = {{c.paramsWhh}}
$n_h n_x$ = {{nh}}·{{nx}} = {{c.paramsWxh}}
bias = {{c.paramsBias}}, total = {{c.paramsOne}}`,
        why: "Three steps or three hundred, a layer with hidden size {{nh}} and input size {{nx}} learns this many numbers.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "One cell reads an input and its own old memory. The loop carries the new memory back in as the old memory of the next step." },
      { caption: "Draw one copy of the cell for each input, {{xs.0}}, {{xs.1}} and {{xs.2}}. The copies share the same weights, and the loop becomes an arrow from each copy to the next." },
      { caption: "Step 1 reads the input {{xs.0}} with the empty memory {{h0}}. The sum is {{f.a.0}}, and tanh squashes it to the new memory {{f.h.0}}, which is also the output of the step." },
      { caption: "Step 2 receives {{f.h.0}} from step 1 and reads {{xs.1}}: {{whh}} times {{f.h.0}} plus {{wxh}} times {{xs.1}} plus {{b}} is {{f.a.1}}, and tanh gives {{f.h.1}}." },
      { caption: "Step 3 receives {{f.h.1}} and reads {{xs.2}}: the sum is {{f.a.2}} and tanh gives {{f.h.2}}. Each step used the output of the one before." },
    ],
  },
  check: [
    {
      q: "Why does an RNN use the same weights at every time step?",
      options: [
        "So the network can ignore the order of the words in a sentence.",
        "So the hidden state never changes from one step to the next.",
        "So the model stays small and spots a pattern wherever it occurs.",
        "Because backpropagation cannot handle different weights at each step.",
      ],
      answer: 2,
      why: [
        "Not correct: order still matters, because the hidden state changes with each word and carries what came before. Sharing weights does not remove the order.",
        "Not correct: the hidden state changes at every step because each new input enters the mix. Only the weights stay fixed.",
        "Correct: one set of weights means fewer numbers to learn, the same pattern is recognised at any position, and a sequence of any length can be read.",
        "Not correct: backpropagation can handle separate weights at each step. They would only add many more numbers to learn and invite overfitting.",
      ],
    },
    {
      q: "A recurrent layer has input size {{small.nx}} and hidden size {{small.nh}}, with one bias vector. How many numbers does it learn?",
      options: [
        "{{small.weightsOnly}}: the two weight matrices and no bias",
        "{{small.params}}: the two weight matrices and one bias vector",
        "{{small.torch}}: the two weight matrices and two bias vectors",
        "{{small.recurrent}}: the recurrent weight matrix on its own",
      ],
      answer: 1,
      why: [
        "Not correct: {{small.weightsOnly}} counts only the two weight matrices, {{small.nh}}×{{small.nh}} + {{small.nh}}×{{small.nx}}. The bias vector adds {{small.nh}} more.",
        "Correct: {{small.nh}}×{{small.nh}} = {{small.recurrent}} recurrent weights, {{small.nh}}×{{small.nx}} = {{small.inputWeights}} input weights and {{small.nh}} biases give {{small.params}}. The sequence length never changes this.",
        "Not correct: {{small.torch}} counts a second bias vector, as PyTorch nn.RNN does. This question allows one bias vector.",
        "Not correct: {{small.recurrent}} is the recurrent matrix alone. The input matrix and the bias add more.",
      ],
    },
    {
      q: T`A scalar RNN has $w_{hh}$ = {{memory.whh}}, $w_{xh}$ = {{memory.wxh}} and b = {{memory.b}}. After step 1 the state is {{f.memH.0}} and the next input is {{memory.xs.1}}. What is the state after step 2?`,
      options: [
        "{{f.memSigmoid}}: the sigmoid of the old state, not tanh",
        "{{f.memNoTanh}}: with no input, nothing changes at all",
        "{{f.zeroState}}: the input is zero, so no memory is left",
        "{{f.memH.1}}: the tanh of the old state, input or not",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.memSigmoid}} is the sigmoid of the old state. A plain RNN squashes with tanh; the sigmoid belongs to gates.",
        "Not correct: {{f.memNoTanh}} is the sum before tanh. The state is the tanh of that sum, so it shrinks to {{f.memH.1}}.",
        "Not correct: a zero input removes only the input term. The old state still passes through the recurrent weight.",
        "Correct: the memory term still feeds in when the input is zero, so the state is the tanh of {{f.memNoTanh}}, which is {{f.memH.1}}.",
      ],
    },
    {
      q: "Which of these values can never be an entry of the hidden state of a plain tanh RNN?",
      options: ["{{f.impossible}}", "{{f.h.2}}", "{{f.h.1}}", "{{f.h0}}"],
      answer: 0,
      why: [
        "Correct: tanh keeps every entry strictly between -1 and 1, so {{f.impossible}} signals an arithmetic slip.",
        "Not correct: {{f.h.2}} is the third state of the worked run. A negative value is allowed.",
        "Not correct: {{f.h.1}} lies between -1 and 1, so tanh can produce it; it is the second state of the worked run.",
        "Not correct: zero is the usual starting state and lies inside the range.",
      ],
    },
    {
      q: T`A scalar RNN has $w_{hh}$ = {{input.whh}}, $w_{xh}$ = {{input.wxh}} and b = {{input.b}}. The old memory is {{input.hPrev}} and the new input is {{input.x}}. What is the new memory after one step?`,
      compute: true,
      options: [
        "The tanh with the bias left out",
        "The sigmoid in place of tanh",
        "The tanh of the full sum",
        "The sum with no tanh",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.noBias}} leaves the bias {{input.b}} out of the sum. The bias is part of the mix before tanh.",
        "Not correct: {{f.alt.sigmoid}} squashes with the sigmoid. A plain RNN squashes with tanh.",
        "Correct: the sum is {{input.whh}}·{{input.hPrev}} + {{input.wxh}}·{{input.x}} + {{input.b}} = {{f.alt.a}}, and its tanh is {{f.alt.right}}.",
        "Not correct: {{f.alt.noTanh}} is the sum before tanh. The step is not finished until the sum is squashed.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain why the same weights are used at every time step of an RNN. A scalar RNN has hₜ = tanh(wₕₕ hₜ₋₁ + wₓₕ xₜ + b) with wₕₕ = 1, wₓₕ = 1, b = 0 and h₀ = 0. Compute h₁, h₂ and h₃ for the inputs x = 1, 0, 0. (10 marks)",
      parts: [
        {
          ask: "Why are the same weights used at every time step?",
          marks: 3,
          answer:
            "1 mark: the RNN is one cell applied again and again. 1 mark: sharing the weights keeps the model small and less prone to overfitting, and a pattern is recognised wherever it occurs. 1 mark: it lets the network read a sequence of any length without adding parameters.",
        },
        {
          ask: "Compute h₁.",
          marks: 2,
          answer: "1 mark: h₁ = tanh(1×0 + 1×1 + 0) = tanh(1). 1 mark: h₁ = 0.7616.",
          check: { label: "First hidden state h1 (1 number)", expectedKey: "h1", steps: ["h₁ = tanh(wₕₕ h₀ + wₓₕ x₁ + b), where h₀ is the starting state."] },
        },
        {
          ask: "Compute h₂ and h₃.",
          marks: 4,
          answer:
            "1 mark: h₂ = tanh(1×0.7616 + 1×0 + 0) = tanh(0.7616). 1 mark: h₂ = 0.6420. 1 mark: h₃ = tanh(1×0.6420 + 0 + 0) = tanh(0.6420). 1 mark: h₃ = 0.5663.",
          check: {
            label: "Second and third hidden states (2 numbers)",
            expectedKey: "h2h3",
            steps: ["h₂ = tanh(wₕₕ h₁ + wₓₕ x₂ + b).", "h₃ = tanh(wₕₕ h₂ + wₓₕ x₃ + b)."],
          },
        },
        {
          ask: "What do the three values show about the memory of the first input?",
          marks: 1,
          answer: "1 mark: with no new input the state keeps shrinking, 0.7616, 0.6420, 0.5663: the memory of x₁ fades step by step.",
        },
      ],
    },
    {
      prompt: "Explain why the number of parameters of an RNN layer does not depend on the sequence length. For nn.RNN with input size 10 and hidden size 64, compute the parameter count. (10 marks)",
      parts: [
        {
          ask: "Explain why the count does not depend on the sequence length.",
          marks: 3,
          answer:
            "1 mark: unrolling only copies the cell. 1 mark: all copies use the same Wₕₕ, Wₓₕ and b. 1 mark: a 3-word and a 300-word sentence therefore use the same learned numbers.",
        },
        {
          ask: "Count the parameters with one bias vector, as in the recurrence above.",
          marks: 3,
          answer: "1 mark: Wₕₕ is 64×64 = 4,096. 1 mark: Wₓₕ is 64×10 = 640 and b has 64 entries. 1 mark: the total is 4,096 + 640 + 64 = 4,800.",
          check: { label: "Parameters with one bias vector (1 number)", expectedKey: "paramsOne", steps: ["nₕ² + nₕ nₓ + nₕ."] },
        },
        {
          ask: "Count the parameters as PyTorch nn.RNN counts them, with two bias vectors.",
          marks: 2,
          answer: "1 mark: PyTorch adds a second bias vector of 64 numbers. 1 mark: 4,800 + 64 = 4,864.",
          check: { label: "Parameters as nn.RNN counts them (1 number)", expectedKey: "paramsTorch", steps: ["Add a second bias vector of nₕ numbers."] },
        },
        {
          ask: "For the same sizes, what changes if the layer is a plain RNN with hidden size 128?",
          marks: 2,
          answer: "1 mark: 128×128 + 128×10 + 128 = 16,384 + 1,280 + 128. 1 mark: the total is 17,792; the recurrent matrix grows with the square of the hidden size.",
          check: { label: "Parameters at hidden size 128 (1 number)", expectedKey: "paramsWide", steps: ["The recurrent matrix is now {{wide}} × {{wide}}."] },
        },
      ],
    },
    {
      prompt: "Compare a feedforward network that reads a window of words with an RNN that reads the sentence word by word. Each word is a vector of 10 numbers and each hidden layer has 64 units with one bias vector. Count the parameters of both and say when the window network becomes the larger one. (10 marks)",
      parts: [
        {
          ask: "Why can the window network not read a sentence of any length, and what does the RNN do instead?",
          marks: 2,
          answer:
            "1 mark: the window network has a fixed input size and treats each window on its own, so words outside the window are lost. 1 mark: the RNN applies one cell at every word and passes a hidden state on, so any length works.",
        },
        {
          ask: "Count the parameters of the window network for windows of 3, 6 and 12 words.",
          marks: 3,
          answer:
            "1 mark: the input holds window × 10 numbers. 1 mark: the weights are 64 × (10 × window), plus 64 biases. 1 mark: this gives 1,984, 3,904 and 7,744 parameters.",
          check: {
            label: "Parameters for windows of 3, 6 and 12 words (3 numbers)",
            expectedKey: "windowParams",
            steps: ["A window of {{window.sizes.0}} words is {{window.inputs.0}} input numbers: {{nh}} × {{window.inputs.0}} weights plus {{nh}} biases.", "Repeat for windows of {{window.sizes.1}} and {{window.sizes.2}} words."],
          },
        },
        {
          ask: "Count the parameters of the RNN layer.",
          marks: 2,
          answer: "1 mark: 64×64 + 64×10 + 64 = 4,096 + 640 + 64. 1 mark: 4,800, the same for a sentence of any length.",
          check: { label: "RNN parameters (1 number)", expectedKey: "paramsOne", steps: ["nₕ² + nₕ nₓ + nₕ."] },
        },
        {
          ask: "What is the smallest window for which the window network has more parameters than the RNN?",
          marks: 3,
          answer:
            "1 mark: the window network has 640 × window + 64 parameters and the RNN has 4,800. 1 mark: 640 × window must exceed 4,736, so the window must exceed 7.4. 1 mark: the smallest whole window is 8, with 5,184 parameters.",
          check: {
            label: "Smallest window (1 number)",
            expectedKey: "windowCross",
            steps: ["Each extra word adds {{window.perWord}} parameters; the window network needs more than {{c.paramsOne}} in total."],
          },
        },
      ],
    },
  ],
  data: {
    rnn: { p: { whh: 0.5, wxh: 1, b: 0 }, xs: [1, 0.5, -1], h0: 0 },
    memory: { p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0, 0], h0: 0 },
    count: { nx: 10, nh: 64, wide: 128 },
    window: { sizes: [3, 6, 12] },
    dataflow: {
      reuse: "js/modules/lstm/flows.js (RNN flow: toyRnnParams, rnnForward)",
      boxes: [
        { id: "x", label: "x_t", shape: "[n_x]" },
        { id: "hprev", label: "h_{t-1}", shape: "[n_h]" },
        { id: "wx", label: "Wₓₕ x(t)", shape: "[n_h]" },
        { id: "wh", label: "Wₕₕ h(t−1)", shape: "[n_h]" },
        { id: "sum", label: "add + b", shape: "[n_h]" },
        { id: "tanh", label: "tanh", shape: "[n_h]" },
        { id: "h", label: "h_t", shape: "[n_h]" },
      ],
      steps: [
        "The input $x_t$ and the previous hidden state $h_{t-1}$ enter the cell.",
        "Each is multiplied by its own weight matrix.",
        "The two products and the bias are added.",
        "Tanh squashes the sum to between -1 and 1.",
        "The result is $h_t$: passed to the output layer and fed back as the next $h_{t-1}$.",
      ],
    },
    computed: {
      "rnn.h": "rnnForward(scalarRnn(data.rnn.p), xs as vectors, [h0]) -> h1, h2, h3",
      "rnn.a": "pre-activations of the same run: 1, 0.8808, -0.6466",
      "memory.h": "rnnForward(scalarRnn(data.memory.p), xs as vectors, [h0]) -> h1, h2, h3",
      "count.slide": "rnnParams(nh, nx, 1)",
      "count.pytorch": "rnnParams(nh, nx, 2)",
      "count.wide": "rnnParams(wide, nx, 1)",
      "window.params": "ffnWindowParams(nh, nx, size) from js/core/ffn.js for each size; smallest size whose count exceeds rnnParams(nh, nx, 1)",
    },
  },
};
