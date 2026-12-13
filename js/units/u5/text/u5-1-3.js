// 5.1.3 Transfer learning in NLP. Plain data, no DOM. Theory and pitfalls only.
export const subject = {
  id: "u5-1-3",
  title: "Transfer learning",
  theory: [
    {
      label: "The idea",
      points: [
        "Transfer learning reuses what a model learned on one task or dataset as the starting point for another.",
        "Transfer learning is the idea, fine-tuning is one adaptation strategy, and LoRA is a parameter-efficient way to fine-tune.",
      ],
      pitfalls: [
        { lead: "Transfer is the idea, fine-tuning is a method.", text: "Do not use them as synonyms. Feature extraction and LoRA are also transfer learning without full fine-tuning." },
      ],
      figure: "Three nested rounded boxes: transfer learning around fine-tuning around LoRA, each labelled with its one-line meaning.",
    },
    {
      label: "A short history of what is reused",
      points: [
        "First only word vectors were reused: Word2Vec embeddings fed a separate task model.",
        "Contextual models then moved the whole pretrained network over, with its attention layers.",
        "The reusable part grew from one table of vectors to the full model.",
      ],
      figure: "Timeline with two bars: a small embedding-table block labelled word vectors, then a tall block of stacked layers labelled whole network, both flowing into a task head.",
    },
    {
      label: "Choosing a route",
      points: [
        "Need the most adaptation and have the resources: full fine-tuning.",
        "Memory tight, many task variants, or very small data: LoRA, with one small adapter per task.",
        "Fast baseline on little data: freeze the backbone and train a head.",
      ],
      figure: "Decision tree: three yes-or-no questions (data size, GPU memory, number of tasks) ending at feature extraction, LoRA or full fine-tuning.",
    },
    {
      label: "When the source and target differ",
      points: [
        "A model pretrained on news may stumble on clinical notes, legal text or Nepali.",
        "Continuing pretraining on text from the target domain, before task fine-tuning, narrows the gap.",
        "If the two domains are too far apart, transfer can even hurt.",
      ],
      pitfalls: [
        { lead: "Domain shift is real.", text: "A strong general checkpoint can be weak on specialised or low-resource text. Test on your own data before trusting a benchmark." },
        { lead: "Compare against a baseline.", text: "Claim a benefit only after beating a simple model trained on the same labelled data. Transfer can be neutral or negative." },
      ],
      figure: "Two overlapping circles, source domain and target domain; a wide overlap is marked helpful, a thin one is marked risky.",
    },
    {
      label: "Forgetting",
      points: [
        "Training on a narrow task can overwrite general skills, called catastrophic forgetting.",
        "Guards: a small learning rate, few epochs, frozen layers, or mixing in some general data.",
        "LoRA also guards against it, since it leaves the base weights untouched.",
      ],
      pitfalls: [
        { lead: "More fine-tuning is not better.", text: "Too many epochs on a small set overfit the task and forget general language. Watch the validation metric and stop early." },
      ],
      figure: "Two skill bars, general language and the new task. As fine-tuning proceeds the task bar rises while the general bar drops, then stays high when LoRA is switched on.",
    },
  ],
  data: {
    strategies: [
      { name: "Feature extraction", trains: "new head only", bestWhen: "small data, fast baseline, limited compute" },
      { name: "Full fine-tuning", trains: "all weights", bestWhen: "enough data and compute, maximum adaptation" },
      { name: "PEFT / LoRA", trains: "small added weights", bestWhen: "large models, many tasks, tight memory" },
    ],
    computed: {},
  },
};
