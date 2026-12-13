// 2.4.1 From sparse to dense vectors.
const T = String.raw;

export const subject = {
  id: "u2-4-1",
  title: "From sparse to dense vectors",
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
      formula: T`\cos(\mathbf e_i,\mathbf e_j)=\dfrac{\mathbf e_i\cdot\mathbf e_j}{\lVert\mathbf e_i\rVert\lVert\mathbf e_j\rVert}=\dfrac{0}{1\cdot1}=0\quad(i\ne j)`,
      inWords: "two different one-hot vectors never share a position, so their dot product is 0.",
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
      pitfalls: [
        {
          lead: "The dimensions have no fixed names.",
          text: "In learned embeddings no single dimension means gender or age. Named features like these are a teaching device; real models spread meaning over all the dimensions.",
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
      figure: "A tall thin one-hot column of 50,000 cells next to a short dense row of 300 cells for the same word, drawn to the same scale.",
    },
    {
      label: "Three families",
      points: [
        "Frequency-based methods build vectors from counts: bag of words, TF-IDF, co-occurrence.",
        "Prediction-based methods learn them by predicting words: Word2Vec, GloVe, FastText.",
        "Contextual methods give a word a different vector in each sentence: ELMo, BERT, GPT.",
      ],
      figure: "A tree with the root 'Word representations' and three branches coloured differently, each with its example methods on leaves; the next pages follow the middle branch.",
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
