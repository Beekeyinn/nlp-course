// Topic 7.1 Check: applications. Numbers hand-checked with plain arithmetic and js/core/evaluation.js.
export const check = {
  topic: "7.1",
  questions: [
    {
      q: "A linear sentiment model has weights great +1.2, plot +0.5 and slow -1.0, bias 0. A review contains all three words. What is P(positive) with a sigmoid?",
      options: [
        "0.50",
        "0.67",
        "0.80",
        "0.70",
      ],
      answer: 1,
      why: "z = 1.2 + 0.5 - 1.0 = 0.7 and sigmoid(0.7) = 1 / (1 + e to the power −0.7) = 0.6682. The value 0.70 is z itself, not the probability.",
    },
    {
      q: "Which statement about summarization is correct?",
      options: [
        "Abstractive summaries write new sentences and can add content that the source does not support; extractive ones copy sentences.",
        "Extractive summaries write new sentences, so they can add facts that the source does not contain.",
        "Abstractive summaries copy sentences, so they are always faithful to the source.",
        "Both kinds are faithful because ROUGE checks them.",
      ],
      answer: 0,
      why: "Extractive systems select source sentences, so every statement comes from the text. Abstractive systems generate text and can state unsupported things, so faithfulness must be checked.",
    },
    {
      q: "Gold answer: Mount Everest. Predicted answer: Everest. What are the exact match and token F1?",
      options: [
        "EM 1, F1 1.0",
        "EM 0, F1 0.50",
        "EM 0, F1 0.33",
        "EM 0, F1 0.67",
      ],
      answer: 3,
      why: "The strings differ, so EM = 0. Precision = 1/1 = 1, recall = 1/2 = 0.5, F1 = 2 × 1 × 0.5 / 1.5 = 0.6667.",
    },
    {
      q: "Start scores: 8849 3.1, metres 0.4. End scores: 8849 0.5, metres 2.2. Which span does an extractive reader pick, and with what score?",
      options: [
        "metres, 2.6",
        "8849, 3.6",
        "8849 metres, 5.3",
        "metres 8849, 5.3",
      ],
      answer: 2,
      why: "Legal spans have the start at or before the end. 8849..metres = 3.1 + 2.2 = 5.3, which beats 8849..8849 = 3.6 and metres..metres = 2.6. The last option has the start after the end, which is not allowed.",
    },
    {
      q: "A restaurant bot has 3 slots. Over 4 turns the numbers of correct slots are 3, 2, 3 and 3. What are the slot accuracy and the joint goal accuracy?",
      options: [
        "Slot 0.75, joint 0.92",
        "Slot 0.92, joint 0.75",
        "Slot 0.92, joint 0.92",
        "Slot 0.75, joint 0.75",
      ],
      answer: 1,
      why: "Slot accuracy = (3 + 2 + 3 + 3) / 12 = 11/12 = 0.9167. Joint goal accuracy counts only turns with all 3 correct: 3 of 4 = 0.75.",
    },
    {
      q: "Candidate: I love Nepal a lot. Reference: I love Nepal very much. What is BLEU-2 (no smoothing)?",
      options: [
        "0.5000",
        "0.6000",
        "0.5477",
        "0.3000",
      ],
      answer: 2,
      why: "P1 = 3/5 = 0.6, P2 = 2/4 = 0.5, BP = 1 (c = r = 5), so BLEU-2 = sqrt(0.6 × 0.5) = sqrt(0.30) = 0.5477.",
    },
  ],
};
