// 6.1.4 In-context learning. Plain data, no DOM. Theory, pitfalls and one exam item; budget arithmetic only.
export const subject = {
  id: "u6-1-4",
  title: "In-context learning",
  theory: [
    {
      label: "What it is",
      points: [
        "In-context learning (ICL) is a model adapting its answers to instructions and examples placed in the prompt, with no change to its weights.",
        "Zero-shot, one-shot and few-shot prompting are all ICL.",
        "The learning lives in the context for one call and is gone when the call ends.",
      ],
      figure: "A prompt box with example cards feeding a frozen model; the output changes while a lock icon on the weights stays closed; when the prompt is cleared the model returns to its default.",
      pitfalls: [
        {
          lead: "ICL is not training",
          text: "No gradient step and no weight change happen. The same model gives a different answer because its input is different.",
        },
        {
          lead: "It is not permanent",
          text: "What the model picked up from the prompt is gone on the next call unless you send the examples again.",
        },
      ],
    },
    {
      label: "Evidence",
      points: [
        "Brown et al. (2020) evaluated GPT-3 in zero-shot, one-shot and few-shot settings.",
        "Performance often improved as examples were added and as the model grew; the trend is qualitative, not exact scores.",
        "Large causal models can pick up a pattern from the prompt, which is why prompting works on them at all.",
      ],
      figure: "Line chart with three curves for small, medium and large models, accuracy rising with the number of examples, the largest model steepest.",
    },
    {
      label: "What the examples teach",
      points: [
        "Examples show the label set, the kind of inputs and the answer format.",
        "Min et al. (2022) found that format and label space mattered more than whether each example's label was correct.",
        "So examples often tell the model what the task looks like, not new facts.",
      ],
      figure: "Example cards with three highlighted parts (input style, label set, output format) while the label correctness badge is greyed out.",
    },
    {
      label: "In-context learning against fine-tuning",
      points: [
        "ICL changes no weights, needs only a few examples, costs nothing to set up and forgets after the call, but spends tokens on every request.",
        "Fine-tuning changes weights, needs more data and training, costs more up front and persists.",
        "A fine-tuned model then needs fewer prompt tokens per call.",
      ],
      figure: "Two-column table: ICL and fine-tuning, rows: weights, data needed, set-up cost, per-call cost, persistence.",
    },
    {
      label: "Limits",
      points: [
        "ICL is bounded by the context window.",
        "With a 4,096-token window, 30 instruction tokens, a 20-token query, 200 tokens reserved for the answer and 25-token examples, at most 153 examples fit.",
        "Results are also sensitive to which examples are chosen and in what order, and the effect does not persist.",
      ],
      figure: "Context-window bar filled by instructions, examples and query; the leftover gap marked as answer space; an order-swap button reshuffles examples and a result badge flickers.",
      pitfalls: [
        {
          lead: "More examples are limited by the window",
          text: "Each example costs tokens, and past a point they crowd out the query and answer. Choose a few good ones.",
        },
        {
          lead: "Examples are not a guarantee",
          text: "The result depends on example choice, wording and order, and varies between models. Test the prompt on held-out cases.",
        },
      ],
    },
    {
      label: "A simple way to see it",
      points: [
        "Prompting is conditioning: examples earlier in the text make the next-token distribution put more weight on answers that match the pattern.",
        "Attention lets the model copy the pattern it has just read.",
        "The model is not retrained; its probabilities are conditioned on a longer input.",
      ],
      figure: "Attention arrows from the query's last token back to the example outputs, thick on the matching label words, with the resulting probability bar shifting.",
    },
  ],
  exam: [
    {
      title: "In-context learning against fine-tuning",
      marks: 5,
      prompt: "A team must teach a model to tag support tickets. Compare in-context learning with fine-tuning for this job and recommend one.",
      parts: [
        {
          ask: "Define in-context learning and say what changes.",
          marks: 1,
          answer: "The model uses instructions and examples in the prompt to do the task; no weights change, only the input.",
        },
        {
          ask: "Give three differences from fine-tuning.",
          marks: 3,
          answer: "ICL: no weight update, a handful of examples, nothing persists, tokens spent on every call. Fine-tuning: weights are updated on a labelled set, more data and compute up front, the change persists, and each call needs a shorter prompt. Marks: 1 each for weights, data and cost, and persistence.",
        },
        {
          ask: "Recommend one and say why.",
          marks: 1,
          answer: "Start with few-shot ICL: it is fastest and cheapest to test with a few labelled tickets. Move to fine-tuning if volume is high, labels are subtle and per-call token cost or accuracy needs it.",
        },
      ],
    },
  ],
  data: {
    budget: { window: 4096, instructions: 30, query: 20, reserve: 200, example: 25 },
    computed: {
      maxExamples: "floor((4096 - 30 - 20 - 200) / 25) = 153",
    },
  },
};
