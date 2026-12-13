// 9.3.1 Multimodal LLMs. Theory and pitfalls depth. Numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u9-3-1",
  title: "Multimodal LLMs",
  theory: [
    {
      label: "More than text",
      points: [
        "A multimodal model takes in and can produce more than one kind of data: text, images, audio and video.",
        "Each kind is first turned into tokens by a modality-specific step.",
        "All tokens then go through one shared Transformer backbone.",
        "So the model can relate a picture to a caption or a question to a clip.",
      ],
      figure: "Four inputs, text, image, audio and video, each into its own tokeniser, merging into one shared Transformer block and one output.",
      pitfalls: [
        { lead: "A diagram is a sketch.", text: "A conceptual schematic of a multimodal model is not its exact architecture. Do not describe it as one." },
      ],
    },
    {
      label: "Turning an image into tokens",
      points: [
        "A Vision Transformer cuts an image into square patches and treats each patch as a token.",
        "A 224 × 224 image with 16 × 16 patches gives (224 / 16)² = 14² = 196 patch tokens.",
        "Three such images give 588 tokens, so images cost context length quickly.",
      ],
      formula: T`n_{\text{patches}}=\Big(\dfrac{H}{p}\Big)\Big(\dfrac{W}{p}\Big)`,
      inWords: "the number of image tokens is the image area divided by the patch area.",
      figure: "A 224 by 224 image with a 14 by 14 grid drawn over it; one patch is pulled out and becomes a token in a row.",
      pitfalls: [
        { lead: "Images cost many tokens.", text: "One image is often hundreds of tokens, as 196 patches show. Count them against the context limit." },
      ],
    },
    {
      label: "Mixture of experts is a different idea",
      points: [
        "Sparse mixture-of-experts (MoE) gives each token a router that picks a few feed-forward experts.",
        "With 8 experts and the top 2 chosen, 2/8 = 0.25 of the feed-forward parameters run per token.",
        "Capacity grows without running everything.",
        "Multimodality and MoE solve different problems.",
      ],
      figure: "A token entering a router that lights two of eight expert boxes and combines their outputs; the other six stay grey.",
      pitfalls: [
        { lead: "Multimodal is not the same as MoE.", text: "Multimodal means several data types; MoE means a router picks experts. A model can have one without the other." },
      ],
    },
    {
      label: "How such models are built",
      points: [
        "Typical pipeline: curate data (text, images, audio), tokenise, pretrain on patterns, adapt and align behaviour, then evaluate and deploy.",
        "Real pipelines add multimodal objectives, preference optimisation, safety testing and tool use.",
        "Exact internals of proprietary models are not public, so descriptions stay conceptual.",
      ],
      figure: "Five stages in a row from data to deployment, with a safety-testing check hanging off the last two.",
    },
    {
      label: "New risks",
      points: [
        "Multimodal models can describe objects that are not in an image (a visual hallucination) and read private information from photos.",
        "They can create or edit convincing fake images, audio and video, known as deepfakes.",
        "Misinformation then spreads faster and is harder to spot.",
        "Verify sources, label generated media and keep humans in the review loop.",
      ],
      figure: "An image with a caption mentioning an object that is not there, and a real clip beside a synthetic one with a provenance label.",
      pitfalls: [
        { lead: "Seeing is no longer believing.", text: "Deepfakes make images, audio and video easy to fake. Check the source before trusting media." },
      ],
    },
  ],
  data: {
    patches: { height: 224, width: 224, patch: 16, images: 3 },
    moe: { experts: 8, topK: 2 },
    computed: {
      "patches.perImage": "(224 / 16) * (224 / 16) = 196",
      "patches.threeImages": "3 * 196 = 588",
      "moe.activeFraction": "2 / 8 = 0.25",
    },
  },
};
