// Topic 5.1 Check. answer = index into options.
export const check = {
  topic: "5.1",
  questions: [
    {
      q: "Why can pretraining use raw web text without human labels?",
      options: [
        "Annotators label each sentence in advance.",
        "The labels come from the text itself: the hidden word or the next word.",
        "Pretraining copies labels from a smaller model.",
        "It does not use a loss function.",
      ],
      answer: 1,
      why: "Masked and next-word objectives take their targets from the text, so no human labelling is needed.",
    },
    {
      q: "A 6-word sentence is processed with a causal mask. How many position pairs can read each other, out of 36 under full attention?",
      options: ["6", "15", "21", "36"],
      answer: 2,
      why: "A causal mask keeps the lower triangle: 6 × 7 / 2 = 21 pairs.",
    },
    {
      q: "In a toy model the true hidden word gets probability 0.25. What is the loss −ln p?",
      options: ["0.25", "0.6931", "1.3863", "4.0"],
      answer: 2,
      why: "−ln 0.25 = ln 4 = 1.3863. A smaller probability for the true word gives a larger loss.",
    },
    {
      q: "LoRA with r = 4 is added to one 1024 × 1024 matrix. How many numbers does it train?",
      options: ["4,096", "8,192", "1,048,576", "4,194,304"],
      answer: 1,
      why: "d·r + r·k = 1024·4 + 4·1024 = 8,192, which is 0.78% of the 1,048,576 numbers in the matrix.",
    },
    {
      q: "You have a very small labelled set, little compute and need a quick baseline. Which adaptation fits best?",
      options: [
        "Full fine-tuning of every weight.",
        "Pretraining a new model from scratch.",
        "Freeze the backbone and train only a new task head.",
        "Add more attention layers.",
      ],
      answer: 2,
      why: "Feature extraction trains only a head, so it needs little data and compute; it is the usual choice for a fast baseline.",
    },
    {
      q: "A decoder is pretrained for next-word prediction but with a full attention mask. What goes wrong?",
      options: [
        "Nothing, since more context always helps.",
        "Each position can read the very word it must predict, so training is easy and generation fails.",
        "The model can no longer be fine-tuned.",
        "The loss becomes negative.",
      ],
      answer: 1,
      why: "Next-word training needs the causal mask. Without it the model copies the answer during training and has nothing to copy when it generates.",
    },
  ],
};
