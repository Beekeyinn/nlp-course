// 2.6.1 The distributional hypothesis. Shorter page: not an exam focus topic.
const T = String.raw;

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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-6-1.js.
  intuition: {
    text: T`Describe each word by what stands beside it. The counts for cat are [the {{catRow.0}}, drinks {{catRow.2}}], and dog has the same counts, so the cosine of their rows is {{f.catDog}}. Milk shares only drinks with cat, so its cosine with cat is {{f.catMilk}}. Pick two words and read their rows.`,
    figure: "Two groups of radio buttons choose a first and a second word. A table shows each chosen word's neighbour counts, with the columns they share marked in words. A bar and a printed number give the cosine of the two rows.",
  },
  workItOut: {
    kind: "calc",
    steps: [
      {
        label: "Write the sentences",
        calc: T`{{s.sentence0}}
{{s.sentence1}}
window = {{window}}: count one word on each side`,
        why: "The window says how far from a word we look for its neighbours.",
      },
      {
        label: "Count the neighbours of cat",
        calc: T`Word order: {{s.vocab}}
cat sits between the and drinks
cat = [{{catRow.0}}, {{catRow.1}}, {{catRow.2}}, {{catRow.3}}, {{catRow.4}}]`,
        why: "One count per word in the list, so every word gets a row of the same length.",
      },
      {
        label: "Count the neighbours of dog and milk",
        calc: T`dog = [{{dogRow.0}}, {{dogRow.1}}, {{dogRow.2}}, {{dogRow.3}}, {{dogRow.4}}]
milk = [{{milkRow.0}}, {{milkRow.1}}, {{milkRow.2}}, {{milkRow.3}}, {{milkRow.4}}]`,
        why: "Milk has drinks on its left in both sentences, so drinks counts twice.",
      },
      {
        label: "Compare cat with dog",
        calc: T`$\text{cat}\cdot\text{dog}$ = {{catRow.0}}·{{dogRow.0}} + {{catRow.2}}·{{dogRow.2}} = {{dotCatDog}}
length of cat = {{f.normCat}}, length of dog = {{f.normDog}}
cosine = {{dotCatDog}} / ({{f.normCat}} × {{f.normDog}}) = {{f.catDog}}`,
        why: "A cosine of one means the two rows point the same way.",
      },
      {
        label: "Compare cat with milk",
        calc: T`$\text{cat}\cdot\text{milk}$ = {{catRow.2}}·{{milkRow.2}} = {{dotCatMilk}}
length of milk = {{normMilk}}
cosine = {{dotCatMilk}} / ({{f.normCat}} × {{normMilk}}) = {{f.catMilk}}`,
        why: "Only drinks is shared, so the rows overlap less and the cosine drops.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Count the neighbours of every word with window {{window}}: cat gets [the {{catRow.0}}, drinks {{catRow.2}}]." },
      { caption: "Put the cat and dog rows side by side: dog gets [the {{dogRow.0}}, drinks {{dogRow.2}}], the same counts." },
      { caption: "Mark the columns where both rows are above zero: the and drinks are shared." },
      { caption: "Divide the dot product {{dotCatDog}} by the two lengths: cat and dog score {{f.catDog}}, cat and milk score {{f.catMilk}}." },
    ],
  },
  check: [
    {
      q: "What does the distributional hypothesis claim?",
      options: [
        "Words used in similar contexts tend to have similar meanings.",
        "Words with similar spellings tend to have similar meanings.",
        "Each word has a fixed meaning that no text can change.",
        "Frequent words in a corpus always matter more than rare words.",
      ],
      answer: 0,
      why: [
        "Correct: this is the idea behind knowing a word by the company it keeps. Patterns of use carry meaning.",
        "Not correct: spelling is not the evidence. Cat and dog look different but keep the same neighbours, and the claim is about neighbours.",
        "Not correct: the claim says the opposite. Meaning is read from the contexts in a text, not from a fixed entry.",
        "Not correct: how often a word occurs is a different question. The claim compares what stands around words.",
      ],
    },
    {
      q: "In “{{s.sentence0}}” and “{{s.sentence1}}”, count the neighbours one word on each side. What is the cosine of the rows for cat and dog?",
      options: ["{{f.direct}}", "{{f.catMilk}}", "{{f.catDog}}", "{{f.dotCatDog}}"],
      answer: 2,
      why: [
        "Not correct: {{f.direct}} is how often cat stands next to dog, which is never. The cosine compares whole rows, and these rows are the same.",
        "Not correct: {{f.catMilk}} is the cosine of cat and milk, which share only drinks. Cat and dog share both the and drinks.",
        "Correct: the dot product {{dotCatDog}} divided by {{f.normCat}} × {{f.normDog}} gives {{f.catDog}}, so the rows point the same way.",
        "Not correct: {{f.dotCatDog}} is the dot product before dividing by the two lengths. A cosine never goes above 1.",
      ],
    },
    {
      q: "Cat and milk get a cosine of {{f.catMilk}}, lower than cat and dog. What explains the lower value?",
      options: [
        "Milk has more letters than cat, so its row of counts is scaled down.",
        "Cat and milk share only one neighbour, drinks, so their rows overlap partly.",
        "Milk is counted twice as often as cat, and the cosine punishes larger counts.",
        "Cat and milk never share a sentence, so their rows have nothing in common.",
      ],
      answer: 1,
      why: [
        "Not correct: a row holds neighbour counts, not spelling. The number of letters in a word never enters it.",
        "Correct: the dot product is {{dotCatMilk}}, from drinks only, and dividing by {{f.normCat}} × {{normMilk}} gives {{f.catMilk}}.",
        "Not correct: the cosine divides by the length of each row, so a bigger count alone does not change the direction. Milk's row is just drinks {{milkRow.2}}.",
        "Not correct: cat and milk do share a sentence. What the rows compare is their neighbours, and they share drinks.",
      ],
    },
    {
      q: "Hot and cold both appear beside words like weather, water and day. What does the hypothesis suggest about their rows?",
      options: [
        "They cannot be compared, since antonyms never turn up in the same sort of text.",
        "They look unrelated, since opposite meanings must use completely different neighbours.",
        "They become identical vectors, since the hypothesis says context fixes meaning exactly.",
        "They look similar, since the rows record shared company and not opposite meaning.",
      ],
      answer: 3,
      why: [
        "Not correct: antonyms such as hot and cold often appear in the same kinds of text, so their rows can be compared and come out close.",
        "Not correct: opposite words often keep the same company, so their rows overlap a lot. That overlap is the known weakness of the hypothesis.",
        "Not correct: similar rows are not identical rows. The hypothesis gives relatedness of use, not an exact match of meaning.",
        "Correct: the rows count neighbours only, so hot and cold look close. That is why antonyms are the standard counter-example.",
      ],
    },
    {
      q: "A corpus has two sentences, “{{input.first}}” and “{{input.second}}”. Count the neighbours one word on each side (window {{input.window}}). What is the cosine of the cat and dog rows?",
      compute: true,
      options: [
        "Zero: cat never stands next to dog",
        "Dot product divided by both lengths",
        "Dot product divided by one length only",
        "Compare only the shared neighbour",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.direct}} is how often cat stands next to dog, which is never. The cosine compares the whole neighbour rows, not whether the words touch.",
        "Correct: the rows share only the neighbour a, so the dot product is {{alt.dot}}, and dividing by {{f.alt.normCat}} × {{f.alt.normDog}} gives {{f.alt.cos}}.",
        "Not correct: {{f.alt.oneLength}} divides the dot product {{alt.dot}} by one length, {{f.alt.normCat}}, only. Both rows need dividing by their own lengths.",
        "Not correct: {{f.alt.sharedOnly}} ignores eats and runs. Those neighbours differ, so they pull the rows apart.",
      ],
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
