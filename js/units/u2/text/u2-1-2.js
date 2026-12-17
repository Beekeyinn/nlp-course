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
      symbols: [
        { sym: "$P(\\text{word})$", means: "probability of picking this word from the corpus" },
        { sym: "$\\text{count of the word}$", means: "how many times the word appears" },
        { sym: "$\\text{total words}$", means: "number of word tokens in the corpus" },
      ],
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
      symbols: [
        { sym: "$P(B\\mid A)$", means: "chance that B comes next, given A just occurred" },
        { sym: "$P(A,B)$", means: "chance of A and B occurring together" },
        { sym: "$P(A)$", means: "chance of A on its own" },
        { sym: "$\\text{count}(\\cdot)$", means: "how many times that word or pair appears in the corpus" },
      ],
      pitfalls: [
        {
          lead: "Count the previous word as a first word.",
          text: "Count(w1) is the number of times w1 appears as the first word of a pair; some textbooks use the plain unigram count instead (see the context count note on the bigram page). A sentence-final word is not counted unless an end marker follows it.",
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
      formula: T`\hat P(w)=\dfrac{C(w)}{N}\qquad N=\sum_{w}C(w)`,
      inWords: "the estimate is the observed count divided by the number of tokens, nothing more.",
      symbols: [
        { sym: "$\\hat P(w)$", means: "estimated probability of word w, the hat marks an estimate" },
        { sym: "$C(w)$", means: "count of word w in the corpus" },
        { sym: "$N$", means: "total number of tokens in the corpus" },
        { sym: "$\\sum_{w}$", means: "add up over every different word w in the vocabulary" },
      ],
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
        "Real language depends on many earlier words, and using all of them is impractical.",
        "The Markov assumption says the next word depends only on the last few words.",
        "A bigram model keeps one previous word, a trigram model keeps two.",
      ],
      formula: T`P(w_i\mid w_1\dots w_{i-1})\approx P(w_i\mid w_{i-1})`,
      inWords: "forget everything except the previous word.",
      symbols: [
        { sym: "$P(w_i\\mid w_1\\dots w_{i-1})$", means: "chance of word i given every earlier word" },
        { sym: "$w_i$", means: "the word at position i" },
        { sym: "$w_{i-1}$", means: "the word just before position i" },
        { sym: "$\\approx$", means: "approximately equal, the shortcut we accept" },
      ],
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
  // New site fields (old site ignores them). {{placeholders}} fill from app/src/subjects/u2-1-2.js.
  intuition: {
    text: "A word's probability is a count divided by a total. In “{{s.cdb}}” the word cat appears {{cdb.count}} times among {{cdb.N}} tokens, so P(cat) = {{f.cdb.p}}. Those tokens hold only {{cdb.V}} different words, and that number is the vocabulary size. Type your own sentence below: the tokens, the vocabulary and every probability change together, and the probabilities always add up to 1.",
    figure: "A text box holding a sentence. Under it, one chip per token, then a table with one row per vocabulary word: its count, count divided by the number of tokens, and a bar for the probability. Token count N, vocabulary size V and the sum of the probabilities are printed. Every number updates as the sentence is edited.",
  },
  workItOut: {
    kind: "calc",
    question: T`One text is the whole corpus: {{s.ex1Text}}. Split it on spaces, with no start or end markers, and count a repeated word each time it occurs. Find the number of tokens $N$, the vocabulary size $V$, the count of each word, then $P(\text{I})$ and $P(\text{Python})$ to four decimals. Further parts follow.`,
    steps: [
      {
        label: "Split the sentence into tokens",
        calc: T`{{s.ex1Tokens}}
N = {{ex1.N}} tokens`,
        why: "Every occurrence of a word is one token, so repeats count again.",
      },
      {
        label: "Count each word",
        calc: T`I: {{ex1.counts.0}}, like: {{ex1.counts.1}}, NLP: {{ex1.counts.2}}
Python: {{ex1.counts.3}}, is: {{ex1.counts.4}}, fun: {{ex1.counts.5}}`,
        why: "A word's count is how many times it occurs.",
      },
      {
        label: "Count the distinct words and check the total",
        formula: T`N=\sum_{w}C(w)`,
        inWords: "add the counts of all the different words and you get back the number of tokens.",
        calc: T`V = {{ex1.V}}
The counts add up to {{ex1.countSum}}, the same as N.`,
        why: "If the counts do not add up to N, a word was missed or counted twice; V stays the number of different words.",
      },
      {
        label: "Probability of I",
        formula: T`\hat P(w)=\dfrac{C(w)}{N}`,
        inWords: "the count of the word divided by the number of tokens.",
        calc: T`$P(\text{I})$ = {{ex1.counts.0}} / {{ex1.N}} = {{f.ex1.pI}}`,
        why: "Divide by N, the tokens, not by V: the probabilities of all the words must add up to one.",
      },
      {
        label: "Probability of Python",
        formula: T`\hat P(w)=\dfrac{C(w)}{N}`,
        inWords: "the same division with the count of Python; N does not change.",
        calc: T`$P(\text{Python})$ = {{ex1.counts.3}} / {{ex1.N}} = {{f.ex1.pPython}}`,
        why: "The total is the same, and the count is smaller, so the probability is smaller.",
      },
      {
        ask: T`Part 2: find $P(\text{NLP}\mid\text{like})$ from pair counts, to four decimals.`,
        label: "Probability of NLP after like",
        formula: T`P(B\mid A)=\dfrac{\text{count}(A\,B)}{\text{count}(A)}`,
        inWords: "of the times A is seen as a first word, the fraction in which B follows it.",
        calc: T`Count(like NLP) = {{ex1.pairLikeNlp}}
Count(like) = {{ex1.contextLike}}, from the pairs like NLP and like Python
$P(\text{NLP}\mid\text{like})$ = {{ex1.pairLikeNlp}} / {{ex1.contextLike}} = {{f.ex1.pNlpGivenLike}}`,
        why: "A conditional probability divides by the count of the previous word, not by the total.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Split the sentence at the spaces: {{ex1.N}} tokens, with every repeat counted." },
      { caption: "Tally each distinct word: I {{ex1.counts.0}}, like {{ex1.counts.1}}, NLP {{ex1.counts.2}}, Python {{ex1.counts.3}}, is {{ex1.counts.4}}, fun {{ex1.counts.5}}." },
      { caption: "Count the distinct words: V = {{ex1.V}}, and the counts add up to N = {{ex1.N}}." },
      { caption: "Divide the count of I by N: {{ex1.counts.0}} / {{ex1.N}} = {{f.ex1.pI}}." },
      { caption: "Divide the count of Python by N: {{ex1.counts.3}} / {{ex1.N}} = {{f.ex1.pPython}}." },
    ],
  },
  check: [
    {
      q: "In the corpus “{{s.cdb}}”, what is the maximum likelihood estimate of P(cat)?",
      options: [
        "{{f.cdb.byVocab}}, because cat is one of the {{cdb.V}} vocabulary words",
        "{{f.cdb.byPairs}}, because cat's count is divided by the {{cdb.pairs}} word pairs",
        "{{f.cdb.p}}, because cat's count is divided by all {{cdb.N}} tokens",
        "{{f.cdb.byVocabCount}}, because cat's count is divided by the {{cdb.V}} vocabulary words",
      ],
      answer: 2,
      why: [
        "Not correct: this gives every vocabulary word the same chance. cat occurs {{cdb.count}} times, more than any other word, so its probability is above {{f.cdb.byVocab}}.",
        "Not correct: {{cdb.pairs}} is the number of word pairs. A word probability divides by the number of tokens, {{cdb.N}}.",
        "Correct: cat occurs {{cdb.count}} times among {{cdb.N}} tokens, so P(cat) = {{cdb.count}} / {{cdb.N}} = {{f.cdb.p}}.",
        "Not correct: the vocabulary size counts distinct words and is not the total. Dividing by it would let the word probabilities add up to more than 1.",
      ],
    },
    {
      q: "The corpus is “I love AI” and “I love NLP”. How many tokens and how many vocabulary words does it have?",
      options: [
        "{{love.N}} tokens and {{love.N}} vocabulary words",
        "{{love.N}} tokens and {{love.V}} vocabulary words",
        "{{love.V}} tokens and {{love.V}} vocabulary words",
        "{{love.V}} tokens and {{love.N}} vocabulary words",
      ],
      answer: 1,
      why: [
        "Not correct: the vocabulary counts each distinct word once. I and love repeat, so it has fewer words than there are tokens.",
        "Correct: two sentences of {{love.perSentence}} tokens give {{love.N}} tokens, and the distinct words are I, love, AI and NLP, so {{love.V}}.",
        "Not correct: this counts only the distinct words as tokens. Tokens count every occurrence, so repeats add to them.",
        "Not correct: this swaps the two counts. The vocabulary can never be larger than the number of tokens.",
      ],
    },
    {
      q: "In the corpus “I love AI” and “I love NLP”, what is P(AI | love)?",
      options: [
        "{{f.love.byNext}}, because the count of love AI is divided by the count of AI",
        "{{f.love.byTokens}}, because the count of love AI is divided by all {{love.N}} tokens",
        "{{f.love.byVocab}}, because the count of love AI is divided by the vocabulary size {{love.V}}",
        "{{f.love.pAI}}, because the count of love AI is divided by the count of love",
      ],
      answer: 3,
      why: [
        "Not correct: dividing by the count of AI gives P(love | AI), the probability in the other direction. P(AI | love) divides by the count of the word that comes first, love.",
        "Not correct: all {{love.N}} tokens is the total for a word probability. A conditional probability divides by the count of the previous word.",
        "Not correct: the vocabulary size counts distinct words, not how often love occurs. The denominator is Count(love).",
        "Correct: love starts {{love.context}} pairs, love AI and love NLP, and AI follows once, so {{love.pairCount}} / {{love.context}} = {{f.love.pAI}}.",
      ],
    },
    {
      q: "What does the Markov assumption say, and why do language models use it?",
      options: [
        "The next word depends only on the last few words, so short histories can be counted.",
        "Each word is independent of the words around it, so only word counts are needed.",
        "The next word depends on every earlier word, so longer histories are easier to count.",
        "The next word depends only on the first word of the sentence, so one count is enough.",
      ],
      answer: 0,
      why: [
        "Correct: keeping only the last word or two gives histories that recur in a corpus, so their probabilities can be estimated from counts.",
        "Not correct: that treats words as independent. The Markov assumption still looks at the previous words, so word order matters.",
        "Not correct: long histories rarely repeat in a corpus, so their counts are tiny or zero and cannot be estimated reliably.",
        "Not correct: the assumption keeps the most recent words, the ones just before the target, not the start of the sentence.",
      ],
    },
    {
      q: "A corpus is the single sentence “{{input.sentence}}”. What is P({{input.word}}), estimated from word counts?",
      compute: true,
      options: [
        "The count of the word divided by the number of tokens",
        "The count of the word divided by the number of word pairs",
        "The count of the word divided by the vocabulary size",
        "The probability of the word given the word before it",
      ],
      answer: 0,
      why: [
        "Correct: {{input.word}} occurs {{alt.count}} times among {{alt.N}} tokens, so P({{input.word}}) = {{alt.count}} / {{alt.N}} = {{f.alt.p}}.",
        "Not correct: {{alt.pairs}} is the number of word pairs, one fewer than the tokens. A word probability divides by the tokens, {{alt.N}}.",
        "Not correct: the vocabulary size {{alt.V}} counts distinct words. A word probability divides by the total number of tokens, {{alt.N}}.",
        "Not correct: this is P({{input.word}} | {{s.altPrev}}), which is {{f.alt.cond}} because {{s.altPrev}} is followed by {{input.word}} both times. It is a conditional probability, not P({{input.word}}).",
      ],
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
          check: {
            label: "Counts of I, like, NLP, Python, is and fun, then N and V (8 numbers)",
            expectedKey: "ex1CountsNV",
            steps: [
              "Split the sentence at the spaces and tally each word.",
              "The counts add up to N, so N = {{ex1.N}}; the number of distinct words is V = {{ex1.V}}.",
            ],
          },
        },
        {
          ask: "Give P(I) and P(Python), using P(word) = count / total words.",
          marks: 2,
          answer: "P(I) = 2/9 = 0.2222. P(Python) = 1/9 = 0.1111.",
          check: {
            label: "Probability of I, then probability of Python (2 numbers)",
            expectedKey: "ex1Probs",
            steps: [
              "Divide each count by N = {{ex1.N}}.",
              "{{ex1.counts.0}} / {{ex1.N}} for I and {{ex1.counts.3}} / {{ex1.N}} for Python.",
            ],
          },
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
          check: {
            label: "Probability that AI follows love (1 number)",
            expectedKey: "pAIGivenLove",
            steps: [
              "Count(love AI) = {{love.pairCount}} and Count(love) = {{love.context}}.",
              "{{love.pairCount}} / {{love.context}} = {{f.love.pAI}}.",
            ],
          },
        },
        {
          ask: "For the corpus cat dog cat cat bird, give the MLE of P(cat) and say what MLE means.",
          marks: 2,
          answer:
            "P(cat) = 3/5 = 0.6. MLE chooses the probabilities that best explain the observed data, which means using observed relative frequencies.",
          check: {
            label: "Maximum likelihood estimate of the probability of cat (1 number)",
            expectedKey: "pCatMle",
            steps: ["cat occurs {{cdb.count}} times in {{cdb.N}} words."],
          },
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
