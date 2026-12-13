// Topic 7.2 Check: multilingual NLP and Devanagari. Counts verified with js/core/unicode.js.
export const check = {
  topic: "7.2",
  questions: [
    {
      q: "How many code points, grapheme clusters and UTF-8 bytes does the Nepali word नेपाल have?",
      options: ["5 code points, 3 clusters, 15 bytes", "3 code points, 5 clusters, 15 bytes", "5 code points, 5 clusters, 5 bytes", "3 code points, 3 clusters, 9 bytes"],
      answer: 0,
      why: "न े प ा ल is 5 code points; the reader sees ने, पा, ल, which is 3 clusters; each Devanagari code point is 3 bytes in UTF-8, so 5 × 3 = 15.",
    },
    {
      q: "The sentence नेपाल सुन्दर देश हो has 16 Devanagari code points and 3 spaces. How many UTF-8 bytes is it?",
      options: ["19", "48", "51", "57"],
      answer: 2,
      why: "16 Devanagari code points × 3 bytes = 48, plus 3 spaces × 1 byte = 51. The 19 is the code-point count.",
    },
    {
      q: "A byte-level BPE trained only on English text is given the Nepali sentence above. Why does it return about 12 tokens per word?",
      options: [
        "Nepali has longer words than English.",
        "It has no merges for Devanagari byte sequences, so each 3-byte letter stays as separate byte tokens.",
        "It deletes vowel signs.",
        "Spaces are counted as tokens.",
      ],
      answer: 1,
      why: "The learned merges come from English bytes. The Devanagari bytes are never merged, so the sentence stays at 48 tokens for 4 words: fertility 12.",
    },
    {
      q: "A multilingual model sees 90, 9 and 1 units of data in three languages. With sampling exponent 0.3, what share does the smallest language get?",
      options: ["0.010", "0.147", "0.333", "0.285"],
      answer: 1,
      why: "$p^{0.3} = [0.9^{0.3}, 0.09^{0.3}, 0.01^{0.3}]$ = [0.969, 0.486, 0.251], sum 1.706, so the smallest gets 0.251 / 1.706 = 0.147, up from 0.01.",
    },
    {
      q: "After English fine-tuning, accuracy is English 0.90 and Nepali 0.70. What are the gap and the retention for Nepali?",
      options: ["Gap 0.20, retention 0.78", "Gap 0.20, retention 1.29", "Gap 0.10, retention 0.78", "Gap 0.78, retention 0.20"],
      answer: 0,
      why: "Gap = 0.90 - 0.70 = 0.20. Retention = 0.70 / 0.90 = 0.7778.",
    },
    {
      q: "What does the curse of multilinguality describe?",
      options: [
        "Models cannot read more than one script.",
        "With fixed capacity, adding more languages beyond a point lowers quality per language.",
        "Translation always loses meaning.",
        "Small languages are always better than large ones.",
      ],
      answer: 1,
      why: "Capacity is shared among languages. Transfer helps low-resource languages at first, then each language gets less capacity, so larger models and vocabularies are needed.",
    },
  ],
};
