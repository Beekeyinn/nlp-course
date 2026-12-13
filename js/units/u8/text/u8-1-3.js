// 8.1.3 ROUGE. Focus topic: all parts. LCS table = step; flow = data-flow boxes.
const T = String.raw;

export const subject = {
  id: "u8-1-3",
  title: "ROUGE",
  theory: [
    {
      label: "What ROUGE measures",
      points: [
        "ROUGE (Recall-Oriented Understudy for Gisting Evaluation) scores a candidate summary against one or more human reference summaries.",
        "BLEU asks how much of the candidate is in the reference; ROUGE asks how much of the reference the candidate covers.",
        "It is the standard automatic metric for summarisation.",
      ],
      figure: "Reference summary and candidate summary as two rows of word boxes; ROUGE shades the reference boxes the candidate covers, BLEU would shade the candidate boxes the reference contains.",
    },
    {
      label: "ROUGE-N: overlapping n-grams",
      points: [
        "ROUGE-N counts n-grams shared by candidate and reference, clipped as in BLEU, and divides by the reference total.",
        "Reference the cat sat on the mat, candidate the cat was on the mat: 5 of 6 unigrams match, so ROUGE-1 recall = 0.8333.",
        "Bigrams the cat, on the and the mat match: ROUGE-2 recall = 3/5 = 0.6.",
      ],
      formula: T`\text{ROUGE-N}=\dfrac{\sum_{g}\min\big(\text{Count}_{cand}(g),\ \text{Count}_{ref}(g)\big)}{\sum_{g}\text{Count}_{ref}(g)}`,
      inWords: "count the reference's n-grams that the candidate also has, and divide by all the reference's n-grams.",
      pitfalls: [
        { lead: "ROUGE divides by the reference.", text: "ROUGE-N recall uses the reference n-gram count; BLEU's precision uses the candidate's. Swapping them turns one into the other." },
      ],
      figure: "Six reference word boxes, five light up as matched by the candidate, one stays grey; a fraction 5/6 builds beneath. Then the bigram row repeats with 3/5.",
    },
    {
      label: "Recall, precision and F1",
      points: [
        "Dividing by the reference gives recall, dividing by the candidate gives precision, and F1 joins them.",
        "Reference police killed the gunman, candidate the gunman was shot by police: 3 unigrams match.",
        "So recall = 3/4 = 0.75, precision = 3/6 = 0.5 and F1 = 0.6.",
        "A long candidate raises recall but lowers precision.",
      ],
      formula: T`R=\dfrac{\text{match}}{\#\text{ref n-grams}},\quad P=\dfrac{\text{match}}{\#\text{cand n-grams}},\quad F_1=\dfrac{2PR}{P+R}`,
      inWords: "recall divides the shared count by the reference size, precision by the candidate size, and F1 balances the two.",
      pitfalls: [
        { lead: "A long candidate games recall.", text: "Copying the whole document gives recall near 1. Always look at precision or F1 as well." },
        { lead: "Reported number.", text: "Many papers report ROUGE F1 averaged over a data set, in percent. In a hand problem, say whether you give recall, precision or F1." },
      ],
      figure: "Reference of 4 words and candidate of 6 words with 3 shared; two fractions 3/4 and 3/6 and an F1 gauge at 0.6.",
    },
    {
      label: "ROUGE-L: longest common subsequence",
      points: [
        "ROUGE-N ignores order beyond n words; ROUGE-L uses the longest common subsequence (LCS).",
        "An LCS keeps words in the same order and allows gaps.",
        "Reference the cat sat on the mat and candidate the cat on the mat share the LCS the cat on the mat, length 5.",
        "No n has to be fixed in advance.",
      ],
      formula: T`R_{lcs}=\dfrac{\text{LCS}(X,Y)}{m},\quad P_{lcs}=\dfrac{\text{LCS}(X,Y)}{n},\quad F_{lcs}=\dfrac{2R_{lcs}P_{lcs}}{R_{lcs}+P_{lcs}}`,
      inWords: "LCS length divided by the reference length m gives recall and by the candidate length n gives precision.",
      pitfalls: [
        { lead: "LCS is not a substring.", text: "Gaps are allowed in a subsequence. Reading only consecutive words gives a lower, wrong LCS." },
        { lead: "ROUGE-L variants.", text: "Summary-level ROUGE-L in the original paper takes the union of LCS matches over reference sentences and weights recall heavily in F. This site computes sentence-level ROUGE-L with beta = 1, so F is the plain harmonic mean." },
      ],
      figure: "Reference and candidate rows with lines joining the five words of the LCS; the skipped word sat in the reference has no line and is greyed.",
    },
    {
      label: "Fill the LCS table",
      points: [
        "Use one row per reference word and one column per candidate word.",
        "On a match the cell is the diagonal cell plus 1; otherwise it is the larger of the cell above and the cell to the left.",
        "The bottom-right cell is the LCS length: 5 here, so recall = 5/6 = 0.8333 and precision = 5/5 = 1.",
      ],
      formula: T`L[i][j]=\begin{cases}L[i-1][j-1]+1 & x_i=y_j\\ \max(L[i-1][j],\,L[i][j-1]) & \text{otherwise}\end{cases}`,
      inWords: "a match extends the best sequence found so far; a mismatch keeps the better of dropping a reference word or a candidate word.",
      figure: "A 6 by 5 grid filling cell by cell in reading order; match cells flash and add 1, the traceback path from the corner to the origin glows.",
    },
    {
      label: "Order matters for ROUGE-L",
      points: [
        "Reference the cat sat on the mat and candidate the mat sat on the cat use the same six words.",
        "ROUGE-1 recall is 1.0 and ROUGE-2 recall is 0.8.",
        "The LCS is the sat on the, length 4, so ROUGE-L recall is 4/6 = 0.6667.",
        "ROUGE-1 cannot see the swap; ROUGE-L can.",
      ],
      pitfalls: [
        { lead: "ROUGE-1 ignores word order.", text: "The same six words in another order still score ROUGE-1 recall 1.0, while ROUGE-L recall drops to 0.6667." },
      ],
      figure: "Two six-word rows with crossing lines where the words mat and cat swap; the LCS lines (the, sat, on, the) are drawn straight and bold.",
    },
    {
      label: "BLEU against ROUGE, and limits",
      points: [
        "BLEU is precision-based with a brevity penalty and suits translation.",
        "ROUGE is recall-based and suits summaries, where the reference points must be covered.",
        "Both measure surface overlap: a correct paraphrase can score near zero and a fluent wrong summary can score high.",
        "ROUGE-W weights consecutive LCS matches and ROUGE-S counts skip-bigrams; ROUGE-1, ROUGE-2 and ROUGE-L are the common forms.",
      ],
      pitfalls: [
        { lead: "Overlap is not meaning.", text: "A faithful paraphrase scores low and a fluent summary that reverses a fact can score high. Use ROUGE with human or factuality checks." },
      ],
      figure: "Two-column comparison of BLEU and ROUGE: denominator (candidate versus reference), typical task (translation versus summarisation), length handling (brevity penalty versus none).",
    },
  ],
  exam: [
    {
      prompt: "Explain why ROUGE is recall-oriented and how ROUGE-L differs from ROUGE-N. Reference: the cat sat on the mat. Candidate: the mat sat on the cat. (10 marks)",
      parts: [
        { ask: "Compute ROUGE-1 recall and ROUGE-2 recall.", marks: 4, answer: "Unigrams: all 6 reference words are matched, so ROUGE-1 recall = 6/6 = 1. Reference bigrams: the cat, cat sat, sat on, on the, the mat. Candidate bigrams: the mat, mat sat, sat on, on the, the cat. Four of the reference bigrams (the cat, sat on, on the, the mat) appear, only cat sat is missing, so ROUGE-2 recall = 4/5 = 0.8." },
        { ask: "Find the LCS length and compute the ROUGE-L F1.", marks: 4, answer: "One LCS is the sat on the, length 4. Recall = 4/6 = 0.6667, precision = 4/6 = 0.6667, so F1 = 0.6667." },
        { ask: "Why is ROUGE recall-oriented, and why does ROUGE-L give a lower score here?", marks: 2, answer: "Summaries must cover the points of the reference, so ROUGE divides by the reference size. ROUGE-L requires the common words in the same order, and the swap of mat and cat breaks the order, while ROUGE-1 counts words with no order." },
      ],
    },
    {
      prompt: "Reference summary: police killed the gunman. Candidate summary: the gunman was shot by police. (10 marks)",
      parts: [
        { ask: "Compute ROUGE-1 recall, precision and F1.", marks: 4, answer: "Shared unigrams: police, the, gunman = 3. Recall = 3/4 = 0.75, precision = 3/6 = 0.5, F1 = 2 × 0.75 × 0.5 / 1.25 = 0.6." },
        { ask: "Compute ROUGE-2 recall.", marks: 2, answer: "Reference bigrams: police killed, killed the, the gunman (3). Only the gunman is in the candidate, so recall = 1/3 = 0.3333." },
        { ask: "Compute ROUGE-L recall, precision and F1.", marks: 4, answer: "LCS = the gunman, length 2. Recall = 2/4 = 0.5, precision = 2/6 = 0.3333, F1 = 2 × 0.5 × 0.3333 / 0.8333 = 0.4." },
      ],
    },
    {
      prompt: "Compare BLEU and ROUGE for the candidate the cat on the mat against the reference the cat sat on the mat. (10 marks)",
      parts: [
        { ask: "Compute ROUGE-1 recall and precision and ROUGE-2 recall.", marks: 3, answer: "All 5 candidate words are in the reference: recall = 5/6 = 0.8333, precision = 5/5 = 1. Bigrams the cat, on the, the mat match: ROUGE-2 recall = 3/5 = 0.6." },
        { ask: "Compute BLEU-2 for the same pair.", marks: 4, answer: "P1 = 5/5 = 1, P2 = 3/4 = 0.75. c = 5, r = 6, BP = exp(1 - 6/5) = 0.8187. BLEU-2 = 0.8187 × $(0.75)^{1/2}$ = 0.8187 × 0.8660 = 0.7090." },
        { ask: "State two differences between BLEU and ROUGE.", marks: 3, answer: "BLEU divides by the candidate (precision) and ROUGE by the reference (recall). BLEU adds a brevity penalty for short output, while ROUGE has none and instead rewards coverage. BLEU is used mainly for translation and ROUGE for summarisation." },
      ],
    },
  ],
  trainer: {
    question: "Describe ROUGE (ROUGE-N and ROUGE-L), say how it differs from BLEU, and compute ROUGE-1 recall, ROUGE-2 recall and ROUGE-L F1 for reference the cat sat on the mat and candidate the mat sat on the cat. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "ROUGE (Recall-Oriented Understudy for Gisting Evaluation) scores a candidate summary against human reference summaries by overlap. ROUGE-N counts shared n-grams; ROUGE-L uses the longest common subsequence, which keeps word order but allows gaps. It is recall-oriented because it divides by the reference.",
        earn: "1 mark for overlap with reference summaries. 1 mark for recall as the basis and the two main variants.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "ROUGE-N = sum of min(candidate count, reference count) over reference n-grams / sum of reference counts. $R_{\\text{lcs}}$ = LCS / m, $P_{\\text{lcs}}$ = LCS / n, $F_{\\text{lcs}}$ = 2 R P / (R + P), with m the reference length and n the candidate length.",
        formula: T`\text{ROUGE-N}=\dfrac{\sum_g\min(\text{Count}_{cand}(g),\text{Count}_{ref}(g))}{\sum_g\text{Count}_{ref}(g)},\qquad R_{lcs}=\dfrac{\text{LCS}}{m},\ P_{lcs}=\dfrac{\text{LCS}}{n}`,
        inWords: "shared n-grams divided by the reference's n-grams; shared subsequence length divided by the reference length (recall) or the candidate length (precision).",
        earn: "1 mark for ROUGE-N with the reference denominator. 1 mark for the LCS-based recall, precision and F.",
      },
      {
        name: "Why recall, and how ROUGE differs from BLEU",
        marks: 3,
        answer: "A summary should cover the points of the reference, so ROUGE asks how much of the reference is present. BLEU divides by the candidate and adds a brevity penalty, which suits translation. ROUGE-L needs the common words in order, so it notices a reordering that ROUGE-1 misses. Both only measure overlap: a paraphrase can score low.",
        earn: "1 mark for why recall suits summarisation. 1 mark for the BLEU contrast (denominator and brevity penalty). 1 mark for what ROUGE-L adds, or the limit of overlap.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "ROUGE-1: all 6 reference words matched, recall = 1. ROUGE-2: of the 5 reference bigrams, the cat, sat on, on the and the mat appear, recall = 4/5 = 0.8. LCS = the sat on the = 4, so R = 4/6 and P = 4/6, and ROUGE-L F1 = 0.6667.",
        earn: "1 mark for ROUGE-1 and ROUGE-2. 1 mark for the LCS and ROUGE-L F1.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "ROUGE rewards covering the reference summary, and ROUGE-L adds word order. It is cheap and standard, but it measures surface overlap, not meaning.",
        earn: "1 mark for a conclusion that names recall and the overlap limit.",
      },
    ],
    mistakes: [
      "Dividing by the candidate's n-grams. That is precision, the BLEU direction.",
      "Computing the LCS as consecutive words only. A subsequence may skip words.",
      "Using candidate length instead of reference length in $R_{\\text{lcs}}$, or the reverse in $P_{\\text{lcs}}$.",
      "Saying ROUGE-L and ROUGE-1 give the same score when order changes.",
      "Giving a metric value without saying whether it is recall, precision or F1.",
      "Claiming a high ROUGE proves the summary is correct.",
    ],
  },
  data: {
    examples: [
      { id: "was", ref: "the cat sat on the mat", cand: "the cat was on the mat" },
      { id: "short", ref: "the cat sat on the mat", cand: "the cat on the mat" },
      { id: "swap", ref: "the cat sat on the mat", cand: "the mat sat on the cat" },
      { id: "police", ref: "police killed the gunman", cand: "the gunman was shot by police" },
    ],
    lcsStep: { reference: "the cat sat on the mat", candidate: "the cat on the mat", rowsAreReference: true },
    flow: [
      { label: "Candidate and reference", packet: "token lists", caption: "Lower-case both summaries and cut them into words." },
      { label: "Count n-grams or build the LCS table", packet: "n-gram counts / L[i][j]", caption: "ROUGE-N counts shared n-grams with clipping; ROUGE-L fills the LCS table." },
      { label: "Matches", packet: "match count or LCS length", caption: "The number of shared n-grams, or the length of the longest common subsequence." },
      { label: "Recall and precision", packet: "match / reference, match / candidate", caption: "Divide by the reference size for recall and by the candidate size for precision." },
      { label: "F1", packet: "2PR / (P + R)", caption: "Balance recall and precision into one score." },
    ],
    computed: {
      "was.rouge1": "rougeN(cand, ref, 1) -> recall 0.8333, precision 0.8333",
      "was.rouge2": "rougeN(cand, ref, 2) -> recall 0.6",
      "was.rougeL": "rougeL(cand, ref) -> lcs 5, recall 0.8333",
      "short.rouge1": "rougeN(cand, ref, 1) -> recall 0.8333, precision 1",
      "short.rouge2": "rougeN(cand, ref, 2) -> recall 0.6, precision 0.75",
      "short.lcsTable": "lcsTable(ref, cand).table = 6 by 5 grid, length 5",
      "short.rougeL": "rougeL(cand, ref) -> recall 0.8333, precision 1, f 0.9091",
      "short.bleu2": "bleu(cand, [ref], { maxN: 2 }).bleu = 0.709",
      "swap.rouge1": "rougeN(cand, ref, 1).recall = 1",
      "swap.rouge2": "rougeN(cand, ref, 2).recall = 0.8",
      "swap.rougeL": "rougeL(cand, ref) -> lcs 4, recall 0.6667, f 0.6667",
      "police.rouge1": "rougeN(cand, ref, 1) -> recall 0.75, precision 0.5, f 0.6",
      "police.rouge2": "rougeN(cand, ref, 2).recall = 0.3333",
      "police.rougeL": "rougeL(cand, ref) -> lcs 2, recall 0.5, precision 0.3333, f 0.4",
    },
  },
};
