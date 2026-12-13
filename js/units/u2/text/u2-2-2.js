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
      pitfalls: [
        {
          lead: "A sentence needs every factor.",
          text: "Multiply one probability per pair, including the one for </s>. Skipping the end marker gives a number that is too large and cannot be compared with others.",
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
  exam: [
    {
      prompt: "Predict the next word. (5 marks)",
      parts: [
        {
          ask: "Use P(w2 | w1) = Count(w1, w2) / Count(w1), where Count(w1) counts w1 as the first word of a pair. Corpus: I like NLP; I like Python; I like coffee; I love NLP; You like coffee. Find P(coffee | like), P(Python | like) and P(NLP | like).",
          marks: 3,
          answer:
            "like starts 4 pairs: like NLP 1, like Python 1, like coffee 2. So P(coffee | like) = 2/4 = 0.5, P(Python | like) = 1/4 = 0.25, P(NLP | like) = 1/4 = 0.25. They add up to 1.",
        },
        {
          ask: "Find P(like | I) and P(love | I) in the same corpus.",
          marks: 2,
          answer: "I starts 4 pairs: I like 3, I love 1. P(like | I) = 3/4 = 0.75 and P(love | I) = 1/4 = 0.25.",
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
        },
        {
          ask: "Find the probability of the sentence I like NLP.",
          marks: 4,
          answer:
            "P(I | <s>) = 3/3 = 1. P(like | I) = 2/3 = 0.6667. P(NLP | like) = 1/2 = 0.5. P(</s> | NLP) = 2/2 = 1. Product = 1 x 0.6667 x 0.5 x 1 = 0.3333.",
        },
        {
          ask: "What probability does the same model give to I love AI, and why?",
          marks: 3,
          answer:
            "P(AI | love) = 0/1 = 0 because love AI never occurs in training. The product is 0, so the model calls a possible sentence impossible. Smoothing is needed.",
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
