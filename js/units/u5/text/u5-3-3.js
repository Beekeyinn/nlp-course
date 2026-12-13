// 5.3.3 Emerging trends and scaling (scaling folded here; proposed split noted in the report). Plain data, no DOM. Arithmetic only.
const T = String.raw;

export const subject = {
  id: "u5-3-3",
  title: "Emerging trends and scaling",
  theory: [
    {
      label: "Scaling",
      points: [
        "Foundation models improve smoothly as parameters, training data and compute grow.",
        "Test loss falls roughly as a power law in each (Kaplan et al. 2020).",
        "This predictability is why labs trained ever larger models, and why abilities such as in-context learning appeared with scale.",
      ],
      pitfalls: [
        { lead: "Bigger is not automatically better.", text: "Gains follow a curve with a cost: more compute, energy and money. Data quality and the data-to-parameter balance matter as much as size." },
      ],
      figure: "Log-log plot of loss against compute, a straight falling line; markers for small, medium, large models sit on it.",
    },
    {
      label: "Compute-optimal scaling",
      points: [
        "For a fixed budget, parameters and data should grow together.",
        "The Chinchilla result (Hoffmann et al. 2022) is about 20 training tokens per parameter.",
        "Training cost is roughly 6 × parameters × tokens.",
        "For 7 billion parameters and 140 billion tokens that is about 5.88 × $10^{21}$ floating-point operations.",
      ],
      formula: T`C\approx 6\,N\,D,\qquad D\approx 20\,N`,
      inWords: "training compute is about six operations per parameter per training token, and the best data size is about twenty tokens for every parameter.",
      pitfalls: [
        { lead: "Rules of thumb are approximations.", text: "6ND and 20 tokens per parameter come from empirical fits. Say about, show the arithmetic, and do not quote them as laws." },
      ],
      figure: "A budget bar split into model size and data size; sliding it shows loss lowest where both are balanced.",
    },
    {
      label: "Mixture of experts",
      points: [
        "A sparse mixture of experts (MoE) replaces one feed-forward layer by several expert layers and a router.",
        "The router picks a few experts for each token.",
        "With 8 experts and the top 2 used, only 2/8 = 25% of the expert weights run per token.",
        "Capacity grows without matching compute.",
      ],
      pitfalls: [
        { lead: "MoE does not shrink the model.", text: "All experts still sit in memory. What drops is the compute per token, because only the chosen experts run." },
      ],
      figure: "A token enters a router, three of eight expert boxes light up, outputs combine; the dim experts stay idle.",
    },
    {
      label: "Multimodal models",
      points: [
        "Multimodal models take text, images, audio and video.",
        "Each modality is tokenised by its own front end, then a shared Transformer backbone processes all tokens.",
        "Gemini is an example.",
        "Multimodality and mixture of experts solve different problems and can be used together.",
      ],
      pitfalls: [
        { lead: "Multimodal is not a mixture of experts.", text: "One handles more kinds of input, the other splits computation inside the network. They are independent ideas." },
      ],
      figure: "Four input strips (text, image, audio, video) each with its own tokenizer, merging into one shared backbone box with one output.",
    },
    {
      label: "Longer context and faster inference",
      points: [
        "Efficiency work lets models read longer inputs and answer faster.",
        "FlashAttention reorders the attention computation to use memory better.",
        "Grouped-query attention shares key and value heads to shrink the KV cache.",
        "Quantisation stores weights in fewer bits.",
      ],
      figure: "Four small cards (FlashAttention, grouped-query attention, KV cache, quantisation), each pointing at the cost it reduces: memory or latency.",
    },
    {
      label: "Beyond a single model",
      points: [
        "Practical systems wrap a model with retrieval, tools and agents.",
        "Open-weight models give control and privacy.",
        "Model names change quickly, so learn the families and ideas, not the list.",
        "Cost and energy limits return in Unit 9.",
      ],
      figure: "Model box surrounded by retrieval, tools, memory and an approval gate, drawn as a system rather than a single model.",
    },
  ],
  data: {
    scaling: { N: 7e9, tokensPerParam: 20 },
    moe: { experts: 8, topK: 2 },
    computed: {
      tokens: "20 * 7e9 = 1.4e11",
      flops: "6 * 7e9 * 1.4e11 = 5.88e21",
      activeShare: "2 / 8 = 0.25",
    },
  },
};
