// 2.4.2 Word2Vec: CBOW and skip-gram, training pairs from a window. Negative sampling detail is on 2.4.3.
const T = String.raw;

export const subject = {
  id: "u2-4-2",
  title: "Word2Vec: CBOW and skip-gram",
  images: [
    {
      src: "u2/cbow.webp",
      alt: "CBOW diagram: four context words feed a summing projection that predicts the centre word.",
      caption: "In CBOW the surrounding words are combined to predict the single word in the middle.",
      source: "Word Embeddings in NLP.pdf, p. 9",
    },
    {
      src: "u2/skip-gram.webp",
      alt: "Skip-gram diagram: the centre word feeds a projection that predicts each of the four surrounding words.",
      caption: "In skip-gram the direction flips, so one centre word is used to predict every word around it.",
      source: "Word Embeddings in NLP.pdf, p. 11",
    },
  ],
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
      symbols: [
        { sym: "$C$", means: "context size, how many words on each side of the centre" },
        { sym: "$\\text{window length}$", means: "total words in the window, centre included" },
        { sym: "$\\text{pairs for a target}$", means: "number of centre and context pairs made from one centre word" },
      ],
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
      formula: T`\text{skip-gram pairs}=\sum_i n_i\qquad\text{CBOW examples}=L`,
      inWords: "add up the context words of every target; CBOW makes one example per target, so as many as there are words.",
      symbols: [
        { sym: "$n_i$", means: "number of context words in the window of target i" },
        { sym: "$i$", means: "the position of a target in the sentence" },
        { sym: "$L$", means: "number of words in the sentence" },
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
      formula: T`\text{entries of one table}=M\times N\qquad\text{entries of both}=2\,M\,N\qquad s=e\cdot u^{+}\qquad p=\sigma(s)=\dfrac{1}{1+\exp(-s)}`,
      inWords: "a table holds M rows of N numbers; a dot product scores a pair and the sigmoid turns the score into a probability.",
      symbols: [
        { sym: "$M$", means: "number of words in the vocabulary, the rows of each table" },
        { sym: "$N$", means: "numbers stored per word, the columns of each table" },
        { sym: "$e$", means: "the row of E for the centre word" },
        { sym: "$u^{+}$", means: "the row of U for a true context word" },
        { sym: "$s$", means: "score of the pair: the dot product of e and u" },
        { sym: "$p$", means: "probability that the pair is a real neighbour pair" },
        { sym: "$\\sigma$", means: "the sigmoid, which maps any score to a value between 0 and 1" },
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
        "CBOW is slightly better for frequent words.",
        "Skip-gram uses only the target vector and trains slower, but works well on small data and gives better vectors for rare words.",
        "Skip-gram is commonly paired with negative sampling.",
      ],
      figure: "A two-column comparison with a speed gauge and a rare-word quality gauge; CBOW is faster, skip-gram scores higher on rare words.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-4-2.js.
  intuition: {
    text: T`Move a window along the sentence. The word in the middle is the target and the words beside it are its context. Skip-gram turns each target-context pair into one training pair: with a window of {{window2}}, the {{cbow}}-word example sentence gives {{pairs2}} pairs. CBOW makes one example per target, {{cbow}}. Words that keep turning up in the same windows end up with similar vectors.`,
    figure: "A typed sentence as a row of word chips with radio buttons, a window-size slider C and a target picker. The target chip is marked, context chips inside the window are marked, words outside are dashed. Below: the skip-gram pairs for the chosen target, the CBOW input and output, the window length 2C + 1, pairs per target and the whole-sentence totals.",
  },
  workItOut: {
    kind: "calc",
    question: T`A sentence reads “{{s.sentence}}”, and the window is $C$ = {{C}} words on each side. For the target {{s.target}}, find the window length, its context words and its skip-gram pairs, keeping a repeated word twice. Further parts follow.`,
    steps: [
      {
        label: "Set up the sentence and the window",
        formula: T`\text{window length}=2C+1`,
        inWords: "take C words on each side of the target, then add the target itself.",
        calc: T`Sentence: {{s.sentence}} ({{cbow}} words)
Window: $C$ = {{C}} words on each side
Window length: $2C+1$ = 2·{{C}} + 1 = {{windowLen}}`,
        why: "The window holds the target plus the words on each side of it.",
      },
      {
        label: "Find the context of the target",
        calc: T`Target: {{s.target}}, word {{satPos}} of {{cbow}}
Window around it: {{s.window}}
Context: {{s.satContext}}, so {{satCount}} words`,
        why: "The target is never its own context word.",
      },
      {
        label: "List the skip-gram pairs",
        calc: T`{{s.satPairs}}
{{satCount}} context words give {{satCount}} pairs`,
        why: "Each context word makes one pair with the target, and the repeated word makes two.",
      },
      {
        ask: T`Part 2: with $C$ = {{C}}, count the skip-gram pairs of every target in the sentence and the CBOW examples.`,
        label: "Count the pairs for every target",
        formula: T`\text{skip-gram pairs}=\sum_i n_i\qquad\text{CBOW examples}=L`,
        inWords: "add the context words of all the targets; CBOW has one example per target.",
        calc: T`Context words per target, in order: {{perTarget2.0}} + {{perTarget2.1}} + {{perTarget2.2}} + {{perTarget2.3}} + {{perTarget2.4}} + {{perTarget2.5}} = {{pairs2}} pairs
CBOW: one example per target = {{cbow}}`,
        why: "The two ends of the sentence have fewer neighbours, so they make fewer pairs.",
      },
      {
        ask: T`Part 3: a vocabulary of {{c.M}} words of {{N}} numbers each. Count the entries of one table and of both, E and U.`,
        label: "Count the table entries",
        formula: T`\text{one table}=M\times N\qquad\text{both tables}=2\,M\,N`,
        inWords: "one table has M rows of N numbers; there are two tables of the same shape.",
        calc: T`One table: {{c.M}} × {{N}} = {{c.one}} entries
Both tables: 2 × {{c.one}} = {{c.both}} entries`,
        why: "E and U have the same shape, so the two tables hold twice as many entries as one.",
      },
      {
        ask: T`Part 4: a centre row $e$ = [{{e.0}}, {{e.1}}] and a context row $u^+$ = [{{uPos.0}}, {{uPos.1}}]. Find the score and the probability to four decimals.`,
        label: "Score one pair with the two tables",
        formula: T`s=e\cdot u^{+}\qquad p=\sigma(s)=\dfrac{1}{1+\exp(-s)}`,
        inWords: "multiply the two rows entry by entry and add the products; the sigmoid of that score is the probability.",
        calc: T`$e$ = [{{e.0}}, {{e.1}}], true context $u^+$ = [{{uPos.0}}, {{uPos.1}}]
score $e\cdot u^+$ = {{e.0}}·{{uPos.0}} + {{e.1}}·{{uPos.1}} = {{scores.0}}
probability σ({{scores.0}}) = 1 / (1 + exp(−{{scores.0}})) = 1 / (1 + {{s.expNeg}}) = {{f.probs.0}}`,
        why: "A high score for a real neighbour pair means the probability sits above one half. exp(-{{scores.0}}) is kept to five decimals; four decimals ({{s.expNeg4}}) would give {{s.sigmaFromExp4}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Place the window of {{windowLen}} words on the target {{s.target}}: it holds {{s.window}}. Skip-gram starts from {{s.target}}, CBOW from the {{toy.ctxN}} words around it." },
      { caption: "Each word becomes a one-hot vector of {{toy.V}} numbers with a single 1. Skip-gram takes one pair at a time, ({{s.target}}, {{s.truePos}}), so it has one vector. CBOW has {{toy.ctxN}}, for {{s.satContext}}." },
      { caption: "Each 1 picks a row of table E, which has {{toy.V}} rows and {{toy.d}} columns. Skip-gram reads one row, e = [{{e.0}}, {{e.1}}]. CBOW reads {{toy.ctxN}} rows." },
      { caption: "Skip-gram keeps the centre vector as it is, [{{e.0}}, {{e.1}}]. CBOW averages its {{toy.ctxN}} rows into one context vector, [{{f.toy.avg.0}}, {{f.toy.avg.1}}]." },
      { caption: "Dot the vector with a row of U for the true word and for a random word, {{s.neg}}. Skip-gram scores {{scores.0}} and {{scores.1}}. CBOW scores {{f.toy.cbScores.0}} and {{f.toy.cbScores.1}}." },
      { caption: "The sigmoid turns each pair of scores into probabilities. Skip-gram gives {{f.probs.0}} and {{f.probs.1}}. CBOW gives {{f.toy.cbProbs.0}} and {{f.toy.cbProbs.1}}." },
    ],
  },
  // Answer index: 2, 3, 0, 1 (compute, ascending options), 2. Old 2.4 check questions #1, #2, #3 became questions 1, 2, 3 here.
  check: [
    {
      q: "The sentence reads {{s.sentence}}, and the window is {{C}} words on each side. How many skip-gram pairs does the target {{s.target}} make?",
      options: [
        "{{sat1}} pairs: only cat and on, a window of one on each side",
        "{{satUnique}} pairs: the, cat and on, counting the repeated word once",
        "{{satCount}} pairs: the, cat, on and the, every neighbour within {{C}} places",
        "{{windowLen}} pairs: all {{windowLen}} words of the window, the target included",
      ],
      answer: 2,
      why: [
        "Not correct: cat and on are the only neighbours for a window of one on each side. With {{C}} on each side the window also reaches both copies of the.",
        "Not correct: the list keeps repeats, so the two copies of the make two pairs, (sat, the) twice, not one.",
        "Correct: with {{C}} on each side, sat has the, cat, on and the around it, which gives {{satCount}} pairs.",
        "Not correct: the window length {{windowLen}} counts sat itself, but a word is never paired with itself.",
      ],
    },
    {
      q: "Which statement about CBOW and skip-gram is correct?",
      options: [
        "CBOW predicts the context words from the target, and skip-gram predicts the target from the context.",
        "Both methods predict the target from its context, but skip-gram is the slower of the two methods.",
        "CBOW makes one training example for every target and context word pair in the window.",
        "Skip-gram predicts each context word from the target, so it makes more training examples than CBOW.",
      ],
      answer: 3,
      why: [
        "Not correct: this swaps the two methods. CBOW takes the context in and predicts the target, and skip-gram takes the target in.",
        "Not correct: skip-gram does not predict the target. It starts from the target and predicts the context words, which is why it is slower.",
        "Not correct: one example per pair is skip-gram. CBOW makes one example per target, {{cbow}} for {{s.sentence}}, against {{pairs2}} skip-gram pairs with a window of {{C}}.",
        "Correct: skip-gram makes one example per target and context word pair, {{pairs2}} for {{s.sentence}} with a window of {{C}}, while CBOW makes {{cbow}}.",
      ],
    },
    {
      q: "Word2Vec keeps two tables, E and U, each with {{c.M}} rows and {{N}} columns. How many entries does one table hold, and which table gives the word vectors?",
      options: [
        "{{c.one}} entries; the word vectors are the rows of E",
        "{{c.one}} entries; the word vectors are the rows of U",
        "{{c.both}} entries; the word vectors are the rows of E",
        "{{c.sumMN}} entries; the word vectors are the rows of E",
      ],
      answer: 0,
      why: [
        "Correct: one table holds {{c.M}} × {{N}} = {{c.one}} entries, and the rows of E, the centre-word table, are the word vectors.",
        "Not correct: U is the context table and is dropped after training. The word vectors are the rows of E.",
        "Not correct: {{c.both}} is the size of both tables together, but the question asks for one table.",
        "Not correct: {{c.sumMN}} adds the rows and the columns. A table holds rows times columns.",
      ],
    },
    {
      q: "A sentence reads {{input.sentence}}. With a window of {{input.window}} words on each side, how many skip-gram pairs does the target {{input.target}} make?",
      compute: true,
      options: [
        "Only the words one place either side of the target",
        "The words within the window, stopping at the sentence edge",
        "Two words each side of the target, ignoring the sentence edge",
        "All the words in the full window, the target included",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.one}} pairs is what a window of one on each side gives. The window here is {{input.window}} on each side.",
        "Correct: {{input.target}} has only one word before it, so the window stops at the sentence start and gives {{alt.right}} pairs: {{s.altPairs}}.",
        "Not correct: {{alt.noEdge}} assumes {{input.window}} words exist on both sides, but only one word comes before {{input.target}}.",
        "Not correct: {{alt.full}} is the window length, which counts the target itself, and a word is never paired with itself.",
      ],
    },
    {
      q: "Two words keep appearing in the same kinds of sentences, next to the same neighbours. What does Word2Vec do with their vectors?",
      options: [
        "It gives them opposite vectors, so that the model can always tell the two words apart.",
        "It gives them unrelated vectors, because every word starts from its own random row.",
        "It gives them similar vectors, because training pulls both toward the same neighbours.",
        "It gives them identical vectors, because the model keeps one shared row for each context.",
      ],
      answer: 2,
      why: [
        "Not correct: shared neighbours pull vectors toward each other. Nothing in the training pushes words with the same contexts apart.",
        "Not correct: the rows start random, but each training pair moves them, and the same neighbours move both words the same way.",
        "Correct: words in similar contexts get similar vectors, which is the idea Word2Vec is built on.",
        "Not correct: the vectors end up close, not equal. Each word keeps its own row of E, and training only moves the rows near each other.",
      ],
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
          check: {
            label: "Skip-gram pairs, then CBOW examples (2 numbers)",
            expectedKey: "pairsCbow",
            steps: [
              "Count the context words for each target in turn: {{perTarget2.0}}, {{perTarget2.1}}, {{perTarget2.2}}, {{perTarget2.3}}, {{perTarget2.4}} and {{perTarget2.5}}. Their sum is the number of skip-gram pairs.",
              "CBOW makes one example per target word, so it equals the number of words, {{cbow}}.",
            ],
          },
        },
        {
          ask: "What is the window length for C = 2, and what are the CBOW input and output for the target fox in the quick brown fox jumps over?",
          marks: 2,
          answer:
            "Window length 2C + 1 = 5. CBOW input: quick, brown, jumps, over. Output (target): fox.",
          check: {
            label: "Window length (1 number)",
            expectedKey: "windowLen",
            steps: ["The window holds {{C}} words on each side of the target plus the target itself."],
          },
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
            "CBOW is faster and slightly better for frequent words. Skip-gram is slower but gives higher-quality vectors, especially for rare words, so it suits rare words and small data.",
        },
        {
          ask: "Word2Vec keeps two tables E and U, each with M = 50,000 rows and N = 300 columns. Give the entries in one table and in both, and say which table gives the word vectors.",
          marks: 4,
          answer:
            "One table: 50,000 x 300 = 15,000,000 entries. Both: 30,000,000. The rows of E, the centre-word table, are the word vectors; U, the context table, is discarded after training.",
          check: {
            label: "Entries in one table, then in both (2 numbers, no commas inside a number)",
            expectedKey: "entries",
            steps: [
              "One table holds rows times columns: {{c.M}} × {{N}}.",
              "E and U have the same shape, so both tables hold twice the entries of one.",
            ],
          },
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
