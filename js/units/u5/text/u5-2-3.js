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
        "Decoder-only (GPT, Llama): causal, predicts the next token.",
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
        "Classification, summarisation and question answering use the same model, loss and decoding.",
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
        "Targets are short, so training is cheaper than masking one token at a time; input and target both stay plain text.",
      ],
      figure: "A sentence with two spans replaced by sentinels A and B on the encoder side, and the target strip A span1 B span2 on the decoder side.",
    },
    {
      label: "LLaMA: an open decoder-only family",
      points: [
        "LLaMA is a decoder-only family released by Meta in 2023, trained on public data with open weights.",
        "It follows the GPT recipe with three updates: RMSNorm instead of LayerNorm, rotary position embeddings (RoPE), and SwiGLU in the feed-forward layer.",
      ],
      pitfalls: [
        { lead: "Open weights are not open source in every sense.", text: "LLaMA released weights under a licence. Say open weights, and do not claim the training data or every right is free." },
      ],
      figure: "A GPT block with three labelled swaps highlighted: norm, position, feed-forward.",
    },
    {
      label: "RMSNorm against LayerNorm",
      points: [
        "RMSNorm divides a vector by its root-mean-square and does not subtract the mean.",
        "For x = [3, 4] the root-mean-square is 3.5355, so RMSNorm gives [0.8485, 1.1314].",
        "LayerNorm subtracts the mean 3.5 first and divides by the standard deviation 0.5, giving [−1, 1].",
      ],
      formula: T`\text{RMSNorm}(x)=\dfrac{x}{\sqrt{\tfrac1d\sum_i x_i^2+\epsilon}}`,
      inWords: "rescale the vector so its average size is 1, without shifting its centre.",
      pitfalls: [
        { lead: "RMSNorm skips the mean.", text: "It rescales only; LayerNorm centres and then rescales. Both keep the vector's direction in their own way, but the outputs differ." },
      ],
      figure: "The vector [3, 4] drawn as a point; RMSNorm moves it along its own direction, LayerNorm moves it to [−1, 1].",
    },
    {
      label: "RoPE: position as a rotation",
      points: [
        "RoPE rotates each pair of query and key numbers by an angle proportional to the position.",
        "For the pair [1, 0] at position 1 with unit frequency, the rotation by 1 radian gives [cos 1, sin 1] = [0.5403, 0.8415].",
        "The query-key dot product then depends only on the distance m − n.",
      ],
      formula: T`\text{RoPE}(x,p)=\begin{bmatrix}\cos p\theta&-\sin p\theta\\ \sin p\theta&\cos p\theta\end{bmatrix}x`,
      inWords: "position becomes an angle: rotating the query by m and the key by n leaves only the angle m minus n between them.",
      figure: "Two arrows rotating on a circle for positions 0, 1, 2; the angle between a query arrow and a key arrow is shown to depend on their gap only.",
    },
    {
      label: "Counting LLaMA-7B",
      points: [
        "With 32 layers, width 4096, feed-forward width 11008 and vocabulary 32000, attention holds 4d² = 67,108,864 numbers.",
        "SwiGLU holds 3·d·$d_{ff}$ = 135,266,304, so a layer has 202,375,168 and 32 layers have 6,476,005,376.",
        "Untied input and output tables add 2 × 131,072,000, so the total is 6,738,149,376.",
      ],
      formula: T`P\approx L\,(4d^2+3d\,d_{ff})+2\,V\,d`,
      inWords: "layers times (attention plus gated feed-forward numbers), plus separate input and output vocabulary tables.",
      pitfalls: [
        { lead: "SwiGLU has three matrices.", text: "A plain feed-forward layer has two weight matrices, SwiGLU three, which is why the count uses 3·d·$d_{ff}$. LLaMA picks $d_{ff}$ near 8d/3 to keep the total close to a standard model." },
      ],
      figure: "Stack of 32 layers with per-layer counts, and two embedding blocks (input, output) either side of it, a running total at the bottom.",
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
      prompt: "A decoder has 32 layers, d = 4096, feed-forward width 11008 with a gated (SwiGLU) block of 3 matrices, vocabulary 32000 and untied input and output embeddings. Ignore biases and norms.",
      parts: [
        {
          ask: "Attention and feed-forward numbers in one layer.",
          marks: 2,
          answer: "Attention 4·d² = 4 × 4096² = 67,108,864. Feed-forward 3·d·$d_{\\text{ff}}$ = 3 × 4096 × 11008 = 135,266,304. Per layer: 202,375,168.",
        },
        {
          ask: "Numbers in all 32 layers.",
          marks: 1,
          answer: "32 × 202,375,168 = 6,476,005,376.",
        },
        {
          ask: "Add the embeddings and give the total.",
          marks: 2,
          answer: "Input table 32000 × 4096 = 131,072,000 and the same for the output table, so 262,144,000. Total: 6,476,005,376 + 262,144,000 = 6,738,149,376, about 6.74 billion.",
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
