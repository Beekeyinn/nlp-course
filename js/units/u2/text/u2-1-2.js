// 2.1.2 Corpora, counts and probability. Inputs for live numbers in data; expected values in text.
const T = String.raw;

export const subject = {
  id: "u2-1-2",
  title: "Corpora, counts and probability",
  theory: [
    {
      label: "Corpus, tokens, vocabulary",
      points: [
        "A corpus is a large collection of text; the plural is corpora.",
        "Tokenization cuts it into tokens.",
        "The vocabulary is the list of distinct words.",
        "“I love NLP” and “I love AI” have 6 tokens but only 4 vocabulary words: I, love, NLP, AI.",
      ],
      pitfalls: [
        {
          lead: "Tokens are not vocabulary.",
          text: "Tokens count every occurrence; the vocabulary counts distinct words. In “I love NLP” and “I love AI” that is 6 against 4. Smoothing later uses the vocabulary size V.",
        },
      ],
      figure: "Two sentences split into token boxes; repeated words (I, love) merge into single chips in a vocabulary tray below, with token and vocabulary counters.",
    },
    {
      label: "Frequency and word probability",
      points: [
        "Count how often each word occurs, then divide by the total number of words.",
        "In the corpus “cat cat dog bird”, cat occurs twice out of four words.",
        "So there is a 50 percent chance of meeting cat.",
      ],
      formula: T`P(\text{word})=\dfrac{\text{count of the word}}{\text{total words}},\qquad P(\text{cat})=\dfrac{2}{4}=0.5`,
      inWords: "the share of all words in the corpus that are this word.",
      pitfalls: [
        {
          lead: "Divide by the right total.",
          text: "A word probability divides by the total number of words in the corpus. A conditional probability divides by the count of the previous word, not by the total.",
        },
      ],
      figure: "A bar per word whose height is its count; the cat bar is half of the total width of the row.",
    },
    {
      label: "Conditional probability",
      points: [
        "Language models predict the next word given the previous one.",
        "In the corpus “I love AI” and “I love NLP”, after love the words AI and NLP each appear once.",
        "So P(AI | love) = 0.5.",
      ],
      formula: T`P(B\mid A)=\dfrac{P(A,B)}{P(A)}=\dfrac{\text{count}(A\,B)}{\text{count}(A)}`,
      inWords: "of the times A is seen, the fraction in which B follows.",
      pitfalls: [
        {
          lead: "Count the previous word as a first word.",
          text: "Count(w1) is the number of times w1 appears as the first word of a pair. A sentence-final word is not counted unless an end marker follows it.",
        },
      ],
      figure: "The word love in the centre with two arrows to AI and NLP, each labelled 1 of 2.",
    },
    {
      label: "Maximum likelihood estimate",
      points: [
        "MLE picks the probabilities that best explain the observed data.",
        "In practice this means using observed frequencies.",
        "In “cat dog cat cat bird”, cat occurs 3 times in 5 words, so P(cat) = 3/5 = 0.6.",
      ],
      formula: T`\hat P(w)=\dfrac{C(w)}{N}`,
      inWords: "the estimate is the observed count divided by the number of tokens, nothing more.",
      pitfalls: [
        {
          lead: "MLE gives zero to unseen events.",
          text: "A word or pair that never occurs gets probability 0, and 0 wipes out any product it appears in. This is the problem smoothing fixes.",
        },
      ],
      figure: "Five tokens in a row, cat tokens filled; a fraction 3 over 5 builds under them.",
    },
    {
      label: "The Markov assumption",
      points: [
        "Real language depends on many earlier words, and using all of them is impossible.",
        "The Markov assumption says the next word depends only on the last few words.",
        "A bigram model keeps one previous word, a trigram model keeps two.",
      ],
      formula: T`P(w_i\mid w_1\dots w_{i-1})\approx P(w_i\mid w_{i-1})`,
      inWords: "forget everything except the previous word.",
      figure: "A long sentence with a sliding bracket that covers only the last word before the target; the greyed-out earlier words fade.",
    },
    {
      label: "Worked example: a three-sentence corpus",
      points: [
        "The corpus is: “The cat sat on the mat. The dog sat on the floor. The cat likes milk.”",
        "Lower-case it and drop the full stops: 16 tokens, 9 vocabulary words.",
        "P(cat) = 2/16 = 0.125.",
        "After cat the next word is sat once and likes once, so P(sat | cat) = 0.5.",
      ],
      pitfalls: [
        {
          lead: "State your tokenisation.",
          text: "Lower-casing and dropping the full stop change the counts. Another common choice counts the full stop as a word in a TF example. Say what you did.",
        },
      ],
      figure: "The three sentences as token rows; counters read tokens 16, vocabulary 9; cat tokens glow and the two words after cat link to P(sat | cat) = 0.5.",
    },
  ],
  exam: [
    {
      prompt: "Word frequency counter and vocabulary. (5 marks)",
      parts: [
        {
          ask: "Count how often each word occurs in the sentence I like NLP I like Python NLP is fun. Give the total number of words N and the vocabulary size V.",
          marks: 3,
          answer: "I 2, like 2, NLP 2, Python 1, is 1, fun 1. N = 9 words and V = 6 distinct words.",
        },
        {
          ask: "Give P(I) and P(Python), using P(word) = count / total words.",
          marks: 2,
          answer: "P(I) = 2/9 = 0.2222. P(Python) = 1/9 = 0.1111.",
        },
      ],
    },
    {
      prompt: "Conditional probability and MLE. (5 marks)",
      parts: [
        {
          ask: "The corpus is I love AI and I love NLP. State the formula for P(B | A) and find P(AI | love).",
          marks: 3,
          answer:
            "P(B | A) = Count(A B) / Count(A). Count(love AI) = 1 and Count(love) = 2 (love starts two pairs), so P(AI | love) = 1/2 = 0.5.",
        },
        {
          ask: "For the corpus cat dog cat cat bird, give the MLE of P(cat) and say what MLE means.",
          marks: 2,
          answer:
            "P(cat) = 3/5 = 0.6. MLE chooses the probabilities that best explain the observed data, which means using observed relative frequencies.",
        },
      ],
    },
  ],
  data: {
    examples: [
      {
        id: "three-sentences",
        sentences: ["The cat sat on the mat.", "The dog sat on the floor.", "The cat likes milk."],
        queries: [{ w: "cat" }, { prev: "cat", next: "sat" }],
      },
      { id: "ex1", docs: ["I like NLP I like Python NLP is fun"] },
      { id: "love-corpus", sentences: ["I love AI", "I love NLP"] },
      { id: "cat-dog-bird", sentences: ["cat dog cat cat bird"] },
    ],
    computed: {
      tokens16: "buildModel(sentences).N with boundary off: 16",
      vocab9: "buildModel(sentences).V: 9",
      pCat: "unigramProb(model, 'cat'): 2/16 = 0.125",
      pSatGivenCat: "bigramProb(model, 'cat', 'sat'): 0.5",
      ex1Counts: "countMatrix(tokens, vocab) from js/core/tfidf.js: [2,2,2,1,1,1]",
      ex1N: "9 tokens, V = 6",
      pI: "2/9 = 0.2222",
      pPython: "1/9 = 0.1111",
      pAIGivenLove: "bigramProb(loveModel, 'love', 'ai'): 0.5",
      pCatMle: "unigramProb(model, 'cat') on cat dog cat cat bird: 0.6",
    },
  },
};
