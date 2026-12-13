// 7.2.2 Cross-lingual transfer. Theory and pitfalls depth. Scores are made-up illustrative numbers; arithmetic is hand-checked.
const T = String.raw;

export const subject = {
  id: "u7-2-2",
  title: "Cross-lingual transfer",
  theory: [
    {
      label: "Train once, use in another language",
      points: [
        "In cross-lingual transfer a model is fine-tuned on labelled data in a source language, usually English.",
        "It is then applied to a target language with no labelled data, which is zero-shot transfer.",
        "It helps most for languages like Nepali that have few labelled examples.",
      ],
      figure: "A model fine-tuned on English labels and then asked to label Nepali sentences, with a no-labels note on the Nepali side.",
      pitfalls: [
        { lead: "Test in the target language.", text: "An English score says nothing about Nepali. Build a small labelled Nepali test set." },
      ],
    },
    {
      label: "Why it works at all",
      points: [
        "A multilingual model maps similar meanings in different languages to nearby vectors, helped by shared subwords and shared structure.",
        "A classifier trained on English vectors therefore lands on similar regions for Hindi and Nepali sentences.",
        "The match is imperfect, and weaker for distant languages and different scripts.",
      ],
      figure: "A two-dimensional plot of sentence vectors where English, Hindi and Nepali positives sit near each other; a classifier line crosses all of them.",
      pitfalls: [
        { lead: "Transfer is uneven.", text: "Close languages with similar scripts transfer better. A good Hindi result does not predict Nepali." },
      ],
    },
    {
      label: "Measure the gap",
      points: [
        "Illustrative accuracy after English fine-tuning: English 0.90, Hindi 0.82, Nepali 0.70.",
        "The gaps to English are 0.08 and 0.20.",
        "Nepali keeps 0.70 / 0.90 = 0.7778 of English accuracy, Hindi 0.82 / 0.90 = 0.9111.",
        "A larger gap shows a weaker transfer.",
      ],
      formula: T`\text{gap}_L=\text{acc}_{\text{src}}-\text{acc}_L,\qquad \text{retention}_L=\dfrac{\text{acc}_L}{\text{acc}_{\text{src}}}`,
      inWords: "how much accuracy is lost in the target language, as a difference and as a share of the source score.",
      figure: "Three bars for English, Hindi and Nepali with the gaps bracketed and a retention percentage printed above each target bar.",
      pitfalls: [
        { lead: "Retention hides the base.", text: "A retention of 0.78 is poor if English is 0.99. Quote the source score beside it." },
      ],
    },
    {
      label: "Ways to close the gap",
      points: [
        "Translate-train: machine-translate the English training data into the target language and fine-tune on it.",
        "Translate-test: translate the target text into English and use the English model.",
        "Few-shot: fine-tune on a few hundred target-language examples.",
        "Translation errors can add noise, so check each option on a target-language test set.",
      ],
      figure: "Three routes from English labels to Nepali predictions: translate-train, translate-test and few-shot fine-tune, each with its cost label.",
      pitfalls: [
        { lead: "Translated data is noisy.", text: "Translate-train copies translation errors into the labels. Sample and check some examples." },
      ],
    },
  ],
  data: {
    accuracy: { English: 0.9, Hindi: 0.82, Nepali: 0.7 },
    computed: {
      "gap.Hindi": "0.90 - 0.82 = 0.08",
      "gap.Nepali": "0.90 - 0.70 = 0.20",
      "retention.Hindi": "0.82 / 0.90 = 0.9111",
      "retention.Nepali": "0.70 / 0.90 = 0.7778",
    },
  },
};
