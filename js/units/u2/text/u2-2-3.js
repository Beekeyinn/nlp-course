// 2.2.3 Smoothing: Laplace, add-k, Good-Turing idea, back-off.
const T = String.raw;

export const subject = {
  id: "u2-2-3",
  title: "Smoothing",
  theory: [
    {
      label: "Why smoothing",
      points: [
        "Natural language has huge variety, so even a large corpus misses valid pairs.",
        "An unseen pair gets probability 0 by MLE, which sets the whole sentence probability to 0.",
        "Smoothing gives unseen events a small positive probability and takes it from seen ones.",
      ],
      figure: "A bar chart of next-word probabilities for one history; unseen words sit at height 0 before, then small bars appear and the tall seen bars shrink slightly.",
    },
    {
      label: "Laplace (add-one) smoothing",
      points: [
        "Add 1 to every count.",
        "For a bigram, add 1 to the pair count and V to the history count, where V is the number of distinct words.",
        "For a unigram, the denominator is the token total N plus V.",
        "Every pair now has a positive count.",
      ],
      formula: T`P=\dfrac{\text{Count}+1}{\text{Total}+\text{Vocabulary}},\qquad P(w_n\mid w_{n-1})=\dfrac{C(w_{n-1}w_n)+1}{C(w_{n-1})+V}`,
      inWords: "pretend every word has been seen once more after every history, and recount.",
      pitfalls: [
        {
          lead: "V counts word types.",
          text: "V is the number of distinct words, not the number of tokens. If the end marker is predicted it counts as a type. A wrong V changes every smoothed probability.",
        },
        {
          lead: "Add V, not 1, to the denominator.",
          text: "The numerator gets +1 for one pair, but the denominator gets +V because every one of the V possible next words gained 1. Otherwise the row no longer sums to 1.",
        },
      ],
      figure: "A count table with a +1 badge on every cell including the zero cells; the row total grows by V and the row is renormalised.",
    },
    {
      label: "Worked example: unigram Laplace",
      points: [
        "Counts: cat 4, dog 3, bird 1. Total 8 and V = 3.",
        "Unsmoothed: 0.5, 0.375, 0.125.",
        "With Laplace the denominator is 8 + 3 = 11, giving 5/11 = 0.4545, 4/11 = 0.3636 and 2/11 = 0.1818.",
        "These add to 1.",
      ],
      pitfalls: [
        {
          lead: "Check that the answers add to 1.",
          text: "Values such as 0.50, 0.40 and 0.20 add up to 1.1, so they cannot be probabilities. With counts 4, 3, 1 (total 8, V = 3) the formula gives 5/11, 4/11 and 2/11.",
        },
      ],
      figure: "Two stacked bars per word, unsmoothed and smoothed, with the smoothed bars of the biggest word falling and of the smallest word rising.",
    },
    {
      label: "Worked example: bigram Laplace",
      points: [
        "Corpus: I like NLP, I like AI, I love NLP, so V = 5 and C(I) = 3.",
        "P(like | I) falls from 2/3 to 3/8 = 0.375 and P(love | I) from 1/3 to 2/8 = 0.25.",
        "The unseen P(AI | I) rises from 0 to 1/8 = 0.125.",
        "The whole row still sums to 1.",
      ],
      pitfalls: [
        {
          lead: "Check the row sum.",
          text: "A smoothed row must still add to 1: 0.375 + 0.25 + 0.125 + 0.125 + 0.125 = 1. If it does not, V or the counts are wrong.",
        },
      ],
      figure: "A five-cell row for the history I, cells I, like, NLP, AI, love, with MLE values on top and smoothed values below; sum counters read 1 and 1.",
    },
    {
      label: "Add-k smoothing",
      points: [
        "Laplace moves a lot of mass to unseen events when V is large.",
        "Add-k uses a smaller k, such as 0.1.",
        "In the bigram example k = 0.1 gives P(like | I) = 0.6, P(love | I) = 0.3143 and P(AI | I) = 0.0286.",
      ],
      formula: T`P_k(w_n\mid w_{n-1})=\dfrac{C(w_{n-1}w_n)+k}{C(w_{n-1})+kV}`,
      inWords: "add k to each count and k times V to the total. k = 0 is MLE and k = 1 is Laplace.",
      pitfalls: [
        {
          lead: "Laplace takes a lot from seen events.",
          text: "In the example P(like | I) drops from 0.6667 to 0.375. With a big vocabulary the loss is far larger. This is why add-k or Good-Turing is preferred in practice.",
        },
      ],
      figure: "A slider for k from 0 to 1; the bars for like, love and AI morph between MLE and Laplace.",
    },
    {
      label: "Good-Turing, back-off and interpolation",
      points: [
        "Good-Turing re-estimates a count c from how many n-grams occur c + 1 times.",
        "It sets the mass of unseen events from the n-grams seen once.",
        "Back-off falls to a shorter n-gram when the longer one has count 0.",
        "Interpolation always blends the orders.",
      ],
      formula: T`c^{*}=(c+1)\dfrac{N_{c+1}}{N_{c}},\quad P_{\text{unseen}}=\dfrac{N_{1}}{N},\quad \hat P(w\mid v)=\lambda_{1}P(w\mid v)+\lambda_{2}P(w),\ \lambda_{1}+\lambda_{2}=1`,
      inWords: "borrow from the events seen once to pay for the unseen; or mix a bigram with a unigram.",
      pitfalls: [
        {
          lead: "Smoothing is not back-off.",
          text: "Smoothing reshapes the same n-gram distribution. Back-off and interpolation switch to or blend shorter n-grams. They can be combined.",
        },
      ],
      figure: "A frequency-of-frequencies histogram with the N1 bar labelled as the pool for unseen events; below, a trigram falling back to bigram then unigram when counts are 0.",
    },
  ],
  exam: [
    {
      prompt: "Laplace smoothing of word probabilities. (5 marks)",
      parts: [
        {
          ask: "Counts are cat 4, dog 3, bird 1. Using P(w) = (Count + 1) / (Total + Vocabulary), find the smoothed and the unsmoothed probabilities.",
          marks: 4,
          answer:
            "Total = 8, V = 3. Unsmoothed: 4/8 = 0.5, 3/8 = 0.375, 1/8 = 0.125. Smoothed: 5/11 = 0.4545, 4/11 = 0.3636, 2/11 = 0.1818. Both sets add up to 1.",
        },
        {
          ask: "Why do the smoothed values of the rare word rise and of the common word fall?",
          marks: 1,
          answer: "Adding 1 to every count helps the smallest counts most in relative terms, and the added mass has to come from somewhere, so the largest share shrinks.",
        },
      ],
    },
    {
      prompt: "Zero probability and bigram smoothing. (10 marks)",
      parts: [
        {
          ask: "Explain why an unsmoothed bigram model gives probability 0 to an unseen pair and what that does to a sentence.",
          marks: 3,
          answer:
            "MLE uses observed frequencies only, so a pair never seen has count 0 and probability 0. A sentence probability is a product of pair probabilities, so one zero makes the whole sentence impossible even if it is valid. This is data sparsity.",
        },
        {
          ask: "Corpus: I like NLP; I like AI; I love NLP (no markers). Find P(like | I), P(love | I) and P(AI | I) without smoothing and with Laplace, V = 5.",
          marks: 5,
          answer:
            "C(I) = 3. MLE: 2/3 = 0.6667, 1/3 = 0.3333, 0/3 = 0. Laplace, (C + 1) / (3 + 5): like 3/8 = 0.375, love 2/8 = 0.25, AI 1/8 = 0.125.",
        },
        {
          ask: "Give the add-k value of P(AI | I) for k = 0.1 and say which of Laplace and add-0.1 moves more mass to unseen pairs.",
          marks: 2,
          answer:
            "(0 + 0.1) / (3 + 0.1 x 5) = 0.1/3.5 = 0.0286. Laplace moves more: unseen pairs get 0.375 of the row in total against 0.0286 x 3 = 0.0857 here (AI, I and NLP each 0.0286).",
        },
      ],
    },
    {
      prompt: "Compare smoothing methods. (5 marks)",
      parts: [
        {
          ask: "Name three ways to handle unseen n-grams and give one sentence on each.",
          marks: 5,
          answer:
            "Laplace or add-k smoothing adds a constant to every count so no pair is 0. Good-Turing re-estimates counts from the number of n-grams seen once, twice and so on, and gives N1/N to unseen events. Back-off or interpolation uses a shorter n-gram, such as the unigram, when the longer one is unseen. Each trades a little accuracy on seen events for coverage of unseen ones.",
        },
      ],
    },
  ],
  data: {
    unigram: { counts: [4, 3, 1], words: ["cat", "dog", "bird"] },
    bigram: { sentences: ["I like NLP", "I like AI", "I love NLP"], boundary: false, history: "i", words: ["like", "love", "ai"] },
    ks: [0, 0.1, 1],
    computed: {
      unsmoothed: "addK([4,3,1], 0): [0.5, 0.375, 0.125]",
      laplace: "addK([4,3,1], 1): [0.4545, 0.3636, 0.1818]",
      mleRow: "bigramProb(model, 'i', w, 0): like 0.6667, love 0.3333, ai 0",
      laplaceRow: "bigramProb(model, 'i', w, 1): like 0.375, love 0.25, ai 0.125",
      addKRow: "bigramProb(model, 'i', w, 0.1): like 0.6, love 0.3143, ai 0.0286",
      rowSum: "bigramRow(model, 'i', 1) summed: 1",
      unseenMass: "unseenMass(model, 'i', 1): 0.375",
      V: "model.V: 5",
    },
  },
};
