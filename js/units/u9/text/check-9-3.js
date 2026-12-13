// Topic 9.3 Check: future directions. Numbers hand-checked.
export const check = {
  topic: "9.3",
  questions: [
    {
      q: "A Vision Transformer cuts a 256 × 256 image into 16 × 16 patches. How many patch tokens does the image give?",
      options: [
        "16",
        "100",
        "196",
        "256",
      ],
      answer: 3,
      why: "(256 / 16)² = 16² = 256 patch tokens. The value 196 belongs to a 224 × 224 image.",
    },
    {
      q: "A sparse mixture-of-experts layer has 16 experts and the router picks the top 2 per token. What fraction of the expert parameters run for each token?",
      options: [
        "2/8 = 0.25",
        "2/16 = 0.125",
        "1/16 = 0.0625",
        "All 16 of them",
      ],
      answer: 1,
      why: "Only the 2 selected experts run: 2/16 = 0.125. That is how capacity grows without running every parameter for every token.",
    },
    {
      q: "Each step of an agent succeeds with probability 0.9, independently. What is the chance that a 5-step task succeeds?",
      options: [
        "0.59",
        "0.90",
        "0.50",
        "0.45",
      ],
      answer: 0,
      why: "$0.9^{5} = 0.5905$. Small per-step losses compound over a chain.",
    },
    {
      q: "In an agent system, which component holds information that should persist across sessions, such as the user's preferred language?",
      options: [
        "State",
        "Guardrails",
        "Memory",
        "Observability",
      ],
      answer: 2,
      why: "State is what is true in this run. Memory persists across turns or sessions. RAG retrieves external evidence when needed.",
    },
    {
      q: "An agent has drafted an email to send to an external recipient. According to the action ladder, what should happen before sending?",
      options: [
        "It sends automatically because drafting succeeded.",
        "It is sent only if the model is confident.",
        "It deletes the draft.",
        "A human gives explicit approval, since sending is an external side effect.",
      ],
      answer: 3,
      why: "Read and compute run automatically with validation, drafts are previewed, but send, delete and purchase need explicit approval.",
    },
    {
      q: "Which statement about multimodal models and mixture-of-experts is correct?",
      options: [
        "They are the same idea.",
        "Multimodal means several data types; MoE means a router chooses experts. They solve different problems.",
        "MoE means a model can read images.",
        "Multimodal models need a router for every modality.",
      ],
      answer: 1,
      why: "Multimodality is about input types, such as text and images. MoE is about running only a subset of feed-forward experts per token.",
    },
  ],
};
