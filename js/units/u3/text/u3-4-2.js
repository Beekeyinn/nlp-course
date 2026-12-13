// 3.4.2 Encoder-decoder architectures. Step = scalar LSTM encoder over 3 inputs, context handed to a decoder step. Toy: same weights in both halves.
const T = String.raw;

export const subject = {
  id: "u3-4-2",
  title: "Encoder-decoder architectures",
  theory: [
    {
      label: "Three components",
      points: [
        "An encoder-decoder model has an encoder, a context vector and a decoder.",
        "The encoder reads the input one token at a time and builds an understanding of it.",
        "The context vector is the bridge.",
        "The decoder unfolds that vector, step by step, into a new sequence.",
      ],
      figure: "Three blocks left to right: an encoder chain, a single orange context vector, and a decoder chain; arrows show the vector handed across.",
    },
    {
      label: "The encoder",
      points: [
        "At each time step the encoder LSTM updates its hidden and cell states from the current token.",
        "The output at each step is usually discarded.",
        "When the end-of-sequence token has been read the encoder stops.",
        "Only its final states matter.",
      ],
      figure: "The encoder chain lights up one token at a time; per-step outputs fade away and the last pair of states glows.",
      pitfalls: [
        {
          lead: "Only the final states cross over.",
          text: "The encoder's per-step outputs are discarded in the basic model. The decoder starts from ($h_m$, $c_m$), not from the whole sequence of encoder states.",
        },
      ],
    },
    {
      label: "The context vector",
      points: [
        "The final hidden and cell states, ($h_m$, $c_m$), form the context vector.",
        "It is the only link between the two networks, so it must hold the meaning of the whole input.",
        "Its size is fixed: with $n_h$ = 4 it has 4 + 4 = 8 numbers whether the input has 5 tokens or 50.",
      ],
      formula: T`\text{context}=(\hid{h_m},\ \cell{c_m})`,
      inWords: "the encoder's last hidden state and last cell state, copied to the decoder as its starting memory.",
      figure: "Two inputs of different lengths, 5 tokens and 50, both squeeze into the same 8-slot vector; the slot count stays the same.",
      pitfalls: [
        {
          lead: "Context size does not follow input length.",
          text: "The vector has 2 $n_h$ numbers however long the input is. That is the bottleneck, not a bug.",
        },
        {
          lead: "The cell state is part of the context.",
          text: "For an LSTM encoder, pass both h and c. Passing only h throws away the long-term memory.",
        },
      ],
    },
    {
      label: "The decoder",
      points: [
        "The decoder starts from the context as its initial state and receives a start token at step 1.",
        "It predicts the first output token, and so on, until it generates the end-of-sequence token.",
        "In training it is fed the true previous token (teacher forcing).",
        "At test time it feeds back its own prediction.",
      ],
      figure: "The decoder chain unfolds step by step: each step takes the previous token in, produces a probability bar chart over the vocabulary, and the chosen token is fed to the next step.",
    },
    {
      label: "A numeric pass",
      points: [
        "Use a scalar LSTM with the step weights of the LSTM page.",
        "Inputs 1, −1 and 0.5 give final states h₃ = 0.0807 and C₃ = 0.1463: that is the context.",
        "A decoder step from that state with input 0.5 gives h′₁ = 0.2159 and C′₁ = 0.3969.",
      ],
      figure: "Encoder cells with numbers for h and C at each of the three steps; the last pair is copied across to the first decoder cell, which then produces its own pair.",
      pitfalls: [
        {
          lead: "Real encoders and decoders have separate weights.",
          text: "The toy numbers here reuse one set of weights in both halves only to keep the arithmetic short. Say so if you copy this working into an answer.",
        },
      ],
    },
    {
      label: "In code",
      points: [
        "The encoder module takes embedded inputs and returns only the final hidden and cell states.",
        "The decoder module is initialised with those states.",
        "It processes one token at a time through its LSTM and a linear layer that scores the next word.",
        "The loss is cross-entropy.",
      ],
      figure: "Two code-style boxes labelled Encoder and Decoder; the states flow from one to the other and a linear layer sits on top of the decoder.",
    },
    {
      label: "The bottleneck",
      points: [
        "Forcing the whole input into one fixed-length vector loses information on long sequences.",
        "By the time the encoder reaches the end it has half-forgotten the start.",
        "This limit drove the attention mechanism, which lets the decoder look back at specific input positions.",
        "Unit 4 covers it.",
      ],
      figure: "A wide input pipe narrowing to a thin context vector and widening again; attention arrows reach back around the bottleneck to individual input tokens.",
    },
    {
      label: "Uses",
      points: [
        "Encoder-decoder models are used for machine translation, conversational AI (questions to responses), text summarisation and question answering.",
        "They are also used for speech recognition and, in reverse, text to speech.",
        "In each the output length differs from the input length.",
      ],
      figure: "Six small icons each with an input row and a differently sized output row.",
    },
  ],
  exam: [
    {
      prompt:
        "Describe the encoder-decoder (sequence-to-sequence) architecture, say how it is trained and used, and explain the bottleneck problem and how it was addressed. (10 marks)",
      parts: [
        {
          ask: "Describe the three components and what each does.",
          marks: 4,
          answer:
            "The encoder reads the input one token at a time, updating its hidden and cell states, and ignores its per-step outputs. The context vector, the final hidden and cell states, is the only bridge between the two networks and summarises the whole input in a fixed-size vector. The decoder starts from that vector with a start token and generates the output one token at a time until it produces the end-of-sequence token.",
        },
        {
          ask: "Explain training with teacher forcing and use at test time.",
          marks: 3,
          answer:
            "Training minimises cross-entropy over the target tokens. With teacher forcing the decoder receives the true previous token as input, which speeds convergence. At test time there is no ground truth, so the decoder feeds back its own previous prediction.",
        },
        {
          ask: "Explain the bottleneck problem and how it was addressed.",
          marks: 3,
          answer:
            "Compressing the whole input into one fixed-length vector loses information on long inputs, since the network struggles to remember the start by the time it reaches the end. The attention mechanism, for example Bahdanau attention, lets the decoder look back at specific encoder positions instead of using one vector.",
        },
      ],
    },
    {
      prompt:
        "Explain what the context vector is and why its size does not depend on the input length. A scalar LSTM has weights (wₕ, wₓ, b): forget (0.5, 1, 0), input (1, 0.5, 0), candidate (1, 1, 0), output (0.5, 0.5, 0). The encoder reads x = 1, −1, 0.5 from h₀ = C₀ = 0. The decoder starts from the encoder's final states and reads input 0.5. Compute the context and the decoder's first state. (10 marks)",
      parts: [
        {
          ask: "Explain what the context vector is and why its size does not depend on the input length.",
          marks: 2,
          answer:
            "It is the encoder's final hidden and cell state, passed to the decoder as its starting memory. Each step overwrites the state at a fixed size, so the final state has 2 nₕ numbers however many tokens were read.",
        },
        {
          ask: "Compute the encoder states (h₁, C₁), (h₂, C₂) and (h₃, C₃).",
          marks: 4,
          answer:
            "Step 1, [0, 1]: f 0.7311, i 0.6225, C̃ 0.7616, o 0.6225, giving C₁ = 0.4741 and h₁ = 0.2748. Step 2, [0.2748, −1]: f 0.2968, i 0.4439, C̃ −0.6201, o 0.4103, giving C₂ = −0.1346 and h₂ = −0.0549. Step 3, [−0.0549, 0.5]: f 0.6160, i 0.5486, C̃ 0.4179, o 0.5554, giving C₃ = 0.1463 and h₃ = 0.0807.",
        },
        {
          ask: "State the context vector and compute the decoder's first state for input 0.5.",
          marks: 2,
          answer:
            "The context is (h₃, C₃) = (0.0807, 0.1463). Decoder step, [0.0807, 0.5]: f 0.6319, i 0.5819, C̃ 0.5232, o 0.5721, giving C′₁ = 0.3969 and h′₁ = 0.2159. Adding the rounded products gives 0.3970, within tolerance.",
        },
        {
          ask: "How many numbers are in the context vector when nₕ = 4, for an input of 5 tokens and of 50 tokens?",
          marks: 2,
          answer: "8 numbers in both cases: 4 for the hidden state and 4 for the cell state. The length of the input does not change it.",
        },
      ],
    },
  ],
  data: {
    encoder: {
      p: { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 },
      xs: [1, -1, 0.5],
      h0: 0,
      c0: 0,
    },
    decoder: { xs: [0.5, 1] },
    context: { nh: 4, shortInput: 5, longInput: 50 },
    dataflow: {
      reuse: "js/modules/lstm/flows.js (sequence flow idea) and js/core/lstm.js lstmForward",
      boxes: [
        { id: "enc1", label: "encoder t=1", shape: "[n_h]" },
        { id: "enc2", label: "encoder t=2", shape: "[n_h]" },
        { id: "enc3", label: "encoder t=m", shape: "[n_h]" },
        { id: "ctx", label: "context (hₘ, cₘ)", shape: "[2 nₕ]" },
        { id: "dec1", label: "decoder step 1", shape: "[n_h]" },
        { id: "out1", label: "scores over vocabulary", shape: "[|V|]" },
        { id: "dec2", label: "decoder step 2", shape: "[n_h]" },
      ],
      steps: [
        "The encoder reads the first token and updates its hidden and cell states.",
        "It repeats for every token, discarding the per-step outputs.",
        "After the last token the final hidden and cell states become the context vector.",
        "The decoder takes the context as its starting memory and the start token as input.",
        "A linear layer scores every vocabulary word and the best one becomes the first output token.",
        "That token, or the true token during training, is the input to the next decoder step; the loop ends at the end-of-sequence token.",
      ],
    },
    computed: {
      "encoder.run": "lstmScalarRun(data.encoder.p, xs, h0, c0) -> h and c at t = 1, 2, 3 plus the gate values",
      "context.final": "last step of encoder.run: (h, c) = (0.0807, 0.1463)",
      "decoder.step": "lstmScalarRun(data.encoder.p, [decoder.xs[0]], context.h, context.c)[0] -> h 0.2159, c 0.3969",
      "decoder.second": "lstmScalarRun(data.encoder.p, decoder.xs, context.h, context.c)[1] -> h 0.4513, c 0.8616",
      "context.size": "2 * context.nh, the same for context.shortInput and context.longInput",
    },
  },
};
