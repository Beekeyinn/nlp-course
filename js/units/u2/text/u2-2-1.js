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
      symbols: [
        { sym: "$\\#\\text{n-grams}$", means: "number of n-grams you can cut from the text" },
        { sym: "$L$", means: "length of the text in words" },
        { sym: "$n$", means: "size of the n-gram, words per window" },
      ],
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
      symbols: [
        { sym: "$P(w_1,w_2,w_3)$", means: "probability of the whole three-word sequence" },
        { sym: "$w_1,w_2,w_3$", means: "first, second and third word of the sequence" },
        { sym: "$\\mid$", means: "given, read as given that" },
      ],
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
      symbols: [
        { sym: "$P(w_i\\mid w_1\\dots w_{i-1})$", means: "chance of word i given every earlier word" },
        { sym: "$w_i$", means: "the word at position i" },
        { sym: "$w_{i-1}$", means: "the word just before position i" },
        { sym: "$\\approx$", means: "approximately equal, the shortcut we accept" },
        { sym: "$w_{i-2}$", means: "the word two positions before position i" },
      ],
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
      symbols: [
        { sym: "$\\#\\text{possible }n\\text{-grams}$", means: "number of different n-grams that could exist" },
        { sym: "$V$", means: "vocabulary size, number of distinct words" },
        { sym: "$n$", means: "size of the n-gram, words per window" },
      ],
      pitfalls: [
        {
          lead: "More context means more zeros.",
          text: "Raising n does not make the model better by itself. Counts get thinner, unseen n-grams multiply and smoothing or back-off becomes necessary.",
        },
      ],
      figure: "Square grid for bigrams with V = 5,000 mostly empty; a trigram cube beside it with only a few lit cells.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-2-1.js.
  intuition: {
    text: "Move a window along “{{s.studying}}”. One word wide, it stops {{studyingCounts.0}} times. Two wide, {{studyingCounts.1}}. Three wide, {{studyingCounts.2}}. Four wide, {{studyingCounts.3}}. A wider window runs out of room sooner, so every extra word of width removes one stop. Type your own sentence, change the width and move the window to see which words it covers.",
    figure: "A sentence typed by the learner as word chips. A width slider (1 to 6), a position slider that moves a highlighted window along the chips, and a switch for start and end markers. Beside it the list of every n-gram of that width with the current one marked, and the count L - n + 1 written out with the learner's own numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A sentence reads: {{s.studying}}. Treat each word as a token, lowercased, with no start or end markers. Find how many n-grams it has for each width $n$ from one to four, and list its bigrams. Then add one start marker and one end marker and recount the bigrams. Further parts follow.`,
    steps: [
      {
        label: "Count the words",
        calc: T`sentence: {{s.studying}}
words: {{s.studyingWords}}
$L$ = {{studyingLength}}`,
        why: "Every count below starts from the number of words.",
      },
      {
        label: "Move the window at each width",
        formula: T`\#\text{n-grams}=L-n+1`,
        inWords: "count the places the window can start: one fewer for each extra word of width.",
        calc: T`$n$ = 1: {{studyingLength}} − 1 + 1 = {{studyingCounts.0}}
$n$ = 2: {{studyingLength}} − 2 + 1 = {{studyingCounts.1}}
$n$ = 3: {{studyingLength}} − 3 + 1 = {{studyingCounts.2}}
$n$ = 4: {{studyingLength}} − 4 + 1 = {{studyingCounts.3}}`,
        why: "Count start positions, not words: the window can start on the first word too, so add one to $L-n$.",
      },
      {
        label: "List the bigrams",
        calc: T`bigrams: {{s.studyingBigrams}}
that is {{studyingCounts.1}} bigrams`,
        why: "Each bigram starts at a different word, and the last word starts none.",
      },
      {
        label: "Add the markers",
        formula: T`\#\text{n-grams}
=(L+2)-n+1`,
        inWords: "each marker is one more token, so the length becomes $L+2$ before the same count applies.",
        calc: T`$L+2$ = {{studyingLength}} + 2 = {{markedLength}}
bigrams: {{markedLength}} − 2 + 1 = {{markedBigrams}}`,
        why: "Name the convention in an exam answer: with markers there are more bigrams, because the start and the end each belong to a pair.",
      },
      {
        ask: T`Part 2: write the chain-rule probability of the last word, then its bigram version.`,
        label: "Keep one word of history",
        formula: T`P(w_i\mid w_1\dots w_{i-1})
\approx P(w_i\mid w_{i-1})`,
        inWords: "predict a word from only the one word just before it, not from every earlier word.",
        // \text{{{x}}}: outer braces TeX, inner pair placeholder.
        calc: T`full history: $P(\text{{{s.w3}}}\mid\text{{{s.w0}}}\ \text{{{s.w1}}}\ \text{{{s.w2}}})$
bigram: $P(\text{{{s.w3}}}\mid\text{{{s.w2}}})$`,
        why: "The cut loses long-distance context, but a one-word history repeats often enough in a corpus to be counted.",
      },
      {
        ask: T`Part 3: with $V$ = {{c.vocab}} words, count the possible bigrams and trigrams.`,
        label: "Count the possible n-grams",
        formula: T`\#\text{possible }n\text{-grams}=V^{\,n}`,
        inWords: "multiply V by itself n times: every extra slot multiplies the table by V.",
        calc: T`$V$ = {{c.vocab}}
$V^2$ = {{c.vocab}} × {{c.vocab}} = {{c.possible2}}
$V^3$ = {{c.vocab}} × {{c.vocab}} × {{c.vocab}}
= {{c.possible3}}`,
        why: "A corpus shows only a tiny fraction of these n-grams, so most cells of the table stay at zero.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Move a window one word wide along “{{s.studying}}”: it stops {{studyingCounts.0}} times." },
      { caption: "Widen it to two words: the last word cannot start a window, so it stops {{studyingCounts.1}} times." },
      { caption: "Widen it to three words: the last two words cannot start one, so it stops {{studyingCounts.2}} times." },
      { caption: "Widen it to four words: only the first word can start one, so it stops {{studyingCounts.3}} time." },
      { caption: "Add a start and an end marker: the sentence is {{markedLength}} tokens long and its bigram windows rise from {{studyingCounts.1}} to {{markedBigrams}}." },
    ],
  },
  check: [
    {
      q: "A sentence has {{naturalLength}} words and no start or end markers. How many bigrams and how many trigrams does it contain?",
      options: [
        "{{naturalLength}} bigrams and {{naturalLength}} trigrams",
        "{{naturalCounts.2}} bigrams and {{naturalCounts.1}} trigrams",
        "{{naturalCounts.1}} bigrams and {{naturalCounts.2}} trigrams",
        "{{naturalMarkedBigrams}} bigrams and {{naturalMarkedTrigrams}} trigrams",
      ],
      answer: 2,
      why: [
        "Not correct: that gives one n-gram per word. A window two or three words wide cannot start at the last words, so there are fewer than {{naturalLength}}.",
        "Not correct: the counts are swapped. A wider window fits in fewer places, so there are fewer trigrams than bigrams.",
        "Correct: $L-n+1$ gives {{naturalLength}} − 2 + 1 = {{naturalCounts.1}} bigrams and {{naturalLength}} − 3 + 1 = {{naturalCounts.2}} trigrams.",
        "Not correct: these counts include a start and an end marker, which add two tokens. The question says there are no markers.",
      ],
    },
    {
      q: "A trigram model predicts the word after “the cat sat on”. Which words does it use as history?",
      options: [
        "Only “on”, the last word",
        "“sat on”, the last two words",
        "“cat sat on”, the last three words",
        "“the cat sat on”, every earlier word",
      ],
      answer: 1,
      why: [
        "Not correct: one word of history is a bigram model. A trigram model keeps one more word.",
        "Correct: a trigram model keeps the previous two words as history and predicts the third word.",
        "Not correct: the name counts the words of the whole trigram, history plus the predicted word, so the history is one word shorter.",
        "Not correct: using every earlier word is the exact chain rule. The Markov assumption cuts it down to a short history.",
      ],
    },
    {
      q: "The chain rule is exact. Why do n-gram models still cut the history to the last few words?",
      options: [
        "Long histories are so common that their counts grow too large to store.",
        "The chain rule gives a wrong probability whenever a sentence has three or more words.",
        "A short history always predicts the next word better than a longer one.",
        "Long histories almost never repeat in a corpus, so their counts are too thin to use.",
      ],
      answer: 3,
      why: [
        "Not correct: it is the other way round. A long history almost never repeats, so its count is 0 or 1, not large.",
        "Not correct: the chain rule is exact for a sentence of any length. The trouble is estimating its factors, not the rule.",
        "Not correct: a longer history carries more context. It is cut because it cannot be counted reliably, not because it predicts worse.",
        "Correct: a history of many words seldom appears twice, so its count is 0 or 1 and the estimate is unreliable. Short histories repeat often enough to count.",
      ],
    },
    {
      q: "The vocabulary doubles from {{c.vocab}} to {{c.vocabBig}} words. What happens to the number of possible bigrams?",
      options: [
        "It grows fourfold, from {{c.possible2}} to {{c.bigPossible2}}, since both slots hold twice as many words",
        "It doubles, from {{c.possible2}} to {{c.doubled}}, since the vocabulary is twice as large as before",
        "It stays at {{c.possible2}}, since the corpus has not changed and neither has its text",
        "It grows eightfold, since the count follows the cube of the vocabulary size, not the square",
      ],
      answer: 0,
      why: [
        "Correct: there are $V^2$ bigrams, and doubling V multiplies that by two for each of the two slots, so {{c.possible2}} becomes {{c.bigPossible2}}.",
        "Not correct: the count would only double if there were one slot. A bigram has two slots, and each one gets twice as many choices.",
        "Not correct: the number of possible bigrams depends on the vocabulary, not on the corpus. A corpus only shows some of them.",
        "Not correct: the exponent is the n-gram length. Bigrams use $V^2$; the cube belongs to trigrams.",
      ],
    },
    {
      q: "A sentence has {{input.words}} words and no start or end markers. How many {{input.n}}-grams does it contain?",
      compute: true,
      options: [
        "The word count minus the width",
        "The word count minus the width, plus one",
        "The count with the start and end markers",
        "One n-gram for every word in the sentence",
      ],
      answer: 1,
      why: [
        "Not correct: {{input.words}} − {{input.n}} = {{alt.lowByOne}} leaves out one window. The window can start at the first word too, so add one.",
        "Correct: $L-n+1$ = {{input.words}} − {{input.n}} + 1 = {{alt.right}}. The window can start at every word except the last {{alt.rest}}.",
        "Not correct: {{alt.markers}} counts the start and end markers as words. The question gives no markers, so $L$ stays {{input.words}}.",
        "Not correct: {{alt.wordCount}} is one n-gram per word. The last words cannot start a window {{input.n}} words wide, so the count is below the word count.",
      ],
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
          check: {
            label: "Counts for both sentences, the first sentence and then the second",
            expectedKey: "examCounts",
            steps: [
              "A sentence of $L$ words has $L-n+1$ n-grams of length $n$.",
              "The first sentence has {{studyingLength}} words: give its four counts. The second has {{naturalLength}} words: give its three counts.",
            ],
          },
        },
        {
          ask: "List every bigram of the cat sat on the mat. How many are there, and are any repeated?",
          marks: 2,
          answer:
            "the cat, cat sat, sat on, on the, the mat. That is 5 = 6 - 2 + 1, and none repeats (the appears twice but never before the same word).",
          check: {
            label: "Number of bigrams",
            expectedKey: "matBigramCount",
            steps: ["The sentence has {{matLength}} words. A bigram window starts at every word except the last."],
          },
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
          check: {
            label: "Possible bigrams, then possible trigrams",
            expectedKey: "examPossible",
            steps: [
              "Each of the n slots can hold any of the V words, so there are $V^n$ n-grams.",
              "Here V = {{c.vocab}}. Type each number without commas.",
            ],
          },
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
