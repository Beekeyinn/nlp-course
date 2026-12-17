// 5.2.3 T5 and LLaMA. Plain data, no DOM. Numbers: js/core/lm.js modelParams, rmsNorm, rope; js/core/attention.js layerNorm.
const T = String.raw;

export const subject = {
  id: "u5-2-3",
  title: "T5 and LLaMA",
  theory: [
    {
      label: "Three families",
      points: [
        "Transformers are sorted by which parts of the original design they keep.",
        "Encoder-only (BERT): bidirectional, good for classification and retrieval.",
        "Decoder-only (GPT, LLaMA): causal, predicts the next token.",
        "Encoder-decoder (T5): an encoder reads the input, a decoder writes the output with cross-attention.",
      ],
      pitfalls: [
        { lead: "T5 is encoder-decoder, not decoder-only.", text: "Its decoder cross-attends to the encoder's output. GPT and LLaMA have no encoder and no cross-attention." },
      ],
      figure: "Three block diagrams side by side: encoder only, decoder only, encoder plus decoder joined by a cross-attention arrow; each labelled with its example model.",
    },
    {
      label: "T5: everything is text to text",
      points: [
        "T5 casts every task as text in, text out, marked by a prefix.",
        "The input “translate English to German: That is good.” produces “Das ist gut.”",
        "Classification, summarisation and question answering use the same model, loss and hyperparameters.",
        "The encoder reads all input; the decoder writes the answer.",
      ],
      pitfalls: [
        { lead: "T5 uses a task prefix.", text: "The prefix is part of the input text, so one model serves many tasks. Without it the model does not know which task you want." },
      ],
      figure: "Three input strings with different prefixes (translate, summarise, answer) entering one box and three output strings leaving it.",
    },
    {
      label: "T5 pretraining: span corruption",
      points: [
        "T5 replaces whole spans of text with sentinel tokens.",
        "The decoder is trained to output the missing spans in order.",
        "Targets are short because they hold only the dropped spans. Raffel et al. (2020) found span corruption slightly more computationally efficient than their baseline of corrupting tokens independently, because of the shorter targets; input and target both stay plain text.",
      ],
      figure: "A sentence with two spans replaced by sentinels A and B on the encoder side, and the target strip A span1 B span2 on the decoder side.",
    },
    {
      label: "LLaMA: an open decoder-only family",
      points: [
        "LLaMA is a decoder-only family released by Meta in 2023, trained on publicly available data, with weights released under a licence.",
        "It follows the GPT recipe with three updates: RMSNorm instead of LayerNorm, rotary position embeddings (RoPE), and SwiGLU in the feed-forward layer.",
      ],
      pitfalls: [
        { lead: "Open weights are not open source in every sense.", text: "LLaMA released weights under a licence. Say released weights, and do not claim that every right to use or share them is free." },
      ],
      figure: "A GPT block with three labelled swaps highlighted: norm, position, feed-forward.",
    },
    {
      label: "RMSNorm against LayerNorm",
      points: [
        "RMSNorm divides a vector by its root-mean-square and does not subtract the mean.",
        "For x = [3, 4] the root-mean-square is 3.5355, so RMSNorm gives [0.8485, 1.1314].",
        "LayerNorm subtracts the mean 3.5 first and divides by the standard deviation 0.5, giving [-1, 1] to four decimals.",
      ],
      formula: T`\text{RMSNorm}(x)=\dfrac{x}{\sqrt{\tfrac1d\sum_i x_i^2+\epsilon}}
\text{LayerNorm}(x)=\dfrac{x-\mu}{\sigma}`,
      inWords: "rescale the vector so its average size is 1, without shifting its centre. LayerNorm centres it first, then divides by the standard deviation.",
      symbols: [
        { sym: "$x$", means: "the vector of numbers to normalise, one token" },
        { sym: "$x_i$", means: "entry i of x" },
        { sym: "$i$", means: "entry position, from 1 to d" },
        { sym: "$d$", means: "number of entries in x, the width of a token vector" },
        { sym: "$\\epsilon$", means: "tiny constant that keeps the division safe" },
        { sym: "$\\mu$", means: "mean of the entries; LayerNorm subtracts it, RMSNorm does not" },
        { sym: "$\\sigma$", means: "standard deviation of the entries; LayerNorm divides by it" },
      ],
      pitfalls: [
        { lead: "RMSNorm skips the mean.", text: "It rescales only, so the vector keeps its direction; LayerNorm centres and then rescales. The outputs differ." },
      ],
      figure: "The vector [3, 4] drawn as a point; RMSNorm moves it along its own direction, LayerNorm moves it to [-1, 1].",
    },
    {
      label: "RoPE: position as a rotation",
      points: [
        "RoPE rotates each pair of query and key numbers by an angle proportional to the position.",
        "For the pair [1, 0] at position 1 with unit frequency, the rotation by 1 radian gives [cos 1, sin 1] = [0.5403, 0.8415].",
        "The query-key dot product then depends only on the distance m - n.",
      ],
      formula: T`\text{RoPE}(u,p)=\begin{bmatrix}\cos p\theta&-\sin p\theta\\ \sin p\theta&\cos p\theta\end{bmatrix}u\\
s=\mathrm{RoPE}(q,m)\cdot\mathrm{RoPE}(k,n)`,
      inWords: "position becomes an angle: rotating the query by m and the key by n leaves only the angle m minus n between them; the score is the dot product of the turned pair.",
      symbols: [
        { sym: "$u = (u_1, u_2)$", means: "the pair of query or key numbers to turn" },
        { sym: "$p$", means: "position of the token" },
        { sym: "$\\theta$", means: "angle added per position, in radians; 1 for the pair used here" },
        { sym: "$q, k$", means: "query pair and key pair" },
        { sym: "$m, n$", means: "positions of the query and of the key" },
        { sym: "$s$", means: "attention score: dot product of the turned query and turned key" },
      ],
      figure: "Two arrows rotating on a circle for positions 0, 1, 2; the angle between a query arrow and a key arrow is shown to depend on their gap only.",
    },
    {
      label: "Counting LLaMA-7B",
      points: [
        "With 32 layers, width 4096, feed-forward width 11,008 and vocabulary 32,000, attention holds 4d² = 67,108,864 numbers.",
        "SwiGLU holds 3·d·$d_{\\mathrm{ff} }$ = 135,266,304, so a layer has 202,375,168 and 32 layers have 6,476,005,376.",
        "Untied input and output tables add 2 × 131,072,000, so the total is 6,738,149,376.",
      ],
      formula: T`P\approx L\,(4d^2+3d\,d_{\mathrm{ff} })+2\,V\,d
P=L_{\mathrm{enc} }(4d^{2}+2d\,d_{\mathrm{ff} })
{}+L_{\mathrm{dec} }(2\times4d^{2}+2d\,d_{\mathrm{ff} })+V\,d`,
      inWords: "layers times (attention plus gated feed-forward numbers), plus separate input and output vocabulary tables. A T5 model counts encoder and decoder layers separately.",
      symbols: [
        { sym: "$P$", means: "number of weights counted" },
        { sym: "$L$", means: "number of layers" },
        { sym: "$L_{\\mathrm{enc} }, L_{\\mathrm{dec} }$", means: "number of encoder layers and of decoder layers (T5)" },
        { sym: "$d$", means: "width of each token vector" },
        { sym: "$d_{\\mathrm{ff} }$", means: "width of the hidden feed-forward layer" },
        { sym: "$V$", means: "number of words in the vocabulary" },
      ],
      pitfalls: [
        { lead: "SwiGLU has three matrices.", text: "A plain feed-forward layer has two weight matrices, SwiGLU three, which is why the count uses 3·d·$d_{\\mathrm{ff} }$. LLaMA picks $d_{\\mathrm{ff} }$ near 8d/3 to keep the total close to a standard model." },
      ],
      figure: "Stack of 32 layers with per-layer counts, and two embedding blocks (input, output) either side of it, a running total at the bottom.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u5-2-3.js.
  intuition: {
    text: T`Both norms rescale a vector. RMSNorm divides it by its root mean square, {{f.rms}} for [{{rmsX.0}}, {{rmsX.1}}], and keeps its direction; LayerNorm subtracts the mean first. RoPE turns each pair of query and key numbers by an angle that grows with position: at position {{ropePos}}, [{{ropePair.0}}, {{ropePair.1}}] becomes [{{f.ropeOut.0}}, {{f.ropeOut.1}}].`,
    figure: "Two number boxes with sliders for a pair of numbers, and a table of three rows (input, after RMSNorm, after LayerNorm) with the two numbers, their mean and their root mean square. A position slider turns the pair [1, 0] on a circle: the pair as given is dashed, the turned pair is solid, and both lengths are printed. Every number is printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`T5 corrupts the sentence “{{s.spanFull}}” by hiding the span “{{spanHidden.0}}” and the span “{{spanHidden.1}}”, each replaced by one sentinel (<X> first, then <Y>). Write the encoder input and the decoder target. Trap: the target ends with one extra sentinel, <Z>. Further parts follow.`,
    steps: [
      {
        label: "Hide spans in a sentence (T5)",
        calc: T`sentence: {{s.spanFull}}
hide span 1: {{spanHidden.0}}
hide span 2: {{spanHidden.1}}
encoder input: {{s.spanInput}}
decoder target: {{s.spanTarget}}`,
        why: "Each hidden span becomes one sentinel in the input; the target lists each sentinel with its span, then one last sentinel.",
      },
      {
        ask: T`Take $x$ = [{{rmsX.0}}, {{rmsX.1}}]. Find its RMSNorm and its LayerNorm to four decimals, ignoring $\epsilon$ in the hand route.`,
        label: "RMSNorm: square the numbers and average",
        formula: T`\mathrm{ms}=\dfrac1d\sum_{i=1}^{d}x_i^{2}`,
        inWords: "square every entry, add the squares and divide by how many entries there are.",
        calc: T`$x$ = [{{rmsX.0}}, {{rmsX.1}}], $d$ = {{dimX}}
{{rmsX.0}}·{{rmsX.0}} = {{sq.0}}, {{rmsX.1}}·{{rmsX.1}} = {{sq.1}}
mean square = ({{sq.0}} + {{sq.1}}) / {{dimX}} = {{meanSq}}`,
        why: "The name gives the order: square, take the mean, then take the root.",
      },
      {
        label: "RMSNorm: take the root and divide",
        formula: T`\dfrac{x_i}{\sqrt{\mathrm{ms}+\epsilon}}`,
        inWords: "divide each entry by the root of the mean square; the tiny constant only keeps the division safe.",
        calc: T`root mean square = {{f.rms}}
{{rmsX.0}} / {{f.rms}} = {{f.rmsOut.0}}
{{rmsX.1}} / {{f.rms}} = {{f.rmsOut.1}}`,
        why: "Both numbers are divided by the same size, so the pair keeps its direction. The tiny ε in the formula does not change the first four decimals here.",
      },
      {
        label: "LayerNorm on the same pair",
        formula: T`\mu=\dfrac1d\sum_{i=1}^{d}x_i
\sigma=\sqrt{\dfrac1d\sum_{i=1}^{d}(x_i-\mu)^{2}}
\dfrac{x_i-\mu}{\sigma}`,
        inWords: "subtract the mean from each entry, then divide by the standard deviation of the entries.",
        calc: T`mean = ({{rmsX.0}} + {{rmsX.1}}) / {{dimX}} = {{meanX}}
variance = (({{rmsX.0}} - {{meanX}})² + ({{rmsX.1}} - {{meanX}})²) / {{dimX}} = {{varX}}
standard deviation = {{stdX}}
({{rmsX.0}} - {{meanX}}) / {{stdX}} = {{f.lnOut.0}}
({{rmsX.1}} - {{meanX}}) / {{stdX}} = {{f.lnOut.1}}`,
        why: "LayerNorm centres the numbers on zero first. The exact results sit a hair inside 1 because of the tiny ε, which the four-decimal print hides.",
      },
      {
        ask: T`Turn the pair [{{ropePair.0}}, {{ropePair.1}}] by positions {{ropePos}} and {{ropePos2}}, with angle = position in radians. Give four decimals.`,
        label: "RoPE: turn a pair by its position",
        formula: T`u'_1=u_1\cos p\theta-u_2\sin p\theta
u'_2=u_1\sin p\theta+u_2\cos p\theta`,
        inWords: "each new entry mixes both old entries with the cosine and sine of the angle p times theta.",
        calc: T`pair $u$ = [{{ropePair.0}}, {{ropePair.1}}], $\theta$ = {{ropeTheta}}, so the angle $p\theta$ in radians = position
position {{ropePos}}: [{{ropePair.0}}·cos {{ropePos}} - {{ropePair.1}}·sin {{ropePos}}, {{ropePair.0}}·sin {{ropePos}} + {{ropePair.1}}·cos {{ropePos}}] = [{{f.ropeOut.0}}, {{f.ropeOut.1}}]
position {{ropePos2}}: [{{ropePair.0}}·cos {{ropePos2}} - {{ropePair.1}}·sin {{ropePos2}}, {{ropePair.0}}·sin {{ropePos2}} + {{ropePair.1}}·cos {{ropePos2}}] = [{{f.ropeOut2.0}}, {{f.ropeOut2.1}}]`,
        why: "A turn keeps the length of the pair, so only its direction carries the position.",
      },
      {
        ask: T`With query [{{ropeQ.0}}, {{ropeQ.1}}] and key [{{ropeK.0}}, {{ropeK.1}}], find the score at positions {{rs.0.m}} and {{rs.0.n}}, then at {{rs.1.m}} and {{rs.1.n}}.`,
        label: "RoPE: the score depends on the gap",
        formula: T`s=\mathrm{RoPE}(q,m)\cdot\mathrm{RoPE}(k,n)`,
        inWords: "turn the query by its position and the key by its own, then take the dot product. Only m minus n matters.",
        calc: T`query $q$ = [{{ropeQ.0}}, {{ropeQ.1}}], key $k$ = [{{ropeK.0}}, {{ropeK.1}}]
positions {{rs.0.m}} and {{rs.0.n}}, gap {{rs.0.gap}}: turned $q$ = [{{f.rs.0.q.0}}, {{f.rs.0.q.1}}], turned $k$ = [{{f.rs.0.k.0}}, {{f.rs.0.k.1}}]
dot product = {{f.rs.0.q.0}}·({{f.rs.0.k.0}}) + ({{f.rs.0.q.1}})·{{f.rs.0.k.1}} = {{f.rs.0.score}} (exact)
positions {{rs.1.m}} and {{rs.1.n}}, gap {{rs.1.gap}}: score = {{f.rs.1.score}}`,
        why: "The exact score is {{f.rs.0.score}} both times; cutting the turned vectors to four decimals first changes the last digit, to {{f.rs.0.hand}} and {{f.rs.1.hand}}.",
      },
      {
        ask: T`Count the weights of LLaMA-7B: {{layers}} layers, width {{dModel}}, feed-forward width {{c.dff}}, vocabulary {{c.vocab}}, SwiGLU, separate input and output tables. Ignore biases and norms.`,
        label: "Count one LLaMA layer",
        formula: T`\text{attention}=4\,d^{2}
\text{SwiGLU}=3\,d\,d_{\mathrm{ff} }
\text{one layer}=4\,d^{2}+3\,d\,d_{\mathrm{ff} }`,
        inWords: "four square attention matrices plus three feed-forward matrices of width $d$ by $d_{\\mathrm{ff} }$.",
        calc: T`$d$ = {{dModel}}, $d_{\mathrm{ff} }$ = {{c.dff}}
attention = {{attnMats}}·$d^2$ = {{attnMats}}·{{dModel}}·{{dModel}} = {{c.attn}}
SwiGLU = {{ffMats}}·$d$·$d_{\mathrm{ff} }$ = {{ffMats}}·{{dModel}}·{{c.dff}} = {{c.ff}}
one layer = {{c.attn}} + {{c.ff}} = {{c.perLayer}}`,
        why: "A plain feed-forward layer has two weight matrices; SwiGLU adds a third, the gate.",
      },
      {
        label: "Add all layers and the two tables",
        formula: T`P=L\,(4\,d^{2}+3\,d\,d_{\mathrm{ff} })+2\,V\,d`,
        inWords: "all layers, plus one input table and one output table of one row per word.",
        calc: T`$L$ = {{layers}}, $V$ = {{c.vocab}}
{{layers}} layers: {{layers}}·{{c.perLayer}} = {{c.body}}
input table: {{c.vocab}}·{{dModel}} = {{c.emb}}
output table: {{c.vocab}}·{{dModel}} = {{c.head}}
total = {{c.body}} + {{c.emb}} + {{c.head}} = {{c.total}}`,
        why: "Untied tables are two separate matrices of the same size, so both are counted. Biases and norm weights are left out.",
      },
      {
        ask: T`Count the T5 baseline: {{t5Layers}} encoder and {{t5DecLayers}} decoder layers, width {{t5DModel}}, feed-forward width {{t5Dff}}, vocabulary {{c.t5Vocab}}, one shared table. Weights only.`,
        label: "Count the T5 baseline",
        formula: T`\text{encoder}=L_{\mathrm{enc} }(4d^{2}+2d\,d_{\mathrm{ff} })
\text{decoder}=L_{\mathrm{dec} }(2\times4d^{2}+2d\,d_{\mathrm{ff} })
P=\text{encoder}+\text{decoder}+V\,d`,
        inWords: "a decoder layer counts attention twice, once over its own tokens and once over the encoder; add one token table.",
        calc: T`$d$ = {{t5DModel}}, $d_{\mathrm{ff} }$ = {{t5Dff}}, $V$ = {{c.t5Vocab}}
attention per layer: {{attnMats}}·{{t5DModel}}·{{t5DModel}} = {{c.t5Attn}}
feed-forward per layer: {{t5FfMats}}·{{t5DModel}}·{{t5Dff}} = {{c.t5Ff}}
encoder: {{t5Layers}}·({{c.t5Attn}} + {{c.t5Ff}}) = {{c.t5Enc}}
decoder: {{t5DecLayers}}·({{t5DecAttn}}·{{c.t5Attn}} + {{c.t5Ff}}) = {{c.t5DecBody}}
embedding table: {{c.t5Vocab}}·{{t5DModel}} = {{c.t5Emb}}
total = {{c.t5Enc}} + {{c.t5DecBody}} + {{c.t5Emb}} = {{c.t5Total}}`,
        why: "Trap: only attention doubles in a decoder layer; its feed-forward part is counted once. An encoder layer has no cross-attention.",
      },
      {
        ask: T`Compare each counted total with the published size of LLaMA-7B and of the T5 baseline.`,
        label: "Counted next to published",
        calc: T`LLaMA-7B, counted: {{c.total}}
LLaMA-7B, published (the LLaMA paper's table row for the smallest model): about {{s.llamaPub}}
T5 baseline, counted: {{c.t5Total}}
T5 baseline, published (the T5 paper's baseline model): about {{s.t5Pub}}`,
        why: "The published sizes are rounded, and counting leaves out the small norm weights, so the two differ a little.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The tokens {{s.famTokens}} become {{famN}} rows of {{famDk}} numbers each, a {{famN}} by {{famDk}} grid." },
      { caption: "Inside the repeat frame, which LLaMA-7B stacks {{layers}} times, the first RMSNorm divides each row by its own root mean square; for the last row that is {{f.famLast.rms1}}." },
      { caption: "RoPE turns the pairs of each query and key row by angles that grow with the row's position; the last row's first pair turns by {{famLast.pos}} radians." },
      { caption: "Causal attention lets each row read itself and the rows before it; the last row's weights over the {{famN}} rows are {{s.famLastW}}." },
      { caption: "The first skip edge adds the layer input back to the attention output, so the last row becomes {{s.famLastRes1}}." },
      { caption: "The second RMSNorm rescales each row of that sum; the last row's root mean square before it is {{f.famLast.rms2}}." },
      { caption: "SwiGLU multiplies silu(gate) by up to give {{famWide}} numbers per row, and the down matrix maps them back to {{famDk}}." },
      { caption: "The second skip edge adds the first sum back to the SwiGLU output, so the last row becomes {{s.famLastRes2}}." },
      { caption: "The last row is dotted with each of the {{famV}} word vectors and passed through softmax; in this untrained toy the highest probability is {{s.famBest}} at {{f.famBestProb}}." },
    ],
  },
  check: [
    {
      q: "Which family is T5, and what lets its decoder use what the encoder read?",
      options: [
        "Encoder-only: it reads the whole input and a small head outputs a label.",
        "Decoder-only: a causal mask lets each position read only earlier ones.",
        "Encoder-decoder: the decoder cross-attends to the encoder's output.",
        "Encoder-decoder: the encoder is causal and the decoder reads both ways.",
      ],
      answer: 2,
      why: [
        "Not correct: an encoder-only model such as BERT has no decoder, so it cannot write a new text. T5 writes its answer as text.",
        "Not correct: decoder-only is the GPT and LLaMA family. T5 also has an encoder that reads the whole input.",
        "Correct: the encoder reads the input in both directions, and the decoder's cross-attention takes that output as its keys and values.",
        "Not correct: the masks are the other way round. The encoder attends in both directions, and only the decoder is causal.",
      ],
    },
    {
      q: T`The T5 encoder reads "{{s.spanInput}}". What does the decoder learn to write?`,
      options: [
        `"{{s.spanKept}}", the words that were kept`,
        `"{{s.spanTarget}}", each hidden span after its sentinel`,
        `"{{s.spanFull}}", the whole original sentence`,
        `"{{s.spanWords}}", the hidden words with no sentinels`,
      ],
      answer: 1,
      why: [
        "Not correct: {{s.spanKept}} is what is left of the input once the spans are removed. The decoder is trained on the removed spans, not on what stays.",
        "Correct: the target gives each sentinel followed by the span it replaced, then one last sentinel: {{s.spanTarget}}.",
        "Not correct: the target holds only the {{spanHiddenN}} hidden words and the sentinels, {{spanTargetLen}} tokens in all, not the whole sentence of {{spanN}} tokens.",
        "Not correct: {{s.spanWords}} leaves out the sentinels, so nothing says which gap each span fills. The target keeps them.",
      ],
    },
    {
      q: T`Take the vector [{{input.x.0}}, {{input.x.1}}]. What is its second entry after RMSNorm?`,
      compute: true,
      options: [
        "Divide by the mean square, without the root",
        "Divide by the length of the vector",
        "Subtract the mean, then divide by the standard deviation",
        "Divide by the root of the mean square",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.alt.noRoot}} is {{input.x.1}} divided by the mean square {{alt.meanSq}}. RMSNorm divides by the root of the mean square, {{f.alt.rms}}.",
        "Not correct: {{f.alt.byLength}} divides by the length {{f.alt.l2}}, the root of the sum of squares. RMSNorm divides by the root of the mean of the squares, {{f.alt.rms}}, which is smaller.",
        "Not correct: {{f.alt.layerNorm}} is LayerNorm, which first subtracts the mean {{alt.mean}} and divides by the standard deviation {{alt.std}}. RMSNorm does not subtract the mean.",
        "Correct: the mean square is {{alt.meanSq}}, its root is {{f.alt.rms}}, and {{input.x.1}} / {{f.alt.rms}} = {{f.alt.out}}.",
      ],
    },
    {
      q: "How does RoPE let attention use position?",
      options: [
        "It turns each query and key pair by an angle, so scores depend on the gap.",
        "It adds a position vector to each token embedding once, before the first layer.",
        "It learns a separate position embedding for each place, up to a fixed length.",
        "It scales every attention score by a number that shrinks as the gap grows.",
      ],
      answer: 0,
      why: [
        "Correct: queries and keys are turned by angles that grow with position, so their dot product depends only on the distance between the positions.",
        "Not correct: adding one position vector before the first layer is the absolute encoding of the original Transformer. RoPE acts on queries and keys inside every attention layer.",
        "Not correct: learned position embeddings, as in BERT and GPT-2, give each place its own vector up to a fixed length. RoPE has no table of positions.",
        "Not correct: shrinking scores with distance is a different idea, a distance penalty. RoPE changes the angle, not the size of the scores.",
      ],
    },
    {
      q: T`A LLaMA-style feed-forward block has {{ffMats}} weight matrices of size $d$ by $d_{\mathrm{ff}}$, with $d$ = {{dModel}} and $d_{\mathrm{ff}}$ = {{c.dff}}. How many numbers does it hold in one layer?`,
      options: [
        "{{c.ffTwo}}, from two matrices as in a plain feed-forward layer",
        "{{c.perLayer}}, from the feed-forward block and attention together",
        "{{c.ff}}, from {{ffMats}} matrices of {{dModel}} by {{c.dff}} numbers each",
        "{{c.attn}}, from the four attention matrices of {{dModel}} by {{dModel}}",
      ],
      answer: 2,
      why: [
        "Not correct: {{c.ffTwo}} is 2 × {{dModel}} × {{c.dff}}, the count for a plain feed-forward layer. SwiGLU has a third matrix, the gate.",
        "Not correct: {{c.perLayer}} adds the attention numbers {{c.attn}} to the feed-forward numbers. The question asks for the feed-forward block alone.",
        "Correct: {{ffMats}} × {{dModel}} × {{c.dff}} = {{c.ff}}.",
        "Not correct: {{c.attn}} is {{attnMats}} × {{dModel}} × {{dModel}}, the attention matrices. The feed-forward block holds {{c.ff}}.",
      ],
    },
  ],
  exam: [
    {
      title: "Choose an architecture",
      marks: 5,
      prompt: "Match each task to the best family (encoder-only, decoder-only, encoder-decoder) and one example model, and justify: (a) classifying support tickets, (b) a chat assistant, (c) translating English to French.",
      parts: [
        {
          ask: "(a) Classifying support tickets.",
          marks: 2,
          answer: "Encoder-only, such as BERT. It reads the whole ticket in both directions and produces a contextual vector; a classifier head on the [CLS] vector gives the label. No generation is needed.",
        },
        {
          ask: "(b) A chat assistant.",
          marks: 1,
          answer: "Decoder-only, such as GPT or LLaMA. It predicts the next token with a causal mask and generates by repeating that step; with instruction tuning and alignment it follows requests.",
        },
        {
          ask: "(c) Translating English to French.",
          marks: 2,
          answer: "Encoder-decoder, such as T5. The encoder reads the English sentence bidirectionally; the decoder writes French causally and cross-attends to the encoder memory, so each output word looks at the source words.",
        },
      ],
    },
    {
      title: "Count LLaMA-7B parameters",
      marks: 5,
      prompt: "A decoder has 32 layers, d = 4096, feed-forward width 11,008 with a gated (SwiGLU) block of 3 matrices, vocabulary 32,000 and untied input and output embeddings. Ignore biases and norms.",
      parts: [
        {
          ask: "Attention and feed-forward numbers in one layer.",
          marks: 2,
          answer: "Attention 4·d² = 4 × 4096² = 67,108,864. Feed-forward 3·d·$d_{\\text{ff}}$ = 3 × 4096 × 11,008 = 135,266,304. Per layer: 202,375,168.",
          check: {
            label: "Attention numbers, then feed-forward numbers in one layer (2 numbers)",
            expectedKey: "llamaLayer",
            steps: ["Attention: 4 matrices of d × d.", "SwiGLU: 3 matrices of d × $d_{\\text{ff}}$."],
          },
        },
        {
          ask: "Numbers in all 32 layers.",
          marks: 1,
          answer: "32 × 202,375,168 = 6,476,005,376.",
          check: { label: "Numbers in all layers (1 number)", expectedKey: "llamaBody", steps: ["Layers × (attention + feed-forward)."] },
        },
        {
          ask: "Add the embeddings and give the total.",
          marks: 2,
          answer: "Input table 32,000 × 4096 = 131,072,000 and the same for the output table, so 262,144,000. Total: 6,476,005,376 + 262,144,000 = 6,738,149,376, counted by the formula. The size of this model is published as about 6.7 billion, a rounded figure.",
          check: {
            label: "Both embedding tables together, then the total (2 numbers)",
            expectedKey: "llamaTotals",
            steps: ["Each table is V × d; untied, so there are two.", "Total = all layers + both tables."],
          },
        },
      ],
    },
  ],
  data: {
    presets: ["bert", "gpt2", "t5", "llama7b"],
    rmsExample: [3, 4],
    ropePair: [1, 0],
    ropePosition: 1,
    t5Example: { input: "translate English to German: That is good.", output: "Das ist gut." },
    // Inputs for the new site. span: the T5 paper's example, half-open [start, end) token spans. family.tokens: toy words, last word last (the readout row).
    examples: {
      rope: { q: [1, 2], k: [3, 1], pairs: [[5, 2], [7, 4]] },
      span: { tokens: ["Thank", "you", "for", "inviting", "me", "to", "your", "party", "last", "week", "."], spans: [[2, 4], [8, 9]] },
      family: { tokens: ["the", "cat", "sat", "on", "the"] },
    },
    // Published sizes, never joined to the counted ones. cite is author metadata and is never rendered.
    facts: {
      t5BasePublished: { value: 220e6, unit: "parameters", cite: "Raffel et al. 2020, arXiv 1910.10683, section 3.1.1 (the paper's baseline model)" },
      llama7bPublished: { value: 6.7e9, unit: "parameters", cite: "Touvron et al. 2023, arXiv 2302.13971, Table 2 (6.7B row)" },
    },
    computed: {
      rms: "rms([3,4]) = 3.5355",
      rmsNormOut: "rmsNorm([3,4]) = [0.8485, 1.1314]",
      layerNormOut: "layerNorm([3,4]) = [-1, 1]",
      ropeOut: "rope([1,0], 1) = [0.5403, 0.8415]",
      attnLlama: "modelParams(llama7b).attn = 67,108,864",
      ffLlama: "modelParams(llama7b).ff = 135,266,304",
      perLayerLlama: "modelParams(llama7b).perLayer = 202,375,168",
      bodyLlama: "modelParams(llama7b).body = 6,476,005,376",
      totalLlama: "modelParams(llama7b).total = 6,738,149,376",
      t5Total: "modelParams(t5).total = 222,855,168",
    },
  },
};
