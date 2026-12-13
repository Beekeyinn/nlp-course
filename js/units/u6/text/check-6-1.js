// Topic 6.1 Check. answer = index into options.
export const check = {
  topic: "6.1",
  questions: [
    {
      q: "Logits are [2.0, 1.0, 0.1]. At temperature T = 1 the top token has probability 0.6590. What is it at T = 0.5?",
      options: ["0.3333", "0.5017", "0.8638", "1.0000"],
      answer: 2,
      why: "Dividing the logits by 0.5 gives [4.0, 2.0, 0.2]; softmax gives 0.8638, 0.1169, 0.0193. A lower temperature sharpens the distribution.",
    },
    {
      q: "A prompt has 30 instruction tokens, 4 examples of 25 tokens each and a 20-token query. How many tokens is it, and how many times longer than the zero-shot prompt (30 + 20)?",
      options: ["100 tokens, 2 times", "150 tokens, 3 times", "150 tokens, 4 times", "200 tokens, 4 times"],
      answer: 1,
      why: "30 + 4 × 25 + 20 = 150 tokens against 50 for zero-shot, a factor of 3. Every example costs tokens on every call.",
    },
    {
      q: "Which statement about few-shot prompting is correct?",
      options: [
        "It fine-tunes the model on the examples in the prompt.",
        "It changes the input so the output probabilities shift, and no weights change.",
        "It permanently teaches the model the task for later calls.",
        "It works only when the examples are all the same label.",
      ],
      answer: 1,
      why: "Prompting is conditioning: examples shift the next-token probabilities for this call only. The weights are exactly the same before and after.",
    },
    {
      q: "A lab runs 7 batches of 18 samples and 12 samples fail quality control. A chain-of-thought answer computes 18 × 7 = 126 and then 126 − 12. What is the final answer?",
      options: ["90", "114", "126", "138"],
      answer: 1,
      why: "The second step subtracts the failures from the total: 126 − 12 = 114 usable samples.",
    },
    {
      q: "Five sampled reasoning chains end with 114, 114, 126, 114 and 112. What does self-consistency return, and with what share of the votes?",
      options: ["126, 20%", "112, 20%", "114, 60%", "114, 80%"],
      answer: 2,
      why: "114 appears in 3 of 5 chains: 3/5 = 0.60. The other answers are treated as errors in single chains.",
    },
    {
      q: "You must classify a short product review as Positive, Neutral or Negative with clear labels. Which prompting choice is the best first attempt?",
      options: [
        "Chain-of-thought with a long reasoning scaffold.",
        "A zero-shot prompt with the labels and a return-only-the-label rule.",
        "Fine-tuning the model on the review.",
        "Twenty examples all labelled Positive.",
      ],
      answer: 1,
      why: "The task is familiar and the format simple, so start with zero-shot. Add examples or reasoning only if a real failure shows you need them.",
    },
  ],
};
