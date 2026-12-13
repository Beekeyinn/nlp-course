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
      formula: T`\hid{h_t}=\tanh\!\left(W_{hh}\,\hid{h_{t-1}}+W_{xh}\,x_t+b\right),\qquad y_t=\mathrm{softmax}(W_y\,\hid{h_t}+c)`,
      inWords: "the new memory is the old memory times one matrix, plus the new input times another, plus a bias, squashed by tanh.",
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
        "Separate weights per step would overfit quickly, so sharing is efficient.",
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
  ],
  exam: [
    {
      prompt: "Explain why the same weights are used at every time step of an RNN. A scalar RNN has hₜ = tanh(wₕₕ hₜ₋₁ + wₓₕ xₜ + b) with wₕₕ = 1, wₓₕ = 1, b = 0 and h₀ = 0. Compute h₁, h₂ and h₃ for the inputs x = 1, 0, 0. (10 marks)",
      parts: [
        {
          ask: "Why are the same weights used at every time step?",
          marks: 3,
          answer:
            "The RNN is one cell applied again and again. Sharing the weights keeps the model small and less prone to overfitting, lets it recognise a pattern wherever it occurs in the sequence, and lets it read a sequence of any length without adding parameters.",
        },
        {
          ask: "Compute h₁.",
          marks: 2,
          answer: "h₁ = tanh(1×0 + 1×1 + 0) = tanh(1) = 0.7616.",
        },
        {
          ask: "Compute h₂ and h₃.",
          marks: 4,
          answer:
            "h₂ = tanh(1×0.7616 + 1×0 + 0) = tanh(0.7616) = 0.6420. h₃ = tanh(0.6420) = 0.5663.",
        },
        {
          ask: "What do the three values show about the memory of the first input?",
          marks: 1,
          answer: "With no new input the state keeps shrinking, 0.7616, 0.6420, 0.5663: the memory of x₁ fades step by step.",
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
            "Unrolling only copies the cell. All copies use the same Wₕₕ, Wₓₕ and b, so a 3-word and a 300-word sentence use the same learned numbers.",
        },
        {
          ask: "Count the parameters with one bias vector, as in the recurrence above.",
          marks: 3,
          answer: "Wₕₕ is 64×64 = 4,096; Wₓₕ is 64×10 = 640; b has 64 entries. Total 4,096 + 640 + 64 = 4,800.",
        },
        {
          ask: "Count the parameters as PyTorch nn.RNN counts them, with two bias vectors.",
          marks: 2,
          answer: "PyTorch adds a second bias vector of 64 numbers: 4,800 + 64 = 4,864.",
        },
        {
          ask: "For the same sizes, what changes if the layer is a plain RNN with hidden size 128?",
          marks: 2,
          answer: "128×128 + 128×10 + 128 = 16,384 + 1,280 + 128 = 17,792. The recurrent matrix grows with the square of the hidden size.",
        },
      ],
    },
  ],
  data: {
    rnn: { p: { whh: 0.5, wxh: 1, b: 0 }, xs: [1, 0.5, -1], h0: 0 },
    memory: { p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0, 0], h0: 0 },
    count: { nx: 10, nh: 64, wide: 128 },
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
    },
  },
};
