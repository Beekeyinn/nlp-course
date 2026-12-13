// 8.1.2 BLEU. Focus topic: all parts. flow = data-flow boxes; steps = stepper; computed = live values.
const T = String.raw;

export const subject = {
  id: "u8-1-2",
  title: "BLEU",
  theory: [
    {
      label: "What BLEU scores",
      points: [
        "BLEU (Bilingual Evaluation Understudy) scores a machine translation, the candidate, against one or more human translations, the references.",
        "It asks three questions: are the right words present, are they in the right local order, and is the output too short?",
        "The score runs from 0 (poor match) to 1 (perfect).",
      ],
      figure: "Reference I love Nepal very much above candidate I love Nepal a lot; matching words are joined by lines, unmatched words a and lot stay unlinked.",
    },
    {
      label: "N-grams are the building blocks",
      points: [
        "An n-gram is n consecutive words.",
        "The sentence I love Nepal very much has L = 5 words, so 5 unigrams, 4 bigrams, 3 trigrams and 2 four-grams.",
        "A sentence of L words has L - n + 1 n-grams of length n.",
      ],
      formula: T`\#\text{n-grams}=L-n+1`,
      inWords: "move a window of n words along the sentence; the number of positions is L - n + 1.",
      pitfalls: [
        { lead: "Count L - n + 1, not L - n.", text: "Five words give 4 bigrams. Miscounting changes every precision." },
      ],
      figure: "Five word boxes with a bracket sliding along them for n = 1, 2, 3, 4; a counter shows 5, 4, 3, 2.",
    },
    {
      label: "Clipping stops repeats from cheating",
      points: [
        "Naive precision lets repetition win: reference the cat is on the mat, candidate the the the the the the.",
        "All 6 candidate words are the, and the appears in the reference, so naive precision is 6/6 = 1.",
        "The reference holds the only twice, so BLEU clips: min(6, 2) = 2 matches, P1 = 2/6 = 0.3333.",
      ],
      formula: T`P_n=\dfrac{\sum_{g}\min\big(\text{Count}_{cand}(g),\ \text{Count}_{ref}(g)\big)}{\sum_{g}\text{Count}_{cand}(g)}`,
      inWords: "an n-gram earns credit no more times than it appears in a reference; divide by the candidate's n-gram count.",
      pitfalls: [
        { lead: "Forgetting to clip.", text: "the the the the the the against the cat is on the mat has naive P1 = 1 but clipped P1 = 0.3333." },
        { lead: "BLEU divides by the candidate, ROUGE by the reference.", text: "Swapping the denominators turns precision-based BLEU into recall-based ROUGE." },
      ],
      figure: "Six the-boxes in the candidate; only two of them light up as the reference's two the-boxes are used up, the other four turn grey.",
    },
    {
      label: "Worked precisions P1 and P2",
      points: [
        "Reference I love India very much; candidate I love Nepal very much.",
        "Unigrams I, love, very and much match and Nepal does not, so P1 = 4/5 = 0.8.",
        "Bigrams I love and very much match; love Nepal and Nepal very do not, so P2 = 2/4 = 0.5.",
        "One wrong word breaks two bigrams.",
      ],
      figure: "Unigram row with four ticks and one cross; bigram row with two ticks and two crosses; the wrong word Nepal is outlined in both rows.",
    },
    {
      label: "Geometric mean across orders",
      points: [
        "BLEU-N combines P1 to PN with a geometric mean: multiply, then take the N-th root.",
        "For P1 = 0.8 and P2 = 0.5 it gives the square root of 0.4 = 0.6325, below the plain mean 0.65.",
        "One weak order drags the whole score down, and any zero precision makes BLEU 0.",
      ],
      formula: T`\left(\prod_{n=1}^{N}P_n\right)^{1/N}=\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big),\quad w_n=\tfrac1N`,
      inWords: "average the logarithms of the precisions with equal weights, then undo the logarithm.",
      pitfalls: [
        { lead: "One zero kills unsmoothed BLEU.", text: "I love Nepal a lot against I love Nepal very much has P4 = 0, so BLEU-4 = 0 although P1 = 0.6. Smoothing (add one to the numerator and denominator for n above 1) gives 0.4949." },
      ],
      figure: "Two bars P1 = 0.8 and P2 = 0.5 merge into one bar at 0.6325, lower than the arithmetic mean marker at 0.65.",
    },
    {
      label: "Brevity penalty",
      points: [
        "Precision alone favours short outputs: the single word Nepal has P1 = 1, so BLEU adds a brevity penalty.",
        "With reference length r and candidate length c, BP = 1 if c is at least r, else $e^{1 - r/c}$.",
        "For r = 4: c = 3 gives 0.7165, c = 2 gives 0.3679, c = 1 gives 0.0498.",
      ],
      formula: T`\text{BP}=\begin{cases}1 & c\ge r\\ e^{\,1-r/c} & c<r\end{cases}`,
      inWords: "no penalty when the candidate is as long as the reference or longer; a sharply growing penalty when it is shorter.",
      pitfalls: [
        { lead: "The brevity penalty only fires when c is below r.", text: "BP = $e^{1 - r/c}$ applies only for c < r. A longer candidate gets BP = 1, never more than 1." },
      ],
      figure: "A curve of BP against c for r = 4 rising to 1 at c = 4; points at c = 1, 2, 3 are marked with their values.",
    },
    {
      label: "The full formula and BLEU-2",
      points: [
        "Example 1: P1 = 0.8, P2 = 0.5, c = r = 5, so BP = 1 and BLEU-2 = 0.6325.",
        "Example 2: reference I really love beautiful Nepal (r = 5), candidate I love beautiful Nepal (c = 4): P1 = 1, P2 = 2/3.",
        "The mean is 0.8165, BP = 0.7788 and BLEU-2 = 0.6359.",
      ],
      formula: T`\text{BLEU}=\text{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`,
      inWords: "the geometric mean rewards overlap at every n-gram order; the brevity penalty scales it down if the output is too short.",
      pitfalls: [
        { lead: "Rounding.", text: "Some write-ups print 0.632 for P1 = 0.8 and P2 = 0.5. The exact value is 0.6325, so quote the exact value and show the working." },
      ],
      figure: "The data-flow strip from candidate to BLEU, with the worked numbers on each packet: P1 = 1, P2 = 0.6667, geometric mean 0.8165, BP 0.7788, BLEU 0.6359.",
    },
    {
      label: "Practical details and limits",
      points: [
        "With several references, clip each n-gram at its best count and take r as the reference length closest to c.",
        "Short sentences often have a zero higher-order precision, so smoothing is used.",
        "Corpus BLEU adds counts over all sentences first.",
        "BLEU sees surface overlap, not meaning: car and automobile do not match, and dropping not still scores high.",
      ],
      pitfalls: [
        { lead: "Sentence level and corpus level.", text: "This site scores one sentence with natural logs and no smoothing. Corpus BLEU, as in sacreBLEU or NLTK, sums clipped counts over all sentences before dividing; the original paper defines it at corpus level." },
        { lead: "Tokenisation.", text: "This site lower-cases and drops punctuation. Other tools may keep case and punctuation, and then the numbers differ." },
        { lead: "Reference length.", text: "With several references, r is the reference length closest to c, and ties go to the shorter one." },
      ],
      figure: "Two candidates with equal meaning but different words side by side with BLEU bars: the paraphrase scores low, a meaning-reversed copy scores high.",
    },
  ],
  exam: [
    {
      prompt: "Explain why BLEU uses clipped counts and a brevity penalty, then compute BLEU-2 for reference I really love beautiful Nepal and candidate I love beautiful Nepal. (10 marks)",
      parts: [
        { ask: "Give the clipped unigram and bigram precisions.", marks: 3, answer: "Unigrams: all 4 candidate words appear in the reference, so P1 = 4/4 = 1. Bigrams: I love, love beautiful, beautiful Nepal; the last two are in the reference, I love is not, so P2 = 2/3 = 0.6667." },
        { ask: "Give the brevity penalty.", marks: 2, answer: "c = 4 and r = 5, so c < r and BP = exp(1 - 5/4) = exp(-0.25) = 0.7788." },
        { ask: "Combine them into BLEU-2.", marks: 3, answer: "Geometric mean = $(1 × 0.6667)^{1/2}$ = 0.8165. BLEU-2 = 0.7788 × 0.8165 = 0.6359." },
        { ask: "Why clipping and why the brevity penalty?", marks: 2, answer: "Clipping stops a repeated word from earning credit more times than it appears in the reference (the the the the the the scores 2/6, not 6/6). The brevity penalty stops a very short candidate from scoring well on precision alone." },
      ],
    },
    {
      prompt: "Reference I love Nepal very much; candidate I love Nepal a lot. (10 marks)",
      parts: [
        { ask: "Compute P1 to P4.", marks: 4, answer: "P1 = 3/5 = 0.6 (I, love, Nepal). P2 = 2/4 = 0.5 (I love, love Nepal). P3 = 1/3 = 0.3333 (I love Nepal). P4 = 0/2 = 0 (no four-gram matches)." },
        { ask: "Compute BLEU-4 with no smoothing.", marks: 2, answer: "c = r = 5, so BP = 1. The geometric mean contains P4 = 0, so BLEU-4 = 0." },
        { ask: "Apply add-one smoothing for n above 1 and compute BLEU-4 again.", marks: 2, answer: "P1 = 0.6, P2 = 3/5 = 0.6, P3 = 2/4 = 0.5, P4 = 1/3 = 0.3333. Geometric mean = $(0.6 × 0.6 × 0.5 × 0.3333)^{1/4}$ = $0.06^{1/4}$ = 0.4949. BLEU-4 = 0.4949." },
        { ask: "Why does a single zero precision give BLEU 0?", marks: 2, answer: "The geometric mean multiplies the precisions, and anything times 0 is 0. This is why sentence-level BLEU often uses smoothing." },
      ],
    },
    {
      prompt: "Clipping. Reference the cat is on the mat; candidate the the the the the the. (5 marks)",
      parts: [
        { ask: "Give the naive and the clipped unigram precision.", marks: 3, answer: "Naive: all 6 candidate words are the and the occurs in the reference, so 6/6 = 1. Clipped: the occurs twice in the reference, so min(6, 2) = 2 and P1 = 2/6 = 0.3333." },
        { ask: "Give BLEU-1.", marks: 2, answer: "c = r = 6, so BP = 1 and BLEU-1 = 0.3333." },
      ],
    },
    {
      prompt: "Short candidate. Reference the cat sat on the mat; candidate the cat sat on mat. (10 marks)",
      parts: [
        { ask: "Compute P1 and P2.", marks: 4, answer: "Unigrams: the, cat, sat, on, mat all appear, P1 = 5/5 = 1. Bigrams: the cat, cat sat, sat on match; on mat does not; P2 = 3/4 = 0.75." },
        { ask: "Compute the brevity penalty.", marks: 3, answer: "c = 5, r = 6, BP = exp(1 - 6/5) = exp(-0.2) = 0.8187." },
        { ask: "Compute BLEU-2.", marks: 3, answer: "Geometric mean = $(1 × 0.75)^{1/2}$ = 0.8660. BLEU-2 = 0.8187 × 0.8660 = 0.7090." },
      ],
    },
    {
      prompt: "Two references. Candidate I love Nepal; references I love Nepal very much and I really love Nepal. (5 marks)",
      parts: [
        { ask: "Give the effective reference length and the brevity penalty.", marks: 3, answer: "Reference lengths are 5 and 4. The one closest to c = 3 is 4, so r = 4 and BP = exp(1 - 4/3) = 0.7165." },
        { ask: "Give BLEU-2.", marks: 2, answer: "Every unigram and bigram of the candidate appears in the first reference, so P1 = P2 = 1 and BLEU-2 = 0.7165 × 1 = 0.7165." },
      ],
    },
  ],
  trainer: {
    question: "Explain BLEU, including the brevity penalty and clipping, and compute BLEU-2 for reference I really love beautiful Nepal and candidate I love beautiful Nepal. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "BLEU (bilingual evaluation understudy) scores a candidate translation against one or more human references by how many of its n-grams also appear in a reference. It is precision-based, because it divides by the candidate's n-grams, and it is mostly used for machine translation.",
        earn: "1 mark for n-gram overlap with the references. 1 mark for precision on the candidate side as the basis.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "$P_n$ = sum of clipped counts / sum of candidate counts. BP = 1 if c >= r, else exp(1 - r/c). BLEU = BP × exp(sum over n of $w_n$ log $P_n$), with $w_n$ = 1/N.",
        formula: T`P_n=\dfrac{\sum_g \text{Count}_{clip}(g)}{\sum_g\text{Count}_{cand}(g)},\quad \text{BP}=\begin{cases}1&c\ge r\\e^{1-r/c}&c<r\end{cases},\quad \text{BLEU}=\text{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`,
        inWords: "clipped n-gram precision for each n, a penalty for being too short, and a geometric mean over n with equal weights.",
        earn: "1 mark for clipped $P_n$ with $\\mathrm{Count}_{\\text{clip}}$ = min(candidate, reference). 1 mark for BP and the geometric mean with $w_n$ = 1/N.",
      },
      {
        name: "Why clipping, BP and the geometric mean",
        marks: 3,
        answer: "Clipping: without it the candidate the the the the the the scores a perfect unigram precision of 1 against the cat is on the mat; clipping each word at its reference count of 2 gives 0.3333. Brevity penalty: precision alone rewards very short output, so BP = exp(1 - r/c) shrinks the score when c < r (r = 4: c = 3 gives 0.7165, c = 2 gives 0.3679). Geometric mean: every n-gram order must be good, and one zero precision makes BLEU 0.",
        earn: "1 mark for clipping with a repeated-word example. 1 mark for why BP exists and its direction. 1 mark for the geometric mean, where a zero $P_n$ gives 0.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "Reference r = 5, candidate c = 4. P1 = 4/4 = 1, P2 = 2/3 = 0.6667. Geometric mean = $(1 × 0.6667)^{1/2}$ = 0.8165. BP = exp(1 - 5/4) = 0.7788. BLEU-2 = 0.7788 × 0.8165 = 0.6359.",
        earn: "1 mark for the clipped precisions. 1 mark for BP, the geometric mean and BLEU-2 within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "BLEU rewards n-gram overlap with the reference, guarded against repeats by clipping and against short outputs by the brevity penalty. It is a cheap proxy that ignores meaning, so a good paraphrase can score low.",
        earn: "1 mark for naming both safeguards and one limitation.",
      },
    ],
    mistakes: [
      "Not clipping: counting every repeated word as a match.",
      "Dividing by the reference's n-gram count. That is recall (ROUGE), not BLEU's precision.",
      "Writing BP the wrong way round, $e^{1 - c/r}$, or penalising a candidate that is longer than the reference.",
      "Using the arithmetic mean of the precisions. BLEU uses the geometric mean, so one zero precision gives BLEU 0.",
      "Counting L - n n-grams instead of L - n + 1.",
      "Rounding $P_n$ to two decimals before multiplying, which can miss a 0.001 tolerance.",
    ],
  },
  data: {
    examples: [
      { id: "clip", cand: "the the the the the the", refs: ["the cat is on the mat"], N: 1 },
      { id: "worked", cand: "I love Nepal very much", refs: ["I love India very much"], N: 2 },
      { id: "lot", cand: "I love Nepal a lot", refs: ["I love Nepal very much"], N: 4 },
      { id: "worked2", cand: "I love beautiful Nepal", refs: ["I really love beautiful Nepal"], N: 2 },
      { id: "short", cand: "the cat sat on mat", refs: ["the cat sat on the mat"], N: 2 },
      { id: "multi", cand: "I love Nepal", refs: ["I love Nepal very much", "I really love Nepal"], N: 2 },
    ],
    bpTable: { r: 4, candidateLengths: [4, 3, 2, 1] },
    flow: [
      { label: "Candidate and references", packet: "token lists", caption: "The candidate translation and each reference are lower-cased and cut into words." },
      { label: "Count n-grams", packet: "L - n + 1 per order", caption: "For each n from 1 to N, list the candidate's n-grams and count them." },
      { label: "Clip matches", packet: "min(candidate, reference)", caption: "Each n-gram earns credit no more times than the best reference contains it." },
      { label: "Precision Pₙ", packet: "clipped / total", caption: "Divide the clipped matches by the candidate's n-gram count, once per order." },
      { label: "Geometric mean", packet: "exp(mean log $P_n$)", caption: "Combine the orders with equal weights. A zero precision gives 0." },
      { label: "Brevity penalty", packet: "BP from c and r", caption: "Compare candidate length c with the closest reference length r and scale down if short." },
      { label: "BLEU", packet: "BP × geometric mean", caption: "Multiply the two parts. The result lies between 0 and 1." },
    ],
    steps: ["tokens and lengths", "n-gram counts", "clip table", "precisions", "geometric mean", "brevity penalty", "BLEU"],
    computed: {
      "clip.naiveP1": "naivePrecision(cand, refs, 1) = 1",
      "clip.P1": "modifiedPrecision(cand, refs, 1) = 0.3333",
      "worked.P1": "modifiedPrecision(...worked, 1) = 0.8",
      "worked.P2": "modifiedPrecision(...worked, 2) = 0.5",
      "worked.geoMean": "bleu(...worked).geoMean = 0.6325",
      "worked.bleu2": "bleu(...worked).bleu = 0.6325",
      "lot.P": "bleu(...lot).orders[k].p = [0.6, 0.5, 0.3333, 0]",
      "lot.bleu4": "bleu(...lot).bleu = 0",
      "lot.bleu4Add1": "bleu(...lot, { smooth: 'add1' }).bleu = 0.4949",
      "lot.pAdd1": "bleu(...lot, { smooth: 'add1' }).orders[k].pUsed = [0.6, 0.6, 0.5, 0.3333]",
      "worked2.P": "bleu(...worked2).orders[k].p = [1, 0.6667]",
      "worked2.geoMean": "bleu(...worked2).geoMean = 0.8165",
      "worked2.bp": "bleu(...worked2).bp = 0.7788",
      "worked2.bleu2": "bleu(...worked2).bleu = 0.6359",
      "short.P": "bleu(...short).orders[k].p = [1, 0.75]",
      "short.geoMean": "bleu(...short).geoMean = 0.866",
      "short.bp": "bleu(...short).bp = 0.8187",
      "short.bleu2": "bleu(...short).bleu = 0.709",
      "multi.r": "bleu(...multi).r = 4 (closest to c = 3)",
      "multi.bp": "bleu(...multi).bp = 0.7165",
      "multi.bleu2": "bleu(...multi).bleu = 0.7165",
      "bp.table": "brevityPenalty(c, 4) for c = 4, 3, 2, 1 = [1, 0.7165, 0.3679, 0.0498]",
      "mean.arith": "arithmeticMean([0.8, 0.5]) = 0.65",
      "mean.geo": "geometricMean([0.8, 0.5]) = 0.6325",
    },
  },
};
