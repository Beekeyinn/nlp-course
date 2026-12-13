// 2.4.3 Negative sampling. Conceptual first, then one hand-sized update. Same inputs as the old embeddings module.
const T = String.raw;

export const subject = {
  id: "u2-4-3",
  title: "Negative sampling",
  theory: [
    {
      label: "The cost problem",
      points: [
        "A full softmax scores every word in the vocabulary for each training pair.",
        "With 100,000 words and 300 numbers per vector that is about 30,000,000 multiplications per pair.",
        "Training becomes far too expensive.",
      ],
      formula: T`\text{full softmax}\approx V\cdot d,\qquad \text{negative sampling}\approx(k+1)\cdot d`,
      inWords: "score all V words, or score the one true word and k random ones.",
      figure: "A tall stack of 100,000 output boxes lit all at once, beside a small stack of 6 lit boxes (1 true, 5 random) with the rest dimmed.",
    },
    {
      label: "Turn it into yes or no",
      points: [
        "Replace one big multiple-choice question with a few binary ones.",
        "A real pair is a positive with label 1; randomly drawn words that are not in the context are negatives with label 0.",
        "For target sat: (sat, cat) is 1; (sat, airplane), (sat, banana), (sat, elephant), (sat, democracy) are 0.",
      ],
      pitfalls: [
        {
          lead: "Negatives have label 0.",
          text: "A sampled negative must never be the true context word, so the sampler redraws when it hits it. Giving a negative label 1 undoes the learning.",
        },
        {
          lead: "k is the number of negatives per positive.",
          text: "The loss has 1 positive term and k negative terms, so k + 1 sigmoids in all. k is typically 5 to 20; some sources suggest 5 to 10.",
        },
      ],
      figure: "The word sat in the middle; a green arrow to cat labelled 1, red arrows to airplane, banana, elephant and democracy labelled 0.",
    },
    {
      label: "Score, probability and loss",
      points: [
        "The score of a pair is the dot product of the centre vector e and the other word's vector u.",
        "A sigmoid turns it into a probability that the pair is real.",
        "The loss is small when positives score high and negatives score low.",
      ],
      formula: T`J=-\ln\sigma(\mathbf u_c\!\cdot\!\mathbf e)-\sum_{j=1}^{k}\ln\sigma(-\mathbf u_{n_j}\!\cdot\!\mathbf e),\qquad \sigma(x)=\dfrac{1}{1+e^{-x}}`,
      inWords: "reward a high score on the true context word and a low score on each random word.",
      figure: "A sigmoid curve with the positive score marked on the right half and the negative score on the left half; loss bars shrink as the points move to their correct side.",
    },
    {
      label: "Worked update",
      points: [
        "Take e = [1, 0.5], positive u+ = [0.5, 1], negative u- = [-1, 0.5].",
        "Scores: 1 and -0.75. Probabilities: 0.7311 and 0.3208. Loss 0.7001.",
        "The gradient on e is [-0.4553, -0.1085].",
        "With learning rate 0.5 the centre vector moves to [1.2276, 0.5543] and the loss falls to 0.4915.",
      ],
      pitfalls: [
        {
          lead: "Update both tables.",
          text: "One step changes e (the centre row of E) and the u rows (positive and negatives) of U. Compute every gradient from the vectors before the update.",
        },
      ],
      figure: "A 2D plane with e, u+ and u- as arrows; after the step e swings toward u+ and away from u-, and a loss readout drops from 0.7001 to 0.4915.",
    },
    {
      label: "Which words are negatives",
      points: [
        "Negatives are drawn by frequency raised to the power 3/4, which lifts rare words and tames very frequent ones.",
        "Counts 8, 1, 1 give sampling probabilities 0.7040, 0.1480, 0.1480 rather than the raw 0.8, 0.1, 0.1.",
        "A draw equal to the true context word is thrown away.",
      ],
      formula: T`P_n(w)=\dfrac{U(w)^{3/4}}{\sum_{v}U(v)^{3/4}}`,
      inWords: "each word's chance of being drawn as a negative is its count to the 3/4, as a share of the total.",
      pitfalls: [
        {
          lead: "Raise counts to 0.75, not 1.",
          text: "Counts 8, 1, 1 give 0.7040, 0.1480, 0.1480. Using raw counts gives 0.8, 0.1, 0.1 and over-samples frequent words such as the.",
        },
      ],
      figure: "Two bar charts for three words: raw shares 0.8, 0.1, 0.1 and the flatter 3/4 shares 0.704, 0.148, 0.148 with arrows showing the rare words rise.",
    },
    {
      label: "What the model learns",
      points: [
        "Positive pairs are pulled together; negative pairs are pushed apart.",
        "Words that share contexts end up with similar vectors.",
        "Training turns a multiclass problem into binary classification and scales to very large corpora.",
      ],
      pitfalls: [
        {
          lead: "Without negatives nothing pushes apart.",
          text: "With only positive pairs, the loss is smallest when every score is huge, so all vectors drift the same way and nothing separates real neighbours from random words.",
        },
      ],
      figure: "A cloud of words; during animated training the words that share neighbours drift together while random pairs separate.",
    },
  ],
  exam: [
    {
      prompt: "One skip-gram update. (10 marks)",
      parts: [
        {
          ask: "Skip-gram with one negative and learning rate 0.5. e = [1, 0.5], u+ = [0.5, 1], u- = [-1, 0.5]. Compute the two scores and their sigmoids.",
          marks: 4,
          answer:
            "e.u+ = 0.5 + 0.5 = 1 and e.u- = -1 + 0.25 = -0.75. sigma(1) = 0.7311 and sigma(-0.75) = 0.3208.",
        },
        {
          ask: "Compute the loss J = -ln sigma(e.u+) - ln sigma(-e.u-).",
          marks: 2,
          answer: "J = -ln 0.7311 - ln(1 - 0.3208) = 0.7001, from the terms 0.3133 and 0.3869 (they sum to 0.7001 before rounding).",
        },
        {
          ask: "Compute the update of e, using g = sigma(score) - label.",
          marks: 4,
          answer:
            "g+ = 0.7311 - 1 = -0.2689 and g- = 0.3208 - 0 = 0.3208. Gradient on e = g+ u+ + g- u- = [-0.4553, -0.1085]. e' = e - 0.5 x gradient = [1.2276, 0.5543]. The new e is closer to u+ and further from u-.",
        },
      ],
    },
    {
      prompt: "Negative sampling concepts. (10 marks)",
      parts: [
        {
          ask: "Explain why a full softmax is expensive and how negative sampling reduces the cost. Use V = 100,000, d = 300 and k = 5.",
          marks: 4,
          answer:
            "A full softmax scores all V words for every training pair: V x d = 30,000,000 multiplications. Negative sampling scores 1 positive and k negatives: (k + 1) x d = 1,800. It turns multiclass prediction into binary classification.",
        },
        {
          ask: "Three words have counts 8, 1 and 1. Compute their probability of being drawn as a negative with $P \\propto \\text{count}^{0.75}$, and say why the power is used.",
          marks: 4,
          answer:
            "$8^{0.75}$ = 4.757 and $1^{0.75}$ = 1; total 6.757. Probabilities 0.7040, 0.1480, 0.1480. Raw counts would give 0.8, 0.1, 0.1. The power lifts rare words and tames very frequent ones.",
        },
        {
          ask: "What goes wrong if negatives are removed and only real pairs are used?",
          marks: 2,
          answer:
            "The loss is smallest when every score is huge, so all vectors grow the same way. Nothing separates real neighbours from random words, and the embeddings carry no information.",
        },
      ],
    },
  ],
  data: {
    update: { e: [1, 0.5], uPos: [0.5, 1], uNeg: [-1, 0.5], lr: 0.5 },
    samplerCounts: [8, 1, 1],
    cost: { V: 100000, d: 300, k: 5 },
    slideNegatives: ["airplane", "banana", "elephant", "democracy"],
    computed: {
      scores: "sgnsUpdate(e, uPos, [uNeg], 0.5).scores: [1, -0.75]",
      probs: "sgnsUpdate(...).probs: [0.7311, 0.3208]",
      loss: "sgnsUpdate(...).loss: 0.7001",
      gradientE: "sgnsUpdate(...).gE: [-0.4553, -0.1085]",
      newE: "sgnsUpdate(...).e: [1.2276, 0.5543]",
      lossAfter: "sgnsGrad(newE, newUPos, [newUNeg]).loss: 0.4915",
      sampler: "unigramProbs([8,1,1]): [0.7040, 0.1480, 0.1480]; unigramProbs([8,1,1], 1): [0.8, 0.1, 0.1]",
      cost: "sgnsCost(100000, 300, 5): fullSoftmax 30000000, sgns 1800",
      initialLoss: "initialLoss(3): 2.7726",
    },
  },
};
