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
      formula: T`\mathrm{LN}(z)=\dfrac{z-\mu}{\sqrt{\sigma^{2}+\epsilon}}\;(\cdot\gamma+\beta),\qquad \mu=\tfrac1d\sum_i z_i,\quad \sigma^{2}=\tfrac1d\sum_i(z_i-\mu)^{2}`,
      inWords: "subtract the token's own mean, divide by its own spread, then (in a real model) rescale with learned γ and β.",
      pitfalls: [
        {
          lead: "Add means add.",
          text: "The residual connection adds the sub-layer output to its input. It does not concatenate them, and the widths must match.",
        },
        {
          lead: "Layer norm works per token.",
          text: "It normalises across the numbers of one token, not across the batch or across tokens.",
        },
      ],
      figure: "A bar chart of z = [2,4,4,2] with its mean line at 3; after normalisation the bars become [-1,1,1,-1] centred on 0.",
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
      formula: T`Y'=\mathrm{LN}(Y+\mathrm{MaskedMHA}(Y)),\;\;Y''=\mathrm{LN}(Y'+\mathrm{CrossMHA}(Y',H)),\;\;Y'''=\mathrm{LN}(Y''+\mathrm{FFN}(Y''))`,
      inWords: "look at what has been written, then look at the source, then transform each token; add and normalise after each step.",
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
  ],
  exam: [
    {
      prompt: "The Transformer architecture. (10 marks)",
      parts: [
        {
          ask: "Describe the sub-layers of one encoder layer and of one decoder layer, in order.",
          marks: 4,
          answer:
            "Encoder layer: multi-head self-attention (no mask), Add & Norm, position-wise feed-forward network, Add & Norm. Decoder layer: masked multi-head self-attention, Add & Norm, cross-attention over the encoder output, Add & Norm, feed-forward network, Add & Norm.",
        },
        {
          ask: "Explain the role of the residual connection and layer normalisation.",
          marks: 3,
          answer:
            "The residual connection adds a sub-layer's input to its output, so information and gradients can skip the sub-layer, which makes deep stacks easier to train. Layer normalisation rescales each token's vector to mean 0 and variance 1, which stabilises training.",
        },
        {
          ask: "Explain the role of the feed-forward network and say how it differs from attention.",
          marks: 3,
          answer:
            "The feed-forward network applies the same two-layer network (widen to $d_{\\text{ff}}$, ReLU, narrow to $d_{\\text{model}}$) to each token separately, adding non-linear capacity. Attention mixes information across tokens; the feed-forward network does not.",
        },
      ],
    },
    {
      prompt: "Add & Norm and the feed-forward network by hand. (10 marks)",
      parts: [
        {
          ask: "A token has x = [1,2,3,2] and the sub-layer outputs [1,2,1,0]. Compute the sum x + Sublayer(x) and its mean and variance.",
          marks: 3,
          answer: "Sum = [2,4,4,2]. Mean = 3. Variance = ((−1)² + 1² + 1² + (−1)²) / 4 = 1.",
        },
        {
          ask: "Apply layer normalisation (take ε = 0, no γ or β).",
          marks: 2,
          answer: "(z − 3) / √1 = [−1, 1, 1, −1].",
        },
        {
          ask: "Compute FFN(x) = max(0, xW1 + b1)W2 + b2 for x = [1,2], W1 = [[1,−1,0],[1,1,−2]], b1 = [0,1,0], W2 = [[1,0],[0,1],[1,1]], b2 = [0.5,0].",
          marks: 5,
          answer: "xW1 = [3, 1, −4]; plus b1 = [3, 2, −4]; ReLU: [3, 2, 0]. Times W2: [3·1 + 2·0 + 0·1, 3·0 + 2·1 + 0·1] = [3, 2]; plus b2: [3.5, 2].",
        },
      ],
    },
    {
      prompt: "Sizes and parameters. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\text{model}}$ = 512, h = 8 and $d_{\\text{ff}}$ = 2048, give $d_k$ and count the attention weights in one encoder layer ($W_q$, $W_k$, $W_v$, $W_O$, no biases).",
          marks: 4,
          answer: "$d_k$ = 512 / 8 = 64. Attention weights: 4 · 512 · 512 = 1,048,576.",
        },
        {
          ask: "Count the feed-forward weights of one encoder layer (no biases) and the layer total.",
          marks: 3,
          answer: "2 · 512 · 2048 = 2,097,152. Total 1,048,576 + 2,097,152 = 3,145,728.",
        },
        {
          ask: "How many weights does one decoder layer have, and why more than an encoder layer?",
          marks: 3,
          answer: "4,194,304 = 2 · 1,048,576 (two attention blocks) + 2,097,152. The decoder has an extra cross-attention block.",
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
        { id: "dec-an1", label: "Add & Norm", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{LN}(Y+\cdot)` },
        { id: "dec-xa", label: "Cross-attention", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{softmax}(Q_dK_e^{\top}/\sqrt{d_k})V_e` },
        { id: "dec-an2", label: "Add & Norm", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{LN}(Y'+\cdot)` },
        { id: "dec-ffn", label: "Feed-forward", shape: "[m, $d_{\\text{model}}$]", math: T`\max(0,xW_1+b_1)W_2+b_2` },
        { id: "dec-an3", label: "Add & Norm", shape: "[m, $d_{\\text{model}}$]", math: T`\mathrm{LN}(Y''+\cdot)` },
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
