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
      formula: T`n_{\text{patches}}=\dfrac{H}{m}\times\dfrac{W}{m}\qquad
n_{\text{total}}=I\,n_{\text{patches}}`,
      inWords: "the number of image tokens is the image area divided by the patch area; several images multiply that count by the number of images.",
      symbols: [
        { sym: "$n_{\\text{patches}}$", means: "the number of patch tokens one image gives" },
        { sym: "$H$", means: "the image height in pixels" },
        { sym: "$W$", means: "the image width in pixels" },
        { sym: "$m$", means: "the side of one square patch in pixels; it divides both the height and the width" },
        { sym: "$I$", means: "the number of images in the prompt" },
        { sym: "$n_{\\text{total}}$", means: "the number of patch tokens all the images give together" },
        { sym: "$\\times$", means: "multiply the patches along the height by the patches along the width" },
      ],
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
      formula: T`f=\dfrac{k}{E}`,
      inWords: "the share of the layer's experts, and so of its expert parameters, that run for one token.",
      symbols: [
        { sym: "$f$", means: "the fraction of the layer's expert parameters that run for one token" },
        { sym: "$k$", means: "the number of experts the router picks for one token" },
        { sym: "$E$", means: "the number of experts the layer holds" },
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
    {
      label: "Multimodal and mixture of experts compared",
      reactOnly: true,
      points: [
        "The two ideas answer different questions, and the table sets them side by side.",
        "Treat it as a guide: real models differ in how they combine them.",
      ],
      table: {
        caption: "Multimodal models against mixture of experts",
        cols: ["Aspect", "Multimodal model", "Mixture of experts"],
        rows: [
          ["Problem it addresses", "Takes in several kinds of data, such as text and images", "Grows capacity without running every parameter for every token"],
          ["What it changes", "Each kind of data gets its own tokeniser and one Transformer backbone is shared", "A router picks a few feed-forward experts for each token"],
          ["What is counted", "Tokens: an image gives one token for each patch", "The active fraction: experts chosen over experts available"],
          ["Main cost", "Images take up much of the context length", "All experts still take memory, and the router must spread the tokens across them"],
          ["Combined with the other?", "Yes: a multimodal model may use experts", "Yes: an expert model may read text only or several kinds of data"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Each kind of data becomes tokens for one shared Transformer.",
        "Patches per image = (height / patch) × (width / patch).",
        "Images cost many tokens, so count them against the context limit.",
        "A router picks a few experts per token; the rest stay idle.",
        "Multimodal and mixture of experts are different ideas.",
        "Check where generated media came from.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u9-3-1.js.
  intuition: {
    text: "A Vision Transformer cuts an image into square patches, and each patch becomes a token. A {{img.height}} × {{img.width}} image with {{img.patch}} × {{img.patch}} patches gives {{perSide.h}} × {{perSide.w}} = {{perImage}} tokens, so {{img.images}} images cost {{total}} before any text. Smaller patches mean more tokens. A mixture-of-experts layer is a separate idea: its router runs the top {{moe.topK}} of {{moe.experts}} experts, so {{n.moe.fraction}} of that layer's parameters work on each token.",
    figure: "Three controls, image size, patch size and image count, over a drawn patch grid with one patch marked, the tokens per image and in all printed, and a bar for each. Then a top-k control over eight expert boxes, each printed active or idle, with the active fraction. A polite live line per group repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A prompt holds {{img.images}} images, each {{img.height}} × {{img.width}} pixels, cut into square patches of {{img.patch}} × {{img.patch}} pixels. Each patch is one token. Find the patches along each side, the tokens of one image and the tokens of all {{img.images}} images. A second part follows.`,
    steps: [
      {
        label: "Count the patches along each side",
        formula: T`\dfrac{H}{m}\qquad\dfrac{W}{m}`,
        inWords: "divide the height, then the width, by the side of one patch.",
        calc: T`$H$ = {{img.height}}, $W$ = {{img.width}}, $m$ = {{img.patch}}
{{img.height}} / {{img.patch}} = {{perSide.h}}
{{img.width}} / {{img.patch}} = {{perSide.w}}`,
        why: "The image is cut into whole squares, so the patch side must divide both the height and the width.",
      },
      {
        label: "Multiply the two counts",
        formula: T`n_{\text{patches}}=\dfrac{H}{m}\times\dfrac{W}{m}`,
        inWords: "multiply the patches down by the patches across to count the tokens of one image.",
        calc: T`{{perSide.h}} × {{perSide.w}} = {{perImage}} tokens per image`,
        why: "A patch twice as wide halves both counts, so the tokens fall by a factor of four, not two.",
      },
      {
        label: "Add the other images",
        formula: T`n_{\text{total}}=I\,n_{\text{patches}}`,
        inWords: "every image adds its own patches, so multiply the tokens of one image by the number of images.",
        calc: T`$I$ = {{img.images}}
$n_{\text{total}}$ = {{img.images}} × {{perImage}} = {{total}} tokens`,
        why: "These tokens share the context window with the text, so a few images already use up much of the room.",
      },
      {
        ask: T`Part 2: a mixture-of-experts router picks the top {{moe.topK}} of {{moe.experts}} experts for a token. What fraction of that layer's parameters runs?`,
        label: "Find the share of experts that run",
        formula: T`f=\dfrac{k}{E}`,
        inWords: "divide the experts the router picks by the experts the layer holds.",
        calc: T`$k$ = {{moe.topK}}, $E$ = {{moe.experts}}
$f$ = {{moe.topK}} / {{moe.experts}} = {{n.moe.fraction}}`,
        why: "Capacity grows with all {{moe.experts}} experts, but the work per token grows only with the {{moe.topK}} picked. Every expert still takes memory.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the image: {{img.height}} pixels high and {{img.width}} wide." },
      { caption: "Cut it into {{img.patch}} × {{img.patch}} patches: {{perSide.h}} along the height and {{perSide.w}} along the width." },
      { caption: "Each patch becomes one token: {{perSide.h}} × {{perSide.w}} = {{perImage}} tokens for one image." },
      { caption: "Add the other images: {{img.images}} images give {{total}} tokens." },
      { caption: "Join the {{total}} image tokens with the text tokens into one sequence." },
      { caption: "Send the whole sequence through one shared Transformer." },
      { caption: "In a mixture-of-experts layer the router picks {{moe.topK}} of {{moe.experts}} experts for a token, so {{n.moe.fraction}} of that layer's parameters run." },
    ],
  },
  check: [
    {
      q: "A report says: this model is multimodal, so it must use a mixture of experts. What is wrong with that claim?",
      options: [
        "Nothing is wrong, because a model needs a router before it can read an image at all.",
        "The two ideas are swapped, because multimodal means that a router picks experts for each token.",
        "Multimodal is about kinds of data and experts are about a router, so a model can have either alone.",
        "Mixture of experts works on text only, so a model that reads images cannot use it at all.",
      ],
      answer: 2,
      why: [
        "Not correct: reading an image needs a way to turn it into tokens, not a router. A multimodal model need not use experts at all.",
        "Not correct: this swaps the two ideas. Multimodal is about the kinds of data; mixture of experts is about a router picking experts.",
        "Correct: multimodal means several kinds of data, and mixture of experts means a router picks a few experts for each token. Either can appear without the other.",
        "Not correct: the router picks experts for any tokens, so image tokens can use it too. It is not limited to text.",
      ],
    },
    {
      q: "One {{img.height}} × {{img.width}} image with {{img.patch}} × {{img.patch}} patches gives {{perImage}} patch tokens. What follows for a prompt that holds {{img.images}} such images?",
      options: [
        "They add {{total}} tokens before any text, because every image gives {{perImage}} tokens of its own.",
        "They add only {{img.images}} tokens, one per image, because the model reads each image as a whole.",
        "They add no tokens, because the context limit counts words and never the tokens of an image.",
        "They add {{perImage}} tokens in all, because the {{img.images}} images share the same patches.",
      ],
      answer: 0,
      why: [
        "Correct: {{img.images}} × {{perImage}} = {{total}}. Every image adds its own patch tokens, so the total grows with each image.",
        "Not correct: a patch is a token, not an image. Each image gives {{perImage}} tokens, so {{img.images}} images give {{total}}.",
        "Not correct: the context limit counts every token, whatever its kind. Image tokens take up room just as word tokens do.",
        "Not correct: different images have different patches, so each adds its own {{perImage}} tokens. Equal size does not mean shared tokens.",
      ],
    },
    {
      q: "An image is {{input.height}} pixels high and {{input.width}} pixels wide, and it is cut into {{input.patch}} × {{input.patch}} patches. How many patch tokens does it give?",
      compute: true,
      options: [
        "Use the height for both sides of the grid",
        "Multiply the patches along the height by the patches along the width",
        "Use the width for both sides of the grid",
        "Add the patches along the height to the patches along the width",
      ],
      answer: 1,
      why: [
        "Not correct: this treats the image as a square of its height, {{alt.perHeight}} × {{alt.perHeight}} = {{alt.heightTwice}}. The width is {{input.width}}, not {{input.height}}, so there are more patches across.",
        "Correct: {{input.height}} / {{input.patch}} = {{alt.perHeight}} patches down and {{input.width}} / {{input.patch}} = {{alt.perWidth}} across, so {{alt.perHeight}} × {{alt.perWidth}} = {{f.alt.count}}.",
        "Not correct: this treats the image as a square of its width, {{alt.perWidth}} × {{alt.perWidth}} = {{alt.widthTwice}}. The image is shorter than it is wide, so it has fewer rows than columns.",
        "Not correct: {{alt.perHeight}} + {{alt.perWidth}} = {{alt.added}} counts only the patches along two edges. Every row of patches has its own tokens, so the counts are multiplied.",
      ],
    },
    {
      q: "A mixture-of-experts layer has {{moe.experts}} feed-forward experts, and its router picks the top {{moe.topK}} for each token. What does the active fraction {{n.moe.fraction}} count?",
      options: [
        "The share of every parameter in the model that runs, so attention and embeddings are counted too.",
        "The share of the input tokens that reach the experts, while the router drops all of the others.",
        "The share of the experts that are ever trained, since the remaining experts get no data at all.",
        "The share of that layer's feed-forward experts that run for one token, while the rest stay idle.",
      ],
      answer: 3,
      why: [
        "Not correct: only the feed-forward experts are chosen. Attention and the embeddings run for every token, so {{n.moe.fraction}} is not the share of the whole model.",
        "Not correct: the router chooses experts for each token, not tokens for the experts. The fraction counts experts per token, not tokens kept.",
        "Not correct: every expert is trained and stored, on the tokens sent to it. The fraction counts how many run for one token, not how many exist.",
        "Correct: {{moe.topK}} of {{moe.experts}} experts run, and {{moe.topK}} / {{moe.experts}} = {{n.moe.fraction}}. This is how capacity grows without running everything.",
      ],
    },
    {
      q: "A multimodal model answers a question about a photo and names a bicycle that is not in it. What should you do?",
      options: [
        "Trust it, because a model that reads the pixels directly cannot name an object that is missing.",
        "Reject the model for good, because one wrong object proves that every answer it gives is wrong.",
        "Check the answer against the image, because a model can describe objects that are not there.",
        "Ask again and keep the answer it repeats, because repeating a claim is what makes it true.",
      ],
      answer: 2,
      why: [
        "Not correct: a multimodal model can describe objects that are not in the image, a visual hallucination. Reading the pixels does not prevent it.",
        "Not correct: one wrong object does not prove every answer wrong. Each answer needs checking, which is different from discarding the model.",
        "Correct: fluent text about a picture is not checked text. Compare each claim with the image, and keep a person in the review loop.",
        "Not correct: repeating a claim does not check it. A model can name the same missing object every time it is asked.",
      ],
    },
  ],
  data: {
    patches: { height: 224, width: 224, patch: 16, images: 3 },
    moe: { experts: 8, topK: 2 },
    // Illustrative stops for the Intuition controls and the See-it text, authored (not the worked values).
    // Every side is a multiple of every patch size, so each grid is whole squares.
    explore: { sides: [32, 64, 96, 128, 160, 192, 224], patches: [8, 16, 32], maxImages: 5 },
    question: "What is in each photo?",
    // Illustrative image for the Check compute question, authored (not the worked 224 x 224 image).
    altPatches: { height: 160, width: 224, patch: 16 },
    computed: {
      "patches.perImage": "(224 / 16) * (224 / 16) = 196",
      "patches.threeImages": "3 * 196 = 588",
      "moe.activeFraction": "2 / 8 = 0.25",
    },
  },
};
