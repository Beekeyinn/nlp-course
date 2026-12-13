// 3.3.2 The LSTM cell and its gates. Focus topic: theory, dataflow, step, five exam items, trainer, pitfalls.
// Numbers: js/core/lstm.js (lstmScalarRun, forgetGate, cellPath, lstmParams). Wording reused from js/modules/lstm/*.
const T = String.raw;

export const subject = {
  id: "u3-3-2",
  title: "The LSTM cell and its gates",
  theory: [
    {
      label: "The belt and the valves",
      points: [
        "An LSTM adds a second state, the cell state $C_t$.",
        "It runs along the top of the cell like a conveyor belt, so information flows with little change.",
        "Gates add or remove information.",
        "Each gate is a sigmoid layer plus a pointwise multiply: 0 lets nothing through and 1 lets everything through.",
      ],
      figure: "One cell with a belt across the top and three valves on it; each valve is coloured on a red (closed, 0) to green (open, 1) scale and turns as its gate value changes.",
    },
    {
      label: "Forget gate",
      points: [
        "The forget gate reads $h_{t-1}$ and $x_t$.",
        "It gives one number between 0 and 1 for each entry of the old cell state.",
        "Near 0 erases that entry and near 1 keeps it.",
        "When a new subject appears, it can forget the gender of the old one.",
      ],
      formula: T`\gatehi{f_t}=\sigma\!\left(W_f\cdot[h_{t-1},x_t]+b_f\right)`,
      inWords: "stack the old hidden state and the new input, apply one weight matrix and a bias, then squash to between 0 and 1 to say how much of each memory entry to keep.",
      figure: "The forget valve on the belt before the first multiply: the old Cₜ₋₁ bar shrinks by the factor fₜ and the lost part falls away in red.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Another common notation.",
          text: "Some texts write $f_t$ = σ($W_f$ $x_t$ + $U_f$ $h_{t-1}$ + $b_f$), with a separate $U_f$ for the hidden block. Splitting the stacked matrix by columns gives the same gate.",
        },
        {
          lead: "Stated gate or computed gate, and the stack order.",
          text: "If a question states $f_t$, use it as given; if it gives $W_f$ and $b_f$, compute $f_t$ from them. Stack [$h_{t-1}$, $x_t$] with the hidden part first: swapping the order with the same weights gives f = 0.7311 instead of 0.7773.",
        },
      ],
    },
    {
      label: "Input gate and candidate",
      points: [
        "The input gate $i_t$, a sigmoid, says which values to update.",
        "A tanh layer proposes candidate values $\\tilde{C}_t$ between −1 and 1.",
        "The input gate controls whether a candidate is added, and how much.",
      ],
      formula: T`\begin{aligned}\gatehi{i_t}&=\sigma\!\left(W_i\cdot[h_{t-1},x_t]+b_i\right)\\\tilde{C}_t&=\tanh\!\left(W_C\cdot[h_{t-1},x_t]+b_C\right)\end{aligned}`,
      inWords: "the input gate says how much to write, between 0 and 1; the candidate is the new content on offer, between −1 and 1.",
      figure: "A tanh branch drops a proposed bar C̃ₜ toward the belt; the input valve in the same path scales it by iₜ before it reaches the plus.",
      pitfalls: [
        {
          lead: "Gates use sigmoid, the candidate uses tanh.",
          text: "A gate must lie between 0 and 1. The candidate may be negative, as $\\tilde{C}$ = −0.6201 is in step 2 of the two-step example.",
        },
      ],
    },
    {
      label: "Cell update",
      points: [
        "Multiply the old cell state by $f_t$ to drop what was forgotten, then add the candidate scaled by $i_t$.",
        "The update is a sum of two terms.",
        "On the belt the old memory passes through no weight matrix and no tanh.",
      ],
      formula: T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t`,
      inWords: "keep a fraction f of the old memory and add a fraction i of the new candidate; * means entry-by-entry multiplication.",
      figure: "On the belt, the kept part of Cₜ₋₁ and the written part of C̃ₜ meet at the plus and merge into the new Cₜ bar.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Product notation.",
          text: "Texts write the elementwise product as * or ·. This page writes * for entry-by-entry products and juxtaposition for matrix products.",
        },
        {
          lead: "The star is an entry-by-entry product.",
          text: "In $C_t$ = $f_t$ * $C_{t-1}$ + $i_t$ * $\\tilde{C}_t$ the product is not a matrix product. Here $f_t$ * $C_{t-1}$ = 0.7773 and $i_t$ * $\\tilde{C}_t$ = 0.6617, which add to 1.4390.",
        },
      ],
    },
    {
      label: "Output gate and hidden state",
      points: [
        "The output gate $o_t$ decides what part of the cell state to show.",
        "Put $C_t$ through tanh, then multiply by $o_t$.",
        "The result $h_t$ is a filtered view of the memory.",
        "It goes to the next step and to the prediction.",
      ],
      formula: T`\begin{aligned}\gatehi{o_t}&=\sigma\!\left(W_o\,[h_{t-1},x_t]+b_o\right)\\\hid{h_t}&=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)\end{aligned}`,
      inWords: "squash the memory to between −1 and 1, then let through only the fraction o that the output gate allows.",
      figure: "A tap off the belt runs through tanh, then the output valve; hₜ leaves the cell to the right and upward.",
      pitfalls: [
        {
          lead: "Keep the tanh in the output.",
          text: "$h_t$ = $o_t$ * tanh($C_t$) = 0.6068, not $o_t$ * $C_t$ = 0.9774. The cell state can exceed 1, so it is squashed before it is shown.",
        },
      ],
    },
    {
      label: "Long and short-term",
      points: [
        "$C_t$ is the long-term memory and $h_t$ is the short-term state; that is the name.",
        "The hidden state changes quickly from step to step.",
        "The cell state can carry a fact across many steps when the forget gate stays near 1.",
      ],
      figure: "Two lines across several unrolled cells: a slow-changing belt in gold labelled Cₜ and a fast-changing line in slate labelled hₜ.",
    },
    {
      label: "Why the additive path helps",
      points: [
        "Along the belt the only factor between $C_{t-1}$ and $C_t$ is $f_t$, so the gradient is a product of forget gates.",
        "A plain RNN multiplies by a weight and a tanh slope at every step.",
        "If the LSTM learns f near 1 the product stays near 1.",
        "With f = 0.9, ten steps leave 0.3487.",
      ],
      formula: T`\grad{\dfrac{\partial \cell{C_t}}{\partial \cell{C_k}}}\approx\prod_{j=k+1}^{t}\gatehi{f_j}\qquad\text{against}\qquad \grad{\dfrac{\partial \hid{h_t}}{\partial \hid{h_k}}}=\prod_{j=k+1}^{t}\mathrm{diag}\!\left(1-h_j^{2}\right)W_{hh}`,
      inWords: "if every forget gate stays near 1 the product stays near 1; if every RNN factor is below 1 the product dies out.",
      figure: "Two backward paths from step 10 to step 0: the belt path stays thick with factors 0.9, the RNN path shrinks to a thread; each arrow carries its factor.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Gradient note.",
          text: "The exact derivative is $\\partial C_t/\\partial C_{t-1}$ = diag($f_t$) plus terms that run through $h_{t-1}$, because the gates depend on $h_{t-1}$. The product-of-gates form follows only the direct path along the belt, which is why it is written with ≈.",
        },
        {
          lead: "Near 1 is learned, not guaranteed.",
          text: "The gradient along the belt is a product of forget gates, so it vanishes if the gates sit below 1. Round only at the end: rounding each factor to 4 decimals can move the last digit.",
        },
      ],
    },
    {
      label: "Shapes and parameters",
      points: [
        "$W_f$ is $n_h$ × ($n_h$ + $n_x$) and acts on the stacked [$h_{t-1}$, $x_t$], hidden part first.",
        "Four such blocks plus four biases make one layer.",
        "For $n_h$ = 64 and $n_x$ = 10 that is 19,200 numbers, four times the RNN's 4,800.",
        "PyTorch keeps two bias vectors per gate and reports 19,456 numbers.",
      ],
      formula: T`\#\text{params}=4\left(n_h(n_h+n_x)+n_h\right)`,
      inWords: "four gates, each with an nₕ by (nₕ + nₓ) weight matrix and an nₕ bias vector.",
      figure: "Four matrix blocks labelled f, i, C, o stacked beside one RNN block four times smaller; the shape [nₕ, nₕ + nₓ] is written on each.",
    },
  ],
  exam: [
    {
      prompt:
        "Describe the various gates in a Long Short-Term Memory (LSTM) network along with their corresponding mathematical formulations. Additionally, explain how an LSTM is able to capture and maintain long-term dependencies in sequential data. (10 marks)",
      parts: [
        {
          ask: "Name the two states and the three gates and say what each does.",
          marks: 4,
          answer:
            "The cell state Cₜ is the long-term memory, a conveyor belt that carries information with little change. The hidden state hₜ is the short-term output. Each gate is a sigmoid layer, with values between 0 and 1, followed by a pointwise multiply. The forget gate fₜ decides how much of the old cell state to keep. The input gate iₜ, with the tanh candidate C̃ₜ, decides what new content to write. The output gate oₜ decides how much of the cell state to show as hₜ.",
        },
        {
          ask: "Write the formulas for the gates, the candidate, the cell state and the hidden state.",
          marks: 3,
          answer:
            "fₜ = σ($W_f$·[hₜ₋₁, xₜ] + $b_f$); iₜ = σ(Wᵢ·[hₜ₋₁, xₜ] + bᵢ); C̃ₜ = tanh($W_C$·[hₜ₋₁, xₜ] + $b_C$); Cₜ = fₜ * Cₜ₋₁ + iₜ * C̃ₜ; oₜ = σ(Wₒ·[hₜ₋₁, xₜ] + bₒ); hₜ = oₜ * tanh(Cₜ). Here [hₜ₋₁, xₜ] is the stacked vector, W are weight matrices, b biases and * the elementwise product.",
        },
        {
          ask: "Explain how the LSTM captures and maintains long-term dependencies.",
          marks: 3,
          answer:
            "The cell update is additive: the old memory is multiplied only by fₜ and a new term is added, with no weight matrix or tanh on the belt. So ∂Cₜ/∂Cₜ₋₁ = fₜ along the belt, and the gradient across a gap is a product of forget gates. When the network learns fₜ near 1, memory and gradient travel many steps almost unchanged. A plain RNN multiplies by W·tanh′ at every step, which is usually below 1, so its gradient vanishes. The input and output gates choose what to write and read, so useful facts stay and noise is ignored. For example ten steps of 0.9 leave 0.3487, ten steps of 0.5 leave 0.0010.",
        },
      ],
    },
    {
      prompt:
        "Explain the roles of the input gate and the candidate state. A scalar LSTM (hidden size 1) reads xₜ = 1 with hₜ₋₁ = 0.5 and Cₜ₋₁ = 1. Each gate is σ(wₕ hₜ₋₁ + wₓ xₜ + b); the candidate uses tanh. Weights (wₕ, wₓ, b): forget (0.5, 1, 0), input (1, 0.5, 0), candidate (1, 1, 0), output (0.5, 0.5, 0). Compute fₜ, iₜ, C̃ₜ, oₜ, then Cₜ and hₜ. (10 marks)",
      parts: [
        {
          ask: "Explain the roles of the input gate and the candidate state.",
          marks: 2,
          answer:
            "The candidate C̃ₜ is the proposed new content, squashed by tanh to between −1 and 1. The input gate iₜ, between 0 and 1, decides how much of that proposal is written into the cell state.",
        },
        {
          ask: "Compute the four values fₜ, iₜ, C̃ₜ and oₜ.",
          marks: 4,
          answer:
            "The stacked input is [h, x] = [0.5, 1]. Forget: 0.5×0.5 + 1×1 = 1.25, so fₜ = σ(1.25) = 0.7773. Input: 1×0.5 + 0.5×1 = 1.0, so iₜ = σ(1) = 0.7311. Candidate: 1×0.5 + 1×1 = 1.5, so C̃ₜ = tanh(1.5) = 0.9051. Output: 0.5×0.5 + 0.5×1 = 0.75, so oₜ = σ(0.75) = 0.6792.",
        },
        {
          ask: "Compute Cₜ.",
          marks: 2,
          answer: "Cₜ = fₜ Cₜ₋₁ + iₜ C̃ₜ = 0.7773×1 + 0.7311×0.9051 = 0.7773 + 0.6617 = 1.4390.",
        },
        {
          ask: "Compute hₜ.",
          marks: 2,
          answer: "hₜ = oₜ tanh(Cₜ) = 0.6792 × tanh(1.4390) = 0.6792 × 0.8935 = 0.6068. Rounding the factors first gives 0.6069, within the allowed tolerance.",
        },
      ],
    },
    {
      prompt:
        "Explain why the same weights are used at every time step of an LSTM. A scalar LSTM starts at h₀ = 0 and C₀ = 0 and reads x₁ = 1 then x₂ = 2. Weights (wₕ, wₓ, b): forget (1, 1, 0), input (0.5, 1, 0), candidate (1, 0.5, 0), output (1, 1, 0). Compute h₁, C₁, h₂ and C₂. (10 marks)",
      parts: [
        {
          ask: "Why are the same weights used at every time step?",
          marks: 2,
          answer:
            "An LSTM layer is one cell applied along the sequence. Sharing the weights lets it learn a rule that works at any position, keeps the parameter count independent of the sequence length, and lets it read sequences of any length.",
        },
        {
          ask: "Compute the gates, C₁ and h₁ at t = 1.",
          marks: 4,
          answer:
            "[h₀, x₁] = [0, 1]. f₁ = σ(1) = 0.7311; i₁ = σ(0.5×0 + 1×1) = σ(1) = 0.7311; C̃₁ = tanh(1×0 + 0.5×1) = tanh(0.5) = 0.4621; o₁ = σ(1) = 0.7311. C₁ = 0.7311×0 + 0.7311×0.4621 = 0.3378. h₁ = 0.7311 × tanh(0.3378) = 0.7311 × 0.3255 = 0.2380.",
        },
        {
          ask: "Compute the gates, C₂ and h₂ at t = 2.",
          marks: 4,
          answer:
            "[h₁, x₂] = [0.2380, 2]. f₂ = σ(0.2380 + 2) = σ(2.2380) = 0.9036; i₂ = σ(0.5×0.2380 + 2) = σ(2.1190) = 0.8927; C̃₂ = tanh(0.2380 + 0.5×2) = tanh(1.2380) = 0.8449; o₂ = σ(2.2380) = 0.9036. C₂ = 0.9036×0.3378 + 0.8927×0.8449 = 0.3053 + 0.7543 = 1.0595 (1.0596 if you add the rounded products). h₂ = 0.9036 × tanh(1.0595) = 0.9036 × 0.7855 = 0.7098.",
        },
      ],
    },
    {
      prompt:
        "Explain what the forget gate does to the cell state. Compute the forget gate fₜ and the gated cell state fₜ * Cₜ₋₁, given xₜ = [1.0, 0.5], hₜ₋₁ = [0.3, 0.7], Cₜ₋₁ = [0.9, 0.4, 0.2], $b_f$ = [0.0, 0.5, −0.3] and $W_f$ = [[0.2, −0.3, 0.4, 0.1], [−0.5, 0.6, −0.2, 0.8], [0.1, −0.4, 0.3, −0.6]], acting on [hₜ₋₁, xₜ]. (10 marks)",
      parts: [
        {
          ask: "Explain what the forget gate does to the cell state.",
          marks: 2,
          answer:
            "It multiplies each entry of the old cell state by a number between 0 and 1. Near 0 erases that entry and near 1 keeps it. It gives the network a learned way to drop memory that is no longer useful.",
        },
        {
          ask: "Form [hₜ₋₁, xₜ] and compute $W_f$ [hₜ₋₁, xₜ] + $b_f$.",
          marks: 3,
          answer:
            "[h, x] = [0.3, 0.7, 1.0, 0.5], hidden part first. Row 1: 0.2×0.3 − 0.3×0.7 + 0.4×1.0 + 0.1×0.5 = 0.30, plus 0.0 gives 0.30. Row 2: −0.15 + 0.42 − 0.2 + 0.4 = 0.47, plus 0.5 gives 0.97. Row 3: 0.03 − 0.28 + 0.3 − 0.3 = −0.25, plus (−0.3) gives −0.55.",
        },
        {
          ask: "Apply the sigmoid to get fₜ.",
          marks: 2,
          answer: "fₜ = [σ(0.30), σ(0.97), σ(−0.55)] = [0.5744, 0.7251, 0.3659].",
        },
        {
          ask: "Compute fₜ * Cₜ₋₁.",
          marks: 3,
          answer:
            "Entry by entry: [0.5744×0.9, 0.7251×0.4, 0.3659×0.2] = [0.5170, 0.2900, 0.0732]. If a question states fₜ = [0.1, 0.8, 0.0] as the stated value does, the product is [0.09, 0.32, 0.0].",
        },
      ],
    },
    {
      prompt:
        "Explain why the gradient along an LSTM's cell state survives longer than along a plain RNN's hidden state. Over four steps the forget gates are 0.9, 0.8, 0.9 and 0.7. For the RNN the weight is 1.2 and the tanh slopes are 0.6, 0.5, 0.8 and 0.4. Compute both products, then count the parameters of an LSTM layer with nₓ = 10 and nₕ = 64 (one bias per gate). (10 marks)",
      parts: [
        {
          ask: "Explain why the cell-state gradient survives longer.",
          marks: 3,
          answer:
            "The cell update is additive, so the gradient along the belt is a product of forget gates, ∂Cₜ/∂Cₖ ≈ ∏ fⱼ, and the network can learn to keep those near 1. The RNN gradient is a product of weight times tanh slope, Wₕₕ(1 − h²), which is usually below 1 and shrinks exponentially with the gap.",
        },
        {
          ask: "Compute the LSTM product ∂C₄/∂C₀ = f₁ f₂ f₃ f₄.",
          marks: 2,
          answer: "0.9 × 0.8 × 0.9 × 0.7 = 0.4536.",
        },
        {
          ask: "Compute the RNN product with factors w × slope.",
          marks: 3,
          answer: "The factors are 1.2×0.6 = 0.72, 1.2×0.5 = 0.60, 1.2×0.8 = 0.96 and 1.2×0.4 = 0.48. Their product is 0.72 × 0.60 × 0.96 × 0.48 = 0.1991.",
        },
        {
          ask: "Count the parameters of the LSTM layer.",
          marks: 2,
          answer: "4 × (nₕ (nₕ + nₓ) + nₕ) = 4 × (64 × 74 + 64) = 4 × 4,800 = 19,200. With two bias vectors per gate, as PyTorch counts, it is 19,456.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Describe the various gates in a Long Short-Term Memory (LSTM) network along with their corresponding mathematical formulations. Additionally, explain how an LSTM is able to capture and maintain long-term dependencies in sequential data.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "An LSTM is a recurrent network with two states: the cell state Cₜ, a conveyor belt that carries long-term memory, and the hidden state hₜ, the short-term output. Three gates, each a sigmoid layer with values between 0 and 1, control the belt: the forget gate, the input gate and the output gate. Marks: 1 for cell state against hidden state, 1 for three sigmoid gates between 0 and 1.",
      },
      {
        name: "Formulas",
        marks: 3,
        answer:
          "With [hₜ₋₁, xₜ] the stacked input, W weight matrices, b biases, σ the sigmoid and * the elementwise product: fₜ = σ($W_f$·[hₜ₋₁, xₜ] + $b_f$); iₜ = σ(Wᵢ·[hₜ₋₁, xₜ] + bᵢ); C̃ₜ = tanh($W_C$·[hₜ₋₁, xₜ] + $b_C$); Cₜ = fₜ * Cₜ₋₁ + iₜ * C̃ₜ; oₜ = σ(Wₒ·[hₜ₋₁, xₜ] + bₒ); hₜ = oₜ * tanh(Cₜ). In words: the forget gate decides how much old memory to keep, the input gate how much of the candidate to write, the output gate how much to show. Marks: 1 for forget, input and candidate; 1 for the cell update; 1 for output gate and hₜ.",
      },
      {
        name: "Why it keeps long-term dependencies",
        marks: 3,
        answer:
          "The cell update is additive. The old memory is multiplied only by fₜ and a new term is added, with no weight matrix and no tanh on the belt. So ∂Cₜ/∂Cₜ₋₁ = fₜ along the belt. When the network learns fₜ near 1, both the memory and its gradient travel many steps almost unchanged. A plain RNN multiplies by W·tanh′ at every step, usually below 1, so its gradient vanishes. For example, ten steps of 0.9 leave 0.3487 while ten steps of 0.5 leave 0.0010. The input and output gates choose what to write and what to read. Marks: 1 additive update; 1 gradient fₜ near 1; 1 contrast with the RNN and the role of the gates.",
      },
      {
        name: "Worked numeric",
        marks: 1,
        answer:
          "One step with xₜ = 1, hₜ₋₁ = 0.5 and Cₜ₋₁ = 1 and the weights of the second exam item: f = 0.7773, i = 0.7311, C̃ = 0.9051, o = 0.6792, so Cₜ = 1.4390 and hₜ = 0.6068. Mark: Cₜ and hₜ within ±0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "Gates turn the cell state into a protected, additive memory. That is why an LSTM can store a fact for many steps and use it later, where a plain RNN loses it. Mark: links the additive gated cell state to long-term dependencies.",
      },
    ],
    mistakes: [
      "Writing σ(W[h, x]) without the biases b.",
      "Gating the wrong thing: the forget gate multiplies the old cell state, fₜ * Cₜ₋₁, not hₜ₋₁.",
      "Writing hₜ = oₜ * Cₜ. The cell state goes through tanh first.",
      "Using tanh for the three gates. Gates use sigmoid (0 to 1). Only the candidate and the squash of Cₜ use tanh.",
      "Saying it has memory with no mechanism. State the additive update and ∂Cₜ/∂Cₜ₋₁ = fₜ.",
      "Mixing up the two states: Cₜ is the long-term memory, hₜ the short-term output.",
    ],
  },
  data: {
    step: { p: { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 }, x: 1, h: 0.5, c: 1 },
    two: { p: { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 }, xs: [1, -1], h0: 0, c0: 0 },
    stepWorking: [
      { label: "Stack the inputs", caption: "[$h_{t-1}$, $x_t$] = [0.5, 1], hidden part first." },
      {
        label: "Forget, input, candidate, output",
        caption: "f = σ(0.5×0.5 + 1×1) = σ(1.25) = 0.7773; i = σ(1×0.5 + 0.5×1) = σ(1) = 0.7311; C̃ = tanh(1×0.5 + 1×1) = tanh(1.5) = 0.9051; o = σ(0.5×0.5 + 0.5×1) = σ(0.75) = 0.6792.",
      },
      { label: "Cell update", caption: "f * $C_{t-1}$ = 0.7773 × 1 = 0.7773; i * C̃ = 0.7311 × 0.9051 = 0.6617; $C_t$ = 0.7773 + 0.6617 = 1.4390." },
      { label: "Hidden state", caption: "tanh(1.4390) = 0.8935; $h_t$ = 0.6792 × 0.8935 = 0.6068." },
    ],
    twoStepWorking: [
      { label: "t = 1 from h₀ = 0, C₀ = 0", caption: "f = 0.7311, i = 0.6225, C̃ = 0.7616, o = 0.6225; C₁ = 0 + 0.6225×0.7616 = 0.4741; h₁ = 0.6225 × tanh(0.4741) = 0.2748." },
      { label: "t = 2 with x₂ = −1", caption: "[h₁, x₂] = [0.2748, −1]; f = 0.2968, i = 0.4439, C̃ = −0.6201, o = 0.4103; C₂ = 0.2968×0.4741 + 0.4439×(−0.6201) = 0.1407 − 0.2753 = −0.1346; h₂ = 0.4103 × tanh(−0.1346) = −0.0549." },
      { label: "Same weights", caption: "Both steps used the same twelve numbers. A negative input closed the forget gate from 0.7311 to 0.2968 and the candidate turned negative." },
    ],
    slide27: {
      x: [1.0, 0.5],
      h: [0.3, 0.7],
      c: [0.9, 0.4, 0.2],
      Wf: [
        [0.2, -0.3, 0.4, 0.1],
        [-0.5, 0.6, -0.2, 0.8],
        [0.1, -0.4, 0.3, -0.6],
      ],
      bf: [0.0, 0.5, -0.3],
      statedF: [0.1, 0.8, 0.0],
    },
    examTwo: { p: { fh: 1, fx: 1, fb: 0, ih: 0.5, ix: 1, ib: 0, Ch: 1, Cx: 0.5, Cb: 0, oh: 1, ox: 1, ob: 0 }, xs: [1, 2], h0: 0, c0: 0 },
    path: { fs: [0.9, 0.8, 0.9, 0.7], ws: [1.2, 1.2, 1.2, 1.2], slopes: [0.6, 0.5, 0.8, 0.4], longF: 0.9, longSteps: 10, rnnF: 0.5 },
    count: { nx: 10, nh: 64 },
    swappedOrder: "sigmoid(fh*x + fx*h + fb) with the stack order reversed",
    dataflow: {
      reuse: "js/modules/lstm/flows.js (cell flow: lstmStep, toyLstmParams)",
      boxes: [
        { id: "hprev", label: "h_{t-1}", shape: "[n_h]" },
        { id: "x", label: "x_t", shape: "[n_x]" },
        { id: "concat", label: "[h, x]", shape: "[n_h+n_x]" },
        { id: "forget", label: "forget σ", shape: "[n_h]", colourScale: "gate" },
        { id: "input", label: "input σ", shape: "[n_h]", colourScale: "gate" },
        { id: "cand", label: "candidate tanh", shape: "[n_h]" },
        { id: "output", label: "output σ", shape: "[n_h]", colourScale: "gate" },
        { id: "keep", label: "f * C(t−1)", shape: "[n_h]" },
        { id: "write", label: "i * C̃", shape: "[n_h]" },
        { id: "plus", label: "C(t) = keep + write", shape: "[n_h]" },
        { id: "squash", label: "tanh(C_t)", shape: "[n_h]" },
        { id: "show", label: "h(t) = o * tanh(C(t))", shape: "[n_h]" },
      ],
      steps: [
        "Stack the previous hidden state and the new input into one vector, hidden part first.",
        "Four layers read the stacked vector: forget, input, candidate and output.",
        "The forget gate scales the old cell state: only the kept part continues along the belt.",
        "The input gate scales the candidate: only the written part reaches the belt.",
        "The belt adds the kept part and the written part. This is the new cell state $C_t$.",
        "Tanh squashes $C_t$ and the output gate lets through the shown part: that is $h_t$.",
        "$C_t$ and $h_t$ are copied to the next time step, which uses the same weights.",
      ],
    },
    computed: {
      "step.run": "lstmScalarRun(data.step.p, [data.step.x], data.step.h, data.step.c)[0] -> pre, f, i, cand, o, fc, ic, c, tanhC, h",
      "two.run": "lstmScalarRun(data.two.p, data.two.xs, data.two.h0, data.two.c0) -> t = 1 and 2: f, i, cand, o, c, h",
      "slide27.f": "forgetGate(Wf, bf, h, x) -> pre [0.30, 0.97, -0.55], f [0.5744, 0.7251, 0.3659]",
      "slide27.fc": "hadamard(f, c) = [0.5170, 0.2900, 0.0732]",
      "slide27.statedFc": "hadamard(statedF, c) = [0.09, 0.32, 0.0]",
      "examTwo.run": "lstmScalarRun(data.examTwo.p, xs, h0, c0) -> h1 0.2380, c1 0.3378, h2 0.7098, c2 1.0595",
      "path.lstm": "cellPath(fs, 0, fs.length)",
      "path.rnnFactors": "ws[j] * slopes[j]",
      "path.rnn": "cumProd(rnnFactors).at(-1)",
      "path.long": "cumProd(Array(longSteps).fill(longF)).at(-1) and the same with rnnF",
      "count.lstm": "lstmParams(nh, nx, 1) and lstmParams(nh, nx, 2)",
      "count.rnn": "rnnParams(nh, nx, 1)",
      "swapped.f": "sigmoid(fh*x + fx*h + fb) with h and x swapped, from the step weights",
    },
  },
};
