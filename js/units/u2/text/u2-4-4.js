// 2.4.4 GloVe. Shorter page: not an exam focus topic.
const T = String.raw;

export const subject = {
  id: "u2-4-4",
  title: "GloVe",
  theory: [
    {
      label: "Global counts instead of prediction",
      points: [
        "GloVe, from Stanford, learns vectors from global co-occurrence statistics.",
        "Word2Vec predicts neighbours one pair at a time; GloVe instead works from a matrix of how often every word occurs near every other word in the whole corpus.",
        "It then factorises that matrix.",
      ],
      pitfalls: [
        {
          lead: "Not the same as Word2Vec.",
          text: "Word2Vec predicts neighbours one pair at a time with local windows. GloVe counts all pairs first and then fits the counts. Both end up with dense vectors.",
        },
      ],
      figure: "A large co-occurrence matrix on the left feeding through a factorisation arrow into two thin tables of vectors on the right.",
    },
    {
      label: "The co-occurrence matrix",
      points: [
        "Scan the corpus with a window.",
        "Words next to each other add 1, words one apart add 1/2, two apart add 1/3, and so on.",
        "For the corpus “It is a nice evening”, “Good Evening”, “Is it a nice evening” with window 4, the entry for is and it is 1 + 1 = 2.",
      ],
      formula: T`X_{ij}=\sum_{\text{occurrences}}\dfrac{1}{d},\quad d=\text{distance between }i\text{ and }j`,
      inWords: "every time word j appears near word i, add the reciprocal of how far apart they are.",
      pitfalls: [
        {
          lead: "Distance weights are 1/d.",
          text: "Adjacent words add 1, not 1/2. A matrix filled with whole numbers uses window 1 with no decay. State which one you use.",
        },
        {
          lead: "The matrix is symmetric.",
          text: "X(is, it) equals X(it, is). The count for a pair is added in both directions.",
        },
      ],
      figure: "The three sentences with a window sliding along them; each pair of words found drops a 1/d chip into the matrix cell, and the cell for is and it ticks up to 2.",
    },
    {
      label: "A worked row",
      points: [
        "For the same text and window 4, the entries with it are: is 2, a 1.5, nice 0.8333, evening 0.5833.",
        "Closer words count more.",
        "a is one or two positions from it; evening is three or four.",
      ],
      figure: "The row for it as a bar chart, tallest for is, shortest for evening, each bar labelled with its distance contributions.",
    },
    {
      label: "The objective",
      points: [
        "GloVe trains vectors so that the dot product of two word vectors plus biases matches the log of their co-occurrence count.",
        "A weight f limits the effect of very rare and very frequent pairs.",
        "It rises from 0 to 1 at a cutoff such as 100.",
      ],
      formula: T`J=\sum_{i,j}f(X_{ij})\bigl(\mathbf w_i\!\cdot\!\tilde{\mathbf w}_j+b_i+\tilde b_j-\ln X_{ij}\bigr)^2,\quad f(x)=\min\!\bigl((x/100)^{0.75},1\bigr)`,
      inWords: "make the vector dot product equal the log of the count, weighting each pair by how reliable its count is.",
      figure: "A scatter plot of dot product against ln of count with points moving onto the diagonal line as training runs.",
    },
    {
      label: "Compare with Word2Vec and FastText",
      points: [
        "All three use context.",
        "Only GloVe is built on global statistics (FastText partly).",
        "Neither Word2Vec nor GloVe can build a vector for an unseen word; FastText can.",
        "GloVe has a fixed vocabulary and gives one vector per word.",
      ],
      pitfalls: [
        {
          lead: "GloVe cannot embed an unseen word.",
          text: "Its vocabulary is fixed at training time. FastText covers rare and unseen words with character n-grams.",
        },
      ],
      figure: "A three-column ticked table, Word2Vec, GloVe, FastText, with rows Uses context, Global statistics, Unseen words, Subword information; ticks and crosses fill in.",
    },
  ],
  data: {
    text: ["It is a nice evening", "Good Evening", "Is it a nice evening"],
    window: 4,
    cells: [["is", "it"], ["a", "it"], ["nice", "it"], ["evening", "it"]],
    computed: {
      isIt: "cooccurrence(tokenize(text), 4): X[is][it]: 2",
      aIt: "X[a][it]: 1.5",
      niceIt: "X[nice][it]: 0.8333",
      eveningIt: "X[evening][it]: 0.5833",
      weights: "gloveWeight(2): 0.0532; gloveWeight(100): 1",
    },
  },
};
