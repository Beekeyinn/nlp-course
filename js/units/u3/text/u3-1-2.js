// 3.1.2 Feedforward networks. Step = one forward pass of a 2-2-1 net; exam = same net, cross-entropy.
const T = String.raw;

export const subject = {
  id: "u3-1-2",
  title: "Feedforward networks",
  theory: [
    {
      label: "One neuron",
      points: [
        "A neuron takes a weighted sum of its inputs plus a bias, then applies an activation.",
        "With inputs [1, 2], weights [0.5, −0.25] and bias 0.1 the sum is 0.1.",
        "Tanh turns the sum into 0.0997 and sigmoid into 0.5250.",
        "The bias is added before the activation: one bias per neuron, not one per input.",
      ],
      formula: T`z=\mathbf{w}\cdot\mathbf{x}+b,\qquad a=f(z)`,
      inWords: "multiply each input by its weight, add them up with the bias, then squash the result with the activation f.",
      figure: "Two input arrows with weights 0.5 and −0.25 meet in a circle that adds 0.1; the sum 0.1 passes through a tanh curve and exits as 0.0997.",
      pitfalls: [
        {
          lead: "The bias is added before the activation.",
          text: "Compute z = w·x + b first, then apply f. One bias per neuron, not one per input.",
        },
      ],
    },
    {
      label: "A layer",
      points: [
        "A layer is many neurons side by side.",
        "Each neuron's weights sit in one row of a matrix W, so the whole layer becomes one matrix product.",
        "A layer with 2 inputs and 2 neurons has a 2 by 2 matrix and 2 biases: 6 learned numbers.",
      ],
      formula: T`\mathbf{h}=f(W\mathbf{x}+\mathbf{b})`,
      inWords: "multiply the input vector by the weight matrix, add the bias vector, then apply the activation to every entry.",
      figure: "A 2 by 2 grid of weights multiplies a 2-entry column; the two outputs light up as two neurons.",
    },
    {
      label: "A feedforward network",
      points: [
        "Layers are chained: input, hidden, output.",
        "Information moves one way and there are no loops.",
        "For x = [1, 2], a 2-2-1 network with tanh hidden units gives hidden values [0.0997, 0.6044].",
        "The sigmoid output is 0.4244.",
      ],
      figure: "Three columns of circles joined by arrows; numbers appear on the hidden and output circles from left to right as the pass proceeds.",
    },
    {
      label: "Why the activation matters",
      points: [
        "Without a non-linear activation, two layers collapse into one, because W2(W1x) = (W2W1)x.",
        "With the example weights and no biases both routes give −0.7.",
        "Non-linearity is what lets extra depth add power.",
      ],
      figure: "Two stacked linear layers fold into a single layer with product matrix [0.4, −0.55]; a tanh layer between them stops the fold.",
      pitfalls: [
        {
          lead: "Do not skip the non-linearity.",
          text: "Stacked linear layers equal one linear layer. A deep network without activations is no more powerful than a single layer.",
        },
      ],
    },
    {
      label: "Common activations",
      points: [
        "Tanh has output range −1 to 1, is zero-centred and has a stronger gradient near zero.",
        "Sigmoid has range 0 to 1, is not zero-centred and saturates at the extremes.",
        "ReLU is max(0, x).",
        "The sigmoid slope is at most 0.25 and the tanh slope at most 1.",
      ],
      formula: T`\sigma(x)=\dfrac{1}{1+e^{-x}},\qquad \tanh(x)=\dfrac{e^{x}-e^{-x}}{e^{x}+e^{-x}},\qquad \mathrm{ReLU}(x)=\max(0,x)`,
      inWords: "sigmoid squeezes to between 0 and 1, tanh squeezes to between −1 and 1, and ReLU zeroes out negatives.",
      figure: "Three curves on one axis: sigmoid in blue, tanh in orange, ReLU in green, with their steepest slopes marked 0.25, 1 and 1.",
    },
    {
      label: "Loss and learning",
      points: [
        "For a classifier, use softmax and cross-entropy.",
        "The loss is the negative log of the probability given to the correct class.",
        "With probabilities [0.6652, 0.2447, 0.0900] the loss is 0.4076 if class 1 is correct and 2.4076 if class 3 is.",
        "Gradient descent then updates W ← W − η $\\partial L/\\partial W$.",
      ],
      formula: T`L=-\ln p_{\text{correct}},\qquad W\leftarrow W-\eta\,\dfrac{\partial L}{\partial W}`,
      inWords: "punish the model by the minus log of the chance it gave the right answer, then nudge each weight against its gradient by a step of size eta.",
      figure: "A bar chart of three probabilities; the correct bar's height is turned into a loss bar that grows as the correct bar shrinks.",
      pitfalls: [
        {
          lead: "Cross-entropy uses the correct class only.",
          text: "The loss is −ln of the probability of the right class, not of the largest probability. The same softmax output gives 0.4076 when class 1 is right and 2.4076 when class 3 is.",
        },
        {
          lead: "Gradient descent subtracts.",
          text: "The update moves against the gradient: W ← W − η $\\partial L/\\partial W$. Adding the gradient climbs the loss. A learning rate that is too large overshoots and the loss diverges.",
        },
      ],
    },
    {
      label: "The limit for language",
      points: [
        "A feedforward network has a fixed input size and no memory: each input is processed independently.",
        "A window of words gives only limited context.",
        "The weights are not shared across positions.",
        "These limits lead to recurrent networks.",
      ],
      figure: "A fixed window moves over a sentence and loses the word that lies just outside it.",
    },
  ],
  exam: [
    {
      prompt: "Explain why a feedforward network needs a non-linear activation. A 2-2-1 network reads x = [1, 2]. Hidden layer: W1 = [[0.5, −0.25], [0.1, 0.3]], b1 = [0.1, 0], tanh. Output: W2 = [1, −1], b2 = 0.2, sigmoid. Compute the forward pass and the cross-entropy loss if the correct label is 1. (10 marks)",
      parts: [
        {
          ask: "Why does the network need a non-linear activation?",
          marks: 2,
          answer:
            "Without it, each layer is a matrix product, and two matrix products are one matrix product: W2(W1x) = (W2W1)x. Extra layers would add no power. A non-linearity such as tanh lets the network represent curved decision boundaries.",
        },
        {
          ask: "Compute the hidden pre-activations and the hidden values.",
          marks: 3,
          answer:
            "W1x = [0.5×1 − 0.25×2, 0.1×1 + 0.3×2] = [0, 0.7]. Adding b1 gives a = [0.1, 0.7]. Tanh gives h = [0.0997, 0.6044].",
        },
        {
          ask: "Compute the output.",
          marks: 3,
          answer:
            "z = 1×0.0997 − 1×0.6044 + 0.2 = −0.3047. Sigmoid gives y = 1 / (1 + $e^{0.3047}$) = 0.4244.",
        },
        {
          ask: "Compute the cross-entropy loss when the correct label is 1.",
          marks: 2,
          answer: "L = −ln(0.4244) = 0.8571. The model gave the right answer a probability below 0.5, so the loss is large.",
        },
      ],
    },
  ],
  data: {
    neuron: { x: [1, 2], w: [0.5, -0.25], b: 0.1 },
    ffn: {
      x: [1, 2],
      W1: [
        [0.5, -0.25],
        [0.1, 0.3],
      ],
      b1: [0.1, 0],
      W2: [[1, -1]],
      b2: [0.2],
      label: 1,
    },
    collapse: { W2: [[1, -1]], W1: [[0.5, -0.25], [0.1, 0.3]], x: [1, 2] },
    softmax: { logits: [2, 1, 0] },
    computed: {
      "neuron.z": "dot(data.neuron.w, data.neuron.x) + data.neuron.b",
      "neuron.tanh": "Math.tanh(neuron.z)",
      "neuron.sigmoid": "sigmoid(neuron.z) from js/core/lstm.js",
      "ffn.a1": "vecAdd(matVec(W1, x), b1) from js/core/lstm.js",
      "ffn.h1": "ffn.a1.map(Math.tanh)",
      "ffn.z2": "vecAdd(matVec(W2, ffn.h1), b2)",
      "ffn.y": "ffn.z2.map(sigmoid)",
      "ffn.loss": "-Math.log(ffn.y[0]) when label is 1",
      "collapse.twoLayers": "matVec(W2, matVec(W1, x)) with no biases",
      "collapse.oneLayer": "matVec(matMul(W2, W1), x)",
      "softmax.probs": "softmax(data.softmax.logits) from js/core/attention.js",
      "softmax.lossClass1": "-Math.log(probs[0])",
      "softmax.lossClass3": "-Math.log(probs[2])",
    },
  },
};
