// 3.3.3 GRU. Short subject: not a focus topic. Colah form of the equations (matches the LSTM page); the d2l form is noted as a pitfall.
const T = String.raw;

export const subject = {
  id: "u3-3-3",
  title: "Gated recurrent units",
  theory: [
    {
      label: "A lighter gated cell",
      points: [
        "The GRU is a variant of the LSTM introduced by Cho and colleagues in 2014.",
        "It merges the cell state and the hidden state into one vector.",
        "It uses two gates instead of three.",
        "That means fewer parameters, faster training and often comparable accuracy.",
      ],
      figure: "An LSTM cell with two states side by side with a GRU cell with one state; the removed output gate and cell state are greyed out.",
    },
    {
      label: "Update gate",
      points: [
        "The update gate $z_t$ decides how much of the past is passed forward and how much new content replaces it.",
        "Near 1 the new candidate takes over.",
        "Near 0 the old state is copied nearly unchanged.",
      ],
      formula: T`\gatehi{z_t}=\sigma\!\left(W_z\cdot[h_{t-1},x_t]\right)`,
      inWords: "stack the old state and the new input, apply a weight matrix, then squash to between 0 and 1 to say how much to update.",
      figure: "A valve coloured on the red to green scale blends a bar for the old state and a bar for the candidate; the blend ratio equals zₜ.",
    },
    {
      label: "Reset gate and candidate",
      points: [
        "The reset gate $r_t$ controls how much of the previous state is used to build the candidate.",
        "Near 0 the candidate sees almost only the new input.",
        "The candidate is a tanh layer on [$r_t$ * $h_{t-1}$, $x_t$].",
      ],
      formula: T`\gatehi{r_t}=\sigma\!\left(W_r\cdot[h_{t-1},x_t]\right),\qquad \tilde h_t=\tanh\!\left(W\cdot[\gatehi{r_t}*h_{t-1},\,x_t]\right)`,
      inWords: "the reset gate scales the old state before the candidate is computed, so the candidate can ignore the past when r is small.",
      figure: "The old state bar is shrunk by rₜ before it enters the tanh box beside xₜ.",
      pitfalls: [
        {
          lead: "The reset gate acts inside the candidate.",
          text: "$r_t$ scales $h_{t-1}$ before the candidate layer. It does not scale the final hidden state. In the example r × h = 0.3655, not the final 0.7936.",
        },
      ],
    },
    {
      label: "The blend",
      points: [
        "The new state is a weighted average of the old state and the candidate.",
        "The update is additive in form.",
        "When $z_t$ is small the old state, and its gradient, pass through nearly unchanged.",
        "That is how the GRU eases vanishing gradients.",
      ],
      formula: T`\hid{h_t}=(1-\gatehi{z_t})*h_{t-1}+\gatehi{z_t}*\tilde h_t`,
      inWords: "take a fraction 1 minus z of the old state and a fraction z of the new candidate; the two fractions add to 1.",
      figure: "Two bars, old and candidate, with marker zₜ between them; the output bar is the weighted mix.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Textbooks swap the meaning of z.",
          text: "This page uses $h_t$ = (1 − $z_t$) * $h_{t-1}$ + $z_t$ * $\\tilde{h}_t$, where z says how much is new. Other texts swap the roles, so their Z is 1 − z: same model, different name. Read the blend line before you compute and say which form you used.",
        },
      ],
    },
    {
      label: "One step by hand",
      points: [
        "Take $x_t$ = 1, $h_{t-1}$ = 0.5 and weights ($w_h$, $w_x$) of z (0.5, 1), r (1, 0.5) and candidate (1, 1).",
        "Then z = σ(1.25) = 0.7773 and r = σ(1) = 0.7311.",
        "The reset state is r×h = 0.3655 and the candidate is tanh(1.3655) = 0.8777.",
        "The new state is $h_t$ = 0.7936.",
      ],
      figure: "The step drawn as a flow with a number on every box: 0.7773, 0.7311, 0.3655, 0.8777 and the output 0.7936.",
    },
    {
      label: "GRU against LSTM",
      points: [
        "A GRU layer has three weight blocks, an LSTM four.",
        "For $n_h$ = 64 and $n_x$ = 10, with one bias per block, a GRU has 14,400 numbers, an LSTM 19,200 and an RNN 4,800.",
        "The GRU has no output gate and no separate cell state.",
      ],
      formula: T`\#\text{params}_{\mathrm{GRU}}=3\left(n_h(n_h+n_x)+n_h\right)`,
      inWords: "three gates-and-candidate blocks, each with an nₕ by (nₕ + nₓ) matrix and an nₕ bias vector.",
      figure: "Three bars to scale for RNN 4,800, GRU 14,400 and LSTM 19,200 with their block counts 1, 3 and 4.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Biases and notation.",
          text: "Another common notation uses row vectors, separate W matrices and a bias in each gate. This page stacks [h, x] and leaves the biases out of the formulas. The parameter counts above add one bias per block.",
        },
        {
          lead: "A GRU has no cell state and no output gate.",
          text: "It outputs its hidden state directly. If a question asks for $C_t$ or $o_t$ of a GRU, the answer is that there is none.",
        },
        {
          lead: "Fewer parameters is not a guarantee of fewer errors.",
          text: "GRUs and LSTMs perform comparably on many tasks. Say that a GRU is cheaper, not that it is better.",
        },
      ],
    },
  ],
  exam: [
    {
      prompt:
        "Compare the GRU with the LSTM. A scalar GRU has weights (wₕ, wₓ) of update gate (0.5, 1), reset gate (1, 0.5) and candidate (1, 1), with no biases. For xₜ = 1 and hₜ₋₁ = 0.5 compute zₜ, rₜ, h̃ₜ and hₜ, using hₜ = (1 − zₜ) hₜ₋₁ + zₜ h̃ₜ. (10 marks)",
      parts: [
        {
          ask: "Compare the GRU with the LSTM in two or three sentences.",
          marks: 3,
          answer:
            "The GRU merges the cell and hidden states into one vector and has two gates, update and reset, where the LSTM has three gates and two states. It therefore has fewer parameters (three weight blocks against four) and trains faster, with comparable accuracy on many tasks.",
        },
        {
          ask: "Compute the update gate zₜ and the reset gate rₜ.",
          marks: 2,
          answer: "zₜ = σ(0.5×0.5 + 1×1) = σ(1.25) = 0.7773. rₜ = σ(1×0.5 + 0.5×1) = σ(1) = 0.7311.",
        },
        {
          ask: "Compute the candidate h̃ₜ.",
          marks: 3,
          answer: "The reset state is rₜ hₜ₋₁ = 0.7311 × 0.5 = 0.3655. h̃ₜ = tanh(1×0.3655 + 1×1) = tanh(1.3655) = 0.8777.",
        },
        {
          ask: "Compute hₜ.",
          marks: 2,
          answer: "hₜ = (1 − 0.7773)×0.5 + 0.7773×0.8777 = 0.1114 + 0.6822 = 0.7936.",
        },
      ],
    },
    {
      prompt:
        "Count the parameters of one recurrent layer with input size 10 and hidden size 64, with one bias vector per block, for an RNN, a GRU and an LSTM. Explain the difference. (10 marks)",
      parts: [
        {
          ask: "Count the RNN parameters.",
          marks: 2,
          answer: "64×64 + 64×10 + 64 = 4,096 + 640 + 64 = 4,800.",
        },
        {
          ask: "Count the GRU parameters.",
          marks: 3,
          answer: "Three blocks of nₕ (nₕ + nₓ) + nₕ = 64×74 + 64 = 4,800 each, so 3 × 4,800 = 14,400.",
        },
        {
          ask: "Count the LSTM parameters.",
          marks: 3,
          answer: "Four blocks of 4,800 each: 4 × 4,800 = 19,200.",
        },
        {
          ask: "Explain the difference.",
          marks: 2,
          answer:
            "Each gate or candidate is one block of the same size. The RNN has one block, the GRU three (update, reset, candidate) and the LSTM four (forget, input, candidate, output). The extra gates cost parameters and give the cell control over memory.",
        },
      ],
    },
  ],
  data: {
    gru: { p: { zh: 0.5, zx: 1, rh: 1, rx: 0.5, ch: 1, cx: 1 }, x: 1, h: 0.5 },
    count: { nx: 10, nh: 64 },
    computed: {
      "gru.step": "gruStep(scalarGru(data.gru.p), [x], [h]) -> z, zg, r, rhPrev, cand, h",
      "gru.blendCheck": "(1 - zg) * h + zg * cand",
      "count.rnn": "rnnParams(nh, nx, 1)",
      "count.gru": "gruParams(nh, nx, 1)",
      "count.lstm": "lstmParams(nh, nx, 1)",
    },
  },
};
