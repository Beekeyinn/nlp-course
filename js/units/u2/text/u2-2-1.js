// 2.2.1 N-grams and the Markov assumption.
const T = String.raw;

export const subject = {
  id: "u2-2-1",
  title: "N-grams and the Markov assumption",
  theory: [
    {
      label: "What an n-gram is",
      points: [
        "An n-gram is a sequence of n consecutive words.",
        "For “I love studying NLP” the unigrams are the 4 words.",
        "The bigrams are “I love”, “love studying” and “studying NLP”; the trigrams are “I love studying” and “love studying NLP”.",
        "The four-gram is the whole sentence.",
      ],
      figure: "A window of width n moves one word at a time along I love studying NLP; each stop drops an n-gram into a labelled row (1-gram, 2-gram, 3-gram, 4-gram).",
    },
    {
      label: "Counting n-grams",
      points: [
        "A sentence of $L$ words has $L-n+1$ n-grams of length $n$. Counting windows from the left, the last $n-1$ positions cannot start one.",
        "Four words give 4, 3, 2 and 1 n-grams for n = 1 to 4.",
        "Adding the start and end markers, which later pages use, makes L two larger.",
      ],
      formula: T`\#\text{n-grams}=L-n+1`,
      inWords: "the window can start at each position except the last n - 1, so you lose n - 1 starts.",
      pitfalls: [
        {
          lead: "$L-n+1$, not $L-n$.",
          text: "Four words give 3 bigrams, not 4: $4-2+1=3$. Count the window positions, not the words.",
        },
        {
          lead: "Boundaries change the counts.",
          text: "Another common convention adds a start and an end marker: a four-word sentence then has 6 tokens and 5 bigrams. State which convention you used.",
        },
      ],
      figure: "A row of L boxes with the window drawn at its first and last positions; a counter shows L - n + 1 changing as n is changed.",
    },
    {
      label: "A language model",
      points: [
        "A language model estimates the probability of the next word, or of a whole word sequence.",
        "After “I drink”, water is far more likely than elephant.",
        "N-gram models do this by counting short word sequences in a corpus.",
      ],
      figure: "The text 'I drink ___' with candidate chips water, coffee, tea, elephant; chip height is probability, elephant almost flat.",
    },
    {
      label: "The chain rule",
      points: [
        "The probability of a sentence is the product of each word given all the words before it.",
        "This is exact.",
        "The long histories at the end of a sentence are almost never seen in any corpus, so they cannot be estimated.",
      ],
      formula: T`P(w_1,w_2,w_3)=P(w_1)\,P(w_2\mid w_1)\,P(w_3\mid w_1w_2)`,
      inWords: "multiply the chance of the first word, then of the second given the first, then of the third given the first two.",
      figure: "Three factors laid out left to right; the history under the last factor is a long brace highlighted in red.",
    },
    {
      label: "The Markov assumption",
      points: [
        "Keep only the last n - 1 words as history.",
        "A bigram model uses one previous word, a trigram model two.",
        "The product then needs only short, countable histories.",
      ],
      formula: T`P(w_i\mid w_1\dots w_{i-1})\approx P(w_i\mid w_{i-1}),\qquad P(w_i\mid w_{i-2}w_{i-1})\ \text{for a trigram}`,
      inWords: "the next word depends only on the one or two words just before it.",
      pitfalls: [
        {
          lead: "Bigram means one word of history.",
          text: "A bigram model conditions on one previous word and a trigram model on two. The name counts words in the pair, not the history.",
        },
        {
          lead: "The Markov step is an approximation.",
          text: "It drops real long-distance context, so “The keys to the cabinet are” and “The key to the cabinet is” look the same to a bigram model at the verb.",
        },
      ],
      figure: "The same sentence under bigram and trigram settings; the history brace shrinks to one word, then two, and the rest greys out.",
    },
    {
      label: "Why bigger n is not free",
      points: [
        "A vocabulary of $V$ words allows $V^n$ n-grams.",
        "With V = 5,000 that is 25,000,000 possible bigrams and 125,000,000,000 trigrams.",
        "A corpus shows only a tiny fraction of them.",
        "Larger n captures more context but makes counts sparse and memory large.",
      ],
      formula: T`\#\text{possible }n\text{-grams}=V^{\,n}`,
      inWords: "each of the n slots can hold any of the V words.",
      pitfalls: [
        {
          lead: "More context means more zeros.",
          text: "Raising n does not make the model better by itself. Counts get thinner, unseen n-grams multiply and smoothing or back-off becomes necessary.",
        },
      ],
      figure: "Square grid for bigrams with V = 5,000 mostly empty; a trigram cube beside it with only a few lit cells.",
    },
  ],
  exam: [
    {
      prompt: "Count and list n-grams. (5 marks)",
      parts: [
        {
          ask: "How many unigrams, bigrams, trigrams and four-grams does I love studying NLP have, and how many unigrams, bigrams and trigrams does I love natural language processing have?",
          marks: 3,
          answer:
            "L - n + 1 for L = 4 gives 4, 3, 2, 1. For L = 5 it gives 5, 4, 3 (and 2 four-grams).",
        },
        {
          ask: "List every bigram of the cat sat on the mat. How many are there, and are any repeated?",
          marks: 2,
          answer:
            "the cat, cat sat, sat on, on the, the mat. That is 5 = 6 - 2 + 1, and none repeats (the appears twice but never before the same word).",
        },
      ],
    },
    {
      prompt: "Chain rule and Markov assumption. (10 marks)",
      parts: [
        {
          ask: "Write the chain rule for the sentence I love NLP, then its bigram approximation.",
          marks: 4,
          answer:
            "Chain rule: P(I love NLP) = P(I) P(love | I) P(NLP | I love). Bigram approximation: P(I) P(love | I) P(NLP | love), because the Markov assumption keeps only the previous word.",
        },
        {
          ask: "Why can the exact chain rule not be estimated from a corpus?",
          marks: 3,
          answer:
            "The conditioning history grows with the sentence, and a long history almost never occurs in any corpus, so its count is 0 or 1 and the estimate is unreliable. Short histories repeat often enough to count.",
        },
        {
          ask: "A vocabulary has 5,000 words. How many different bigrams and trigrams are possible, and what problem does this create?",
          marks: 3,
          answer:
            "5,000² = 25,000,000 bigrams and 5,000³ = 125,000,000,000 trigrams. A corpus shows only a tiny part of them, so most valid n-grams have count 0 (data sparsity), and storing the table needs large memory.",
        },
      ],
    },
  ],
  data: {
    sentences: [
      { id: "studying", text: "I love studying NLP" },
      { id: "natural", text: "I love natural language processing" },
      { id: "mat", text: "the cat sat on the mat" },
    ],
    vocabSizes: [5000, 10000],
    computed: {
      studyingCounts: "ngrams(tokens, n).length for n = 1..4: [4,3,2,1]",
      naturalCounts: "ngrams(tokens, n).length for n = 1..4: [5,4,3,2]",
      matBigrams: "ngrams(tokens, 2): the cat, cat sat, sat on, on the, the mat (5)",
      withMarkers: "sentenceTokens(text, {boundary:true}).length: 6 for a 4-word sentence, 5 bigrams",
      possible5000: "possibleNgrams(5000, 2) = 25000000 and possibleNgrams(5000, 3) = 125000000000",
    },
  },
};
