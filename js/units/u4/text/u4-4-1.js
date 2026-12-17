// 4.4.1 The Transformer block. Plain data, no DOM. Numbers in text are listed in data.computed.
// data.dataflow describes the encoder-decoder flow (boxes, packet shapes, captions) and a toy input whose weights are fixed.
const T = String.raw;

const I4 = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
const half = (rows) => rows.map((r) => r.map((x) => x * 0.5));
const toyHeads = [
  { Wq: [[1, 0], [0, 1], [0, 0], [0, 0]], Wk: [[1, 0], [0, 1], [0, 0], [0, 0]], Wv: [[1, 0], [0, 1], [0, 0], [0, 0]] },
  { Wq: [[0, 0], [0, 0], [1, 0], [0, 1]], Wk: [[0, 0], [0, 0], [1, 0], [0, 1]], Wv: [[0, 0], [0, 0], [1, 0], [0, 1]] },
];
const toyFfn = {
  W1: [[1, 0, 0, 0, -1, 0, 0, 0], [0, 1, 0, 0, 0, -1, 0, 0], [0, 0, 1, 0, 0, 0, -1, 0], [0, 0, 0, 1, 0, 0, 0, -1]],
  b1: [0, 0, 0, 0, 0, 0, 0, 0],
  W2: [...half(I4), ...half(I4)],
  b2: [0, 0, 0, 0],
};

export const subject = {
  id: "u4-4-1",
  title: "The Transformer block",
  images: [
    {
      src: "u4/transformer-block.webp",
      alt: "Transformer block drawn from bottom to top, with its equations at the left. The input is layer-normalised, passed through multi-head self-attention, and added back to the input. That sum is layer-normalised again, passed through a feed-forward network, and added back to the un-normalised sum to give the block output. In the equations, the first sum is the input plus attention of the normalised input, and the output is that sum plus the feed-forward network applied to its normalised form.",
      caption: "This drawing normalises before each sub-layer (pre-LN); the text follows the original order, with normalisation after the add. Either way, each sub-layer has a residual connection.",
      source: "transformer.pdf, p. 6 (Figure 7)",
    },
  ],
  theory: [
    {
      label: "Two stacks",
      points: [
        "The original Transformer has an encoder and a decoder, each a stack of N identical layers (N = 6 in 2017).",
        "The encoder reads the source in parallel.",
        "The decoder generates the target one token at a time and reads the encoder's output through cross-attention.",
        "Inputs are embeddings plus positional encodings.",
      ],
      pitfalls: [
        {
          lead: "Another common drawing",
          text: "Some diagrams draw the architecture bottom to top and call the encoder output the encoder memory; classic diagrams put the encoder on the left and the decoder on the right. Same structure.",
        },
      ],
      figure: "Two towers side by side, ENCODER × N and DECODER × N, input rows at the bottom (Source + PE, Shifted target + PE), arrow from the encoder top into every decoder layer, Linear + softmax on top of the decoder.",
    },
    {
      label: "The encoder layer",
      points: [
        "Each encoder layer has two sub-layers: self-attention over all source tokens (no mask), then a position-wise feed-forward network.",
        "Each is wrapped in Add & Norm.",
        "The layer keeps the shape n by $d_{\\mathrm{model}}$, so layers stack.",
      ],
      formula: T`X'=\mathrm{LN}\big(X+\mathrm{MHA}(X)\big),\qquad X''=\mathrm{LN}\big(X'+\mathrm{FFN}(X')\big)`,
      inWords: "attention mixes the tokens, then each token passes through the feed-forward network; each step is added back to its input and normalised.",
      symbols: [
        { sym: "$X$", means: "input to the sub-layer: one row per token" },
        { sym: "$X'$", means: "output of the attention step, after add and normalise" },
        { sym: "$X''$", means: "output of the feed-forward step, the layer's final result" },
        { sym: "$\\mathrm{LN}$", means: "layer normalisation: rescales each token vector to a steady mean and spread" },
        { sym: "$\\mathrm{MHA}$", means: "multi-head attention, which mixes information across tokens" },
        { sym: "$\\mathrm{FFN}$", means: "feed-forward network, applied to each token on its own" },
      ],
      pitfalls: [
        {
          lead: "Another common placement of the norm",
          text: "The formula normalises after each sub-layer (post-LN), as in the 2017 paper. Many modern models normalise before the sub-layer (pre-LN), which trains more stably.",
        },
      ],
      figure: "One layer drawn bottom to top: Self-attention, Add & Norm, Feed-forward, Add & Norm, with a residual arc skipping over each sub-layer.",
    },
    {
      label: "Add and Norm",
      points: [
        "Add is a residual connection: the sub-layer's output is added to its input, so information and gradients can skip the sub-layer.",
        "Norm is layer normalisation, applied to each token over its own numbers.",
        "Take x = [1,2,3,2] and a sub-layer output [1,2,1,0]: the sum is [2,4,4,2], mean 3, variance 1, so the normalised vector is [-1, 1, 1, -1].",
      ],
      formula: T`\mathrm{LN}(z)=\gamma\,\dfrac{z-\mu}{\sqrt{\sigma^{2}+\epsilon}}+\beta,\qquad \mu=\tfrac1d\sum_i z_i,\quad \sigma^{2}=\tfrac1d\sum_i(z_i-\mu)^{2}`,
      inWords: "subtract the token's own mean, divide by its own spread, then (in a real model) rescale with learned γ and β.",
      symbols: [
        { sym: "$\\mathrm{LN}(z)$", means: "layer normalisation of one token vector z" },
        { sym: "$z$", means: "one token's vector" },
        { sym: "$z_i$", means: "the i-th number inside z" },
        { sym: "$\\gamma$", means: "learned scale applied after normalising" },
        { sym: "$\\mu$", means: "mean of the numbers in z" },
        { sym: "$\\sigma^{2}$", means: "variance: average squared distance from the mean" },
        { sym: "$\\epsilon$", means: "tiny constant that keeps the division safe when the variance is near zero" },
        { sym: "$\\beta$", means: "learned shift applied after scaling" },
        { sym: "$d$", means: "number of numbers in z" },
        { sym: "$\\sum_i$", means: "add up the terms over every position i" },
      ],
      pitfalls: [
        {
          lead: "Add means add.",
          text: "The residual connection adds the sub-layer output to its input. It does not concatenate them, and the widths must match.",
        },
      ],
      figure: "A bar chart of z = [2,4,4,2] with its mean line at 3; after normalisation the bars become [-1,1,1,-1] centred on 0.",
    },
    {
      label: "Layer norm and batch norm",
      points: [
        "Layer norm: mean and variance over the numbers of one token.",
        "Batch norm: mean and variance over the batch, one feature at a time.",
        "Layer norm needs no batch and behaves the same in training and generation.",
        "Batch norm keeps running averages for test time and struggles with small batches and varying lengths.",
      ],
      pitfalls: [
        {
          lead: "Layer norm works per token.",
          text: "It normalises across the numbers of one token, never across the batch or across tokens. On a batch of {{lnbN}} tokens with {{lnbD}} numbers each, layer norm computes {{lnbN}} means, one per token, and batch norm computes {{lnbD}}, one per feature.",
        },
      ],
      figure: "A two-row, three-column batch drawn twice: once with each row circled (layer norm), once with each column circled (batch norm), and a criteria table of the two.",
    },
    {
      label: "The feed-forward network",
      points: [
        "The feed-forward network is applied to each token separately with the same weights: widen to $d_{ff}$, keep the positives (ReLU), narrow back to $d_{\\mathrm{model}}$.",
        "Attention mixes tokens; this part transforms each token alone.",
        "For x = [1,2] the hidden vector is [3,2,0] and the output [3.5,2].",
      ],
      formula: T`\mathrm{FFN}(x)=\max(0,\,xW_1+b_1)\,W_2+b_2`,
      inWords: "multiply by W1 and add b1, set negatives to 0, then multiply by W2 and add b2.",
      symbols: [
        { sym: "$\\mathrm{FFN}(x)$", means: "feed-forward network output for one token vector x" },
        { sym: "$x$", means: "one token's vector" },
        { sym: "$W_1, W_2$", means: "learned weight matrices of the first and second layer" },
        { sym: "$b_1, b_2$", means: "learned bias vectors added after each matrix" },
        { sym: "$\\max(0,x)$", means: "keeps positive numbers and sets negatives to zero (ReLU)" },
        { sym: "$h$", means: "hidden vector: the widened row after ReLU" },
        { sym: "$d_{ff}$", means: "width of the hidden layer" },
      ],
      pitfalls: [
        {
          lead: "The feed-forward network does not mix tokens.",
          text: "The same two-layer network is applied to each position on its own. All mixing between tokens happens in attention.",
        },
      ],
      figure: "A single token vector widens into a taller hidden vector (d_ff), negative entries greyed out, then narrows back; the same box repeated at every position with no arrows between positions.",
    },
    {
      label: "The decoder layer",
      points: [
        "A decoder layer has three sub-layers: masked self-attention over the target tokens, cross-attention, then the feed-forward network.",
        "In cross-attention the queries come from the decoder and the keys and values from the encoder memory.",
        "Each sub-layer is wrapped in Add & Norm.",
      ],
      formula: T`Y'=\mathrm{LN}(Y+\mathrm{MaskedMHA}(Y)),
Y''=\mathrm{LN}(Y'+\mathrm{CrossMHA}(Y',H)),
Y'''=\mathrm{LN}(Y''+\mathrm{FFN}(Y''))`,
      inWords: "look at what has been written, then look at the source, then transform each token; add and normalise after each step.",
      symbols: [
        { sym: "$Y$", means: "the decoder's states so far, one row per target token" },
        { sym: "$Y', Y'', Y'''$", means: "outputs after the first, second and third decoder step" },
        { sym: "$\\mathrm{LN}$", means: "layer normalisation: rescales each token vector to a steady mean and spread" },
        { sym: "$\\mathrm{MaskedMHA}$", means: "self-attention that cannot look at future tokens" },
        { sym: "$\\mathrm{CrossMHA}$", means: "attention where queries come from the decoder and keys and values from the encoder" },
        { sym: "$H$", means: "the encoder's output, one row per source token" },
        { sym: "$\\mathrm{FFN}$", means: "feed-forward network, applied to each token on its own" },
      ],
      pitfalls: [
        {
          lead: "Which attention is masked.",
          text: "Encoder self-attention is unmasked. The first decoder attention is causal. Cross-attention has no causal mask because the source is fully known.",
        },
        {
          lead: "Cross-attention reads the encoder's final output.",
          text: "Its keys and values come from the top encoder layer, not from the decoder and not from an intermediate encoder layer.",
        },
      ],
      figure: "One decoder layer bottom to top: Masked self-attention, Add & Norm, Cross-attention (side arrow from Encoder memory, K and V), Add & Norm, Feed-forward, Add & Norm.",
    },
    {
      label: "From vectors to a word",
      points: [
        "The top decoder vector goes through a linear layer to one score per vocabulary word, and softmax turns the scores into next-token probabilities.",
        "The decoder input is the target shifted right by one, so each position predicts the next token.",
        "Training uses the causal mask; generation repeats one step at a time.",
      ],
      figure: "The last decoder row fans out to vocabulary bars; the tallest is highlighted as the next token; the output is appended to the shifted target for the next step.",
    },
    {
      label: "Sizes in the original model",
      points: [
        "The base model uses $d_{\\mathrm{model}}$ = 512, h = 8 heads ($d_k$ = 64), $d_{ff}$ = 2048 and N = 6.",
        "One encoder layer holds 4 · 512 · 512 = 1,048,576 attention weights.",
        "It holds 2 · 512 · 2048 = 2,097,152 feed-forward weights: 3,145,728 in all, ignoring biases.",
        "A decoder layer has a second attention block: 4,194,304.",
      ],
      figure: "Stacked bars for one encoder layer (attention one third, feed-forward two thirds) and one decoder layer (two attention blocks plus feed-forward).",
    },
    {
      label: "Dropout",
      points: [
        "Dropout sets random numbers to zero during training, so the model cannot lean on any single number.",
        "The base model applies it to each sub-layer's output before the Add, and to the embeddings plus positions, with $P$ = {{pDrop}}.",
        "Most implementations scale the kept numbers by $1/(1-P)$ in training, so nothing changes at test time.",
      ],
      figure: "A row of numbers with some crossed out and the rest scaled up.",
    },
    {
      label: "Label smoothing",
      points: [
        "A one-hot target says the right word has probability 1 and every other word 0.",
        "Label smoothing gives the right word $1-\\epsilon_{\\mathrm{ls}}$ and shares $\\epsilon_{\\mathrm{ls}}$ among the other words, with $\\epsilon_{\\mathrm{ls}}$ = {{epsLs}}.",
        "The model is never pushed to full certainty. In the original paper perplexity got worse, but accuracy and BLEU improved.",
      ],
      formula: T`q_i=1-\epsilon_{\mathrm{ls}}\ \text{(right word)},\qquad q_i=\dfrac{\epsilon_{\mathrm{ls}}}{V-1}\ \text{(each other word)}`,
      inWords: "the right word keeps most of the probability and the rest is shared equally by the other words.",
      symbols: [
        { sym: "$q_i$", means: "target probability given to word i in the smoothed answer" },
        { sym: "$\\epsilon_{\\mathrm{ls}}$", means: "smoothing amount: probability taken from the right word (not the layer-norm constant)" },
        { sym: "$V$", means: "vocabulary size, the number of possible words" },
      ],
      figure: "A bar chart of the smoothed target for V = 4 beside the one-hot target.",
    },
    {
      label: "Learning-rate warm-up",
      points: [
        "The learning rate rises linearly for the first warm-up steps ({{baseWarm}} in the original model), then falls in proportion to 1 over the square root of the step.",
        "Small early steps keep training stable while the weights are still random.",
        "The peak comes at the warm-up step.",
      ],
      formula: T`\mathrm{lrate}=d_{\mathrm{model}}^{-1/2}
\times\min\!\big(\mathrm{step}^{-1/2},\ \mathrm{step}\times\mathrm{warmup}^{-3/2}\big)`,
      inWords: "the smaller of a falling curve and a rising line, scaled by one over the square root of the model width.",
      symbols: [
        { sym: "$\\mathrm{lrate}$", means: "the learning rate used at this training step" },
        { sym: "$d_{\\mathrm{model}}$", means: "width of the token vectors" },
        { sym: "$\\min$", means: "take the smaller of the two values" },
        { sym: "$\\mathrm{step}$", means: "how many training steps have run so far" },
        { sym: "$\\mathrm{warmup}$", means: "number of steps during which the rate keeps rising" },
      ],
      figure: "A line that climbs for the warm-up steps, peaks, then decays.",
    },
    {
      label: "Embeddings: scaling and weight tying",
      points: [
        "The embedding lookup is multiplied by $\\sqrt{d_{\\mathrm{model}}}$, which keeps the word signal on a similar scale to the positional encoding.",
        "The decoder's input embedding and the final linear layer before the softmax share one $V \\times d_{\\mathrm{model}}$ matrix: weight tying.",
        "With a {{c.bigVocab}}-word vocabulary and $d_{\\mathrm{model}}$ = {{bigD}}, tying saves {{c.tiedSaved}} numbers.",
      ],
      figure: "One matrix drawn at both the input and the output of the decoder.",
    },
    {
      label: "Remember",
      points: [
        "Encoder layer: self-attention, feed-forward, each with Add & Norm. Decoder layer: masked self-attention, cross-attention, feed-forward.",
        "Attention mixes tokens; the feed-forward network and layer norm work on one token alone.",
        "Add means add, not concatenate. Layer norm is per token; batch norm is per feature.",
        "Training: dropout, label smoothing, warm-up, embeddings times the root of the width, weight tying.",
      ],
      figure: "A short checklist.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-4-1.js.
  // Beware: in a template literal "${{x}}" would start a substitution, so no "$" sits directly before "{{".
  intuition: {
    text: T`Add & Norm first adds the sub-layer's output onto the token, so the token's own numbers stay in the sum: [{{f.lnX.0}}, {{f.lnX.1}}, {{f.lnX.2}}, {{f.lnX.3}}] plus [{{f.lnSub.0}}, {{f.lnSub.1}}, {{f.lnSub.2}}, {{f.lnSub.3}}] gives [{{f.lnSum.0}}, {{f.lnSum.1}}, {{f.lnSum.2}}, {{f.lnSum.3}}]. Then it subtracts the token's own mean, {{lnMean}}, and divides by its own spread. Turn the sub-layer up or down: the sum moves, the result stays centred on zero with variance one.`,
    figure: "A slider for how strongly the sub-layer speaks (a whole number multiplying its output; one is the worked example). A table with one row per number of the token: input, scaled sub-layer output, sum, and the sum after layer normalisation, each with a small bar (grey for the sum, accent for the result, centred on a zero line). Printed lines give the mean and variance of the sum and of the result. Every number is printed. Below it: a choice of layer norm or batch norm over the same two-token batch (the statistics sit in a column or a row), a table comparing the two, and a table of warm-up learning rates by step with the phase named in words.",
  },
  workItOut: {
    kind: "calc",
    question: T`A token has $x$ = {{m.ln.x}} and its sub-layer returns {{m.ln.sub}}. Add them, then layer-normalise the sum with $\gamma$ = 1 and $\beta$ = 0 to four decimals (ignore $\epsilon$). Next, for $x$ = {{m.ffn.x}}, $W_1$ = {{m.ffn.W1}}, $b_1$ = {{m.ffn.b1}}, $W_2$ = {{m.ffn.W2}} and $b_2$ = {{m.ffn.b2}}, find the feed-forward output. Further parts follow.`,
    steps: [
      {
        label: "Add & Norm: add the sub-layer output to the input",
        formula: T`z=x+\mathrm{Sublayer}(x)`,
        inWords: "add the sub-layer output to its input, number by number.",
        calc: T`$x$ = [{{f.lnX.0}}, {{f.lnX.1}}, {{f.lnX.2}}, {{f.lnX.3}}]
sub-layer output = [{{f.lnSub.0}}, {{f.lnSub.1}}, {{f.lnSub.2}}, {{f.lnSub.3}}]
$z = x + \mathrm{Sublayer}(x)$ = [{{f.lnSum.0}}, {{f.lnSum.1}}, {{f.lnSum.2}}, {{f.lnSum.3}}]`,
        why: "Add means add: each number of the input gets the matching number of the output.",
      },
      {
        label: "Add & Norm: find the mean",
        formula: T`\mu=\tfrac1d\sum_i z_i`,
        inWords: "add the token's numbers and divide by how many there are.",
        calc: T`$\mu = \frac{1}{4}(z_1 + z_2 + z_3 + z_4)$ = ({{f.lnSum.0}} + {{f.lnSum.1}} + {{f.lnSum.2}} + {{f.lnSum.3}}) / 4 = {{lnMean}}`,
        why: "The mean is the middle level of this one token's own numbers.",
      },
      {
        label: "Add & Norm: find the variance",
        formula: T`\sigma^{2}=\tfrac1d\sum_i(z_i-\mu)^{2}`,
        inWords: "square each gap from the mean, then average the squares.",
        calc: T`gaps $z - \mu$ = [{{f.lnDev.0}}, {{f.lnDev.1}}, {{f.lnDev.2}}, {{f.lnDev.3}}]
squared gaps = [{{f.lnDevSq.0}}, {{f.lnDevSq.1}}, {{f.lnDevSq.2}}, {{f.lnDevSq.3}}]
$\sigma^{2}$ = ({{f.lnDevSq.0}} + {{f.lnDevSq.1}} + {{f.lnDevSq.2}} + {{f.lnDevSq.3}}) / 4 = {{lnVariance}}`,
        why: "Squaring stops the plus and minus gaps from cancelling, then we average them.",
      },
      {
        label: "Add & Norm: divide the gaps by the spread",
        formula: T`\dfrac{z_i-\mu}{\sqrt{\sigma^{2}+\epsilon}}`,
        inWords: "divide each gap by the spread; epsilon only keeps the division safe.",
        calc: T`$\sigma$ = square root of {{lnVariance}} = {{lnStd}}
$(z - \mu) / \sigma$ = [{{f.lnDev.0}}, {{f.lnDev.1}}, {{f.lnDev.2}}, {{f.lnDev.3}}] / {{lnStd}} = [{{f.lnOut.0}}, {{f.lnOut.1}}, {{f.lnOut.2}}, {{f.lnOut.3}}]
with $\gamma$ = 1 and $\beta$ = 0: 1 · [{{f.lnOut.0}}, {{f.lnOut.1}}, {{f.lnOut.2}}, {{f.lnOut.3}}] + 0 = [{{f.lnOut.0}}, {{f.lnOut.1}}, {{f.lnOut.2}}, {{f.lnOut.3}}]`,
        why: "A tiny $\\epsilon$ under the root keeps the division safe; here it does not show at four decimals.",
      },
      {
        label: "Feed-forward: widen",
        formula: T`xW_1+b_1`,
        inWords: "multiply the token by W1 and add b1.",
        calc: T`$x$ = [{{f.ffnX.0}}, {{f.ffnX.1}}]
$xW_1$ = [{{f.ffnXW1.0}}, {{f.ffnXW1.1}}, {{f.ffnXW1.2}}]
$xW_1 + b_1$ = [{{f.ffnPre.0}}, {{f.ffnPre.1}}, {{f.ffnPre.2}}]`,
        why: "The first weights turn two numbers into a wider row.",
      },
      {
        label: "Feed-forward: keep the positives",
        formula: T`h=\max(0,\,xW_1+b_1)`,
        inWords: "set every negative number to 0 and keep the positive ones.",
        calc: T`$\max(0, xW_1 + b_1)$ = [{{f.ffnHidden.0}}, {{f.ffnHidden.1}}, {{f.ffnHidden.2}}]`,
        why: "ReLU turns every negative number into zero and lets the positive ones pass.",
      },
      {
        label: "Feed-forward: narrow",
        formula: T`hW_2+b_2`,
        inWords: "multiply the hidden row by W2 and add b2.",
        calc: T`$hW_2 + b_2$ = [{{f.ffnHW2.0}}, {{f.ffnHW2.1}}] + [{{f.ffnB2.0}}, {{f.ffnB2.1}}] = [{{f.ffnOut.0}}, {{f.ffnOut.1}}]`,
        why: "The second weights bring the row back to the width of the token.",
      },
      {
        ask: T`Count the weights of one encoder layer, with $d_{\mathrm{model}}$ = {{dModel}} and $d_{ff}$ = {{dFf}}; weights only, no biases.`,
        label: "Sizes: count the weights of one encoder layer",
        formula: T`\text{attention}=4\,d_{\mathrm{model}}^{2},\qquad \text{feed-forward}=2\,d_{\mathrm{model}}\,d_{ff}`,
        inWords: "four square matrices for attention, two rectangular ones for the feed-forward network.",
        calc: T`$d_{\mathrm{model}}$ = {{dModel}}, $d_{ff}$ = {{dFf}} (weights only, no biases)
attention: 4 · {{dModel}} · {{dModel}} = {{c.attnParams}}
feed-forward: 2 · {{dModel}} · {{dFf}} = {{c.ffnParams}}
one encoder layer: {{c.attnParams}} + {{c.ffnParams}} = {{c.encLayerParams}}`,
        why: "Attention has four square matrices; the feed-forward network has two rectangular ones.",
      },
      {
        ask: T`Given token rows {{m.batch.r0}} and {{m.batch.r1}}, normalise token 1 by layer norm and feature 1 by batch norm; ignore $\epsilon$.`,
        label: "Layer norm and batch norm on one batch",
        formula: T`\dfrac{z_i-\mu}{\sigma}`,
        inWords: "layer norm takes the mean and spread over one token's numbers; batch norm takes them over one feature across the batch.",
        calc: T`rows (tokens) = [{{f.batch.0.0}}, {{f.batch.0.1}}, {{f.batch.0.2}}] and [{{f.batch.1.0}}, {{f.batch.1.1}}, {{f.batch.1.2}}]
layer norm, token 1: mean {{lnbMean0}}, variance {{f.lnbVar0}} gives [{{f.lnRow0.0}}, {{f.lnRow0.1}}, {{f.lnRow0.2}}]
batch norm, feature 1: numbers [{{f.batch.0.0}}, {{f.batch.1.0}}], mean {{bnMean0}}, variance {{f.bnVar0}} gives [{{f.bnCol0.0}}, {{f.bnCol0.1}}]`,
        why: "The same numbers are grouped by row for layer norm and by column for batch norm, so they get different means.",
      },
      {
        ask: T`With $d_{\mathrm{model}}$ = {{trDModel}} and warm-up = {{trWarm}} steps, find the learning rate at steps {{lrSteps.0}}, {{lrSteps.1}} and {{lrSteps.2}}.`,
        label: "Warm-up: the learning rate at three steps",
        formula: T`\mathrm{lrate}=d_{\mathrm{model}}^{-1/2}\,\min\!\big(\mathrm{step}^{-1/2},\ \mathrm{step}\times\mathrm{warmup}^{-3/2}\big)`,
        inWords: "take the smaller of the falling curve and the rising line, then scale by the width factor.",
        calc: T`$d_{\mathrm{model}}$ = {{trDModel}}, so $d_{\mathrm{model}}^{-1/2}$ = {{f.lrFactor}}, warm-up = {{trWarm}} steps
step {{lrSteps.0}}: min({{f.lrFall.0}}, {{f.lrRise.0}}) = {{f.lrMin.0}}, times {{f.lrFactor}} = {{f.lrAt.0}}
step {{lrSteps.1}}: min({{f.lrFall.1}}, {{f.lrRise.1}}) = {{f.lrMin.1}}, times {{f.lrFactor}} = {{f.lrAt.1}}
step {{lrSteps.2}}: min({{f.lrFall.2}}, {{f.lrRise.2}}) = {{f.lrMin.2}}, times {{f.lrFactor}} = {{f.lrAt.2}}`,
        why: "Each step takes the smaller of the falling curve and the rising line, so the rate climbs, peaks at the warm-up step, then decays.",
      },
      {
        ask: T`With $V$ = {{lsVocab}} words and smoothing $\epsilon_{\mathrm{ls}}$ = {{epsLs}}, build the smoothed target for a right word.`,
        label: "Label smoothing: the smoothed target",
        formula: T`q_i=1-\epsilon_{\mathrm{ls}},\qquad q_i=\dfrac{\epsilon_{\mathrm{ls}}}{V-1}`,
        inWords: "the right word keeps 1 minus epsilon; the other words share epsilon equally.",
        calc: T`$V$ = {{lsVocab}} words, $\epsilon_{\mathrm{ls}}$ = {{epsLs}}
right word: 1 − {{epsLs}} = {{f.lsTarget.0}}
each other word: {{epsLs}} / ({{lsVocab}} − 1) = {{f.lsTarget.1}}
target = [{{f.lsTarget.0}}, {{f.lsTarget.1}}, {{f.lsTarget.2}}, {{f.lsTarget.3}}]`,
        why: "The right word keeps most of the probability and the other words share the rest equally.",
      },
      {
        ask: T`Scale the embedding {{m.emb}} for $d_{\mathrm{model}}$ = {{trDModel}}. Then find the numbers saved by weight tying, for $V$ = {{c.bigVocab}} and $d_{\mathrm{model}}$ = {{bigD}}.`,
        label: "Embedding scale and weight tying",
        formula: T`\sqrt{d_{\mathrm{model}}}\times\text{embedding},\qquad \text{saved}=V\,d_{\mathrm{model}}`,
        inWords: "multiply the embedding by the root of the width; one shared matrix saves a whole vocabulary-by-width matrix.",
        calc: T`$d_{\mathrm{model}}$ = {{trDModel}}, so $\sqrt{d_{\mathrm{model}}}$ = {{f.sqrtD}}
embedding [{{f.embed.0}}, {{f.embed.1}}, {{f.embed.2}}, {{f.embed.3}}] times {{f.sqrtD}} = [{{f.embedScaled.0}}, {{f.embedScaled.1}}, {{f.embedScaled.2}}, {{f.embedScaled.3}}]
with $V$ = {{c.bigVocab}} and $d_{\mathrm{model}}$ = {{bigD}}: {{c.bigVocab}} · {{bigD}} = {{c.tiedSaved}} numbers saved`,
        why: "Every embedding number is multiplied by the square root of the width, and one matrix replaces two.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "One source token enters the layer as the row [{{f.pass.x.0}}, {{f.pass.x.1}}, {{f.pass.x.2}}, {{f.pass.x.3}}]." },
      { caption: "Two heads read all {{toyN}} source tokens at the same time: head 1 weights [{{f.pass.w1.0}}, {{f.pass.w1.1}}, {{f.pass.w1.2}}] give [{{f.pass.h1out.0}}, {{f.pass.h1out.1}}], and head 2 weights [{{f.pass.w2.0}}, {{f.pass.w2.1}}, {{f.pass.w2.2}}] give [{{f.pass.h2out.0}}, {{f.pass.h2out.1}}]." },
      { caption: "The head outputs are joined side by side and multiplied by the output matrix, so self-attention returns the row [{{f.pass.attn.0}}, {{f.pass.attn.1}}, {{f.pass.attn.2}}, {{f.pass.attn.3}}] for this token." },
      { caption: "A skip connection carries the input past self-attention. Add & Norm adds it back, giving a sum with mean {{f.pass.mean1}} and variance {{f.pass.var1}}, and normalises it to [{{f.pass.an1.0}}, {{f.pass.an1.1}}, {{f.pass.an1.2}}, {{f.pass.an1.3}}]." },
      { caption: "The feed-forward network widens the row to {{toyHidden}} numbers and sets {{pass.zeroed}} negative ones to zero: [{{f.pass.hidden.0}}, {{f.pass.hidden.1}}, {{f.pass.hidden.2}}, {{f.pass.hidden.3}}, {{f.pass.hidden.4}}, {{f.pass.hidden.5}}, {{f.pass.hidden.6}}, {{f.pass.hidden.7}}]." },
      { caption: "The second weights narrow the row back to [{{f.pass.ffn.0}}, {{f.pass.ffn.1}}, {{f.pass.ffn.2}}, {{f.pass.ffn.3}}]." },
      { caption: "A second skip connection and Add & Norm close the layer: the sum has mean {{f.pass.mean2}} and the output row is [{{f.pass.out.0}}, {{f.pass.out.1}}, {{f.pass.out.2}}, {{f.pass.out.3}}]. The same layer repeats N times." },
      { caption: "The decoder layer starts from one target token, token {{decAt}} of {{toyM}}, the row [{{f.decPass.y.0}}, {{f.decPass.y.1}}, {{f.decPass.y.2}}, {{f.decPass.y.3}}]." },
      { caption: "Masked self-attention gives the weights [{{f.decPass.w1.0}}, {{f.decPass.w1.1}}] in head 1 and [{{f.decPass.w2.0}}, {{f.decPass.w2.1}}] in head 2, so later target tokens stay hidden, and returns [{{f.decPass.msa.0}}, {{f.decPass.msa.1}}, {{f.decPass.msa.2}}, {{f.decPass.msa.3}}]." },
      { caption: "Add & Norm adds the token back, giving a sum with mean {{f.decPass.mean1}}, and normalises it to [{{f.decPass.an1.0}}, {{f.decPass.an1.1}}, {{f.decPass.an1.2}}, {{f.decPass.an1.3}}]." },
      { caption: "Cross-attention takes its query from this row and its keys and values from the encoder output. The weights over the {{toyN}} source tokens are [{{f.decPass.xw1.0}}, {{f.decPass.xw1.1}}, {{f.decPass.xw1.2}}] and [{{f.decPass.xw2.0}}, {{f.decPass.xw2.1}}, {{f.decPass.xw2.2}}], and the row becomes [{{f.decPass.xa.0}}, {{f.decPass.xa.1}}, {{f.decPass.xa.2}}, {{f.decPass.xa.3}}]." },
      { caption: "Add & Norm again adds the row back, giving a sum with mean {{f.decPass.mean2}}, and normalises it to [{{f.decPass.an2.0}}, {{f.decPass.an2.1}}, {{f.decPass.an2.2}}, {{f.decPass.an2.3}}]." },
      { caption: "The feed-forward network widens the row to {{toyHidden}} numbers and sets {{decPass.zeroed}} negative ones to zero: [{{f.decPass.hidden.0}}, {{f.decPass.hidden.1}}, {{f.decPass.hidden.2}}, {{f.decPass.hidden.3}}, {{f.decPass.hidden.4}}, {{f.decPass.hidden.5}}, {{f.decPass.hidden.6}}, {{f.decPass.hidden.7}}]." },
      { caption: "The second weights narrow the row back to [{{f.decPass.ffn.0}}, {{f.decPass.ffn.1}}, {{f.decPass.ffn.2}}, {{f.decPass.ffn.3}}]." },
      { caption: "A third Add & Norm closes the layer: the sum has mean {{f.decPass.mean3}} and the output row is [{{f.decPass.out.0}}, {{f.decPass.out.1}}, {{f.decPass.out.2}}, {{f.decPass.out.3}}]." },
    ],
  },
  // Old Check 4.4 mapping: #0 order of encoder sub-layers, #2 what mixes tokens, #3 source of cross-attention keys and values, #1 Add & Norm
  // (now the compute question on another input). #4 (model families) goes to u4-4-2 and #5 (cost of attention against recurrence) to u4-4-3.
  check: [
    {
      q: "What are the sub-layers of one encoder layer, in order?",
      options: [
        "Feed-forward, Add & Norm, self-attention, Add & Norm.",
        "Masked self-attention, cross-attention, feed-forward.",
        "Self-attention, Add & Norm, feed-forward, Add & Norm.",
        "Self-attention, cross-attention, Add & Norm.",
      ],
      answer: 2,
      why: [
        "Not correct: this puts the feed-forward network first. Self-attention comes first, then the feed-forward network, each followed by Add & Norm.",
        "Not correct: masked self-attention and cross-attention belong to the decoder layer, and this list has no Add & Norm after each sub-layer.",
        "Correct: self-attention mixes the tokens, Add & Norm follows, then the feed-forward network, then Add & Norm again.",
        "Not correct: cross-attention reads the encoder memory, so it appears only in the decoder layer. The encoder layer has self-attention and a feed-forward network.",
      ],
    },
    {
      q: "Which part of a Transformer layer mixes information between different tokens?",
      options: [
        "Layer normalisation, because it rescales all the tokens in one step.",
        "Attention. The feed-forward network works on each token separately.",
        "The feed-forward network, because it is the largest part of the layer.",
        "The residual connection, because it adds one vector to another.",
      ],
      answer: 1,
      why: [
        "Not correct: layer normalisation treats each token alone, using that token's own mean and spread. No information moves between tokens.",
        "Correct: attention builds each token's output from the values of many tokens. The feed-forward network, layer normalisation and the residual connection each work on one token alone.",
        "Not correct: size does not decide it. The feed-forward network applies the same two-layer function to each token on its own.",
        "Not correct: the residual connection adds a token's input to that same token's output, so it never moves information from one token to another.",
      ],
    },
    {
      q: "How does layer normalisation differ from batch normalisation?",
      options: [
        "Layer norm uses one token's own numbers; batch norm uses one feature across the batch.",
        "Layer norm uses one feature across the batch; batch norm uses one token's own numbers.",
        "Layer norm has learned scale and shift terms; batch norm has none, so it needs a batch.",
        "Layer norm runs after the softmax; batch norm runs before it, inside the attention scores.",
      ],
      answer: 0,
      why: [
        "Correct: on the batch of {{lnbN}} tokens, layer norm gives token 1 its own mean {{lnbMean0}}; batch norm gives feature 1 the mean {{bnMean0}} of the whole batch. That is why layer norm needs no batch.",
        "Not correct: this swaps them. Batch norm pools one feature over the batch ({{lnbD}} means for {{lnbD}} features); layer norm never looks at the other tokens.",
        "Not correct: both have a learned scale and shift. The difference is which numbers share a mean and a variance, not whether a scale exists.",
        "Not correct: neither runs inside the attention scores. Both rescale vectors, and in the original Transformer layer norm follows each Add.",
      ],
    },
    {
      q: "In the original Transformer decoder, where do the keys and values of cross-attention come from?",
      options: [
        "The output of the decoder's masked self-attention sub-layer.",
        "The embedding table, looked up once for each source token.",
        "The positional encodings added to the target tokens at the input.",
        "The output of the top encoder layer, called the encoder memory.",
      ],
      answer: 3,
      why: [
        "Not correct: the decoder side supplies the queries of cross-attention, not its keys and values.",
        "Not correct: the embedding table only feeds the input of each stack. Cross-attention does not read it.",
        "Not correct: positional encodings are added once, at the input. They are not a source for cross-attention.",
        "Correct: the keys and values come from the encoder's final output, the encoder memory, while the queries come from the decoder.",
      ],
    },
    {
      q: "A token has x = [{{input.x.0}}, {{input.x.1}}, {{input.x.2}}, {{input.x.3}}] and its sub-layer outputs [{{input.sub.0}}, {{input.sub.1}}, {{input.sub.2}}, {{input.sub.3}}]. After Add & Norm (ignore ε, which changes nothing at four decimals; no scale or shift), what is the third number of the result?",
      compute: true,
      options: [
        "Normalise the sub-layer output alone",
        "Divide by the variance, not the spread",
        "Add, subtract the mean, divide by the spread",
        "Subtract the mean and stop",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.noRes}} comes from normalising the sub-layer output alone. Add first, so z = x + sub-layer output, then normalise z.",
        "Not correct: {{f.alt.byVar}} divides the gap by the variance {{f.alt.variance}}. Divide by its square root, the spread {{f.alt.std}}.",
        "Correct: z = [{{f.alt.z.0}}, {{f.alt.z.1}}, {{f.alt.z.2}}, {{f.alt.z.3}}] has mean {{f.alt.mean}} and variance {{f.alt.variance}}, so the third number is ({{f.alt.z.2}} − {{f.alt.mean}}) / {{f.alt.std}} = {{f.alt.out}}.",
        "Not correct: {{f.alt.meanOnly}} stops after subtracting the mean. The gap must still be divided by the spread {{f.alt.std}}.",
      ],
    },
  ],
  exam: [
    {
      prompt: "The Transformer architecture. (10 marks)",
      parts: [
        {
          ask: "Describe the sub-layers of one encoder layer and of one decoder layer, in order.",
          marks: 4,
          answer:
            "1 mark: encoder layer starts with multi-head self-attention, no mask, then Add & Norm. 1 mark: then the position-wise feed-forward network, then Add & Norm. 1 mark: decoder layer starts with masked multi-head self-attention, then Add & Norm. 1 mark: then cross-attention over the encoder output, Add & Norm, feed-forward network, Add & Norm.",
        },
        {
          ask: "Explain the role of the residual connection and layer normalisation.",
          marks: 3,
          answer:
            "1 mark: the residual connection adds a sub-layer's input to its output. 1 mark: so information and gradients can skip the sub-layer, which makes deep stacks easier to train. 1 mark: layer normalisation rescales each token's vector to mean 0 and variance 1, which stabilises training.",
        },
        {
          ask: "Explain the role of the feed-forward network and say how it differs from attention.",
          marks: 3,
          answer:
            "1 mark: the feed-forward network applies the same two-layer network (widen to $d_{\\text{ff}}$, ReLU, narrow to $d_{\\text{model}}$) to each token separately. 1 mark: it adds non-linear capacity. 1 mark: attention mixes information across tokens; the feed-forward network does not.",
        },
      ],
    },
    {
      prompt: "Add & Norm and the feed-forward network by hand. (10 marks)",
      parts: [
        {
          ask: "A token has x = [1,2,3,2] and the sub-layer outputs [1,2,1,0]. Compute the sum x + Sublayer(x) and its mean and variance.",
          marks: 3,
          answer: "1 mark: sum = [2,4,4,2]. 1 mark: mean = 3. 1 mark: variance = ((−1)² + 1² + 1² + (−1)²) / 4 = 1.",
          check: {
            label: "The sum, then its mean and variance (6 numbers)",
            expectedKey: "lnSumStats",
            steps: ["Add the two vectors position by position, then average the four sums.", "The variance is the average of the squared gaps from the mean."],
          },
        },
        {
          ask: "Apply layer normalisation (ignore ε, which changes nothing at four decimals; no γ or β).",
          marks: 2,
          answer: "1 mark: subtract the mean and divide by the spread, √1. 1 mark: (z − 3) / 1 = [−1, 1, 1, −1].",
          check: {
            label: "The layer-normalised token (4 numbers)",
            expectedKey: "lnOut",
            steps: ["Subtract the mean from each sum, then divide each gap by the spread, the square root of the variance."],
          },
        },
        {
          ask: "Compute FFN(x) = max(0, xW1 + b1)W2 + b2 for x = [1,2], W1 = [[1,−1,0],[1,1,−2]], b1 = [0,1,0], W2 = [[1,0],[0,1],[1,1]], b2 = [0.5,0].",
          marks: 5,
          answer:
            "1 mark: xW1 = [3, 1, −4]. 1 mark: plus b1 = [3, 2, −4]. 1 mark: ReLU: [3, 2, 0]. 1 mark: times W2 = [3·1 + 2·0 + 0·1, 3·0 + 2·1 + 0·1] = [3, 2]. 1 mark: plus b2 = [3.5, 2].",
          check: {
            label: "The feed-forward output (2 numbers)",
            expectedKey: "ffnOut",
            steps: ["Compute x W1 plus b1, set the negative numbers to zero, multiply by W2, then add b2."],
          },
        },
      ],
    },
    {
      prompt: "Sizes and parameters. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\text{model}}$ = 512, h = 8 and $d_{\\text{ff}}$ = 2048, give $d_k$ and count the attention weights in one encoder layer ($W_q$, $W_k$, $W_v$, $W_O$, no biases).",
          marks: 4,
          answer: "2 marks: $d_k$ = 512 / 8 = 64. 2 marks: attention weights: 4 · 512 · 512 = 1,048,576.",
          check: {
            label: "Key size, then the attention weights (2 numbers)",
            expectedKey: "dkAttn",
            steps: ["The key size is the model width divided by the number of heads.", "Attention has four square matrices of the model width."],
          },
        },
        {
          ask: "Count the feed-forward weights of one encoder layer (no biases) and the layer total.",
          marks: 3,
          answer: "2 marks: 2 · 512 · 2048 = 2,097,152. 1 mark: total 1,048,576 + 2,097,152 = 3,145,728.",
          check: {
            label: "Feed-forward weights, then the layer total (2 numbers)",
            expectedKey: "ffnLayer",
            steps: ["The feed-forward network has two matrices: model width by feed-forward width, and back.", "Add the attention weights of the layer for the total."],
          },
        },
        {
          ask: "How many weights does one decoder layer have, and why more than an encoder layer?",
          marks: 3,
          answer: "2 marks: 4,194,304 = 2 · 1,048,576 (two attention blocks) + 2,097,152. 1 mark: the decoder has an extra cross-attention block.",
          check: {
            label: "Weights in one decoder layer",
            expectedKey: "decLayerParams",
            steps: ["Count the attention blocks in a decoder layer, then add the feed-forward weights."],
          },
        },
      ],
    },
    {
      prompt: "Normalisation and training details by hand. (10 marks)",
      parts: [
        {
          ask: "A batch of two tokens has the rows [1,2,3] and [5,4,1]. Layer-normalise the first token, then batch-normalise the first feature across the two tokens (ignore ε, which changes nothing at four decimals; no γ or β).",
          marks: 4,
          answer:
            "1 mark: layer norm uses the token's own mean 2 and variance 2/3. 1 mark: first token = [−1.2247, 0, 1.2247]. 1 mark: batch norm uses the first feature [1,5], mean 3 and variance 4. 1 mark: first feature = [−1, 1].",
          check: {
            label: "Layer-normalised first token, then batch-normalised first feature (5 numbers)",
            expectedKey: "lnBnPair",
            steps: ["Layer norm: subtract the token's mean from each of its three numbers, then divide by the square root of its variance.", "Batch norm: take the two numbers of the first feature across the batch, subtract their mean, divide by their spread."],
          },
        },
        {
          ask: "Use the learning-rate schedule with $d_{\\text{model}}$ = {{trDModel}} and {{trWarm}} warm-up steps. Give the rate at steps {{lrSteps.0}}, {{lrSteps.1}} and {{lrSteps.2}}.",
          marks: 3,
          answer:
            "1 mark: the factor is $d_{\\text{model}}^{-1/2}$ = {{f.lrFactor}} and the rate is the factor times min(step^(−1/2), step · warm-up^(−3/2)). 1 mark: step {{lrSteps.0}}: {{f.lrAt.0}}, step {{lrSteps.1}}: {{f.lrAt.1}} (the peak, at the warm-up step). 1 mark: step {{lrSteps.2}}: {{f.lrAt.2}}, back on the falling curve.",
          check: {
            label: "The learning rate at the three steps (3 numbers)",
            expectedKey: "lrAt",
            steps: ["At each step take the smaller of step to the power −1/2 and step times warm-up to the power −3/2.", "Multiply that by the model width to the power −1/2."],
          },
        },
        {
          ask: "Label smoothing with $\\epsilon$ = {{epsLs}} and a vocabulary of {{lsVocab}} words. Write the target when the right word is the first one.",
          marks: 3,
          answer: "1 mark: the right word gets 1 − {{epsLs}} = {{f.lsTarget.0}}. 1 mark: each other word gets {{epsLs}} / ({{lsVocab}} − 1) = {{f.lsTarget.1}}. 1 mark: the four numbers sum to 1.",
          check: {
            label: "The smoothed target (4 numbers)",
            expectedKey: "lsTarget",
            steps: ["The right word keeps 1 minus epsilon.", "Epsilon is shared equally by the other words, so divide it by the vocabulary size minus 1."],
          },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Describe the architecture of the Transformer: the encoder and decoder layers, and the role of residual connections, layer normalisation and the feed-forward network.",
    marks: 10,
    parts: [
      {
        name: "Overview",
        marks: 2,
        answer:
          "The Transformer is a stack of N encoder layers and N decoder layers, built from attention and feed-forward blocks with no recurrence. The encoder reads the source in parallel; the decoder generates the target token by token and reads the encoder through cross-attention. Inputs are embeddings plus positional encodings; the output is a softmax over the vocabulary.",
        earn: "1 mark for encoder and decoder stacks. 1 mark for embeddings plus position in and softmax out.",
      },
      {
        name: "Encoder layer",
        marks: 3,
        tex: T`X'=\mathrm{LN}\big(X+\mathrm{MHA}(X)\big),\qquad X''=\mathrm{LN}\big(X'+\mathrm{FFN}(X')\big)`,
        inWords: "self-attention then feed-forward, each added back to its input and normalised.",
        answer:
          "Multi-head self-attention over all source tokens (no mask), Add & Norm, then a position-wise feed-forward network, Add & Norm. The shape stays n by $d_{\\text{model}}$, so layers stack.",
        earn: "1 mark for self-attention. 1 mark for the feed-forward network. 1 mark for Add & Norm around each.",
      },
      {
        name: "Decoder layer",
        marks: 3,
        answer:
          "Masked (causal) self-attention over the target tokens so the decoder cannot see the future; cross-attention with queries from the decoder and keys and values from the encoder output; then the feed-forward network. Each sub-layer is followed by Add & Norm. A linear layer and softmax at the top give next-token probabilities.",
        earn: "1 mark for masked self-attention. 1 mark for cross-attention with the correct sources of Q, K, V. 1 mark for the feed-forward network and output softmax.",
      },
      {
        name: "Why each part",
        marks: 2,
        answer:
          "Residual connections let information and gradients skip a sub-layer, so deep stacks train. Layer normalisation keeps each token's numbers on a stable scale. The feed-forward network transforms each token alone and adds non-linearity; attention does the mixing between tokens. In the base model $d_{\\text{model}}$ = 512, h = 8, $d_{\\text{ff}}$ = 2048, N = 6.",
        earn: "1 mark for the residual and normalisation reasons. 1 mark for the role of the feed-forward network versus attention.",
      },
    ],
    mistakes: [
      "Drawing cross-attention in the encoder or leaving it out of the decoder.",
      "Saying the encoder uses a causal mask.",
      "Describing Add as concatenation.",
      "Saying layer norm averages over the batch.",
      "Forgetting that the decoder's keys and values for cross-attention come from the encoder output.",
    ],
  },
  data: {
    examples: {
      ln: { x: [1, 2, 3, 2], sub: [1, 2, 1, 0] },
      ffnEx: { x: [[1, 2]], W1: [[1, -1, 0], [1, 1, -2]], b1: [0, 1, 0], W2: [[1, 0], [0, 1], [1, 1]], b2: [0.5, 0] },
      size: { dModel: 512, h: 8, dFf: 2048 },
      // Training details (toy sizes: d_model 4 keeps the hand arithmetic short) and the batch for layer norm against batch norm.
      train: {
        dModel: 4,
        warmup: 4,
        steps: [1, 4, 16],
        curve: [1, 2, 4, 8, 16],
        pDrop: 0.1,
        epsLs: 0.1,
        vocab: 4,
        right: 0,
        modelProbs: [0.7, 0.1, 0.1, 0.1],
        embed: [0.5, -0.25, 0.125, 0.25],
        baseWarm: 4000,
        bigVocab: 32000,
        bigD: 512,
      },
      batch: [[1, 2, 3], [5, 4, 1]],
      toy: {
        n: 3,
        m: 2,
        X: [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 0, 0]],
        Y: [[1, 0, 0, 1], [0, 1, 1, 0]],
        enc: { heads: toyHeads, Wo: I4, ...toyFfn },
        dec: { self: { heads: toyHeads, Wo: I4 }, cross: { heads: toyHeads, Wo: I4 }, ...toyFfn },
      },
    },
    computed: {
      lnSum: "ln.x.map((v, i) => v + ln.sub[i])",
      lnMean: "mean(ln.x.map((v, i) => v + ln.sub[i]))",
      lnVariance: "variance(ln.x.map((v, i) => v + ln.sub[i]))",
      lnOut: "layerNorm(ln.x.map((v, i) => v + ln.sub[i]))",
      ffnHidden: "ffn(ffnEx.x, ffnEx.W1, ffnEx.b1, ffnEx.W2, ffnEx.b2).hidden",
      ffnOut: "ffn(ffnEx.x, ffnEx.W1, ffnEx.b1, ffnEx.W2, ffnEx.b2).output",
      dk: "size.dModel / size.h",
      attnParams: "4 * size.dModel * size.dModel",
      ffnParams: "2 * size.dModel * size.dFf",
      encLayerParams: "4 * size.dModel * size.dModel + 2 * size.dModel * size.dFf",
      decLayerParams: "8 * size.dModel * size.dModel + 2 * size.dModel * size.dFf",
      toyEncoder: "encoderLayer(toy.X, toy.enc)",
      toyEncoderOut: "encoderLayer(toy.X, toy.enc).output",
      toyDecoder: "decoderLayer(toy.Y, encoderLayer(toy.X, toy.enc).output, toy.dec)",
      toyDecoderOut: "decoderLayer(toy.Y, encoderLayer(toy.X, toy.enc).output, toy.dec).output",
    },
    steps: [
      { label: "Residual sum", caption: "Add the sub-layer output [1,2,1,0] to its input [1,2,3,2]: [2,4,4,2].", latex: T`z=x+\mathrm{Sublayer}(x)`, values: ["lnSum"], highlight: "sum bar" },
      { label: "Mean and variance", caption: "Over the four numbers of this one token: mean 3, variance 1.", latex: T`\mu=3,\quad \sigma^{2}=1`, values: ["lnMean", "lnVariance"], highlight: "mean line" },
      { label: "Normalise", caption: "Subtract the mean and divide by the spread: [-1, 1, 1, -1].", latex: T`\mathrm{LN}(z)=(z-\mu)/\sqrt{\sigma^{2}+\epsilon}`, values: ["lnOut"], highlight: "normalised bar" },
      { label: "Feed-forward: widen", caption: "For x = [1,2]: x W1 + b1 = [3, 2, -4]; ReLU gives [3, 2, 0].", latex: T`\max(0,\,xW_1+b_1)`, values: ["ffnHidden"], highlight: "hidden vector" },
      { label: "Feed-forward: narrow", caption: "Multiply by W2 and add b2: the output is [3.5, 2].", latex: T`\mathrm{FFN}(x)=h\,W_2+b_2`, values: ["ffnOut"], highlight: "output vector" },
    ],
    dataflow: {
      toy: { note: "Fixed hand-picked weights: $d_{\\text{model}}$ 4, 2 heads of $d_k$ 2, $d_{\\text{ff}}$ 8, 3 source tokens, 2 target tokens. Editing X or Y re-runs js/core encoderLayer and decoderLayer.", editable: ["toy.X", "toy.Y"] },
      boxes: [
        { id: "src", label: "Source + PE", shape: "[n, $d_{\\text{model}}$]", math: T`X=E(\text{source})+\pos{PE}` },
        { id: "enc-sa", label: "Self-attention", shape: "[n, $d_{\\text{model}}$]", math: T`\mathrm{MHA}(X)` },
        { id: "enc-an1", label: "Add & Norm", shape: "[n, $d_{\\text{model}}$]", math: T`\mathrm{LN}(X+\mathrm{MHA}(X))` },
        { id: "enc-ffn", label: "Feed-forward", shape: "[n, $d_{\\text{model}}$]", math: T`\max(0,xW_1+b_1)W_2+b_2` },
        { id: "enc-an2", label: "Add & Norm", shape: "[n, $d_{\\text{model}}$]", math: T`\mathrm{LN}(X'+\mathrm{FFN}(X'))` },
        { id: "memory", label: "Encoder memory", shape: "[n, $d_{\\text{model}}$]", math: T`H_{\text{enc}}\;\to\;K,\;V` },
        { id: "tgt", label: "Shifted target + PE", shape: "[m, $d_{\\text{model}}$]", math: T`Y=E(\text{target shifted right})+\pos{PE}` },
        { id: "dec-msa", label: "Masked self-attention", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{softmax}(QK^{\top}/\sqrt{d_k}+\mask{M})V` },
        { id: "dec-an1", label: "Add & Norm", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{LN}(Y+\mathrm{MSA}(Y))` },
        { id: "dec-xa", label: "Cross-attention", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{softmax}(Q_dK_e^{\top}/\sqrt{d_k})V_e` },
        { id: "dec-an2", label: "Add & Norm", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{LN}(Y'+\mathrm{CA}(Y'))` },
        { id: "dec-ffn", label: "Feed-forward", shape: "[m, $d_{\\text{model}}$]", math: T`\max(0,xW_1+b_1)W_2+b_2` },
        { id: "dec-an3", label: "Add & Norm", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{LN}(Y''+\mathrm{FFN}(Y''))` },
        { id: "out", label: "Linear + softmax", shape: "[m, vocab]", math: T`\mathrm{softmax}(YW_{\text{vocab}})` },
      ],
      steps: [
        { caption: "The source tokens enter as embeddings plus positional encodings, one row per token.", active: ["src"], packet: { from: "src", to: "enc-sa", shape: "[n, $d_{\\text{model}}$]" } },
        { caption: "Encoder self-attention runs over all source tokens, with no mask.", active: ["enc-sa"], packet: { from: "enc-sa", to: "enc-an1", shape: "[n, $d_{\\text{model}}$]" } },
        { caption: "Add & Norm adds the input back and normalises each token.", active: ["enc-an1"], packet: { from: "enc-an1", to: "enc-ffn", shape: "[n, $d_{\\text{model}}$]" } },
        { caption: "The feed-forward network transforms each token on its own, then Add & Norm closes the layer.", active: ["enc-ffn", "enc-an2"], packet: { from: "enc-an2", to: "memory", shape: "[n, $d_{\\text{model}}$]" } },
        { caption: "After N layers the encoder output becomes the memory that supplies keys and values.", active: ["memory"], packet: { from: "memory", to: "dec-xa", shape: "[n, $d_{\\text{model}}$]" } },
        { caption: "The shifted target tokens enter the decoder as embeddings plus positional encodings.", active: ["tgt"], packet: { from: "tgt", to: "dec-msa", shape: "[m, $d_{\\text{model}}$]" } },
        { caption: "Masked self-attention: each target token reads itself and earlier target tokens only.", active: ["dec-msa", "dec-an1"], packet: { from: "dec-an1", to: "dec-xa", shape: "[m, $d_{\\text{model}}$]" } },
        { caption: "Cross-attention takes queries from the decoder and keys and values from the encoder memory.", active: ["dec-xa", "dec-an2"], packet: { from: "dec-an2", to: "dec-ffn", shape: "[m, $d_{\\text{model}}$]" } },
        { caption: "The feed-forward network and a last Add & Norm finish the decoder layer.", active: ["dec-ffn", "dec-an3"], packet: { from: "dec-an3", to: "out", shape: "[m, $d_{\\text{model}}$]" } },
        { caption: "A linear layer and softmax turn each position's vector into next-token probabilities.", active: ["out"], packet: { from: "out", to: "out", shape: "[m, vocab]" } },
      ],
    },
  },
};
