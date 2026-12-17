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
      formula: T`z=w_1x+w_2y+b`,
      inWords: "a classifier line scores a vector by weighting its two coordinates and adding a bias; the sign of the score is the label.",
      symbols: [
        { sym: "$z$", means: "the score of a vector: above zero the line calls it positive, below zero negative" },
        { sym: "$x,\\ y$", means: "the two coordinates of a sentence vector in the toy picture" },
        { sym: "$w_1,\\ w_2$", means: "the weights of the line on the first and the second coordinate" },
        { sym: "$b$", means: "the bias: a fixed offset added to the score" },
      ],
      figure: "A two-dimensional plot of sentence vectors where English, Hindi and Nepali positives sit near each other; a classifier line crosses all of them.",
      pitfalls: [
        { lead: "Transfer is uneven.", text: "Close languages with similar scripts usually transfer better. A good Hindi result does not predict Nepali." },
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
      formula: T`\text{gap}_L=\text{acc}_{\text{src}}-\text{acc}_L,\qquad
\text{retention}_L
=\dfrac{\text{acc}_L}{\text{acc}_{\text{src}}}`,
      inWords: "how much accuracy is lost in the target language, as a difference and as a share of the source score.",
      symbols: [
        { sym: "$\\text{gap}_L$", means: "the accuracy lost in target language L, as a difference in accuracy" },
        { sym: "$\\text{retention}_L$", means: "the share of the source accuracy that language L keeps, as a ratio" },
        { sym: "$\\text{acc}_{\\text{src}}$", means: "the accuracy in the source language, where the model was fine-tuned" },
        { sym: "$\\text{acc}_L$", means: "the accuracy of the same model on a test set in the target language" },
        { sym: "$L$", means: "the target language, such as Hindi or Nepali" },
      ],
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
    {
      label: "The routes side by side",
      reactOnly: true,
      points: [
        "The routes differ in what they need and where they can fail.",
        "Treat the table as a guide, and check each route on a test set in the target language.",
      ],
      table: {
        caption: "Four ways to use English labels in another language",
        cols: ["Route", "Target labels", "Translation", "Main risk"],
        rows: [
          ["Zero-shot", "None", "None", "Often weaker for distant languages and other scripts"],
          ["Translate-train", "None; the English labels are carried over", "English training data, once, into the target language", "Translation errors are copied into the labels"],
          ["Translate-test", "None", "Target text into English, at every use", "Slower at run time, and meaning can be lost before the model sees it"],
          ["Few-shot", "A small set, labelled by hand", "None", "Labelling effort, and a small set may not be typical"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Zero-shot transfer applies a model tuned on one language to another with no target labels.",
        "It works because a multilingual model puts similar meanings near each other.",
        "Gap is source minus target accuracy; retention is target over source.",
        "Quote the source score beside retention, and test in the target language.",
        "Close the gap with translate-train, translate-test or few-shot.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  data: {
    accuracy: { English: 0.9, Hindi: 0.82, Nepali: 0.7 },
    // Illustrative inputs (invented, not measured). Outputs computed.
    // Slider floor; top = source accuracy.
    slider: { min: 0.4 },
    // Toy vectors [lang, positive, x, y]; line fitted on English, positive when w.[x, y] + b > 0.
    // One Nepali point wrong side: transfer uneven. Vector count is a picture, not the accuracy.
    scatter: {
      langs: ["English", "Hindi", "Nepali"],
      line: { w: [1, 1], b: 0 },
      view: 3,
      points: [
        ["English", true, 2.2, 1.6],
        ["English", false, -2, -1.4],
        ["Hindi", true, 1.5, 2.1],
        ["Hindi", false, -1.6, -2],
        ["Nepali", true, 0.6, -0.9],
        ["Nepali", false, -1.2, -1.7],
      ],
    },
    computed: {
      "gap.Hindi": "0.90 - 0.82 = 0.08",
      "gap.Nepali": "0.90 - 0.70 = 0.20",
      "retention.Hindi": "0.82 / 0.90 = 0.9111",
      "retention.Nepali": "0.70 / 0.90 = 0.7778",
    },
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-2-2.js.
  intuition: {
    text: "A model fine-tuned on English is tested in another language. With English at {{a.src}} and the target at {{a.target.accuracy}}, the gap is {{a.target.gap}} and retention is {{f.target.retention}}. The line fitted on English splits the toy vectors: {{scatter.right}} of {{scatter.total}} are on the right side, and Nepali has {{s.nepaliSide}}. The vectors are a picture; their count is not the accuracy.",
    figure: "Two controls. A slider and number box for the target-language accuracy: bars for English (source) and the target, a bracket for the gap with its value, and a retention bar, all with values printed. Three language checkboxes (English, Hindi, Nepali): a scatter of toy sentence vectors with the English-fitted line, filled marks for positive and open marks for negative, a cross on every point on the wrong side, and the count on the right side printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model fine-tuned on English scores {{a.src}} in English, {{a.acc.Hindi}} in Hindi and {{a.acc.Nepali}} in Nepali, with no Hindi or Nepali labels. Find the gap and the retention of each target language, the retention to four decimals, and say which language transfers worse. A second part follows.`,
    steps: [
      {
        label: "Write the source and target accuracy",
        calc: T`English (source) = {{a.src}}
Hindi = {{a.acc.Hindi}}
Nepali = {{a.acc.Nepali}}`,
        why: "The model was fine-tuned on English only, so English is the source. The others are tested with no labels of their own.",
      },
      {
        label: "Subtract to get each gap",
        formula: T`\text{gap}_L=\text{acc}_{\text{src}}-\text{acc}_L`,
        inWords: "the English accuracy minus the accuracy in language L.",
        calc: T`gap = source − target
Hindi: {{a.src}} − {{a.acc.Hindi}} = {{a.gap.Hindi}}
Nepali: {{a.src}} − {{a.acc.Nepali}} = {{a.gap.Nepali}}`,
        why: "The gap is the accuracy lost. A larger gap shows a weaker transfer.",
      },
      {
        label: "Divide to get each retention",
        formula: T`\text{retention}_L=\dfrac{\text{acc}_L}{\text{acc}_{\text{src}}}`,
        inWords: "the accuracy in language L divided by the English accuracy.",
        calc: T`retention = target / source
Hindi: {{a.acc.Hindi}} / {{a.src}} = {{f.keep.Hindi}}
Nepali: {{a.acc.Nepali}} / {{a.src}} = {{f.keep.Nepali}}`,
        why: "Retention is the share of the English accuracy that the target keeps, so it can be compared across sources of different strength.",
      },
      {
        label: "Compare the two languages",
        calc: T`larger gap: Nepali, {{a.gap.Nepali}} against {{a.gap.Hindi}}
lower retention: Nepali, {{f.keep.Nepali}} against {{f.keep.Hindi}}`,
        why: "A larger gap and a lower retention both say that Nepali transfers worse than Hindi here.",
      },
      {
        ask: T`Second part: read the English line and the side counts in See it, then score the Nepali vector that missed.`,
        label: "Count the toy vectors on the right side",
        formula: T`z=w_1x+w_2y+b`,
        inWords: "weight the two coordinates of a vector and add the bias; a score above 0 means the line calls it positive.",
        calc: T`line: {{s.lineText}} > 0 means positive
all: {{scatter.right}} of {{scatter.total}} on the right side
Hindi: {{s.hindiSide}}; Nepali: {{s.nepaliSide}}
{{s.missLine}}`,
        why: "These few vectors are a picture of uneven transfer. Their count is separate from the accuracies above.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with {{scatter.byLang.English.total}} labelled English vectors, positive or negative." },
      { caption: "Fine-tune on the English labels only, with no Hindi or Nepali label used." },
      { caption: "The fitted line is {{s.lineText}} = 0." },
      { caption: "Apply the line to the target vectors: Hindi has {{s.hindiSide}} on the right side, Nepali {{s.nepaliSide}}." },
      { caption: "Measure each target on its own test set: Hindi {{a.acc.Hindi}}, Nepali {{a.acc.Nepali}}, against English {{a.src}}." },
      { caption: "Subtract and divide: Nepali has gap {{a.gap.Nepali}} and retention {{f.keep.Nepali}}; Hindi has gap {{a.gap.Hindi}} and retention {{f.keep.Hindi}}." },
    ],
  },
  check: [
    {
      q: "A report says Nepali retention is {{f.keep.Nepali}}. Why should it also give the English score?",
      options: [
        "Because retention can only be worked out when the English score is above one half.",
        "Because one retention can come from a high English score or a low one, so the base matters.",
        "Because a retention below one always means the model has failed in the target language.",
        "Because retention is counted in points, and points cannot be compared across languages.",
      ],
      answer: 1,
      why: [
        "Not correct: retention is a plain ratio of two accuracies. It can be formed whatever the English score is.",
        "Correct: retention is a share, and a share of what is the base. The same {{f.keep.Nepali}} would mean something different if English were near chance or near the ceiling.",
        "Not correct: a value below one only says the target scores lower. Whether that is a failure depends on the task and on the score it started from.",
        "Not correct: retention is a ratio, so it has no unit of points. It is the gap that is in accuracy points.",
      ],
    },
    {
      q: "A model fine-tuned on English scores {{input.source}} on English and {{input.target}} on Nepali. What is the retention for Nepali?",
      compute: true,
      options: [
        "Divide the Nepali accuracy by the English accuracy",
        "Subtract the Nepali accuracy from the English accuracy",
        "Divide the English accuracy by the Nepali accuracy",
        "Take one minus the retention",
      ],
      answer: 0,
      why: [
        "Correct: retention = {{input.target}} / {{input.source}} = {{f.alt.right}}.",
        "Not correct: this gives {{f.alt.gap}}, which is the gap. Retention divides; it does not subtract.",
        "Not correct: this gives {{f.alt.inverted}}, with the source on top. Retention has the target on top, so it stays at or below one when the target scores lower.",
        "Not correct: this gives {{f.alt.lost}}, the share of English accuracy that was lost. Retention is the share that is kept.",
      ],
    },
    {
      q: "Hindi scores {{a.acc.Hindi}} after English fine-tuning. What does that say about Nepali?",
      options: [
        "Nepali will score the same, since both are written in Devanagari and so must behave alike.",
        "Nepali will score higher, because a language with little data is easier for a shared model to fit.",
        "Nepali will score lower by the same gap, since transfer costs a fixed amount for each language.",
        "Nepali may score differently, since transfer is uneven and only a Nepali test set can tell.",
      ],
      answer: 3,
      why: [
        "Not correct: a shared script helps, but it does not make two languages score alike. In the worked numbers Nepali is at {{a.acc.Nepali}} and Hindi at {{a.acc.Hindi}}.",
        "Not correct: little data is the reason zero-shot transfer is wanted, not a reason for a higher score. Nothing here makes the target easier.",
        "Not correct: the loss is not fixed. The gap is {{a.gap.Hindi}} for Hindi and {{a.gap.Nepali}} for Nepali, so it changes with the language.",
        "Correct: a good Hindi score does not predict Nepali. Close languages with similar scripts usually transfer better, so test in the target language.",
      ],
    },
    {
      q: "Translate-train copies English labels onto machine-translated text. What is its main risk?",
      options: [
        "It needs labelled Nepali examples to begin with, which defeats the purpose of the route.",
        "Translation errors reach the training text but the labels stay, so some examples mislead.",
        "It must translate each test sentence at run time, which makes every prediction slower.",
        "It cannot be tested properly, because the translated data has no matching English version.",
      ],
      answer: 1,
      why: [
        "Not correct: translate-train needs no target labels. The English labels are carried over to the translated text.",
        "Correct: a mistranslated sentence still carries its English label. Sample and check some translated examples before training.",
        "Not correct: that describes translate-test, which translates the target text into English at every use.",
        "Not correct: it can be tested like any route, on a labelled test set in the target language.",
      ],
    },
    {
      q: "Why can a classifier fitted on English vectors label some Nepali sentences at all?",
      options: [
        "Because the model translates every Nepali sentence into English before it classifies it.",
        "Because Nepali examples are mixed into the English training set when the model is fine-tuned.",
        "Because similar meanings sit near each other across languages, so one line can cut through them.",
        "Because the classifier line is refitted automatically for each new language that it meets.",
      ],
      answer: 2,
      why: [
        "Not correct: translation is a separate route, translate-test. Zero-shot transfer feeds the Nepali text to the model as it is.",
        "Not correct: fine-tuning used English labels only. No Nepali example is in it.",
        "Correct: a multilingual model maps similar meanings near each other. In the toy picture {{scatter.right}} of {{scatter.total}} vectors fall on the right side of the English line, though not all do.",
        "Not correct: the line is fixed after English fine-tuning. Nothing is refitted for Nepali, which is why the match is imperfect.",
      ],
    },
  ],
};
