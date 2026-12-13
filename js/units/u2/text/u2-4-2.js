// 2.4.2 Word2Vec: CBOW and skip-gram, training pairs from a window. Negative sampling detail is on 2.4.3.
const T = String.raw;

export const subject = {
  id: "u2-4-2",
  title: "Word2Vec: CBOW and skip-gram",
  theory: [
    {
      label: "Learn vectors by predicting neighbours",
      points: [
        "Word2Vec is a neural-network method, from Google in 2013, that learns word vectors from a large corpus.",
        "Its idea is that words appearing in similar contexts have similar meanings.",
        "It trains a model to predict words from their neighbours and keeps the vectors it learns on the way.",
      ],
      pitfalls: [
        {
          lead: "Word2Vec is not a deep network.",
          text: "It is a shallow model with one projection layer and no hidden non-linearity. Its strength is the huge amount of text it sees.",
        },
      ],
      figure: "A sentence with one word highlighted and arrows to and from its neighbours; the learned vector for the word appears as a coloured row of cells.",
    },
    {
      label: "CBOW and skip-gram",
      points: [
        "CBOW predicts the target word from its surrounding context words.",
        "Skip-gram does the reverse: it predicts the context words from the target.",
        "In the fox sentence, CBOW takes quick, brown, jumps, over and predicts fox.",
        "Skip-gram takes fox and predicts quick, brown, jumps and over.",
      ],
      pitfalls: [
        {
          lead: "Do not swap input and output.",
          text: "CBOW: context in, target out. Skip-gram: target in, context out. A quick check: CBOW makes one example per target; skip-gram makes one per target-context pair.",
        },
      ],
      figure: "Two mirrored diagrams: CBOW with four context words feeding into one target box; skip-gram with one target box fanning out to four context words. Input is blue, prediction orange.",
    },
    {
      label: "The window and the training pairs",
      points: [
        "A window of C words on each side gives a window of 2C + 1 words, so C = 2 gives 5.",
        "In the cat sat on the mat, target sat with C = 2 has context the, cat, on, the.",
        "Skip-gram makes the pairs (sat, the), (sat, cat), (sat, on), (sat, the).",
      ],
      formula: T`\text{window length}=2C+1,\qquad \text{pairs for a target}=\text{number of context words in the window}`,
      inWords: "move the window along the text; every word in the window besides the centre becomes one pair with the centre.",
      pitfalls: [
        {
          lead: "Window 2 means two on each side.",
          text: "C counts words on each side of the target, so the window holds 2C + 1 words. A target at the edge of a sentence has fewer context words. Listing only cat and on for sat is a window of one word each side, not 2: a window of 2 gives four context words, the, cat, on, the.",
        },
        {
          lead: "Context does not cross sentences.",
          text: "A window stops at the end of a sentence. Pairs are never formed across the full stop.",
        },
      ],
      figure: "A window of five boxes sliding along the cat sat on the mat; at each stop the centre is blue and context words orange, and pair chips drop into a growing list.",
    },
    {
      label: "Counting examples",
      points: [
        "For the six-word sentence the cat sat on the mat, window 1 gives 10 skip-gram pairs and window 2 gives 18.",
        "CBOW makes one example per target, 6.",
        "So skip-gram trains on more examples and is slower, but learns rare words better.",
      ],
      figure: "A bar for each window size showing 10 and 18 pairs for skip-gram and a flat bar of 6 for CBOW, labelled one example per target word.",
    },
    {
      label: "Data flow: the two tables",
      points: [
        "Word2Vec keeps two tables, E for centre words and U for context words (v and v' in other texts), each M words by N numbers.",
        "A word's index picks its row of E; the dot product with a row of U scores a candidate, and the score becomes a probability.",
        "After training, the rows of E are the word vectors.",
      ],
      pitfalls: [
        {
          lead: "Keep E, drop U.",
          text: "There are two tables, and the word vectors you use are the rows of E. U is only needed during training.",
        },
      ],
      figure: "Boxes: word index, row of E (N numbers), dot with row of U, sigmoid, probability. A packet labelled with its shape [1 x N] travels through; each box opens to show its numbers.",
    },
    {
      label: "Which to use",
      points: [
        "CBOW averages the context vectors and trains faster.",
        "CBOW suits frequent words and small or medium corpora.",
        "Skip-gram uses only the target vector and trains slower, but gives better vectors for infrequent words on large corpora.",
        "Skip-gram is commonly paired with negative sampling.",
      ],
      figure: "A two-column comparison with a speed gauge and a rare-word quality gauge; CBOW is faster, skip-gram scores higher on rare words.",
    },
  ],
  exam: [
    {
      prompt: "Training pairs from a window. (5 marks)",
      parts: [
        {
          ask: "For the sentence the cat sat on the mat and a window of 2 on each side, list the skip-gram pairs for the target sat. How many skip-gram pairs and CBOW examples does the whole sentence give?",
          marks: 3,
          answer:
            "Context of sat: the, cat, on, the. Pairs: (sat, the), (sat, cat), (sat, on), (sat, the). The whole sentence gives 18 skip-gram pairs (4 for sat, 4 for on, 3 each for cat and the (second), 2 each for the (first) and mat) and 6 CBOW examples, one per target word.",
        },
        {
          ask: "What is the window length for C = 2, and what are the CBOW input and output for the target fox in the quick brown fox jumps over?",
          marks: 2,
          answer:
            "Window length 2C + 1 = 5. CBOW input: quick, brown, jumps, over. Output (target): fox.",
        },
      ],
    },
    {
      prompt: "CBOW against skip-gram. (10 marks)",
      parts: [
        {
          ask: "Explain how CBOW and skip-gram differ in input, output and training examples.",
          marks: 4,
          answer:
            "CBOW takes the context words as input (averaging or summing their vectors) and predicts the target word, giving one training example per target. Skip-gram takes the target word as input and predicts each context word, giving one example per target-context pair. Skip-gram therefore has more training samples.",
        },
        {
          ask: "Give one strength of each and say which suits rare words.",
          marks: 2,
          answer:
            "CBOW is faster and does well on frequent words. Skip-gram is slower but gives higher-quality vectors, especially for rare words, so it suits rare words and large corpora.",
        },
        {
          ask: "Word2Vec keeps two tables E and U, each with M = 50,000 rows and N = 300 columns. Give the entries in one table and in both, and say which table gives the word vectors.",
          marks: 4,
          answer:
            "One table: 50,000 x 300 = 15,000,000 entries. Both: 30,000,000. The rows of E, the centre-word table, are the word vectors; U, the context table, is discarded after training.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain Word2Vec skip-gram with negative sampling: what it learns, why negative sampling is used and how the loss works. Illustrate with one training update with embedding size 2: centre vector e = [1, 0.5], true context vector u+ = [0.5, 1], one negative u- = [-1, 0.5], learning rate 0.5.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Skip-gram trains a word's vector e to predict the words around it. With negative sampling each real (word, context) pair is a positive example and k random words are negatives, so the model answers yes or no instead of computing a softmax over the whole vocabulary. Two tables are learned, E for centre words and U for context words; E is kept as the word vectors.",
        earn: "1 mark: predict context from the centre word. 1 mark: positives plus k sampled negatives, two tables E and U.",
      },
      {
        name: "Formula",
        marks: 2,
        answer:
          "$J = -\\ln \\sigma(u_c \\cdot e) - \\sum_{j=1}^{k} \\ln \\sigma(-u_{n_j} \\cdot e)$, with negatives drawn by $P_n(w)$ proportional to $\\text{count}(w)^{3/4}$. In words: make the true context word score high and each of the k random words score low.",
        earn: "1 mark: the loss with one positive and k negative terms. 1 mark: sigmoid of the dot product and the 3/4 power.",
      },
      {
        name: "Why it works",
        marks: 3,
        answer:
          "A full softmax sums over all V words for every pair and costs V x d work. Negative sampling needs only k + 1 sigmoids, so (k + 1) x d. Pulling e toward true context vectors and away from random ones puts words that share contexts in similar places (the distributional hypothesis). The 3/4 power lifts rare words and tames very frequent ones.",
        earn: "1 mark: full softmax is too costly. 1 mark: (k + 1) sigmoids and the pull-and-push idea. 1 mark: the 3/4 power.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Scores e.u+ = 1 and e.u- = -0.75. Probabilities sigma(1) = 0.7311 and sigma(-0.75) = 0.3208. Loss J = -ln 0.7311 - ln(1 - 0.3208) = 0.7001. The gradient on e is -0.2689 u+ + 0.3208 u- = [-0.4553, -0.1085]; with learning rate 0.5, e moves to [1.2276, 0.5543].",
        earn: "1 mark: scores, probabilities and loss. 1 mark: the updated e.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Skip-gram with negative sampling learns dense vectors cheaply: pull true neighbours together, push random words apart.",
        earn: "1 mark: a one-line summary naming the cheap training and the result.",
      },
    ],
    mistakes: [
      "Forgetting that there are two tables, E and U, and which one is kept.",
      "Writing the full softmax as if it were negative sampling.",
      "Sampling negatives uniformly or by raw counts; the standard sampler uses the 3/4 power.",
      "Giving negatives the label 1. Negatives are label 0.",
      "Mixing up skip-gram (centre predicts context) and CBOW (context predicts centre).",
    ],
  },
  data: {
    sentences: ["the cat sat on the mat", "the quick brown fox jumps over the lazy dog"],
    windows: [1, 2],
    targets: { sat: "the cat sat on the mat", fox: "the quick brown fox jumps over the lazy dog" },
    tables: { M: 50000, N: 300, C: 2 },
    sgns: { e: [1, 0.5], uPos: [0.5, 1], uNeg: [-1, 0.5], lr: 0.5 },
    computed: {
      satPairs: "skipgramPairs(ids, 2) filtered to centre sat: the, cat, on, the",
      pairsWindow1: "skipgramPairs(ids, 1).length: 10",
      pairsWindow2: "skipgramPairs(ids, 2).length: 18",
      cbowExamples: "sentence length: 6",
      foxContext: "skipgramPairs on the quick brown fox..., centre fox: quick, brown, jumps, over",
      windowLength: "windowSize(2): 5",
      oneTable: "tableEntries(50000, 300): 15000000; both tables 30000000",
      scores: "sgnsUpdate(e, uPos, [uNeg], 0.5).scores: [1, -0.75]",
      probs: "sgnsUpdate(...).probs: [0.7311, 0.3208]",
      loss: "sgnsUpdate(...).loss: 0.7001",
      newE: "sgnsUpdate(...).e: [1.2276, 0.5543]",
    },
  },
};
