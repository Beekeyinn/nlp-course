// 3.2.2 Backpropagation through time. Step = scalar RNN, loss 1/2 (h3 - y)^2, numbers from js/core rnnBptt.
const T = String.raw;

export const subject = {
  id: "u3-2-2",
  title: "Backpropagation through time",
  theory: [
    {
      label: "Train by unrolling",
      points: [
        "To train an RNN, unroll it over the sequence, run the forward pass and compute a loss.",
        "Then backpropagate through the unrolled copies; this is backpropagation through time.",
        "The forward graph is x₁ → h₁ → h₂ → h₃ → L.",
        "Gradients flow back along the same arrows.",
      ],
      figure: "A forward chain of three cells with a loss box at the end; a second row of arrows runs right to left carrying gradient values back to each cell.",
    },
    {
      label: "What a shared weight touches",
      points: [
        "The weight W reaches the loss through every hidden state: W → h₁ → h₂ → h₃ → L.",
        "Because the same W sits in every copy, its gradient is the sum of the effect at each time step.",
        "The framework stores the forward activations so the backward pass can reuse them.",
      ],
      figure: "The same weight W is coloured in all three copies; three arrows from it join into the loss, each labelled with its time step.",
    },
    {
      label: "The sum over time",
      points: [
        "With L = L(h₃), $\\partial L/\\partial W$ is a sum of three terms.",
        "The first is the effect at time 3.",
        "The second is the effect at time 2 through h₃.",
        "The third is the effect at time 1 through h₂ and h₃.",
      ],
      formula: T`\grad{\dfrac{\partial L}{\partial W}}=\dfrac{\partial L}{\partial h_3}\dfrac{\partial h_3}{\partial W}+\dfrac{\partial L}{\partial h_3}\dfrac{\partial h_3}{\partial h_2}\dfrac{\partial h_2}{\partial W}+\dfrac{\partial L}{\partial h_3}\dfrac{\partial h_3}{\partial h_2}\dfrac{\partial h_2}{\partial h_1}\dfrac{\partial h_1}{\partial W}`,
      inWords: "add up the effect of W at time 3, plus its effect at time 2, plus its effect at time 1; each older term has one more factor.",
      figure: "Three coloured paths from W to L stack as three bars of increasing length; their sum is the total gradient.",
      pitfalls: [
        {
          lead: "The weight gradient is a sum over time.",
          text: "A shared weight collects one term per step. Using only the last step gives −0.5108 instead of −0.6485 in the example.",
        },
      ],
    },
    {
      label: "One step back",
      points: [
        "Going back one step costs two things: multiply by the tanh slope 1 − h², then by $W_{hh}$.",
        "The quantity $\\delta_t$ is the gradient at the pre-activation.",
        "The weight gradient collects $\\delta_t$ times the state it acted on.",
      ],
      formula: T`\delta_t=\dfrac{\partial L}{\partial h_t}\,(1-h_t^{2}),\qquad \dfrac{\partial L}{\partial h_{t-1}}=W_{hh}^{\top}\delta_t,\qquad \dfrac{\partial L}{\partial W_{hh}}=\sum_{t}\delta_t\,h_{t-1}^{\top}`,
      inWords: "scale the incoming gradient by the tanh slope, pass it back through the recurrent weight, and add delta times the previous state to the weight gradient.",
      figure: "One cell run backwards: the gradient enters at hₜ, shrinks through the tanh slope box, then through Wₕₕ, and leaves at hₜ₋₁.",
      pitfalls: [
        {
          lead: "Do not drop the tanh slope.",
          text: "Each backward step multiplies by 1 − h² as well as $W_{hh}$. Leaving it out makes every backward step too large; the slopes here are 0.42, 0.5004 and 0.6758.",
        },
        {
          lead: "Run the forward pass first.",
          text: "The backward pass needs the stored h values to get the slopes. Compute and keep h₁, h₂, h₃ before starting the backward chain.",
        },
      ],
    },
    {
      label: "Backward numbers",
      points: [
        "Use the three-step RNN from the last page with target y = 0.5 and loss L = ½(h₃ − y)².",
        "Then h₃ = −0.5694 and L = 0.5718.",
        "The backward chain gives $\\partial L/\\partial h_3$ = −1.0694, δ₃ = −0.7227 and $\\partial L/\\partial h_2$ = −0.3613.",
        "It continues with δ₂ = −0.1808, $\\partial L/\\partial h_1$ = −0.0904 and δ₁ = −0.0380.",
      ],
      figure: "The three cells run backwards with the gradient numbers printed on each arrow, shrinking in size from −1.0694 to −0.0380.",
    },
    {
      label: "Gradient and update",
      points: [
        "The weight gradient adds $\\delta_k$ $h_{k-1}$ for each step: 0 at k = 1 because h₀ = 0, −0.1377 at k = 2 and −0.5108 at k = 3.",
        "The sum is $\\partial L/\\partial W_{hh}$ = −0.6485.",
        "With η = 0.1, $W_{hh}$ becomes 0.5 − 0.1×(−0.6485) = 0.5649.",
      ],
      formula: T`W\leftarrow W-\eta\,\dfrac{\partial L}{\partial W}`,
      inWords: "move each weight a small step against its gradient so the loss goes down.",
      figure: "Three bars 0, −0.1377 and −0.5108 stack into one bar of −0.6485; a weight marker moves from 0.5 to 0.5649 and the loss readout drops.",
      pitfalls: [
        {
          lead: "Subtract the gradient.",
          text: "The update is W ← W − η $\\partial L/\\partial W$. A negative gradient therefore raises the weight, as −0.6485 does here.",
        },
      ],
    },
    {
      label: "Truncated BPTT",
      points: [
        "Full BPTT stores every activation and is costly on long sequences.",
        "Truncated BPTT breaks the sequence into short segments and backpropagates within each.",
        "12 steps become 3 segments of 4, with more frequent updates.",
        "It is recommended beyond a few hundred steps.",
      ],
      figure: "A 12-cell chain shown first with one long backward arrow, then cut into three blocks of four with short backward arrows inside each block.",
      pitfalls: [
        {
          lead: "Truncating cuts the gradient, not the state.",
          text: "In truncated BPTT the hidden state still carries forward between segments. Only the backward flow of gradient stops at a segment boundary.",
        },
      ],
    },
    {
      label: "Why long gaps hurt",
      points: [
        "Each step back multiplies by one factor $w_{hh}$(1 − h²).",
        "In the example the three factors are 0.21, 0.2502 and 0.3379, and they multiply to 0.0178.",
        "The gradient falls from −1.0694 at h₃ to −0.0190 at h₀.",
        "This sets up the vanishing gradient problem.",
      ],
      figure: "The backward arrows get visibly thinner step by step, labelled with the three factors and the running product.",
    },
  ],
  exam: [
    {
      prompt: "Explain why BPTT sums gradient terms over all time steps. A scalar RNN has hₜ = tanh(wₕₕ hₜ₋₁ + wₓₕ xₜ) with wₕₕ = 1, wₓₕ = 1, h₀ = 0, inputs x₁ = 1, x₂ = 0 and target y = 0. The loss is L = ½(h₂ − y)². Compute ∂L/∂wₕₕ and update wₕₕ with η = 0.5. (10 marks)",
      parts: [
        {
          ask: "Why does the gradient of wₕₕ add up terms from every time step?",
          marks: 2,
          answer:
            "The same wₕₕ is used at every step and reaches the loss through every hidden state. By the chain rule its gradient is the sum of its effect at each step, one term per copy of the cell.",
        },
        {
          ask: "Run the forward pass and compute the loss.",
          marks: 2,
          answer: "h₁ = tanh(1) = 0.7616; h₂ = tanh(0.7616) = 0.6420. L = ½(0.6420 − 0)² = 0.2061.",
        },
        {
          ask: "Compute ∂L/∂h₂, δ₂, ∂L/∂h₁ and δ₁.",
          marks: 3,
          answer:
            "∂L/∂h₂ = h₂ − y = 0.6420. The tanh slope at step 2 is 1 − 0.6420² = 0.5878, so δ₂ = 0.6420 × 0.5878 = 0.3774. ∂L/∂h₁ = wₕₕ δ₂ = 0.3774. The slope at step 1 is 1 − 0.7616² = 0.4200, so δ₁ = 0.3774 × 0.4200 = 0.1585.",
        },
        {
          ask: "Compute ∂L/∂wₕₕ.",
          marks: 2,
          answer: "∂L/∂wₕₕ = δ₂ h₁ + δ₁ h₀ = 0.3774 × 0.7616 + 0.1585 × 0 = 0.2874.",
        },
        {
          ask: "Update wₕₕ with η = 0.5.",
          marks: 1,
          answer: "wₕₕ ← 1 − 0.5 × 0.2874 = 0.8563.",
        },
      ],
    },
    {
      prompt: "Describe backpropagation through time and truncated BPTT. Say why training an RNN on a long sequence is hard. (10 marks)",
      parts: [
        {
          ask: "Describe BPTT.",
          marks: 4,
          answer:
            "BPTT is backpropagation on the unrolled RNN. The forward pass computes h₁ … $h_T$ and the loss, storing every activation. The backward pass applies the chain rule from the loss back through each copy of the cell: at each step multiply by the tanh slope 1 − h² and by Wₕₕ. Because the weights are shared, the weight gradient is the sum over all steps of δₜ times the previous state. The update is W ← W − η ∂L/∂W.",
        },
        {
          ask: "Describe truncated BPTT and when it is used.",
          marks: 3,
          answer:
            "Truncated BPTT splits a long sequence into short segments and backpropagates only within each segment, for example 12 steps as 3 segments of 4. It cuts memory and time and allows more frequent updates. It is recommended for sequences of more than a few hundred steps. The hidden state still carries across segments; only the gradient is cut.",
        },
        {
          ask: "Why is training on a long sequence hard?",
          marks: 3,
          answer:
            "The gradient to an early step is a product of one factor Wₕₕ(1 − h²) per step. If the factors are below 1 the product vanishes, so early inputs cannot be learned. If they are above 1 it explodes. Full BPTT is also slow and memory-hungry because every activation is stored and the steps cannot run in parallel.",
        },
      ],
    },
  ],
  data: {
    rnn: { p: { whh: 0.5, wxh: 1, b: 0 }, xs: [1, 0.5, -1], h0: 0, y: 0.5, eta: 0.1 },
    exam: { p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0], h0: 0, y: 0, eta: 0.5 },
    truncated: { steps: 12, segment: 4 },
    computed: {
      "rnn.bptt": "rnnBptt(scalarRnn(data.rnn.p), xs as vectors, [h0], [y]) -> steps, loss, dh, da, terms, gWhh, gWxh, gb",
      "rnn.factors": "whh * steps[k].slope for k = 1..3 (0.21, 0.2502, 0.3379) and their product",
      "rnn.update": "whh - eta * gWhh; wxh - eta * gWxh; b - eta * gb; loss after the update from a second rnnBptt",
      "exam.bptt": "rnnBptt(scalarRnn(data.exam.p), xs as vectors, [h0], [y])",
      "exam.update": "whh - eta * gWhh",
      "truncated.segments": "steps / segment",
    },
  },
};
