// 3.3.1 Vanishing gradients. Leads into the LSTM. Step = products of per-step factors. Trainer = vanishing-gradient answer.
const T = String.raw;

export const subject = {
  id: "u3-3-1",
  title: "Vanishing gradients",
  theory: [
    {
      label: "Long-term dependencies",
      points: [
        "In “The clouds are in the ___” the clue, clouds, sits 4 words back: an RNN copes.",
        "In “I grew up in France … I speak fluent ___” the clue, France, is far back.",
        "An RNN can link them in theory, but the signal fades.",
        "In practice training is unstable (Hochreiter 1991; Bengio et al. 1994).",
      ],
      figure: "Two sentences with an arc from the clue word to the blank: a short arc for “clouds” in green and a long arc for “France” in red.",
    },
    {
      label: "The gradient is a product",
      points: [
        "Going back one step multiplies the gradient by the tanh slope and by $W_{hh}$.",
        "Going back t − k steps multiplies t − k such factors, one per step between the loss and the early state.",
      ],
      formula: T`\grad{\dfrac{\partial h_t}{\partial h_k}}=\prod_{j=k+1}^{t}\mathrm{diag}\!\left(1-h_j^{2}\right)W_{hh}`,
      inWords: "one factor per step: the tanh slope times the recurrent weight; the gradient across a gap is all those factors multiplied together.",
      figure: "A chain of cells with a factor printed on each backward arrow; a running product under the chain shrinks as the arrows pass.",
      pitfalls: [
        {
          lead: "It is the repeated product, not one layer.",
          text: "Do not blame only the sigmoid. In the RNN the same $W_{hh}$ and a tanh slope are multiplied at every step, so the factor is raised to the power of the gap.",
        },
      ],
    },
    {
      label: "Factors below 1 vanish",
      points: [
        "If every factor is 0.6, five steps leave 0.0778 and ten steps leave 0.0060.",
        "The product falls below 0.01 after 10 steps.",
        "The weights of early steps then barely change, so the network cannot learn long-range links.",
      ],
      figure: "A line chart of 0.6 to the power k for k from 0 to 20 falls toward zero; the 0.01 line is crossed at step 10.",
      pitfalls: [
        {
          lead: "State the gap in your answer.",
          text: "The gradient depends on how many steps lie between the loss and the early state. Say that 0.6 per step leaves 0.0060 after 10 steps, not just that it shrinks.",
        },
      ],
    },
    {
      label: "Factors above 1 explode",
      points: [
        "If every factor is 1.5, ten steps give 57.6650.",
        "Gradients grow exponentially, updates become huge and the loss diverges.",
        "Gradient clipping scales a gradient down when it exceeds a threshold.",
        "The vanishing case has no such simple cure.",
      ],
      figure: "The same chart with a second curve 1.5 to the power k shooting upward, and a horizontal clipping line that caps it.",
      pitfalls: [
        {
          lead: "Vanishing and exploding are different.",
          text: "Factors below 1 shrink the product to zero. Factors above 1 blow it up. Clipping fixes only the exploding case.",
        },
      ],
    },
    {
      label: "Why tanh and sigmoid make it worse",
      points: [
        "The tanh slope 1 − h² is at most 1 and is near 0 when the unit saturates.",
        "The sigmoid slope σ(1 − σ) is at most 0.25.",
        "So the slope factors are usually below 1.",
        "Tanh is still prone to vanishing gradients in long sequences.",
      ],
      figure: "Two slope curves under tanh and sigmoid: tanh peaks at 1, sigmoid at 0.25; shaded saturated zones at the ends show slopes close to zero.",
    },
    {
      label: "What goes wrong",
      points: [
        "Learning is slow, early inputs have almost no influence, and the model underfits.",
        "RNNs end up remembering only recent inputs, and older inputs become less influential over time.",
        "This is why a plain RNN loses a fact from the start of a long sentence.",
      ],
      figure: "A row of word cells shaded by influence on the final output: dark at the end, nearly white at the start.",
    },
    {
      label: "Remedies",
      points: [
        "Gradient clipping handles explosion.",
        "Careful initialisation (Xavier, He) keeps gradients stable.",
        "Skip connections let gradients bypass layers.",
        "Gated cells, LSTM and GRU, change the architecture so memory has a protected path.",
        "Attention and transformers, in Unit 4, remove the long chain altogether.",
      ],
      figure: "A toolbox with five labelled items; the gated-cell item is highlighted and links to the next page.",
    },
    {
      label: "The idea behind the LSTM",
      points: [
        "Give memory a path whose factor is a gate the network can hold near 1, not a weight times a slope.",
        "With f = 0.9, ten steps leave 0.3487.",
        "With f = 0.99, fifty steps leave 0.6050.",
        "The RNN factor 0.6 leaves 0.0060 after ten.",
      ],
      figure: "Three curves over 50 steps: the RNN at 0.6 collapsing, the gate at 0.9 decaying slowly, the gate at 0.99 staying high.",
      pitfalls: [
        {
          lead: "An LSTM can still lose gradient.",
          text: "It keeps the cell-state path near f, which is below 1 whenever the forget gate is partly closed. The cell does not guarantee a gradient of 1.",
        },
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain why the gradient of a vanilla RNN vanishes over long sequences. An RNN has wₕₕ = 0.8 and hidden values h₁ = 0.5, h₂ = −0.4, h₃ = 0.3, h₄ = 0.6. Compute the factor at each step and the product ∂h₄/∂h₀. (10 marks)",
      parts: [
        {
          ask: "Explain why the gradient vanishes over long sequences.",
          marks: 3,
          answer:
            "Backpropagation through time multiplies one factor wₕₕ(1 − h²) per step. The tanh slope 1 − h² is at most 1, so when the weight is not large the factors are below 1. A product of many factors below 1 falls exponentially with the gap, so the gradient reaching early steps is almost zero and they cannot learn.",
        },
        {
          ask: "Compute the tanh slope 1 − h² at each step.",
          marks: 2,
          answer: "1 − 0.5² = 0.75; 1 − (−0.4)² = 0.84; 1 − 0.3² = 0.91; 1 − 0.6² = 0.64.",
        },
        {
          ask: "Compute the factor wₕₕ(1 − h²) at each step.",
          marks: 2,
          answer: "0.8 × 0.75 = 0.6000; 0.8 × 0.84 = 0.6720; 0.8 × 0.91 = 0.7280; 0.8 × 0.64 = 0.5120.",
        },
        {
          ask: "Compute the product ∂h₄/∂h₀.",
          marks: 2,
          answer: "0.6000 × 0.6720 × 0.7280 × 0.5120 = 0.1503. About 85 percent of the gradient is gone after only four steps.",
        },
        {
          ask: "If every factor stayed at 0.6, after how many steps would the product first fall below 0.01?",
          marks: 1,
          answer: "0.6⁹ = 0.0101 and 0.6¹⁰ = 0.0060, so after 10 steps.",
        },
      ],
    },
    {
      prompt: "Explain the vanishing and exploding gradient problems in recurrent networks and list four ways to deal with them. (10 marks)",
      parts: [
        {
          ask: "Define vanishing and exploding gradients and say what causes them.",
          marks: 4,
          answer:
            "In BPTT the gradient across a gap is a product of one factor per step. If the factors are below 1 the product shrinks toward 0 (vanishing): weights barely change and early inputs are not learned. If they are above 1 it grows exponentially (exploding): updates are huge, the loss diverges and NaN values can appear. Saturated tanh and sigmoid units have small slopes, which makes vanishing common.",
        },
        {
          ask: "List four remedies and say what each does.",
          marks: 4,
          answer:
            "Gradient clipping scales a gradient down when it passes a threshold (explosion). Careful weight initialisation such as Xavier or He keeps gradient size stable. Skip connections let the gradient bypass layers. LSTM and GRU give memory a gated, additive path whose factor can stay near 1. Attention and transformers avoid the long chain.",
        },
        {
          ask: "Which remedy is aimed at vanishing gradients in recurrent networks and why?",
          marks: 2,
          answer:
            "The LSTM and the GRU. Their cell update is additive, so the factor along the memory path is a gate value the network can learn to keep near 1, rather than a weight times a tanh slope that is usually below 1.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain the vanishing gradient problem in a vanilla RNN and describe how an LSTM avoids it. Support your answer with the relevant formulas and a small numeric example.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "A vanilla RNN has hₜ = tanh(Wₕₕ hₜ₋₁ + Wₓₕ xₜ + b), with the same weights at every step. Backpropagation through time sends the gradient back through every step. The vanishing gradient problem is that this gradient shrinks toward 0 as it travels back, so early steps cannot be learned.",
      },
      {
        name: "Formula",
        marks: 2,
        answer:
          "The RNN gradient across a gap is ∂hₜ/∂hₖ = ∏ from j = k+1 to t of diag(1 − hⱼ²) Wₕₕ, one factor per step. In the LSTM the cell-state gradient along the belt is ∂Cₜ/∂Cₖ ≈ ∏ fⱼ, a product of forget gates.",
      },
      {
        name: "Why",
        marks: 3,
        answer:
          "Each RNN factor is a weight times the tanh slope 1 − h², and the slope is at most 1. If the factors are below 1 the product falls exponentially with the gap (vanishing); above 1 it grows (exploding). The LSTM replaces the repeated weight-and-tanh with the additive update Cₜ = fₜ * Cₜ₋₁ + iₜ * C̃ₜ. The factor along the belt is then the forget gate, which the network can keep near 1.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Over 4 steps the forget gates 0.9, 0.8, 0.9 and 0.7 multiply to 0.4536. The RNN factors w·(tanh slope), with w = 1.2 and slopes 0.6, 0.5, 0.8 and 0.4, are 0.72, 0.60, 0.96 and 0.48, and they multiply to 0.1991. Over longer gaps the difference grows: ten steps of 0.9 leave 0.3487, ten steps of 0.5 leave 0.0010.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "A product of many factors below 1 vanishes. The LSTM keeps its factor near 1 through the forget gate, so its gradient survives much longer.",
      },
    ],
    mistakes: [
      "Saying the gradient vanishes only because of the sigmoid. In the RNN it is the repeated Wₕₕ and tanh slope factors.",
      "Forgetting that the same weights are used at every step, so the same factor repeats.",
      "Claiming an LSTM can never lose gradient. It keeps the cell-state path near fₜ, which can still be below 1.",
      "Mixing up vanishing (factors below 1) and exploding (factors above 1).",
    ],
  },
  data: {
    factors: { r: 0.6, steps: [5, 10, 20], threshold: 0.01, explode: 1.5, explodeSteps: 10 },
    rnnExam: { whh: 0.8, hs: [0.5, -0.4, 0.3, 0.6] },
    path: { fs: [0.9, 0.8, 0.9, 0.7], ws: [1.2, 1.2, 1.2, 1.2], slopes: [0.6, 0.5, 0.8, 0.4] },
    gates: { f1: 0.9, f2: 0.99, rnn: 0.6, steps: 10, longSteps: 50 },
    computed: {
      "factors.pow": "cumProd(Array(n).fill(r)) for n = 5, 10, 20 from js/core/lstm.js",
      "factors.stepsToFall": "stepsToFall(0.6) = 9.0152, so the first whole step below 0.01 is 10",
      "factors.explode": "cumProd(Array(10).fill(1.5)).at(-1)",
      "rnnExam.slopes": "hs.map(tanhPrime)",
      "rnnExam.factors": "slopes.map(s => whh * s)",
      "rnnExam.product": "cumProd(factors).at(-1)",
      "path.lstm": "cellPath(fs, 0, fs.length)",
      "path.rnnFactors": "ws[j] * slopes[j]",
      "path.rnn": "cumProd(rnnFactors).at(-1)",
      "gates.curves": "gradientCurves({ f, w: 1, slope: rnn, n }) for f = 0.9 and 0.99",
    },
  },
};
