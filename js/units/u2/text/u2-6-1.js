// 2.6.1 The distributional hypothesis. Shorter page: not an exam focus topic.
export const subject = {
  id: "u2-6-1",
  title: "The distributional hypothesis",
  theory: [
    {
      label: "The company a word keeps",
      points: [
        "The distributional hypothesis says words that occur in similar contexts tend to have similar meanings.",
        "It is often summed up as 'you shall know a word by the company it keeps'.",
        "The line is commonly attributed to the linguist J. R. Firth.",
      ],
      pitfalls: [
        {
          lead: "Similar context, not same meaning.",
          text: "Hot and cold occur in the same contexts and so look close. The hypothesis gives relatedness of use, and antonyms are the standard counter-example.",
        },
      ],
      figure: "A word in the centre with its neighbours as orbiting chips; a second word with nearly the same orbiting chips is drawn next to it.",
    },
    {
      label: "Worked example: cat and dog",
      points: [
        "In “The cat drinks milk” and “The dog drinks milk”, cat and dog both sit between the and drinks.",
        "Counting neighbours within one word, the rows for cat and dog are the same, [the 1, drinks 1], so their cosine is 1.",
        "cat and milk share only drinks, so their cosine is 0.7071.",
      ],
      pitfalls: [
        {
          lead: "Window size matters.",
          text: "A window of 1 sees syntax-like neighbours; a larger window sees topic-like ones. State the window when you show co-occurrence counts.",
        },
        {
          lead: "Counts need enough text.",
          text: "Two sentences make cat and dog identical here, but a real corpus has noise. The hypothesis is statistical and needs large amounts of text.",
        },
      ],
      figure: "Two sentences stacked with the words aligned in columns; cat and dog fall in the same column and their neighbour rows are drawn as identical bars.",
    },
    {
      label: "More examples",
      points: [
        "Apple, orange and banana often occur with fruit, sweet, eat and juice, so their vectors become similar.",
        "Doctor frequently appears near hospital, patient, medicine and nurse.",
        "The model learns the meaning of doctor from those contexts.",
      ],
      figure: "Three fruit words connected to four shared context words; doctor on a separate cluster with its own context words.",
    },
    {
      label: "From company to vectors",
      points: [
        "Count how often each word appears near each other word in a co-occurrence matrix, and each row is already a vector for a word.",
        "Word2Vec and GloVe compress this information into short dense vectors.",
        "Cosine similarity then compares them.",
      ],
      pitfalls: [
        {
          lead: "It gives one vector per word.",
          text: "Counting all contexts of bank together mixes its senses. The next page explains the limit and the contextual remedy.",
        },
      ],
      figure: "A co-occurrence matrix with rows highlighted; an arrow compresses a long sparse row into a short dense one, and a cosine value is read between two such rows.",
    },
    {
      label: "Why it works",
      points: [
        "Large text collections reveal usage patterns.",
        "A word with many occurrences leaves a stable fingerprint of neighbours.",
        "Nothing needs to be labelled by hand: the corpus itself supplies the training signal.",
      ],
      figure: "A growing heap of text with a word's fingerprint bar chart sharpening as more sentences are added.",
    },
  ],
  data: {
    sentences: [["the", "cat", "drinks", "milk"], ["the", "dog", "drinks", "milk"]],
    vocab: ["the", "cat", "drinks", "milk", "dog"],
    window: 1,
    computed: {
      catRow: "cooccurrence(sentences, vocab, 1)[cat]: [1, 0, 1, 0, 0]",
      dogRow: "cooccurrence(...)[dog]: [1, 0, 1, 0, 0]",
      catDog: "cosine(catRow, dogRow): 1",
      catMilk: "cosine(catRow, milkRow): 0.7071",
    },
  },
};
