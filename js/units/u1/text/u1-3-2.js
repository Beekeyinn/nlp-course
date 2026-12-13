// 1.3.2 Viterbi. Wording copied from js/modules/preprocessing/text.js, split into beats only.
const T = String.raw;

export const subject = {
  id: "u1-3-2",
  title: "The Viterbi algorithm",
  theory: [
    {
      label: "Tags as hidden states",
      points: [
        "An HMM tagger treats tags as hidden states.",
        "Each word is emitted by its tag; the trellis lists every tag at every word.",
        "This example uses 3 coarse tags (PRP, VB, NN); the Penn Treebank set is much larger.",
      ],
      pitfalls: [
        {
          lead: "An unseen word has probability 0.",
          text: "With the word jump outside the emission table, every path scores 0.0000. Real taggers smooth the emissions.",
        },
      ],
      figure: "Row of words above a column of three tag nodes per word, the trellis, with no values yet.",
    },
    {
      label: "Keep only the best path in",
      points: [
        "For each tag at each word, Viterbi keeps only the best path in.",
        "It also stores a back-pointer to the earlier tag that won.",
      ],
      formula: T`\delta_1(j)=\pi_j\,b_j(w_1),\quad \delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t),\quad \psi_t(j)=\arg\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]`,
      inWords: "the best score of a path ending in tag j at word t is the best earlier tag times the transition, times the emission; ψ remembers which earlier tag won.",
      figure: "Trellis stepper: each node fills in column by column, showing the candidates compared and the back-pointer.",
    },
    {
      label: "Read the answer backwards",
      points: [
        "After the last word, take the best last tag.",
        "Then read the answer backwards by following the back-pointers.",
      ],
      pitfalls: [
        {
          lead: "Best tag per word is not the best path.",
          text: "The last column only says which tag ends the best path; the back-pointers give the tags before it.",
        },
      ],
      formula: T`\hat t_T=\arg\max_j\delta_T(j),\qquad \hat t_{t-1}=\psi_t(\hat t_t)`,
      inWords: "start from the best tag at the last word, then follow the back-pointers to the first word.",
      figure: "Back-pointers highlighted from the best last node to the first column, the best path drawn heaviest.",
    },
    {
      label: "Derivation: cost of Viterbi",
      points: [
        "Brute force scores $N^T$ tag paths.",
        "Viterbi needs T N² steps: every column needs N tags times N earlier tags.",
        "So the work grows with the sentence length T, not exponentially.",
      ],
      formula: T`\text{brute force}=N^{T}\ \text{paths},\qquad \text{Viterbi}=T\,N^{2}\ \text{steps}`,
      inWords: "every column needs N tags times N earlier tags, so the work grows with the sentence length T, not exponentially.",
      figure: "Two growing curves, N^T and T N^2, for N = 3 and T up to 10.",
    },
    {
      label: "Derivation: why log space",
      points: [
        "Multiplying many numbers below 1 underflows: 0.1 to the power 400 is exactly 0 in floating point.",
        "Its log is -921.0.",
        "Adding logs avoids the underflow, and the best path is the same.",
      ],
      pitfalls: [
        {
          lead: "Long products vanish.",
          text: "0.1 multiplied 400 times is exactly 0 on a computer, while its log is -921.0. Use log probabilities for long sentences. And ln 0 is −∞, not a number to add to.",
        },
      ],
      formula: T`\ln\delta_t(j)=\max_i\big[\ln\delta_{t-1}(i)+\ln a_{ij}\big]+\ln b_j(w_t)`,
      inWords: "the log of a product is the sum of the logs, so adding them keeps the same best path without underflow.",
      figure: "Product of repeated 0.1 shrinking to 0 next to the running sum of logs reaching -921.0.",
    },
  ],
};
