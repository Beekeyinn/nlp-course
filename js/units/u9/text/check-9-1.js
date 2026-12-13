// Topic 9.1 Check: ethics, bias and privacy. Numbers hand-checked; WEAT numbers verified with js/core/ethics.js.
export const check = {
  topic: "9.1",
  questions: [
    {
      q: "A CV-screening tool consistently ranks candidates with male-coded names higher than equally qualified candidates with other names. Which of the four key risks is this?",
      options: [
        "Hallucination",
        "Bias",
        "Misinformation",
        "Data leakage",
      ],
      answer: 1,
      why: "The tool has inherited unfair patterns from its training data, which is bias. Hallucination is invented content, misinformation is false content spread widely, and data leakage is exposure of sensitive data.",
    },
    {
      q: "w = [2, 1], A = {[1, 0], [1, 1]}, B = {[0, 1], [-1, 1]}. What is the association s(w, A, B), the mean cosine to A minus the mean cosine to B?",
      options: [
        "0.86",
        "0.07",
        "0.92",
        "1.00",
      ],
      answer: 0,
      why: "Mean to A = (0.8944 + 0.9487) / 2 = 0.9216. Mean to B = (0.4472 - 0.3162) / 2 = 0.0655. s = 0.9216 - 0.0655 = 0.8561.",
    },
    {
      q: "Association scores are X = [0.3, 0.1] and Y = [-0.2, 0.0], with a sample standard deviation of 0.2082 over all four. What is the WEAT effect size?",
      options: [
        "0.30",
        "0.62",
        "1.44",
        "2.88",
      ],
      answer: 2,
      why: "d = (mean X - mean Y) / sd = (0.2 - (-0.1)) / 0.2082 = 1.4412. A large positive d means X leans toward A and Y toward B.",
    },
    {
      q: "A release has groups of 5, 4 and 2 records that look identical on the quasi-identifiers. What is its k-anonymity?",
      options: [
        "k = 4",
        "k = 5",
        "k = 11",
        "k = 2",
      ],
      answer: 3,
      why: "k is the size of the smallest group: min(5, 4, 2) = 2. Anyone in the group of 2 shares their profile with only one other person.",
    },
    {
      q: "A colleague publishes a post drafted by an AI tool and it contains a false statistic. Who is accountable?",
      options: [
        "The AI tool, because it generated the text.",
        "Nobody, because the text was machine-written.",
        "The person who published it, because users are accountable for all content they produce or publish via AI.",
        "The tool's vendor only.",
      ],
      answer: 2,
      why: "The person who produces or publishes AI-assisted content is accountable for it, so review it before publishing.",
    },
    {
      q: "A team removes the gender direction from an embedding space. Why can bias remain?",
      options: [
        "Because cosine similarity cannot be computed after the change.",
        "Because removing one direction hides the bias but words can still be grouped by their neighbours.",
        "Because the vectors become all zero.",
        "Because debiasing always makes the model more accurate.",
      ],
      answer: 1,
      why: "Gonen and Goldberg (2019) showed that projecting out a direction leaves groups separable by neighbours, so the bias is hidden, not removed.",
    },
  ],
};
