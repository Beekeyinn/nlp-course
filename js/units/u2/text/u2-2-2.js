// 2.2.2 Estimating probabilities (MLE). Two corpora: one without markers, exam corpus with markers.
const T = String.raw;

export const subject = {
  id: "u2-2-2",
  title: "Estimating probabilities",
  theory: [
    {
      label: "Count, then divide",
      points: [
        "An n-gram model is built by counting.",
        "For a bigram model, count each pair of neighbouring words and each word as the first word of a pair.",
        "The probability of a next word is the pair count divided by the count of the previous word.",
      ],
      formula: T`P(w_n\mid w_{n-1})=\dfrac{C(w_{n-1}\,w_n)}{C(w_{n-1})},\qquad P(w_n\mid w_{n-2}w_{n-1})=\dfrac{C(w_{n-2}\,w_{n-1}\,w_n)}{C(w_{n-2}\,w_{n-1})}`,
      inWords: "of the times the history was seen, the fraction that continued with this word. This is the maximum likelihood estimate.",
      symbols: [
        { sym: "$P(w_n\\mid w_{n-1})$", means: "chance of word n given the single word before it" },
        { sym: "$w_n$", means: "the word being predicted" },
        { sym: "$w_{n-1}$", means: "the word just before it, the history" },
        { sym: "$w_{n-2}$", means: "the word two positions before it" },
        { sym: "$C(\\cdot)$", means: "count of that word or sequence in the corpus" },
      ],
      pitfalls: [
        {
          lead: "Divide by the history count, not the total.",
          text: "P(coffee | like) is 2/4 where 4 counts the pairs starting with like. Dividing by all 15 words in the corpus gives 2/15 = 0.1333, which is not a conditional probability.",
        },
        {
          lead: "Do not reverse the order.",
          text: "P(like | I) uses the pair “I like” and the count of I. P(I | like) is a different number: like I never occurs, so it is 0/4 = 0.",
        },
        {
          lead: "A first word with no pair has no share.",
          text: "If no pair starts with the chosen word, its count is 0 and the share would be 0 divided by 0, which has no value.",
        },
        {
          tag: "Note",
          lead: "Context count convention.",
          text: "Another common notation defines C(w1) as the number of times w1 is the first word of a pair and uses no <s> or </s>. With markers on, the first word is scored as P(word | <s>) and the last as P(</s> | word). The numbers differ, so state the convention used.",
        },
      ],
      figure: "A bigram count table filling in as the corpus is scanned left to right; a row is divided by its row total to give probabilities.",
    },
    {
      label: "Data flow: corpus to probabilities",
      points: [
        "Tokenise the corpus and add the markers.",
        "Count the pairs and count the first words.",
        "Divide each pair count by its first-word count and store a probability table.",
        "At prediction time look up one row of the table and read off the candidates.",
      ],
      figure: "Boxes in a row: corpus, tokens, counts C(pair), counts C(first word), divide, probability table; a packet carrying the sentence moves through and the matching table row lights up.",
    },
    {
      label: "Worked example: next word after like",
      points: [
        "Corpus: “I like NLP”, “I like Python”, “I like coffee”, “I love NLP”, “You like coffee”.",
        "The word like starts 4 pairs: like NLP 1, like Python 1, like coffee 2.",
        "So P(coffee | like) = 2/4 = 0.5, P(Python | like) = 0.25 and P(NLP | like) = 0.25.",
        "C(like) is 4, the first-word count.",
      ],
      pitfalls: [
        {
          lead: "Check the row total.",
          text: "The probabilities of all words after one history must add to 1 (0.5 + 0.25 + 0.25 for like). If a row does not, a count is wrong. A row such as 0.4, 0.3, 0.2 sums to 0.9 and cannot be a full distribution; if like were followed once by each of three words, each would be 1/3.",
        },
      ],
      figure: "The five sentences with every like highlighted and its next word linked; bars for coffee 0.5, Python 0.25, NLP 0.25 grow from the counts.",
    },
    {
      label: "Start and end markers",
      points: [
        "To score a whole sentence add <s> at the start and </s> at the end.",
        "The first word is then predicted from <s>, and the model also predicts where the sentence stops.",
        "The sentence probability is the product of every pair probability.",
      ],
      formula: T`P(w_1\dots w_n)\approx\prod_{i=1}^{n+1}P(w_i\mid w_{i-1}),\qquad w_0=\langle s\rangle,\ w_{n+1}=\langle /s\rangle`,
      inWords: "multiply the pair probabilities from the start marker to the end marker.",
      symbols: [
        { sym: "$P(w_1\\dots w_n)$", means: "probability of the whole sentence" },
        { sym: "$\\approx$", means: "approximately equal, the bigram shortcut" },
        { sym: "$\\prod_{i=1}^{n+1}$", means: "multiply the term for every position from the first to the end marker" },
        { sym: "$P(w_i\\mid w_{i-1})$", means: "chance of word i given the word before it" },
        { sym: "$w_0=\\langle s\\rangle$", means: "start-of-sentence marker placed before the first word" },
        { sym: "$w_{n+1}=\\langle /s\\rangle$", means: "end-of-sentence marker placed after the last word" },
      ],
      pitfalls: [
        {
          lead: "A sentence needs every factor.",
          text: "Multiply one probability per pair, including the one for </s>. Skipping it drops a factor of at most 1, so the number is not smaller (equal only when that factor is exactly 1) and cannot be compared with other sentences.",
        },
      ],
      figure: "A sentence wrapped in <s> and </s>; a probability chip sits on every arrow between neighbours and a running product builds at the right.",
    },
    {
      label: "Worked example: score a sentence",
      points: [
        "Train on “I like NLP”, “I like AI”, “I love NLP” with markers.",
        "Then P(I | <s>) = 3/3 = 1, P(like | I) = 2/3, P(NLP | like) = 1/2, P(</s> | NLP) = 2/2 = 1.",
        "The probability of I like NLP is 1 x 0.6667 x 0.5 x 1 = 0.3333.",
      ],
      figure: "The sentence with four probability chips 1, 0.6667, 0.5, 1; the running product reads 1, 0.6667, 0.3333, 0.3333.",
    },
    {
      label: "The zero-probability problem",
      points: [
        "On the same model the sentence I love AI contains the pair love AI, which was never seen.",
        "So P(AI | love) = 0 and the whole sentence has probability 0.",
        "MLE gives unseen events nothing; the next page fixes this.",
      ],
      pitfalls: [
        {
          lead: "One zero kills the product.",
          text: "A single unseen pair makes the sentence probability 0, however good the others are. Say so and name smoothing as the fix.",
        },
      ],
      figure: "The same chip row for I love AI; the chip on love AI is 0 and turns red, the running product collapses to 0.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-2-2.js.
  intuition: {
    text: "A language model learns by counting. In the {{sentenceCount}} sentences, {{likeTotal}} pairs start with like, and the counts of NLP, Python and coffee after it are {{likeCounts.0}}, {{likeCounts.1}} and {{likeCounts.2}}. Divide each count by {{likeTotal}} and every next word gets a share: {{f.likeProbs.0}}, {{f.likeProbs.1}} and {{f.likeProbs.2}}. Pick another word in the figure: the row changes, and every row that exists adds up to 1.",
    figure: "Radio buttons for the word before the pair (I, like, NLP, Python, coffee, love, You). For the chosen word one bar per next word: the pair count divided by the count of the chosen word, with the share printed beside the bar and the row sum below. A word that starts no pair shows a note instead of bars.",
  },
  workItOut: {
    kind: "calc",
    question: T`A bigram model counts pairs in these five sentences, with no markers: {{s.ex11.0}}; {{s.ex11.1}}; {{s.ex11.2}}; {{s.ex11.3}}; {{s.ex11.4}}. Find the probability of each word after like, to four decimals, as a pair count over the count of like, not over all words. Check that they add up to one. Further parts follow.`,
    steps: [
      {
        label: "Count what follows like",
        calc: `In the five sentences, no markers:
like NLP = {{likeCounts.0}}   like Python = {{likeCounts.1}}   like coffee = {{likeCounts.2}}
pairs that start with like: {{likeCounts.0}} + {{likeCounts.1}} + {{likeCounts.2}} = {{likeTotal}}`,
        why: "The pairs that start with like are all the cases where the next word is chosen.",
      },
      {
        label: "Divide each count by the total",
        formula: T`P(w_n\mid w_{n-1})
=\dfrac{C(w_{n-1}\,w_n)}{C(w_{n-1})}`,
        inWords: "the pair count over the count of the word before it.",
        calc: `P(NLP | like) = {{likeCounts.0}} / {{likeTotal}} = {{f.likeProbs.0}}
P(Python | like) = {{likeCounts.1}} / {{likeTotal}} = {{f.likeProbs.1}}
P(coffee | like) = {{likeCounts.2}} / {{likeTotal}} = {{f.likeProbs.2}}`,
        why: "The divisor is the count of like as a first word, not the size of the corpus: dividing by all the words would give a smaller, wrong share.",
      },
      {
        label: "Check the row",
        formula: T`\sum_{w_n}P(w_n\mid w_{n-1})=1`,
        inWords: "with the history fixed, the probabilities of all the possible next words add up to one.",
        calc: `{{f.likeProbs.0}} + {{f.likeProbs.1}} + {{f.likeProbs.2}} = {{f.likeSum}}`,
        why: "A total other than one signals a wrong count or a wrong divisor, so check it before moving on.",
      },
      {
        ask: T`Part 2: train on {{s.exCorpus.0}}; {{s.exCorpus.1}}; {{s.exCorpus.2}}, with <s> and </s> added. Score {{s.exTest}}.`,
        label: "Count the pairs of one sentence",
        calc: `Train on {{s.exCorpus.0}}; {{s.exCorpus.1}}; {{s.exCorpus.2}}, each with <s> and </s>
<s> I: {{sentPair.0}} of {{sentHist.0}}
I like: {{sentPair.1}} of {{sentHist.1}}
like NLP: {{sentPair.2}} of {{sentHist.2}}
NLP </s>: {{sentPair.3}} of {{sentHist.3}}`,
        why: "Each pair count is set against the count of its own first word, markers included.",
      },
      {
        label: "Divide each pair count",
        formula: T`P(w_n\mid w_{n-1})
=\dfrac{C(w_{n-1}\,w_n)}{C(w_{n-1})}`,
        inWords: "each pair's count over the count of its own first word, the markers included.",
        calc: `P(I | <s>) = {{sentPair.0}} / {{sentHist.0}} = {{f.sentP.0}}
P(like | I) = {{sentPair.1}} / {{sentHist.1}} = {{f.sentP.1}}
P(NLP | like) = {{sentPair.2}} / {{sentHist.2}} = {{f.sentP.2}}
P(</s> | NLP) = {{sentPair.3}} / {{sentHist.3}} = {{f.sentP.3}}`,
        why: "Each share has its own divisor: like starts {{sentHist.2}} pairs here, so like NLP is {{sentPair.2}} of {{sentHist.2}}.",
      },
      {
        label: "Multiply the shares",
        formula: T`P(w_1\dots w_n)
\approx\prod_{i=1}^{n+1}P(w_i\mid w_{i-1})`,
        inWords: "multiply one pair probability for each position, from the start marker through the end marker.",
        calc: `{{f.sentP.0}} × {{f.sentP.1}} × {{f.sentP.2}} × {{f.sentP.3}} = {{f.sentProb}}`,
        why: "Keep the end-marker factor too; here it is {{f.sentP.3}}. Multiplying the printed shares rounds to {{s.sentHand}}, while the exact fractions give {{f.sentProb}}: give the exact one.",
      },
      {
        ask: T`Part 3: score {{s.exZero}} on the same model and say what its zero factor does.`,
        label: "Meet a pair never counted",
        formula: T`P(w_n\mid w_{n-1})
=\dfrac{C(w_{n-1}\,w_n)}{C(w_{n-1})}
=\dfrac{0}{C(w_{n-1})}=0`,
        inWords: "a pair never counted has a zero numerator, so its probability is zero, and a zero factor makes the whole product zero.",
        calc: `P(AI | love) = {{zeroPair.2}} / {{zeroHist.2}} = {{zeroP.2}}
so I love AI gets probability {{zeroProb}}`,
        why: "Zero means unseen, not impossible; smoothing is the repair for it.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the {{exSentences}} training sentences: {{s.exCorpus.0}}, {{s.exCorpus.1}} and {{s.exCorpus.2}}." },
      { caption: "Add <s> at the start and </s> at the end of each sentence: {{exTokens}} tokens in all." },
      { caption: "Count every neighbouring pair: {{exPairKinds}} different pairs occur {{exPairTotal}} times in all, and I like occurs {{sentPair.1}} times." },
      { caption: "Count each word as the first word of a pair: <s> starts {{exCtx.0}} pairs, I starts {{exCtx.1}} and like starts {{exCtx.2}}." },
      { caption: "Divide each pair count by the count of its first word: I like is {{sentPair.1}} / {{sentHist.1}} = {{f.sentP.1}}." },
      { caption: "The table now holds a share for every pair, and each row adds up to 1: row I has {{f.iRowExam.0}} for like and {{f.iRowExam.1}} for love." },
    ],
  },
  check: [
    {
      q: T`The corpus is “I like NLP”; “I like Python”; “I like coffee”; “I love NLP”; “You like coffee”. With $P(w_2\mid w_1)=\dfrac{C(w_1w_2)}{C(w_1)}$, what is P(coffee | like)?`,
      options: ["0.25", "0.40", "0.50", "0.67"],
      answer: 2,
      why: [
        "Not correct: that is the share of NLP or Python, each of which follows like {{likeCounts.0}} time in {{likeTotal}} pairs. coffee follows like {{likeCounts.2}} times.",
        "Not correct: that is {{likeCounts.2}} divided by {{sentenceCount}}, the number of sentences. The denominator is the {{likeTotal}} pairs that start with like.",
        "Correct: {{likeTotal}} pairs start with like and like coffee occurs {{likeCounts.2}} times, so {{likeCounts.2}} divided by {{likeTotal}} is {{f.likeProbs.2}}.",
        "Not correct: that is {{likeCounts.2}} divided by {{iLike}}, the count of the pair I like. The denominator is the count of like as a first word, {{likeTotal}}, which also includes “You like coffee”.",
      ],
    },
    {
      q: "Why is one unseen bigram so damaging to a bigram model built from counts alone?",
      options: [
        "Its count is 0, so its probability is 0 and the whole sentence product becomes 0.",
        "It lowers the vocabulary size, so every other probability in the sentence drops.",
        "The model skips that pair, so the sentence is scored with one factor fewer.",
        "It adds a count to the history word, so the other pairs after it get smaller shares.",
      ],
      answer: 0,
      why: [
        "Correct: the sentence probability is a product, so one factor of 0, such as P(AI | love) = {{zeroP.2}} in I love AI, makes the whole product {{zeroProb}}.",
        "Not correct: an unseen pair removes no word from the vocabulary, and the other pairs keep their own counts and shares.",
        "Not correct: the model never skips a pair. Every pair has a factor, and the unseen one is a factor of 0 that wipes out the product.",
        "Not correct: a pair that never occurred adds nothing to the history count. Only smoothing changes counts, and it is a separate step.",
      ],
    },
    {
      q: "Which count is the denominator when you estimate P(coffee | like) with a bigram model?",
      options: [
        "The number of words in the whole corpus",
        "The number of times coffee occurs in the corpus",
        "The number of sentences in the whole corpus",
        "The number of pairs that start with like",
      ],
      answer: 3,
      why: [
        "Not correct: dividing by all {{wordTotal}} words gives {{f.coffeeOverWords}}, which is not a conditional probability.",
        "Not correct: this counts the next word instead of the history. The history is like, so the denominator counts like.",
        "Not correct: there are {{sentenceCount}} sentences, but like starts {{likeTotal}} pairs. A conditional probability divides by the history count, not by the sentences.",
        "Correct: P(coffee | like) asks about the cases where like came first, so divide by the {{likeTotal}} pairs that start with like.",
      ],
    },
    {
      q: "In the five sentences, how do P(like | I) and P(I | like) compare?",
      options: [
        "They are equal, because both use the same two words in the same pair.",
        "P(like | I) is larger: the pair I like occurs, but the pair like I never does.",
        "P(I | like) is larger, because like is followed by more different words than I.",
        "Neither exists, because a bigram model can only be read in one direction.",
      ],
      answer: 1,
      why: [
        "Not correct: the pairs I like and like I are different pairs with different counts, so the numbers differ: {{f.iRow.0}} and {{reverseProb}}.",
        "Correct: I like occurs {{iLike}} times out of the {{iTotal}} pairs that start with I, so P(like | I) is {{f.iRow.0}}. like I never occurs, so P(I | like) is {{reverseProb}}.",
        "Not correct: like is followed by {{likeFollowers}} different words and I by {{iFollowers}}, but I is never one of them, so P(I | like) is {{reverseProb}}.",
        "Not correct: the model can score a pair in either order. The two orders just give different numbers.",
      ],
    },
    {
      q: "A bigram model is trained by counting on four sentences, with no markers: “{{input.corpus.0}}”, “{{input.corpus.1}}”, “{{input.corpus.2}}” and “{{input.corpus.3}}”. What is P({{input.next}} | {{input.history}})?",
      compute: true,
      options: [
        "The pair count divided by all the words",
        "The share of the other word after the history",
        "The pair count divided by the number of sentences",
        "The pair count divided by the history count",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.alt.byWords}} is {{alt.pair}} divided by all {{alt.words}} words. The denominator must be the count of {{input.history}} as a first word.",
        "Not correct: {{f.alt.other}} is the share of ran after {{input.history}}, a different pair. {{input.next}} follows {{input.history}} {{alt.pair}} times out of {{alt.hist}}.",
        "Not correct: {{f.alt.bySentences}} is {{alt.pair}} divided by the {{alt.sentences}} sentences. The number of sentences is not the history count.",
        "Correct: {{input.history}} starts {{alt.hist}} pairs and the pair {{input.history}} {{input.next}} occurs {{alt.pair}} times, so {{alt.pair}} divided by {{alt.hist}} is {{f.alt.right}}.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Predict the next word. (5 marks)",
      parts: [
        {
          ask: "Use P(w2 | w1) = Count(w1, w2) / Count(w1), where Count(w1) counts w1 as the first word of a pair. Corpus: I like NLP; I like Python; I like coffee; I love NLP; You like coffee. Find P(coffee | like), P(Python | like) and P(NLP | like).",
          marks: 3,
          answer:
            "like starts 4 pairs: like NLP 1, like Python 1, like coffee 2. So P(coffee | like) = 2/4 = 0.5, P(Python | like) = 1/4 = 0.25, P(NLP | like) = 1/4 = 0.25. They add up to 1.",
          check: {
            label: "P(coffee | like), P(Python | like), P(NLP | like) (3 numbers)",
            expectedKey: "likeAsked",
            steps: ["Count the pairs that start with like: {{likeCounts.0}} + {{likeCounts.1}} + {{likeCounts.2}} = {{likeTotal}}.", "Divide the count of each pair by {{likeTotal}}."],
          },
        },
        {
          ask: "Find P(like | I) and P(love | I) in the same corpus.",
          marks: 2,
          answer: "I starts 4 pairs: I like 3, I love 1. P(like | I) = 3/4 = 0.75 and P(love | I) = 1/4 = 0.25.",
          check: {
            label: "P(like | I), P(love | I) (2 numbers)",
            expectedKey: "iRow",
            steps: ["Count the pairs that start with I, then divide the count of I like and of I love by that total."],
          },
        },
      ],
    },
    {
      prompt: "Score a sentence with a bigram model. (10 marks)",
      parts: [
        {
          ask: "Train a bigram model by MLE on I like NLP; I like AI; I love NLP, adding <s> and </s> to each sentence. Give the count of every pair.",
          marks: 3,
          answer:
            "<s> I 3; I like 2; I love 1; like NLP 1; like AI 1; love NLP 1; NLP </s> 2; AI </s> 1.",
          check: {
            label: "Counts of <s> I, I like, I love, like NLP, like AI, love NLP, NLP </s> and AI </s>, in that order (8 numbers)",
            expectedKey: "examCounts",
            steps: ["Add <s> at the start and </s> at the end of each sentence, then count every neighbouring pair across the {{exSentences}} sentences."],
          },
        },
        {
          ask: "Find the probability of the sentence I like NLP.",
          marks: 4,
          answer:
            "P(I | <s>) = 3/3 = 1. P(like | I) = 2/3 = 0.6667. P(NLP | like) = 1/2 = 0.5. P(</s> | NLP) = 2/2 = 1. Product = 1 x 0.6667 x 0.5 x 1 = 0.3333.",
          check: {
            label: "Probability of I like NLP (1 number)",
            expectedKey: "sentProb",
            steps: [
              "The four factors are P(I | <s>), P(like | I), P(NLP | like) and P(</s> | NLP).",
              "Their pair counts over history counts are {{sentPair.0}} / {{sentHist.0}}, {{sentPair.1}} / {{sentHist.1}}, {{sentPair.2}} / {{sentHist.2}} and {{sentPair.3}} / {{sentHist.3}}. Multiply the four shares.",
            ],
          },
        },
        {
          ask: "What probability does the same model give to I love AI, and why?",
          marks: 3,
          answer:
            "P(AI | love) = 0/1 = 0 because love AI never occurs in training. The product is 0, so the model calls a possible sentence impossible. Smoothing is needed.",
          check: {
            label: "Probability of I love AI (1 number)",
            expectedKey: "zeroProb",
            steps: ["The pair love AI never occurs in the training sentences: its count is {{zeroPair.2}}."],
          },
        },
      ],
    },
    {
      prompt: "Trigram estimate. (5 marks)",
      parts: [
        {
          ask: "Corpus: I love AI; I love NLP. Find Count(I love), P(AI | love) as a bigram and P(AI | I love) as a trigram.",
          marks: 5,
          answer:
            "Count(I love) = 2. Bigram: P(AI | love) = Count(love AI) / Count(love) = 1/2 = 0.5. Trigram: P(AI | I love) = Count(I love AI) / Count(I love) = 1/2 = 0.5. Same value here because love is always preceded by I.",
          check: {
            label: "Count(I love), P(AI | love), P(AI | I love) (3 numbers)",
            expectedKey: "trigramAnswer",
            steps: ["Count(I love) is the number of times the pair I love occurs in the two sentences.", "Divide the count of each AI pair or triple by the count of its history."],
          },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain how a bigram language model is estimated from text by maximum likelihood, and why unseen pairs are a problem. A model is trained on I like NLP; I like AI; I love NLP, with <s> and </s> added. Compute the probability of the sentence I like NLP.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "A bigram language model gives the probability of a sentence by assuming each word depends only on the word before it (the Markov assumption). Its probabilities are estimated by maximum likelihood: they are relative frequencies counted in a training corpus.",
        earn: "1 mark: probability of a word sequence under the previous-word assumption. 1 mark: estimated from counts (MLE).",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`P(w_n\mid w_{n-1})=\dfrac{C(w_{n-1}\,w_n)}{C(w_{n-1})},\qquad P(w_1\dots w_n)\approx\prod_{i=1}^{n+1}P(w_i\mid w_{i-1})`,
        inWords: "the pair count divided by the count of its first word, then multiply those shares along the sentence from the start marker to the end marker.",
        answer:
          "P(wₙ | wₙ₋₁) = C(wₙ₋₁ wₙ) / C(wₙ₋₁), and P(sentence) = the product of P(wᵢ | wᵢ₋₁) from <s> to </s>. In words: the pair count divided by the count of the first word, then multiply along the sentence.",
        earn: "1 mark: the count ratio. 1 mark: the product over the sentence with the markers.",
      },
      {
        name: "Why it works and where it fails",
        marks: 3,
        answer:
          "Counting is simple and fast, and it learns which words follow which from data, with no hand-written rules. The chain rule is approximated by one previous word, so long-range context is lost. A pair never seen in training gets P = 0, which makes the whole sentence probability 0. This data sparsity is cured by smoothing, such as adding one to every count.",
        earn: "1 mark: counts learn local patterns. 1 mark: the approximation limit. 1 mark: zero probability for unseen pairs and smoothing as the fix.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Counts: <s> I 3, I like 2, I love 1, like NLP 1, like AI 1, love NLP 1, NLP </s> 2, AI </s> 1. P(I | <s>) = 3/3 = 1. P(like | I) = 2/3 = 0.6667. P(NLP | like) = 1/2 = 0.5. P(</s> | NLP) = 2/2 = 1. P(I like NLP) = 1 x 0.6667 x 0.5 x 1 = 0.3333.",
        earn: "1 mark: correct counts and the four probabilities. 1 mark: the product 0.3333.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "The sentence has probability 1/3. A bigram MLE model ranks sentences by how often their pairs occurred, and needs smoothing before it meets new text.",
        earn: "1 mark: the result tied back to counting and the need for smoothing.",
      },
    ],
    mistakes: [
      "Dividing a pair count by the total number of words instead of by the count of the first word.",
      "Reversing the pair: P(like | I) is not P(I | like).",
      "Leaving out the </s> factor, or counting <s> as a vocabulary word later.",
      "Forgetting that one unseen pair makes the whole sentence probability 0.",
      "Stating no convention for the first-word count when the question uses the first-word definition without markers.",
    ],
  },
  data: {
    corpora: [
      { id: "ex11", sentences: ["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"], boundary: false },
      { id: "exam", sentences: ["I like NLP", "I like AI", "I love NLP"], boundary: true, test: "I like NLP", zeroTest: "I love AI" },
      { id: "trigram", sentences: ["I love AI", "I love NLP"], boundary: false },
    ],
    computed: {
      likeRow: "bigramRow(model, 'like') on ex11: NLP 0.25, Python 0.25, coffee 0.5",
      iRow: "bigramProb(model, 'i', 'like') = 0.75; bigramProb(model, 'i', 'love') = 0.25",
      examFactors: "sentenceProb(model, tokens).factors: [1, 0.6667, 0.5, 1]",
      examProb: "sentenceProb(model, tokens).prob: 0.3333",
      zeroProb: "sentenceProb(model, I love AI).prob: 0",
      iLoveCount: "model.bigram.get('i love'): 2",
      pAIGivenLove: "bigramProb(trigramModel, 'love', 'ai'): 0.5",
      pAIGivenILove: "C(I love AI) / C(I love) = 1/2 = 0.5, counted from ngrams(tokens, 3) and ngrams(tokens, 2)",
    },
  },
};
