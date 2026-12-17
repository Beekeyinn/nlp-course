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
      symbols: [
        { sym: "$z$", means: "weighted sum before the activation" },
        { sym: "$\\mathbf{w}$", means: "weight vector, one weight per input" },
        { sym: "$\\mathbf{x}$", means: "input vector" },
        { sym: "$b$", means: "bias, a constant added to the sum" },
        { sym: "$a$", means: "neuron output after the activation" },
        { sym: "$f$", means: "activation function" },
      ],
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
      symbols: [
        { sym: "$\\mathbf{h}$", means: "hidden layer output vector" },
        { sym: "$f$", means: "activation function, applied to each entry" },
        { sym: "$W$", means: "weight matrix" },
        { sym: "$\\mathbf{x}$", means: "input vector" },
        { sym: "$\\mathbf{b}$", means: "bias vector" },
      ],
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
      symbols: [
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$x$", means: "the input number to the function" },
        { sym: "$e$", means: "Euler's number, the base of the natural exponential" },
        { sym: "$\\tanh$", means: "squeezes a number to between −1 and 1" },
        { sym: "$\\mathrm{ReLU}$", means: "rectified linear unit, passes positives and zeroes out negatives" },
        { sym: "$\\max$", means: "the larger of the two values" },
      ],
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
      symbols: [
        { sym: "$L$", means: "loss, how wrong the model is" },
        { sym: "$\\ln$", means: "natural logarithm" },
        { sym: "$p_{\\text{correct}}$", means: "probability the model gave the right answer" },
        { sym: "$W$", means: "weight matrix being trained" },
        { sym: "$\\leftarrow$", means: "replace the left side with the right side" },
        { sym: "$\\eta$", means: "learning rate, the size of each update step" },
        { sym: "$\\dfrac{\\partial L}{\\partial W}$", means: "gradient: how the loss changes as W changes" },
      ],
      figure: "A bar chart of three probabilities; the correct bar's height is turned into a loss bar that grows as the correct bar shrinks.",
      pitfalls: [
        {
          lead: "Cross-entropy uses the correct class only.",
          text: "The loss is −ln of the probability of the right class, not of the largest probability. The same softmax output gives 0.4076 when class 1 is right and 2.4076 when class 3 is.",
        },
        {
          lead: "Gradient descent subtracts.",
          text: "The update moves against the gradient: W ← W − η $\\partial L/\\partial W$. Adding the gradient climbs the loss. A learning rate that is too large can overshoot, and the loss can diverge.",
        },
      ],
    },
    {
      label: "The backward pass",
      points: [
        "Backpropagation runs the chain rule from the loss back to every weight.",
        "Sigmoid output with cross-entropy: δ₂ = ŷ − y = −0.5756.",
        "Output weights: $\\partial L/\\partial W_2$ = δ₂ h = [−0.0574, −0.3479].",
        "Hidden error: send δ₂ back through $W_2$, then times the tanh slope: δ₁ = [−0.5699, 0.3654].",
        "First layer: $\\partial L/\\partial W_1$ = δ₁ $\\mathbf{x}^{\\top}$. A bias gradient is its δ.",
      ],
      formula: T`\delta_2=\hat y-y,\quad \dfrac{\partial L}{\partial W_2}=\delta_2\,\mathbf{h}^{\top},\quad \delta_1=\left(W_2^{\top}\delta_2\right)\odot\left(1-\mathbf{h}^{2}\right),\quad \dfrac{\partial L}{\partial W_1}=\delta_1\,\mathbf{x}^{\top}`,
      inWords: "the output error is prediction minus label; each weight gradient is its layer's error times the input that weight saw; the hidden error is the output error sent back through the weights and scaled by the tanh slope.",
      symbols: [
        { sym: "$\\delta_2$", means: "error at the output layer" },
        { sym: "$\\hat y$", means: "predicted output" },
        { sym: "$y$", means: "true label" },
        { sym: "$\\dfrac{\\partial L}{\\partial W_2}$", means: "gradient of the loss for the output weights" },
        { sym: "$\\mathbf{h}$", means: "hidden layer output vector" },
        { sym: "$^{\\top}$", means: "transpose: swap rows and columns" },
        { sym: "$\\delta_1$", means: "error at the hidden layer" },
        { sym: "$W_2$", means: "output layer weight matrix" },
        { sym: "$\\odot$", means: "entry-by-entry multiplication" },
        { sym: "$1-\\mathbf{h}^{2}$", means: "slope of tanh at the hidden values" },
        { sym: "$\\dfrac{\\partial L}{\\partial W_1}$", means: "gradient of the loss for the hidden weights" },
        { sym: "$\\mathbf{x}$", means: "input vector" },
      ],
      figure: "The 2-2-1 network drawn with arrows reversed: δ₂ at the output, its two weight gradients, then δ₁ at the two hidden neurons with the slope printed beside each.",
      pitfalls: [
        {
          lead: "The error is ŷ − y, not y − ŷ.",
          text: "Reversing it flips every gradient, so the update would climb the loss.",
        },
        {
          lead: "Keep the tanh slope in the hidden error.",
          text: "Without 1 − h² the hidden errors come out as [−0.5756, 0.5756] instead of [−0.5699, 0.3654].",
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
    {
      label: "Remember",
      points: [
        "Neuron: z = w·x + b, then the activation.",
        "A layer is a matrix product plus a bias, then the activation.",
        "Without a non-linearity, stacked layers fold into one.",
        "Cross-entropy is −ln of the correct class's probability.",
        "Backward: δ = ŷ − y, then back through weights and slopes; subtract η times each gradient.",
      ],
    },
  ],
  // New site fields (old site ignores them). {{x}} fills from app/src/subjects/u3-1-2.js.
  intuition: {
    text: T`A neuron adds up its inputs times their weights, plus a bias, to get one number z. For the inputs [{{nx.0}}, {{nx.1}}] it is {{f.nz}}. The activation then squashes z: tanh keeps the answer between −1 and 1 and gives {{f.nTanh}}, sigmoid keeps it between 0 and 1 and gives {{f.nSig}}. Without that bend, stacked layers fold into one: here two layers and the single product matrix both give {{f.twoLayers}}.`,
    figure: "Two number boxes with sliders for the inputs x1 and x2; the weights and bias are fixed and printed. A line shows z = w1 x1 + w2 x2 + b with live numbers. Two small plots, tanh and sigmoid, each carry a dot at z and print the output. Below, a fixed list shows two stacked linear layers, the product matrix and the tanh version side by side.",
  },
  workItOut: {
    kind: "calc",
    question: T`A 2-2-1 network reads $\mathbf{x}$ = {{m.x}}. Hidden layer: $W_1$ = {{m.W1}}, $\mathbf{b}_1$ = {{m.b1}}, tanh. Output layer: $W_2$ = {{m.W2}}, $b_2$ = {{m.b2}}, sigmoid; label {{label}}. Compute the hidden values, the output probability and the cross-entropy loss to four decimals. Trap: add the bias before the activation. Keep full precision; hand products of printed numbers can differ in the last digit.`,
    steps: [
      {
        label: "Write down the input and the weights",
        calc: T`$\mathbf{x}$ = [{{x.0}}, {{x.1}}]
$W_1$ = [[{{W1.0.0}}, {{W1.0.1}}], [{{W1.1.0}}, {{W1.1.1}}]]   $\mathbf{b}_1$ = [{{b1.0}}, {{b1.1}}]
$W_2$ = [[{{W2.0.0}}, {{W2.0.1}}]]   $b_2$ = {{b2.0}}`,
        why: "Each hidden neuron owns one row of the first matrix, and the output neuron owns the row of the second.",
      },
      {
        label: "Hidden pre-activations",
        formula: T`\mathbf{z}_1=W_1\mathbf{x}+\mathbf{b}_1`,
        inWords: "each hidden neuron weighs the inputs with its own row of the matrix, then adds its own bias.",
        calc: T`row 1: {{W1.0.0}}·({{x.0}}) + ({{W1.0.1}})·({{x.1}}) = {{f.pre1.0}}
row 2: {{W1.1.0}}·({{x.0}}) + ({{W1.1.1}})·({{x.1}}) = {{f.pre1.1}}
$\mathbf{z}_1=W_1\mathbf{x}+\mathbf{b}_1$ = [{{f.pre1.0}}, {{f.pre1.1}}] + [{{b1.0}}, {{b1.1}}] = [{{f.a1.0}}, {{f.a1.1}}]`,
        why: "The bias is added to the weighted sum before any activation is applied.",
      },
      {
        label: "Hidden values",
        formula: T`\mathbf{h}=\tanh(\mathbf{z}_1)`,
        inWords: "apply tanh to every pre-activation, one at a time.",
        calc: T`tanh({{f.a1.0}}) = {{f.h1.0}}
tanh({{f.a1.1}}) = {{f.h1.1}}
$\mathbf{h}$ = [{{f.h1.0}}, {{f.h1.1}}]`,
        why: "Tanh squeezes each pre-activation into the range from minus one to one.",
      },
      {
        label: "Output pre-activation",
        formula: T`z_2=W_2\mathbf{h}+b_2`,
        inWords: "weigh the two hidden values with the output row, then add the output bias.",
        calc: T`$z_2=W_2\mathbf{h}+b_2$ = {{W2.0.0}}·({{f.h1.0}}) + ({{W2.0.1}})·({{f.h1.1}}) + ({{b2.0}}) = {{f.zOut}}`,
        why: "The output neuron weighs the two hidden values the same way each hidden neuron weighed the inputs.",
      },
      {
        label: "Output probability",
        formula: T`\hat y=\sigma(z_2)=\dfrac{1}{1+e^{-z_2}}`,
        inWords: "feed the output pre-activation to the sigmoid function to get a probability.",
        calc: T`$\hat y=\dfrac{1}{1+e^{-z_2}}$ = 1 / (1 + $e^{{{f.negZ}}}$) = 1 / (1 + {{f.expNegZ}}) = {{f.y}}`,
        why: "The sign of $z_2$ decides the side: positive gives a probability above one half, negative below it, and zero exactly one half.",
      },
      {
        label: "Cross-entropy loss",
        formula: T`L=-\ln p_{\text{correct}}`,
        inWords: "take the natural log of the probability given to the correct label, then flip the sign.",
        calc: T`label = {{label}}, so $L=-\ln \hat y$ = −ln({{f.y}}) = {{f.loss}}`,
        why: "The loss is the minus log of the probability given to the correct answer, so a probability below one half gives a large loss.",
      },
      {
        label: "Error and gradients at the output",
        ask: T`Now run the backward pass on the same network and label {{label}}: find the output error and the gradients of $W_2$ and $b_2$.`,
        formula: T`\delta_2=\hat y-y,\qquad \dfrac{\partial L}{\partial W_2}=\delta_2\,\mathbf{h}^{\top},\qquad \dfrac{\partial L}{\partial b_2}=\delta_2`,
        inWords: "the output error is the prediction minus the label; the weight gradient is that error times the hidden values it multiplied.",
        calc: T`$\delta_2=\hat y-y$ = {{f.y}} − {{label}} = {{f.back.d2}}
$\partial L/\partial W_2=\delta_2\mathbf{h}^{\top}$ = {{f.back.d2}} × [{{f.h1.0}}, {{f.h1.1}}] = [{{f.back.gW2.0}}, {{f.back.gW2.1}}]
$\partial L/\partial b_2=\delta_2$ = {{f.back.gb2}}`,
        why: "With a sigmoid output and cross-entropy the sigmoid slope cancels, so the error is just the prediction minus the label.",
      },
      {
        label: "Send the error back to the hidden layer",
        ask: T`Then send the error back: find the hidden-layer error and the gradients of $W_1$ and $\mathbf{b}_1$.`,
        formula: T`\delta_1=\left(W_2^{\top}\delta_2\right)\odot\left(1-\mathbf{h}^{2}\right)`,
        inWords: "send the output error back through the output weights, then scale each entry by the tanh slope at that hidden neuron.",
        calc: T`$W_2^{\top}\delta_2$ = [{{W2.0.0}}, {{W2.0.1}}] × {{f.back.d2}} = [{{f.back.dh.0}}, {{f.back.dh.1}}]
slopes $1-h^2$ = [{{f.back.slope.0}}, {{f.back.slope.1}}]
$\delta_1$ = [{{f.back.dh.0}} × {{f.back.slope.0}}, {{f.back.dh.1}} × {{f.back.slope.1}}] = [{{f.back.d1.0}}, {{f.back.d1.1}}]`,
        why: "The error goes back through the same weights it came forward through, then through each tanh slope. Multiplying the printed numbers by hand gives {{f.back.hand.d1.1}} for the second entry; the exact value kept here is {{f.back.d1.1}}.",
      },
      {
        label: "Gradients of the first layer",
        formula: T`\dfrac{\partial L}{\partial W_1}=\delta_1\,\mathbf{x}^{\top},\qquad \dfrac{\partial L}{\partial \mathbf{b}_1}=\delta_1`,
        inWords: "each weight gradient is its neuron's error times the input that weight carried; a bias gradient is the error itself.",
        calc: T`$\partial L/\partial W_1=\delta_1\mathbf{x}^{\top}$
row 1: {{f.back.d1.0}} × [{{x.0}}, {{x.1}}] = [{{f.back.gW1.0.0}}, {{f.back.gW1.0.1}}]
row 2: {{f.back.d1.1}} × [{{x.0}}, {{x.1}}] = [{{f.back.gW1.1.0}}, {{f.back.gW1.1.1}}]
$\partial L/\partial \mathbf{b}_1=\delta_1$ = [{{f.back.gb1.0}}, {{f.back.gb1.1}}]`,
        why: T`Multiplying the printed errors by {{x.1}} gives {{f.back.hand.gW1.0.1}} and {{f.back.hand.gW1.1.1}} for the second column; the exact values kept here are {{f.back.gW1.0.1}} and {{f.back.gW1.1.1}}.`,
      },
      {
        label: "Update the weights",
        ask: T`Update every weight with learning rate $\eta$ = {{eta}}. Then find the new output probability and the new loss.`,
        formula: T`W\leftarrow W-\eta\,\dfrac{\partial L}{\partial W}`,
        inWords: "subtract the learning rate times the gradient from each weight, and the same for every bias.",
        calc: T`$W_2$ = [{{W2.0.0}} − {{eta}}·({{f.back.gW2.0}}), {{W2.0.1}} − {{eta}}·({{f.back.gW2.1}})] = [{{f.back.next.W2.0}}, {{f.back.next.W2.1}}]
$b_2$ = {{b2.0}} − {{eta}}·({{f.back.gb2}}) = {{f.back.next.b2}}
$W_1$ row 1 = [{{W1.0.0}} − {{eta}}·({{f.back.gW1.0.0}}), ({{W1.0.1}}) − {{eta}}·({{f.back.gW1.0.1}})] = [{{f.back.next.W1.0.0}}, {{f.back.next.W1.0.1}}]
$W_1$ row 2 = [{{W1.1.0}} − {{eta}}·({{f.back.gW1.1.0}}), {{W1.1.1}} − {{eta}}·({{f.back.gW1.1.1}})] = [{{f.back.next.W1.1.0}}, {{f.back.next.W1.1.1}}]
$\mathbf{b}_1$ = [{{b1.0}} − {{eta}}·({{f.back.gb1.0}}), {{b1.1}} − {{eta}}·({{f.back.gb1.1}})] = [{{f.back.next.b1.0}}, {{f.back.next.b1.1}}]
new output $\hat y$ = {{f.back.yAfter}}, loss = {{f.back.lossAfter}}, down from {{f.loss}}`,
        why: T`Every weight steps against its gradient, so the output moves toward the label and the loss falls. Updating the printed numbers by hand gives $\hat y$ = {{f.back.hand.yAfter}}, not {{f.back.yAfter}}, because the second $W_2$ entry and some first-layer entries sit exactly halfway between two four-decimal numbers.`,
      },
      {
        label: "Take the activation away",
        ask: T`Remove the activation and the biases. Find $W_2(W_1\mathbf{x})$ and $(W_2W_1)\mathbf{x}$, then the value with tanh between the layers.`,
        formula: T`W_2(W_1\mathbf{x})=(W_2W_1)\mathbf{x}`,
        inWords: "two stacked linear layers give the same answer as one layer whose matrix is their product.",
        calc: T`$W_2W_1$ = [{{f.combined.0.0}}, {{f.combined.0.1}}]
$W_2(W_1\mathbf{x})$ = {{f.twoLayers}}
$(W_2W_1)\mathbf{x}$ = {{f.oneLayer}}
tanh between the layers: {{f.withTanh}}`,
        why: "With no activation and no bias, two layers give the same answer as the one product matrix, so only the activation lets depth add power.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The input is x = [{{x.0}}, {{x.1}}]. The hidden layer has {{nHidden}} tanh neurons and the output layer has {{nOut}} sigmoid neuron." },
      { caption: T`The hidden pre-activation $W_1\mathbf{x}+\mathbf{b}_1$ is [{{f.pre1.0}}, {{f.pre1.1}}] + [{{b1.0}}, {{b1.1}}] = [{{f.a1.0}}, {{f.a1.1}}].` },
      { caption: "Tanh turns each pre-activation into a hidden value: h = [{{f.h1.0}}, {{f.h1.1}}]." },
      { caption: "The output neuron weighs the hidden values: z = {{W2.0.0}}·({{f.h1.0}}) + ({{W2.0.1}})·({{f.h1.1}}) + ({{b2.0}}) = {{f.zOut}}." },
      { caption: "Sigmoid turns z into the probability y = {{f.y}} that the label is {{label}}." },
      { caption: "The correct label is {{label}}, so the loss is −ln({{f.y}}) = {{f.loss}}." },
      { caption: "Backward from the loss: the output error is y − label = {{f.y}} − {{label}} = {{f.back.d2}}, which gives the gradient of the output weights, [{{f.back.gW2.0}}, {{f.back.gW2.1}}]." },
      { caption: "The error goes back through the output weights and the tanh slopes: the hidden errors are [{{f.back.d1.0}}, {{f.back.d1.1}}]." },
      { caption: "Every weight steps against its gradient with a learning rate of {{eta}}: the output moves from {{f.y}} to {{f.back.yAfter}}, and the loss falls from {{f.loss}} to {{f.back.lossAfter}}." },
      // ponytail: four captions = data.train.steps (4). Pinned by hand; a test checks the match.
      { caption: "Repeat the same step from the new weights: a second update takes the loss from {{f.train.losses.1}} to {{f.train.losses.2}}." },
      { caption: "A third update takes the loss to {{f.train.losses.3}}." },
      { caption: "A fourth update takes the loss to {{f.train.losses.4}}." },
      { caption: "A fifth update takes the loss to {{f.train.losses.5}}: the loss keeps falling, but each drop is smaller than the one before." },
    ],
  },
  // Old Check 3.1 mapping: #2 neuron (now the compute question on its own input), #3 why non-linear, #4 cross-entropy.
  // #0 softmax, #1 one-hot against embedding and #5 output layer go to u3-1-1. Two new questions: rows of W, limit for language.
  check: [
    {
      q: T`Why must a feedforward network use a non-linear activation between its layers?`,
      options: [
        "Without it the network could not output a probability.",
        T`Without it two layers act as one, because $W_2(W_1\mathbf{x}) = (W_2W_1)\mathbf{x}$.`,
        "Without it the network could not take a vector as its input.",
        "Without it gradient descent could not compute any update.",
      ],
      answer: 1,
      why: [
        "Not correct: a probability comes from a sigmoid or softmax on the output layer. The activation between layers has a different job: it stops layers folding together.",
        "Correct: stacked matrix products are one matrix product, so extra layers add no power. The non-linearity breaks that, and curved functions become possible.",
        "Not correct: any network takes a vector as input. The activation acts on the hidden values, after the weights have been applied.",
        "Not correct: gradient descent would still run, but it would train a linear model that is no stronger than a single layer.",
      ],
    },
    {
      q: "A classifier gives the correct class a probability of {{ce.p}}. What is the cross-entropy loss, using the natural logarithm?",
      options: [
        "{{f.ce.p}}, the probability read off with no logarithm",
        "{{f.ce.oneMinus}}, one minus the probability of the right class",
        "{{f.ce.loss}}, minus the natural log of that probability",
        "{{f.ce.log10}}, minus the log base 10 of that probability",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.ce.p}} is the probability itself. Cross-entropy takes the minus log of it, so a low probability gives a high loss.",
        "Not correct: {{f.ce.oneMinus}} is the probability of all the other classes together. The loss uses the right class only.",
        "Correct: the loss is −ln of the probability of the right class: −ln({{ce.p}}) = {{f.ce.loss}}.",
        "Not correct: {{f.ce.log10}} uses the base 10 logarithm. Cross-entropy here uses the natural logarithm.",
      ],
    },
    {
      q: T`In $\mathbf{h}=f(W\mathbf{x}+\mathbf{b})$, what does one row of the matrix $W$ hold?`,
      options: [
        "The weights of one neuron, with one weight for each input",
        "The weights from one input to every neuron of the layer",
        "The bias values of the layer, with one bias for each neuron",
        "The activation values of one neuron over many inputs",
      ],
      answer: 0,
      why: [
        "Correct: row j of W multiplies the whole input and, with bias j, gives the sum of neuron j. A layer with {{nHidden}} neurons and {{nIn}} inputs has {{nHidden}} rows and {{nIn}} columns.",
        "Not correct: that describes a column of W. A column says how strongly one input feeds every neuron.",
        "Not correct: the biases sit in the separate vector b, one entry for each neuron, not inside W.",
        "Not correct: activations are the outputs of neurons, collected in h. W holds the learned weights, not outputs.",
      ],
    },
    {
      q: "A feedforward network reads a window of words. Why can it not read a sentence of any length one word at a time?",
      options: [
        "Its activation functions cannot be applied to a sequence of words",
        "Its weights are too few to ever store the words of a long sentence",
        "It cannot be trained when the input changes from one example to the next",
        "Its input has a fixed size and each input is handled with no memory",
      ],
      answer: 3,
      why: [
        "Not correct: an activation works on each number separately, so a sequence is no problem for it. The limit is the fixed input size and the missing memory.",
        "Not correct: a network can be given more weights, but its input still has a fixed length, and nothing carries over from one input to the next.",
        "Not correct: feedforward networks are trained on changing inputs all the time, because each example is a separate pass.",
        "Correct: a window has a fixed length and each pass is independent, so words outside it are lost. Recurrent networks add the missing memory.",
      ],
    },
    {
      q: "A neuron has inputs [{{input.x.0}}, {{input.x.1}}], weights [{{input.w.0}}, {{input.w.1}}] and bias {{input.b}}, with tanh activation. What is its output?",
      compute: true,
      options: [
        "Tanh of the weighted sum, bias left out",
        "Tanh of the weighted sum plus the bias",
        "The weighted sum plus the bias, no activation",
        "Sigmoid of the weighted sum plus the bias",
      ],
      answer: 1,
      why: [
        "Not correct: dropping the bias makes z = {{f.alt.dot}} and tanh({{f.alt.dot}}) = {{f.alt.noBias}}. The bias is added to the weighted sum before the activation.",
        "Correct: z = {{input.w.0}}·({{input.x.0}}) + {{input.w.1}}·({{input.x.1}}) + {{input.b}} = {{f.alt.z}}, and tanh({{f.alt.z}}) = {{f.alt.tanh}}.",
        "Not correct: {{f.alt.z}} stops after the sum and the bias. The activation still has to be applied to it.",
        "Not correct: {{f.alt.sigmoid}} is sigmoid of {{f.alt.z}}. The question asks for tanh, whose output lies between minus one and one.",
      ],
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
            "1 mark: each layer is a matrix product, and two matrix products are one matrix product, W2(W1x) = (W2W1)x, so extra layers add no power. 1 mark: a non-linearity such as tanh lets the network represent curved decision boundaries.",
        },
        {
          ask: "Compute the hidden pre-activations and the hidden values.",
          marks: 3,
          answer:
            "1 mark: W1x = [0.5×1 − 0.25×2, 0.1×1 + 0.3×2] = [0, 0.7]. 1 mark: adding b1 gives a = [0.1, 0.7]. 1 mark: tanh gives h = [0.0997, 0.6044].",
          check: {
            label: "Hidden values after tanh (2 numbers)",
            expectedKey: "h1",
            steps: ["Multiply W1 by x and add b1: a = [{{f.a1.0}}, {{f.a1.1}}].", "Apply tanh to each entry of a."],
          },
        },
        {
          ask: "Compute the output.",
          marks: 3,
          answer:
            "1 mark: z = 1×0.0997 − 1×0.6044 + 0.2 = −0.3047. 1 mark: y = 1 / (1 + $e^{0.3047}$). 1 mark: y = 0.4244.",
          check: {
            label: "Output after sigmoid (1 number)",
            expectedKey: "y",
            steps: ["Multiply W2 by your h and add b2: z = {{f.zOut}}.", "Apply the sigmoid to z."],
          },
        },
        {
          ask: "Compute the cross-entropy loss when the correct label is 1.",
          marks: 2,
          answer: "1 mark: L = −ln y with the label 1, so L = −ln(0.4244) = 0.8571. 1 mark: the model gave the right answer a probability below 0.5, so the loss is large.",
          check: {
            label: "Cross-entropy loss (1 number)",
            expectedKey: "loss",
            steps: ["The correct label is {{label}}, so the loss is the minus natural log of y."],
          },
        },
      ],
    },
    {
      prompt: "A 2-2-1 network reads x = [1, 2]. Hidden layer: W1 = [[0.5, −0.25], [0.1, 0.3]], b1 = [0.1, 0], tanh. Output: W2 = [1, −1], b2 = 0.2, sigmoid. The forward pass gives h = [0.0997, 0.6044] and y = 0.4244. The correct label is 1 and the loss is cross-entropy. Backpropagate the loss: find the output error, the gradients of W2 and b2, the hidden errors and the gradient of W1. (10 marks)",
      parts: [
        {
          ask: "Why is the output error simply y − label for a sigmoid output with cross-entropy loss?",
          marks: 2,
          answer:
            "1 mark: the loss slope and the sigmoid slope multiply, and the sigmoid factor y(1 − y) cancels the 1/(y(1 − y)) of the cross-entropy. 1 mark: what is left is δ₂ = ŷ − y, with no extra slope factor.",
        },
        {
          ask: "Compute the output error δ₂, the gradient of W2 and the gradient of b2.",
          marks: 3,
          answer:
            "1 mark: δ₂ = ŷ − y = 0.4244 − 1 = −0.5756. 1 mark: ∂L/∂W₂ = δ₂ h = [−0.5756×0.0997, −0.5756×0.6044] = [−0.0574, −0.3479]. 1 mark: ∂L/∂b₂ = δ₂ = −0.5756.",
          check: {
            label: "δ₂, the two entries of the W2 gradient, the b2 gradient (4 numbers)",
            expectedKey: "backOut",
            steps: ["The correct label is {{label}} and y = {{f.y}}: δ₂ = y − label.", "Multiply δ₂ by each hidden value h = [{{f.h1.0}}, {{f.h1.1}}]; the bias gradient is δ₂ itself."],
          },
        },
        {
          ask: "Compute the hidden errors δ₁.",
          marks: 3,
          answer:
            "1 mark: send δ₂ back through W2: [1, −1] × (−0.5756) = [−0.5756, 0.5756]. 1 mark: the tanh slopes 1 − h² are [1 − 0.0997², 1 − 0.6044²] = [0.9901, 0.6347]. 1 mark: δ₁ = [−0.5756×0.9901, 0.5756×0.6347] = [−0.5699, 0.3654].",
          check: {
            label: "Hidden errors δ₁ (2 numbers)",
            expectedKey: "backHidden",
            steps: ["Back through W2: [{{f.back.dh.0}}, {{f.back.dh.1}}].", "Multiply each by its tanh slope 1 − h²."],
          },
        },
        {
          ask: "Compute the gradient of W1.",
          marks: 2,
          answer:
            "1 mark: ∂L/∂W₁ = δ₁ xᵀ, so row 1 is −0.5699 × [1, 2] = [−0.5699, −1.1397]. 1 mark: row 2 is 0.3654 × [1, 2] = [0.3654, 0.7307].",
          check: {
            label: "Gradient of W1, row by row (4 numbers)",
            expectedKey: "backW1",
            steps: ["Each row is the hidden error of that neuron times x = [{{x.0}}, {{x.1}}]."],
          },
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
      eta: 0.5,
    },
    collapse: { W2: [[1, -1]], W1: [[0.5, -0.25], [0.1, 0.3]], x: [1, 2] },
    softmax: { logits: [2, 1, 0] },
    // Extra gradient steps after the first one, same net and example: the See it loss plot.
    train: { steps: 4 },
    computed: {
      "neuron.z": "dot(data.neuron.w, data.neuron.x) + data.neuron.b",
      "neuron.tanh": "Math.tanh(neuron.z)",
      "neuron.sigmoid": "sigmoid(neuron.z) from js/core/lstm.js",
      "ffn.a1": "vecAdd(matVec(W1, x), b1) from js/core/lstm.js",
      "ffn.h1": "ffn.a1.map(Math.tanh)",
      "ffn.z2": "vecAdd(matVec(W2, ffn.h1), b2)",
      "ffn.y": "ffn.z2.map(sigmoid)",
      "ffn.loss": "-Math.log(ffn.y[0]) when label is 1",
      "ffn.backward": "ffnBackward(P, x, label) from js/core/ffn.js: d2 = y - label, gW2, gb2, dh = W2^T d2, d1 = dh * (1 - h^2), gW1, gb1",
      "ffn.update": "ffnStep(P, g, eta), then ffnForward: new output and loss",
      "collapse.twoLayers": "matVec(W2, matVec(W1, x)) with no biases",
      "collapse.oneLayer": "matVec(matMul(W2, W1), x)",
      "train.losses": "repeat ffnBackward then ffnStep from the first update; losses[i] is the loss after i updates, losses[0] the start",
      "softmax.probs": "softmax(data.softmax.logits) from js/core/attention.js",
      "softmax.lossClass1": "-Math.log(probs[0])",
      "softmax.lossClass3": "-Math.log(probs[2])",
    },
  },
};
