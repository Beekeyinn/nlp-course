// 2.4.1 From sparse to dense vectors.
const T = String.raw;

export const subject = {
  id: "u2-4-1",
  title: "From sparse to dense vectors",
  images: [
    {
      src: "u2/embedding-families.webp",
      alt: "Tree diagram splitting types of word embeddings into three families. Frequency based: bag of words, TF-IDF and co-occurrence matrices. Prediction based: Word2Vec (CBOW and skip-gram), GloVe and FastText. Contextualized: ELMo, BERT and GPT.",
      caption: "Word representations fall into three families, and the sparse counting methods sit apart from the learned dense ones.",
      source: "2.1_word_embedding.pptx, slide 3",
    },
  ],
  theory: [
    {
      label: "One-hot: every word is an island",
      points: [
        "A one-hot vector has one entry per vocabulary word, with a single 1 at the word's own position and 0 elsewhere.",
        "With 4 words, cat is [1, 0, 0, 0] and dog is [0, 1, 0, 0].",
        "The vector is as long as the vocabulary and almost all zeros.",
      ],
      pitfalls: [
        {
          lead: "One-hot is not an embedding.",
          text: "An embedding is dense and learned, with similar words close together. A one-hot vector is sparse, hand-assigned and carries no similarity.",
        },
        {
          lead: "Sparse and dense are about zeros.",
          text: "A sparse vector, such as one-hot or TF-IDF, is mostly zeros and as long as the vocabulary. A dense one has real numbers in every position and a few hundred of them.",
        },
      ],
      figure: "A vocabulary of four words as four rows; each word's vector is a bar of zeros with one lit cell at a different position.",
    },
    {
      label: "One-hot says nothing about meaning",
      points: [
        "Any two different one-hot vectors are at the same distance and have cosine 0.",
        "cat is as far from dog as from airplane.",
        "For the text cat in the hat dog on the mat bird in the tree, 12 tokens and 9 distinct words, the cosine of the first two different words is 0.",
      ],
      formula: T`\cos(\mathbf e_i,\mathbf e_j)
=\dfrac{\mathbf e_i\cdot\mathbf e_j}{\lVert\mathbf e_i\rVert\lVert\mathbf e_j\rVert}
=\dfrac{0}{1\cdot1}=0\quad(i\ne j)`,
      inWords: "two different one-hot vectors never share a position, so their dot product is 0.",
      symbols: [
        { sym: "$\\cos(\\mathbf e_i,\\mathbf e_j)$", means: "cosine similarity between the vectors of words i and j" },
        { sym: "$\\mathbf e_i, \\mathbf e_j$", means: "one-hot vectors of word i and word j" },
        { sym: "$\\cdot$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$\\lVert\\mathbf e\\rVert$", means: "length of vector e" },
        { sym: "$i\\ne j$", means: "the two words are different" },
      ],
      pitfalls: [
        {
          lead: "Cosine 0 does not mean opposite.",
          text: "Cosine 0 means the vectors are at right angles, which is unrelated. Opposite is -1. All one-hot pairs sit at 0.",
        },
      ],
      figure: "Three one-hot arrows along three axes, all at right angles; a distance label reads the same between cat and dog as between cat and airplane.",
    },
    {
      label: "Dense vectors: meaning in a few numbers",
      points: [
        "A word embedding is a dense vector of d real numbers, usually 50 to 300.",
        "It is learned so that words with similar meaning get similar vectors.",
        "King might be [0.21, -0.34, 0.89, ...] and queen [0.19, -0.31, 0.86, ...].",
        "Cat becomes closer to dog than to airplane.",
      ],
      figure: "Two short rows of coloured cells for king and queen with almost equal colours, and a third row for banana with a clearly different pattern.",
    },
    {
      label: "Features make the idea concrete",
      points: [
        "Describe each word by features.",
        "On a Gender scale from 1 (male) to 9 (female) and an Age scale, man is [1, 7] and woman is [9, 7]: same age, opposite gender.",
        "Their Euclidean distance is 8 and their cosine is 0.7194, whereas their one-hot cosine would be 0.",
      ],
      formula: T`\lVert\mathbf u-\mathbf v\rVert=\sqrt{\sum_k(u_k-v_k)^2}\qquad\cos(\mathbf u,\mathbf v)=\dfrac{\mathbf u\cdot\mathbf v}{\Vert\mathbf u\Vert\Vert\mathbf v\Vert}`,
      inWords: "distance: square each feature gap, add them and take the root. Cosine: dot product over both lengths.",
      symbols: [
        { sym: "$\\mathbf u, \\mathbf v$", means: "the feature vectors of two words, such as man and woman" },
        { sym: "$u_k, v_k$", means: "feature k of the first and of the second word" },
        { sym: "$k$", means: "the position of a feature, such as Gender or Age" },
        { sym: "$\\lVert\\mathbf u-\\mathbf v\\rVert$", means: "Euclidean distance between the two vectors" },
        { sym: "$\\cos(\\mathbf u,\\mathbf v)$", means: "cosine similarity between the two vectors" },
        { sym: "$\\cdot$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$\\lVert\\mathbf u\\rVert$", means: "length of vector u" },
      ],
      pitfalls: [
        {
          lead: "The dimensions have no fixed names.",
          text: "In learned embeddings a single dimension usually does not mean gender or age. Named features like these are a teaching device; real models spread meaning over all the dimensions.",
        },
      ],
      figure: "A 2D plane with axes Gender and Age; man and woman plotted at the same height far apart horizontally, with a distance line labelled 8.",
    },
    {
      label: "Hand-made versus learned",
      points: [
        "Hand-made features do not scale to a whole vocabulary.",
        "Real embeddings are learned from text, with the features implicit in the numbers.",
        "A table of 50,000 words by 300 numbers has 15,000,000 entries, but each word needs only 300 numbers, not a vector of 50,000.",
      ],
      formula: T`\text{table size}=M\times N=50{,}000\times300=15{,}000{,}000`,
      inWords: "M words, each stored as N numbers.",
      symbols: [
        { sym: "$\\text{table size}$", means: "how many numbers the embedding table stores" },
        { sym: "$M$", means: "number of words in the vocabulary" },
        { sym: "$N$", means: "numbers stored per word, the embedding width" },
      ],
      figure: "A tall thin one-hot column of 50,000 cells next to a short dense row of 300 cells for the same word, drawn to the same scale.",
    },
    {
      label: "Three families",
      points: [
        "Frequency-based methods build vectors from counts: bag of words, TF-IDF, co-occurrence, and GloVe, which factorises co-occurrence counts.",
        "Prediction-based methods learn them by predicting words: Word2Vec and FastText.",
        "Contextual methods give a word a different vector in each sentence: ELMo, BERT, GPT.",
      ],
      figure: "A tree with the root 'Word representations' and three branches coloured differently, each with its example methods on leaves; the next pages follow the middle branch.",
    },
  ],
  // New site fields (old site ignores them). {{x}} fills from app/src/subjects/u2-4-1.js.
  intuition: {
    text: T`Any two different one-hot vectors have cosine {{oneHotCos}} and distance {{f.oneHotDist}}, whatever the words mean. Features fix that. On {{names.0}} and {{names.1}} scales man is [{{man.0}}, {{man.1}}] and woman is [{{woman.0}}, {{woman.1}}]: same age, opposite gender, so they sit {{dist}} apart with cosine {{f.cos}}. Change woman's numbers and watch the dense reading move while the one-hot reading stays put.`,
    figure: "Two number boxes with sliders set woman's Gender and Age. A plot of Gender against Age shows man as a circle and woman as a square. A table compares the one-hot reading (cosine and distance, always the same) with the dense reading (cosine and distance, live).",
  },
  workItOut: {
    kind: "calc",
    question: T`A text reads “{{s.text}}”. Count its tokens and its distinct words, write the one-hot vectors of the first two distinct words, and find their cosine. Further parts follow.`,
    steps: [
      {
        label: "Count the tokens and the words",
        calc: T`text: “{{s.text}}”
distinct words: {{s.words}}
tokens = {{tokens}}, distinct words V = {{vocabSize}}
so every one-hot vector has {{vocabSize}} entries`,
        why: "The vector has one slot for each distinct word, not for each token.",
      },
      {
        label: "Write two one-hot vectors",
        calc: T`the first two distinct words are {{words.0}} and {{words.1}}
{{words.0}} = [{{oneHots.0.0}}, {{oneHots.0.1}}, {{oneHots.0.2}}, {{oneHots.0.3}}, {{oneHots.0.4}}, {{oneHots.0.5}}, {{oneHots.0.6}}, {{oneHots.0.7}}, {{oneHots.0.8}}]
{{words.1}} = [{{oneHots.1.0}}, {{oneHots.1.1}}, {{oneHots.1.2}}, {{oneHots.1.3}}, {{oneHots.1.4}}, {{oneHots.1.5}}, {{oneHots.1.6}}, {{oneHots.1.7}}, {{oneHots.1.8}}]`,
        why: "Each word puts a single 1 at its own position and 0 everywhere else.",
      },
      {
        label: "Take the cosine of the two vectors",
        formula: T`\cos(\mathbf e_i,\mathbf e_j)=\dfrac{\mathbf e_i\cdot\mathbf e_j}{\lVert\mathbf e_i\rVert\lVert\mathbf e_j\rVert}`,
        inWords: "multiply the two vectors entry by entry and add the products, then divide by the two lengths.",
        calc: T`dot = {{oneHots.0.0}}·{{oneHots.1.0}} + {{oneHots.0.1}}·{{oneHots.1.1}} + {{oneHots.0.2}}·{{oneHots.1.2}} + … ({{vocabSize}} products) = {{oneHotDot}}
cosine = {{oneHotDot}} / ({{oneHotNorm}} × {{oneHotNorm}}) = {{oneHotCos}}`,
        why: "The 1s never meet, so the dot product is 0 and the two words look unrelated.",
      },
      {
        ask: T`Part 2: man is [{{man.0}}, {{man.1}}] and woman is [{{woman.0}}, {{woman.1}}] on {{names.0}} and {{names.1}}. Find their distance, and their cosine to four decimals.`,
        label: "Give man and woman features",
        calc: T`{{names.0}} and {{names.1}}
man = [{{man.0}}, {{man.1}}]
woman = [{{woman.0}}, {{woman.1}}]`,
        why: "Two numbers per word now describe what the words are like.",
      },
      {
        label: "Find the distance",
        formula: T`\lVert\mathbf u-\mathbf v\rVert=\sqrt{\sum_k(u_k-v_k)^2}`,
        inWords: "subtract the vectors entry by entry, square each gap, add the squares and take the square root.",
        calc: T`({{man.0}} − {{woman.0}})² + ({{man.1}} − {{woman.1}})² = {{sq.0}} + {{sq.1}} = {{sqSum}}
distance = √{{sqSum}} = {{dist}}`,
        why: "The whole gap sits in {{names.0}}; {{names.1}} adds {{sq.1}}, because man and woman agree on it.",
      },
      {
        label: "Find the cosine",
        formula: T`\cos(\mathbf u,\mathbf v)=\dfrac{\mathbf u\cdot\mathbf v}{\lVert\mathbf u\rVert\lVert\mathbf v\rVert}`,
        inWords: "dot product of the two vectors divided by the product of their lengths.",
        calc: T`dot = {{man.0}}·{{woman.0}} + {{man.1}}·{{woman.1}} = {{prod.0}} + {{prod.1}} = {{dotMW}}
lengths = {{f.normMan}} and {{f.normWoman}}, from √({{man.0}}² + {{man.1}}²) and √({{woman.0}}² + {{woman.1}}²)
cosine = {{dotMW}} / ({{f.normMan}} × {{f.normWoman}}) = {{f.cos}}`,
        why: "The cosine {{f.cos}} is well above the one-hot {{oneHotCos}}, so man and woman now look related.",
      },
      {
        ask: T`Part 3: a vocabulary of {{c.M}} words gets a dense vector of {{c.N}} numbers per word. Count the entries of the table.`,
        label: "Count the table entries",
        formula: T`\text{table size}=M\times N`,
        inWords: "multiply the number of words by the numbers stored for each word.",
        calc: T`$M$ = {{c.M}} words, $N$ = {{c.N}} numbers each
{{c.M}} words × {{c.N}} numbers = {{c.entries}} entries
one word needs {{c.N}} numbers, not {{c.M}}`,
        why: "A dense table stores a few hundred numbers per word instead of a vector as long as the vocabulary.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The text has {{tokens}} tokens and {{vocabSize}} distinct words, so each word gets a vector of {{vocabSize}} entries with a single 1." },
      { caption: "Multiply {{words.0}} and {{words.1}} position by position: every product is 0, so the dot product is {{oneHotDot}} and the cosine is {{oneHotCos}}." },
      { caption: "Describe man and woman by {{names.0}} and {{names.1}}: man is [{{man.0}}, {{man.1}}] and woman is [{{woman.0}}, {{woman.1}}]." },
      { caption: "Subtract and square each feature: {{sq.0}} plus {{sq.1}} is {{sqSum}}, and its square root is the distance {{dist}}." },
      { caption: "Take the dot product {{dotMW}}, divide by the lengths {{f.normMan}} and {{f.normWoman}}, and the cosine is {{f.cos}}." },
      { caption: "Count the table: {{c.M}} words times {{c.N}} numbers is {{c.entries}} entries, and each word keeps only {{c.N}} of them." },
    ],
  },
  check: [
    {
      q: "Why is a one-hot vector a poor representation of word meaning?",
      options: [
        "The vector is too short to hold a word, so the model confuses neighbouring words.",
        "Every pair of different words is equally far apart, so cat is as unlike dog as airplane.",
        "It holds negative values, and those make the model confuse words with their opposites.",
        "It can only be built for words found in a dictionary, so new words cannot be encoded.",
      ],
      answer: 1,
      why: [
        "Not correct: a one-hot vector is as long as the vocabulary, {{vocabSize}} entries here, so length is not the problem; what the entries say is.",
        "Correct: two different one-hot vectors never share a position, so the dot product is {{oneHotDot}}, the cosine is {{oneHotCos}} and the distance is {{f.oneHotDist}} for every pair, whatever the words mean.",
        "Not correct: one-hot vectors hold only 0 and 1, never negative values; the trouble is that every pair looks equally different.",
        "Not correct: any word in the vocabulary gets a position, dictionary or not; the weakness is that no pair is closer than another.",
      ],
    },
    {
      q: "A table gives each of {{c.M}} words a dense vector of {{c.N}} numbers. How many entries does the table hold?",
      options: [
        "{{c.mPlusN}} entries, one for each word plus one for each number",
        "{{c.entries}} entries, {{c.N}} for each of the {{c.M}} words",
        "{{c.oneHotEntries}} entries, one {{c.M}}-long vector for each word",
        "{{c.N}} entries, because all the words share the same numbers",
      ],
      answer: 1,
      why: [
        "Not correct: {{c.mPlusN}} adds the two sizes. Each word has its own {{c.N}} numbers, so the sizes multiply.",
        "Correct: {{c.M}} words times {{c.N}} numbers is {{c.entries}} entries.",
        "Not correct: {{c.oneHotEntries}} is the size of a one-hot table, {{c.M}} rows of {{c.M}}; the dense table is far smaller.",
        "Not correct: every word keeps its own {{c.N}} numbers, so nothing is shared and the entries add up across all the words.",
      ],
    },
    {
      q: "Which description fits a dense word embedding?",
      options: [
        "A learned list of real numbers where similar words get similar vectors",
        "A list as long as the vocabulary, with a single 1 and zeros elsewhere",
        "A list of word counts from a document, one slot for each vocabulary word",
        "A list of hand-named features, with each position fixed to one meaning",
      ],
      answer: 0,
      why: [
        "Correct: a dense embedding is a short learned vector of real numbers, usually a few hundred, and similar words end up with similar vectors.",
        "Not correct: that is a one-hot vector, which is sparse: as long as the vocabulary and almost all zeros.",
        "Not correct: counts for every vocabulary word make a sparse vector, as long as the vocabulary and mostly zeros.",
        "Not correct: named features such as {{names.0}} and {{names.1}} are a teaching device; in learned embeddings the dimensions usually have no fixed names.",
      ],
    },
    {
      q: "Man is [{{man.0}}, {{man.1}}] and woman is [{{woman.0}}, {{woman.1}}] on {{names.0}} and {{names.1}}. Their cosine is {{f.cos}}, while one-hot vectors for the same two words give {{oneHotCos}}. What does the difference show?",
      options: [
        "A cosine this far above 0 is a mistake, since different words must score 0.",
        "The cosine is a percentage score, so the two words are mostly the same word.",
        "Dense vectors keep what the words share, here the same age; one-hot cannot.",
        "One-hot is more exact, because a cosine of exactly 0 is cleaner than a decimal.",
      ],
      answer: 2,
      why: [
        "Not correct: only one-hot pairs are forced to 0. Dense vectors can score anywhere from -1 to 1, so {{f.cos}} is a valid result.",
        "Not correct: cosine measures the angle between two vectors, not a percentage of shared meaning, and two different words can still score high.",
        "Correct: both have the same {{names.1}} of {{man.1}}, so the vectors point in similar directions and the cosine is {{f.cos}}; one-hot vectors share no position, so they give {{oneHotCos}}.",
        "Not correct: the exact 0 is not a strength, because it is the same for every pair and says nothing about meaning.",
      ],
    },
    {
      q: "Two words have dense vectors [{{input.a1}}, {{input.a2}}] and [{{input.b1}}, {{input.b2}}]. What is the Euclidean distance between them?",
      compute: true,
      options: [
        "Their cosine, which measures angle rather than distance",
        "The square root of the summed squared feature gaps",
        "The sum of the feature gaps, ignoring their sign",
        "The summed squared feature gaps, with no square root",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.cos}} is the cosine of the two vectors, a measure of angle and not a distance.",
        "Correct: the gaps are {{alt.abs.0}} and {{alt.abs.1}}, their squares add up to {{alt.sqSum}}, and the square root is {{alt.dist}}.",
        "Not correct: {{alt.manhattan}} adds the gaps {{alt.abs.0}} and {{alt.abs.1}} without squaring them; Euclidean distance squares each gap first.",
        "Not correct: {{alt.sqSum}} is the sum of the squares; the last step, the square root, is missing.",
      ],
    },
  ],
  // Exam numbers are {{placeholders}} filled from app/src/subjects/u2-4-1.js.
  exam: [
    {
      prompt: "One-hot encoding. (5 marks)",
      parts: [
        {
          ask: "One-hot encode the text “{{s.text}}”. Count the tokens, then count the distinct words V.",
          marks: 3,
          answer:
            "Split on spaces: {{tokens}} tokens. Keep each word once: V = {{vocabSize}} ({{s.words}}). Each one-hot vector therefore has {{vocabSize}} entries, with a single 1 at the word's own position.",
          check: {
            label: "Number of tokens, then number of distinct words V (2 numbers)",
            expectedKey: "tokensVocab",
            steps: [
              "Split the text on spaces and count every word, repeats included.",
              "Keep each word once and count them: {{s.words}}.",
            ],
          },
        },
        {
          ask: "Give the cosine of the one-hot vectors of the first two different words, {{words.0}} and {{words.1}}.",
          marks: 2,
          answer:
            "The two vectors have their 1s in different places, so the dot product is {{oneHotDot}}. Cosine = {{oneHotDot}} / ({{oneHotNorm}} × {{oneHotNorm}}) = {{oneHotCos}}. Any two different one-hot vectors give the same result.",
          check: {
            label: "Cosine of two different one-hot vectors (1 number)",
            expectedKey: "oneHotCos",
            steps: [
              "The 1s sit in different places, so every product in the dot product is {{oneHotDot}}.",
              "Divide the dot product by the two lengths, {{oneHotNorm}} and {{oneHotNorm}}.",
            ],
          },
        },
      ],
    },
  ],
  data: {
    onehotText: "cat in the hat dog on the mat bird in the tree",
    features: { names: ["Gender", "Age"], man: [1, 7], woman: [9, 7] },
    table: { M: 50000, N: 300 },
    computed: {
      onehotTokens: "tokenize(text)[0].length: 12",
      onehotV: "buildVocab(tokenize(text)).words.length: 9",
      onehotCosine: "cosine(oneHot(0, 9), oneHot(1, 9)): 0",
      manWomanCosine: "cosine([1,7],[9,7]): 0.7194",
      manWomanDistance: "euclidean([1,7],[9,7]): 8",
      tableEntries: "tableEntries(50000, 300): 15000000",
    },
  },
};
