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
      formula: T`\text{ROUGE-N}=\dfrac{\text{match}}{\#\text{ref n-grams}}\qquad
\text{match}=\sum_{g}\min\big(c_{cand}(g),\ c_{ref}(g)\big)\qquad
\#\text{ref n-grams}=\sum_{g}c_{ref}(g)`,
      inWords: "count the reference's n-grams that the candidate also has, and divide by all the reference's n-grams.",
      symbols: [
        { sym: "$\\text{ROUGE-N}$", means: "recall of n-grams of size N: the share of reference n-grams that the candidate also has" },
        { sym: "$\\text{match}$", means: "clipped matches: shared n-grams, each counted no more often than it occurs in the reference" },
        { sym: "$\\#\\text{ref n-grams}$", means: "how many n-grams the reference holds in total" },
        { sym: "$g$", means: "one n-gram, such as a single word or a pair of words" },
        { sym: "$c_{cand}(g)$", means: "how many times n-gram g occurs in the candidate" },
        { sym: "$c_{ref}(g)$", means: "how many times n-gram g occurs in the reference" },
        { sym: "$\\min$", means: "the smaller of the two counts, which is the clip" },
        { sym: "$\\sum_{g}$", means: "add up over every distinct n-gram g" },
      ],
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
      symbols: [
        { sym: "$R$", means: "recall: the share of reference n-grams that the candidate covers" },
        { sym: "$P$", means: "precision: the share of candidate n-grams that the reference contains" },
        { sym: "$F_1$", means: "the harmonic mean of precision and recall" },
        { sym: "$\\text{match}$", means: "the clipped shared n-gram count, as in the ROUGE-N formula" },
        { sym: "$\\#\\text{ref n-grams}$", means: "how many n-grams the reference holds in total" },
        { sym: "$\\#\\text{cand n-grams}$", means: "how many n-grams the candidate holds in total" },
      ],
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
      symbols: [
        { sym: "$R_{lcs}$", means: "recall of the longest common subsequence against the reference" },
        { sym: "$P_{lcs}$", means: "precision of the longest common subsequence against the candidate" },
        { sym: "$F_{lcs}$", means: "the harmonic mean of $R_{lcs}$ and $P_{lcs}$, the ROUGE-L score" },
        { sym: "$\\text{LCS}(X,Y)$", means: "length of the longest common subsequence of reference X and candidate Y" },
        { sym: "$m$", means: "number of words in the reference" },
        { sym: "$n$", means: "number of words in the candidate, a length here and not the n-gram size" },
      ],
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
      symbols: [
        { sym: "$L[i][j]$", means: "length of the longest common subsequence of the first i reference words and first j candidate words" },
        { sym: "$i$", means: "the row, counted along the reference" },
        { sym: "$j$", means: "the column, counted along the candidate" },
        { sym: "$x_i$", means: "the i-th reference word" },
        { sym: "$y_j$", means: "the j-th candidate word" },
        { sym: "$\\max$", means: "the larger of the two neighbouring cell values" },
      ],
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
      formula: T`\text{BLEU}=\text{BP}\cdot\left(\prod_{n=1}^{N}P_n\right)^{1/N},\qquad\text{BP}=\min\big(1,\,e^{\,1-r/|\text{cand}|}\big)`,
      inWords: "BLEU is the brevity penalty times the geometric mean of its precisions; the penalty applies only when the candidate is shorter than the reference.",
      symbols: [
        { sym: "$\\text{BLEU}$", means: "the BLEU score: the brevity penalty times the geometric mean of the precisions" },
        { sym: "$\\text{BP}$", means: "the brevity penalty: 1 when the candidate is at least as long as the reference" },
        { sym: "$P_n$", means: "the clipped precision of order n: shared n-grams over the candidate's n-grams" },
        { sym: "$N$", means: "the highest n-gram order used, 2 for BLEU-2" },
        { sym: "$r$", means: "the reference length in words, the same count as m in ROUGE-L" },
        { sym: "$|\\text{cand}|$", means: "the candidate length in words" },
        { sym: "$e$", means: "Euler's number, the base of the natural exponential" },
      ],
      pitfalls: [
        { lead: "Overlap is not meaning.", text: "A faithful paraphrase scores low and a fluent summary that reverses a fact can score high. Use ROUGE with human or factuality checks." },
      ],
      figure: "Two-column comparison of BLEU and ROUGE: denominator (candidate versus reference), typical task (translation versus summarisation), length handling (brevity penalty versus none).",
    },
    {
      label: "BLEU and ROUGE side by side",
      reactOnly: true,
      points: [
        "The two metrics count the same kind of overlap but divide in opposite directions.",
        "The last row scores one pair both ways, so the difference shows in numbers.",
      ],
      table: {
        caption: "BLEU against ROUGE",
        cols: ["Aspect", "BLEU", "ROUGE"],
        rows: [
          ["Divides by", "The candidate's n-gram count, a precision", "The reference's n-gram count, a recall"],
          ["Short or long output", "A brevity penalty lowers a short candidate", "No penalty: a long candidate raises recall, so read precision too"],
          ["Word order", "Seen only inside n-grams up to the chosen size", "ROUGE-L follows the order of the longest common subsequence"],
          ["Typical task", "Machine translation", "Summarisation"],
          ["Main limit", "Overlap is not meaning", "Overlap is not meaning, and length can inflate recall"],
          ["Same pair: the cat on the mat", "BLEU-2 {{f.bleu.bleu2}}", "ROUGE-1 recall {{n.short.r1.recall}}, ROUGE-L F1 {{n.short.l.f}}"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "ROUGE divides by the reference, so it measures coverage: recall.",
        "ROUGE-N counts clipped shared n-grams; ROUGE-L follows the longest common subsequence.",
        "A subsequence keeps word order but may skip words.",
        "ROUGE-1 cannot see a swap of words; ROUGE-L can.",
        "A long candidate raises recall, so say which score you give.",
        "Overlap is not meaning: check facts as well.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  exam: [
    {
      title: "Recall orientation and ROUGE-L on a swapped pair",
      prompt: "Explain why ROUGE is recall-oriented and how ROUGE-L differs from ROUGE-N. Reference: the cat sat on the mat. Candidate: the mat sat on the cat. (10 marks)",
      parts: [
        {
          ask: "Compute ROUGE-1 recall and ROUGE-2 recall.",
          marks: 4,
          answer: "1 mark: ROUGE-1 counts words, and all {{swap.r1.refTotal}} reference words appear in the candidate. 1 mark: ROUGE-1 recall = {{swap.r1.match}}/{{swap.r1.refTotal}} = {{n.swap.r1.recall}}. 1 mark: the reference bigrams are {{t.swap.refBi}}, and the candidate has {{t.swap.shared2}} among them. 1 mark: only one reference bigram is missing, so ROUGE-2 recall = {{swap.r2.match}}/{{swap.r2.refTotal}} = {{n.swap.r2.recall}}.",
          check: {
            label: "ROUGE-1 recall and ROUGE-2 recall (2 numbers)",
            expectedKey: "exSwapR",
            steps: ["Divide the clipped matches by the reference total: {{swap.r1.match}}/{{swap.r1.refTotal}} for single words, {{swap.r2.match}}/{{swap.r2.refTotal}} for word pairs."],
          },
        },
        {
          ask: "Find the LCS length and compute the ROUGE-L F1.",
          marks: 4,
          answer: "1 mark: one LCS is {{t.swap.lcsWords}}, length {{swap.l.lcs}}. 1 mark: recall = {{swap.l.lcs}}/{{swap.l.m}} = {{f.swap.l.recall}}. 1 mark: precision = {{swap.l.lcs}}/{{swap.l.n}} = {{f.swap.l.precision}}. 1 mark: F1 = 2PR/(P + R) = {{f.swap.l.f}}.",
          check: {
            label: "LCS length and ROUGE-L F1 (2 numbers)",
            expectedKey: "exSwapL",
            steps: ["Recall and precision are both {{swap.l.lcs}}/{{swap.l.m}}, so F1 equals them."],
          },
        },
        {
          ask: "Why is ROUGE recall-oriented, and why does ROUGE-L give a lower score here?",
          marks: 2,
          answer: "1 mark: a summary must cover the points of the reference, so ROUGE divides by the reference size. 1 mark: ROUGE-L needs the common words in the same order, so the swap of mat and cat lowers it, while ROUGE-1 counts words with no order.",
        },
      ],
    },
    {
      title: "ROUGE-1, ROUGE-2 and ROUGE-L on a short summary",
      prompt: "Reference summary: police killed the gunman. Candidate summary: the gunman was shot by police. (10 marks)",
      parts: [
        {
          ask: "Compute ROUGE-1 recall, precision and F1.",
          marks: 4,
          answer: "1 mark: the shared unigrams are {{t.police.shared1}}, {{police.r1.match}} in all. 1 mark: recall = {{police.r1.match}}/{{police.r1.refTotal}} = {{n.police.r1.recall}}. 1 mark: precision = {{police.r1.match}}/{{police.r1.candTotal}} = {{n.police.r1.precision}}. 1 mark: F1 = 2 × {{n.police.r1.recall}} × {{n.police.r1.precision}} / ({{n.police.r1.recall}} + {{n.police.r1.precision}}) = {{n.police.r1.f}}.",
          check: {
            label: "ROUGE-1 recall, precision and F1 (3 numbers)",
            expectedKey: "exPoliceR1",
            steps: ["Recall divides by the reference length {{police.r1.refTotal}}, precision by the candidate length {{police.r1.candTotal}}."],
          },
        },
        {
          ask: "Compute ROUGE-2 recall.",
          marks: 2,
          answer: "1 mark: the reference bigrams are {{t.police.refBi}} ({{police.r2.refTotal}} in all). 1 mark: only {{t.police.shared2}} is in the candidate, so recall = {{police.r2.match}}/{{police.r2.refTotal}} = {{f.police.r2.recall}}.",
          check: {
            label: "ROUGE-2 recall",
            expectedKey: "exPoliceR2",
            steps: ["Count the reference bigrams, then those the candidate also has."],
          },
        },
        {
          ask: "Compute ROUGE-L recall, precision and F1.",
          marks: 4,
          answer: "1 mark: the LCS is {{t.police.lcsWords}}, length {{police.l.lcs}}. 1 mark: recall = {{police.l.lcs}}/{{police.l.m}} = {{n.police.l.recall}}. 1 mark: precision = {{police.l.lcs}}/{{police.l.n}} = {{f.police.l.precision}}. 1 mark: F1 = {{n.police.l.f}}.",
          check: {
            label: "ROUGE-L recall, precision and F1 (3 numbers)",
            expectedKey: "exPoliceL",
            steps: ["Divide the LCS length by {{police.l.m}} for recall and by {{police.l.n}} for precision, then combine them."],
          },
        },
      ],
    },
    {
      title: "BLEU against ROUGE on one pair",
      prompt: "Compare BLEU and ROUGE for the candidate the cat on the mat against the reference the cat sat on the mat. (10 marks)",
      parts: [
        {
          ask: "Compute ROUGE-1 recall and precision and ROUGE-2 recall.",
          marks: 3,
          answer: "1 mark: all {{short.r1.candTotal}} candidate words are in the reference, so recall = {{short.r1.match}}/{{short.r1.refTotal}} = {{f.short.r1.recall}}. 1 mark: precision = {{short.r1.match}}/{{short.r1.candTotal}} = {{n.short.r1.precision}}. 1 mark: the bigrams {{t.short.shared2}} match, so ROUGE-2 recall = {{short.r2.match}}/{{short.r2.refTotal}} = {{n.short.r2.recall}}.",
          check: {
            label: "ROUGE-1 recall and precision and ROUGE-2 recall (3 numbers)",
            expectedKey: "exShortR",
            steps: ["Recall divides by the reference, precision by the candidate."],
          },
        },
        {
          ask: "Compute BLEU-2 for the same pair.",
          marks: 4,
          answer: "1 mark: P1 = {{bleu.c1}}/{{bleu.t1}} = {{n.bleu.p1}} and P2 = {{bleu.c2}}/{{bleu.t2}} = {{n.bleu.p2}}. 1 mark: c = {{bleu.c}}, r = {{bleu.r}}, so BP = exp(1 - {{bleu.r}}/{{bleu.c}}) = {{f.bleu.bp}}. 1 mark: the geometric mean of the precisions is $({{n.bleu.p2}})^{1/2}$ = {{f.bleu.geo}}. 1 mark: BLEU-2 = {{f.bleu.bp}} × {{f.bleu.geo}} = {{f.bleu.bleu2}}.",
          check: {
            label: "BLEU-2",
            expectedKey: "exShortBleu",
            steps: ["Multiply the brevity penalty by the geometric mean of P1 and P2."],
          },
        },
        {
          ask: "State two differences between BLEU and ROUGE.",
          marks: 3,
          answer: "1 mark: BLEU divides by the candidate (precision) and ROUGE by the reference (recall). 1 mark: BLEU adds a brevity penalty for short output, while ROUGE has none and rewards coverage. 1 mark: BLEU is used mainly for translation and ROUGE for summarisation.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "Why ROUGE-1 and ROUGE-L can disagree",
      prompt: "Explain why ROUGE-1 can be high while ROUGE-L is low. Reference summary: {{flood.ref}}. Candidate summary: {{flood.cand}}. Compute ROUGE-1 recall, precision and F1, ROUGE-2 recall, and the LCS length with ROUGE-L recall, precision and F1. (10 marks)",
      parts: [
        {
          ask: "Compute ROUGE-1 recall, precision and F1.",
          marks: 3,
          answer: "1 mark: the shared unigrams are {{t.flood.shared1}}, {{flood.r1.match}} in all, against {{flood.r1.refTotal}} reference words and {{flood.r1.candTotal}} candidate words. 1 mark: recall = {{flood.r1.match}}/{{flood.r1.refTotal}} = {{n.flood.r1.recall}} and precision = {{flood.r1.match}}/{{flood.r1.candTotal}} = {{n.flood.r1.precision}}. 1 mark: F1 = 2 × {{n.flood.r1.recall}} × {{n.flood.r1.precision}} / ({{n.flood.r1.recall}} + {{n.flood.r1.precision}}) = {{n.flood.r1.f}}.",
          check: {
            label: "ROUGE-1 recall, precision and F1 (3 numbers, 4 decimals)",
            expectedKey: "exFloodR1",
            steps: ["Recall divides by {{flood.r1.refTotal}} reference words, precision by {{flood.r1.candTotal}} candidate words."],
          },
        },
        {
          ask: "Compute ROUGE-2 recall.",
          marks: 2,
          answer: "1 mark: the reference bigrams are {{t.flood.refBi}} ({{flood.r2.refTotal}} in all). 1 mark: {{t.flood.shared2}} appear in the candidate, so recall = {{flood.r2.match}}/{{flood.r2.refTotal}} = {{n.flood.r2.recall}}.",
          check: {
            label: "ROUGE-2 recall",
            expectedKey: "exFloodR2",
            steps: ["Count the reference bigrams, then those the candidate also has."],
          },
        },
        {
          ask: "Find the LCS length and compute ROUGE-L recall, precision and F1.",
          marks: 3,
          answer: "1 mark: one LCS is {{t.flood.lcsWords}}, length {{flood.l.lcs}}. 1 mark: recall = {{flood.l.lcs}}/{{flood.l.m}} = {{n.flood.l.recall}} and precision = {{flood.l.lcs}}/{{flood.l.n}} = {{f.flood.l.precision}}. 1 mark: F1 = {{f.flood.l.f}}.",
          check: {
            label: "LCS length, then ROUGE-L recall, precision and F1 (4 numbers)",
            expectedKey: "exFloodL",
            steps: ["The LCS keeps the order of the reference words, so only one phrase can count."],
          },
        },
        {
          ask: "Explain why ROUGE-1 is high but ROUGE-L is low here.",
          marks: 2,
          answer: "1 mark: ROUGE-1 only asks which words appear, so {{flood.r1.match}} of the {{flood.r1.refTotal}} reference words give recall {{n.flood.r1.recall}} in any order. 1 mark: ROUGE-L must keep the order, and the candidate swaps the two phrases around the verb, so the LCS is only {{flood.l.lcs}} and F1 falls to {{f.flood.l.f}}.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "ROUGE for summarisation: strengths and limits",
      prompt: "Discuss how ROUGE is used to evaluate summaries. Compare ROUGE-N with ROUGE-L, say how ROUGE differs from BLEU, state its limits and describe a sound plan for evaluating a summariser. (10 marks)",
      parts: [
        {
          ask: "Define ROUGE-N and ROUGE-L.",
          marks: 3,
          answer: "1 mark: ROUGE-N counts the n-grams that the candidate shares with the reference, clipped, and divides by the reference n-gram count, so it is a recall. 1 mark: ROUGE-L uses the longest common subsequence, which keeps word order but allows gaps, and needs no fixed n. 1 mark: each can be reported as recall, precision or F1, and the report should say which.",
        },
        {
          ask: "Explain why recall suits summaries and how ROUGE differs from BLEU.",
          marks: 3,
          answer: "1 mark: a summary must cover the main points of the reference, so recall, the share of the reference covered, is the natural measure. 1 mark: BLEU divides by the candidate and adds a brevity penalty, which suits translation. 1 mark: ROUGE has no length penalty, so a long candidate can raise recall, and precision or F1 must be read too.",
        },
        {
          ask: "State two limits of ROUGE.",
          marks: 2,
          answer: "1 mark: ROUGE counts surface overlap, so a correct paraphrase can score low. 1 mark: a fluent summary that reverses a fact can still score high, so ROUGE says nothing about truth.",
        },
        {
          ask: "Describe a sound plan for evaluating a summariser.",
          marks: 2,
          answer: "1 mark: report ROUGE-1, ROUGE-2 and ROUGE-L as F1 on a held-out set, with the reference summaries named. 1 mark: add a human or factuality check of each claim against the source, because overlap cannot see errors of fact.",
        },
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
        formula: T`\text{ROUGE-N}=\dfrac{\sum_g\min(c_{cand}(g),c_{ref}(g))}{\sum_g c_{ref}(g)},\qquad R_{lcs}=\dfrac{\text{LCS}}{m},\ P_{lcs}=\dfrac{\text{LCS}}{n}`,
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u8-1-3.js.
  intuition: {
    text: "ROUGE asks how much of the reference the candidate covers. Drop a word and recall falls, while precision stays {{n.short.l.precision}} as long as each word left is in the reference. Switch sat back on, then swap cat and mat: ROUGE-1 recall stays {{n.swap.r1.recall}}, but the common subsequence shrinks to {{swap.l.lcs}} words, so ROUGE-L recall falls to {{f.swap.l.recall}}. BLEU, shown for contrast, divides by the candidate instead.",
    figure: "Illustrative candidate built from the reference words: one checkbox per word, plus a Swap cat and mat checkbox. Beneath them the reference and the candidate with the common subsequence linked in words, five ROUGE bars (ROUGE-1 recall, ROUGE-2 recall, ROUGE-L recall, precision and F1) and one BLEU-2 bar. A polite live line repeats the scores.",
  },
  workItOut: {
    kind: "calc",
    question: T`A summary “{{t.was.cand}}” is scored against the reference “{{t.was.ref}}”. Find ROUGE-1 recall and ROUGE-2 recall to four decimals, counting each word no more often than the reference holds it. Further parts follow: precision and F1 on a second pair, an LCS table with ROUGE-L, and BLEU-2 on the same pair.`,
    steps: [
      {
        label: "Write both summaries as words",
        calc: T`reference: {{t.was.ref}}
candidate: {{t.was.cand}}`,
        why: "ROUGE works on words, so both texts are put in lower case and cut at the spaces first.",
      },
      {
        label: "ROUGE-1: count the shared words",
        formula: T`\text{match}=\sum_{g}\min\big(c_{cand}(g),\ c_{ref}(g)\big)`,
        inWords: "for each word take the smaller of its count in the candidate and in the reference, then add.",
        calc: T`shared: {{t.was.shared1}} = {{was.r1.match}} of {{was.r1.refTotal}} reference words`,
        why: "A candidate word is counted only as often as the reference has it, the same clipping as in BLEU.",
      },
      {
        label: "ROUGE-1 recall divides by the reference",
        formula: T`R=\dfrac{\text{match} }{\#\text{ref n-grams} }`,
        inWords: "the shared words divided by the number of words in the reference.",
        calc: T`recall = {{was.r1.match}} / {{was.r1.refTotal}} = {{f.was.r1.recall}}`,
        why: "The question is how much of the reference the candidate covers, so the reference size is the divisor.",
      },
      {
        label: "ROUGE-2: the same count on word pairs",
        formula: T`R=\dfrac{\text{match} }{\#\text{ref n-grams} }`,
        inWords: "the same division, with word pairs in place of words.",
        calc: T`reference pairs: {{t.was.refBi}}
shared pairs: {{t.was.shared2}} = {{was.r2.match}} of {{was.r2.refTotal}}
recall = {{was.r2.match}} / {{was.r2.refTotal}} = {{n.was.r2.recall}}`,
        why: "A word pair is shared only when both words sit side by side in both texts, so ROUGE-2 is never above ROUGE-1.",
      },
      {
        ask: T`Part 2: score the summary “{{t.police.cand}}” against “{{t.police.ref}}” at ROUGE-1: recall, precision and F1.`,
        label: "Recall, precision and F1 on the second pair",
        formula: T`R=\dfrac{\text{match} }{\#\text{ref n-grams} }\qquad P=\dfrac{\text{match} }{\#\text{cand n-grams} }\qquad F_1=\dfrac{2PR}{P+R}`,
        inWords: "recall divides the shared words by the reference, precision divides them by the candidate, and F1 joins the two.",
        calc: T`shared words: {{t.police.shared1}} = {{police.r1.match}}
recall = {{police.r1.match}} / {{police.r1.refTotal}} = {{n.police.r1.recall}}
precision = {{police.r1.match}} / {{police.r1.candTotal}} = {{n.police.r1.precision}}
F1 = 2 × {{n.police.r1.precision}} × {{n.police.r1.recall}} / ({{n.police.r1.precision}} + {{n.police.r1.recall}}) = {{n.police.r1.f}}`,
        why: "The longer candidate adds words, which lowers precision but not recall.",
      },
      {
        ask: T`Part 3: LCS table, reference “{{t.short.ref}}” down the side, candidate “{{t.short.cand}}” across.`,
        label: "Fill the LCS table, one row per reference word",
        formula: T`L[i][j]=L[i-1][j-1]{+}1
\quad(x_i=y_j)
L[i][j]=\max\big(L[i-1][j],
\qquad L[i][j-1]\big)
\quad(\text{otherwise})`,
        inWords: "a match takes the diagonal cell plus one; any other cell copies the larger of the cell above and the cell to its left.",
        calc: T`{{t.lcs.grid}}`,
        why: "Each cell holds the LCS of the two prefixes read so far, so the last cell is the LCS of the whole texts. Row and column 0 are 0, since an empty prefix shares nothing.",
      },
      {
        label: "Read the LCS and trace it back",
        formula: T`\text{LCS}(X,Y)=L[m][n]`,
        inWords: "the bottom-right cell of the table is the length of the longest common subsequence.",
        calc: T`bottom-right cell = {{short.l.lcs}}
common subsequence: {{t.lcs.words}}`,
        why: "Walking back from the last cell along the matches gives the words, in order, that both texts share.",
      },
      {
        ask: T`Part 4: find ROUGE-L recall, precision and F1 for the pair of Part 3.`,
        label: "ROUGE-L recall, precision and F1",
        formula: T`R_{lcs}=\dfrac{\text{LCS}(X,Y)}{m}\qquad P_{lcs}=\dfrac{\text{LCS}(X,Y)}{n}\qquad F_{lcs}=\dfrac{2R_{lcs}P_{lcs} }{R_{lcs}+P_{lcs} }`,
        inWords: "the LCS length over the reference length gives recall, over the candidate length gives precision; F1 joins the two.",
        calc: T`$m$ = {{short.l.m}} reference words, $n$ = {{short.l.n}} candidate words
recall = {{short.l.lcs}} / {{short.l.m}} = {{f.short.l.recall}}
precision = {{short.l.lcs}} / {{short.l.n}} = {{n.short.l.precision}}
F1 = 2 × {{f.short.l.recall}} × {{n.short.l.precision}} / ({{f.short.l.recall}} + {{n.short.l.precision}}) = {{f.short.l.f}}`,
        why: "The LCS stands in for the match count, so a reordered candidate loses credit that ROUGE-1 would still give.",
      },
      {
        ask: T`Part 5: find BLEU-2 for the pair of Part 3 and set it beside ROUGE-L.`,
        label: "Set it beside BLEU-2 on the same pair",
        formula: T`\text{BLEU}=\text{BP}\cdot
\left(\prod_{n=1}^{N}P_n\right)^{1/N}
\text{BP}=\min\big(1,\,e^{\,1-r/|\text{cand}|}\big)`,
        inWords: "the geometric mean of the precisions, scaled by a penalty when the candidate is shorter than the reference.",
        calc: T`$P_1$ = {{bleu.c1}} / {{bleu.t1}} = {{n.bleu.p1}}, $P_2$ = {{bleu.c2}} / {{bleu.t2}} = {{n.bleu.p2}}
geometric mean = √({{n.bleu.p1}} × {{n.bleu.p2}}) = {{f.bleu.geo}}
$|\text{cand}|$ = {{bleu.c}}, $r$ = {{bleu.r}}: BP = exp(1 - {{bleu.r}}/{{bleu.c}}) = {{f.bleu.bp}}
BLEU-2 = {{f.bleu.bp}} × {{f.bleu.geo}} = {{f.bleu.bleu2}}
ROUGE-L F1 = {{f.short.l.f}}`,
        why: "BLEU divides by the candidate and multiplies by a brevity penalty for the missing word. ROUGE divides by the reference and has no such penalty.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Write the reference down the side and the candidate across the top: {{lcs.m}} rows and {{lcs.n}} columns, with a start row and a start column of zeros." },
      { caption: "{{t.lcs.row.0}}" },
      { caption: "{{t.lcs.row.1}}" },
      { caption: "{{t.lcs.row.2}}" },
      { caption: "{{t.lcs.row.3}}" },
      { caption: "{{t.lcs.row.4}}" },
      { caption: "{{t.lcs.row.5}}" },
      { caption: "Trace back from the last cell: the common words {{t.lcs.words}} give an LCS of {{short.l.lcs}}." },
      { caption: "Divide by the reference length {{short.l.m}} for recall {{f.short.l.recall}}, and by the candidate length {{short.l.n}} for precision {{n.short.l.precision}}; F1 is {{n.short.l.f}}." },
      { caption: "For contrast, BLEU-2 on the same pair is {{f.bleu.bleu2}}: it divides by the candidate and adds a brevity penalty of {{f.bleu.bp}}." },
    ],
  },
  check: [
    {
      q: "For the reference {{short.ref}} and the candidate {{short.cand}}, ROUGE-1 precision is {{n.short.r1.precision}} but recall is {{f.short.r1.recall}}. Why do the two differ?",
      options: [
        "Precision divides by the reference length and recall by the candidate length, so the two roles are swapped.",
        "Every candidate word is in the reference, so precision is full; a reference word is missing, so recall dips.",
        "Both divide by the same count, so the small gap between the two numbers comes from rounding.",
        "Precision counts clipped matches while recall counts unclipped ones, so recall always comes out the lower one.",
      ],
      answer: 1,
      why: [
        "Not correct: it is the other way round. Recall divides by the reference length, {{short.r1.refTotal}}, and precision by the candidate length, {{short.r1.candTotal}}.",
        "Correct: precision is {{short.r1.match}}/{{short.r1.candTotal}} = {{n.short.r1.precision}} because every candidate word matches. Recall is {{short.r1.match}}/{{short.r1.refTotal}} = {{f.short.r1.recall}} because one reference word is not covered.",
        "Not correct: the divisors differ. Precision is {{short.r1.match}}/{{short.r1.candTotal}} and recall is {{short.r1.match}}/{{short.r1.refTotal}}, so the gap is real and not rounding.",
        "Not correct: both use the same clipped match count, {{short.r1.match}}. Only the divisor changes, the candidate's {{short.r1.candTotal}} words or the reference's {{short.r1.refTotal}}.",
      ],
    },
    {
      q: "Reference {{swap.ref}}, candidate {{swap.cand}}: the same words in a new order. How do ROUGE-1 recall and ROUGE-L recall compare?",
      options: [
        "ROUGE-1 recall is {{n.swap.r1.recall}} and ROUGE-L recall is {{f.swap.l.recall}}, because the longest common subsequence has {{swap.l.lcs}} words.",
        "Both are {{n.swap.r1.recall}}, because the candidate uses exactly the same words as the reference does, in any order at all.",
        "ROUGE-1 recall is {{f.swap.l.recall}} and ROUGE-L recall is {{n.swap.r1.recall}}, because order is what ROUGE-1 measures best.",
        "Both are {{f.swap.l.recall}}, because swapping two words lowers every ROUGE score by the same amount here.",
      ],
      answer: 0,
      why: [
        "Correct: ROUGE-1 counts words with no order, so recall is {{swap.r1.match}}/{{swap.r1.refTotal}}. The LCS keeps order and has {{swap.l.lcs}} words, so ROUGE-L recall is {{swap.l.lcs}}/{{swap.l.m}} = {{f.swap.l.recall}}.",
        "Not correct: ROUGE-1 is {{n.swap.r1.recall}}, but ROUGE-L is not. The swap breaks the order, so the LCS has only {{swap.l.lcs}} words.",
        "Not correct: this reverses the two scores. ROUGE-1 ignores order, so it stays {{n.swap.r1.recall}}; ROUGE-L is the one that drops.",
        "Not correct: ROUGE-1 is not changed by a swap, and ROUGE-2 only falls to {{n.swap.r2.recall}}. Only ROUGE-L is cut to {{f.swap.l.recall}}.",
      ],
    },
    {
      q: "A candidate summary reads {{input.candidate}} and the reference reads {{input.reference}}. What is the ROUGE-L recall of the candidate?",
      compute: true,
      options: [
        "The LCS length divided by the candidate length",
        "The LCS length divided by both lengths added together",
        "The harmonic mean of the LCS precision and recall",
        "The LCS length divided by the reference length",
      ],
      answer: 3,
      why: [
        "Not correct: this is precision, {{alt.l.lcs}} / {{alt.l.n}} = {{f.alt.l.precision}}. Recall asks how much of the reference the candidate covers, so it divides by the reference.",
        "Not correct: this is {{alt.l.lcs}} / ({{alt.l.m}} + {{alt.l.n}}) = {{f.alt.sumDiv}}. Neither recall nor precision divides by the two lengths together.",
        "Not correct: this is F1, {{f.alt.l.f}}. It combines recall and precision, so it is not recall alone.",
        "Correct: the LCS has {{alt.l.lcs}} words and the reference has {{alt.l.m}}, so recall is {{alt.l.lcs}} / {{alt.l.m}} = {{f.alt.l.recall}}. The candidate's {{alt.l.n}} words give precision, {{f.alt.l.precision}}.",
      ],
    },
    {
      q: "For {{police.ref}} against {{police.cand}}, ROUGE-1 recall is {{n.police.r1.recall}} but ROUGE-2 recall is only {{n.police.r2.recall}}. Why is ROUGE-2 lower?",
      options: [
        "ROUGE-2 divides by the candidate's pairs, so its larger divisor pulls the recall down.",
        "A pair counts only when both words sit side by side in order, so fewer pairs match than words.",
        "ROUGE-2 clips matches harder than ROUGE-1, so it takes a fixed amount off the other score.",
        "ROUGE-2 recall is always half of ROUGE-1 recall, so this gap is the usual one for any pair.",
      ],
      answer: 1,
      why: [
        "Not correct: recall divides by the reference for every n. The reference holds {{police.r2.refTotal}} pairs; the candidate's {{police.r2.candTotal}} pairs only enter precision.",
        "Correct: ROUGE-1 finds {{police.r1.match}} of {{police.r1.refTotal}} reference words, but a pair needs both words next to each other in the same order. Only {{police.r2.match}} of {{police.r2.refTotal}} reference pairs is found, so recall is {{n.police.r2.recall}}.",
        "Not correct: clipping only caps a repeated pair at its count in the reference. Nothing fixed is taken off; the matched pairs are simply fewer, {{police.r2.match}} against {{police.r1.match}} words.",
        "Not correct: there is no fixed ratio between the two scores. It depends on how many pairs survive, here {{police.r2.match}} of {{police.r2.refTotal}}.",
      ],
    },
    {
      q: "For the reference {{short.ref}} and the candidate {{short.cand}}, the longest common subsequence has {{short.l.lcs}} words, although one reference word is missing from the candidate. Why is that allowed?",
      options: [
        "A subsequence keeps the order of the words but may leave gaps, so the missing word does not break it.",
        "The LCS ignores word order, so it only counts how many words the two texts have in common with each other.",
        "It is not allowed: a subsequence needs consecutive words, so the real LCS would be much shorter.",
        "A missing word counts as a mismatch, and every mismatch is then subtracted from the LCS length.",
      ],
      answer: 0,
      why: [
        "Correct: the common words {{t.lcs.words}} stay in the same order in both texts, with a gap in the reference where the extra word sits. The gap costs nothing, so the LCS is {{short.l.lcs}}.",
        "Not correct: the LCS keeps order. Words in a different order, as in the swapped pair, shorten it to {{swap.l.lcs}} words.",
        "Not correct: consecutive words are a substring. A subsequence may skip words, which is why the LCS here is {{short.l.lcs}} words long.",
        "Not correct: nothing is subtracted. The table only adds 1 on a match; the missing word simply makes recall {{f.short.l.recall}} instead of 1.",
      ],
    },
  ],
  data: {
    examples: [
      { id: "was", ref: "the cat sat on the mat", cand: "the cat was on the mat" },
      { id: "short", ref: "the cat sat on the mat", cand: "the cat on the mat" },
      { id: "swap", ref: "the cat sat on the mat", cand: "the mat sat on the cat" },
      { id: "police", ref: "police killed the gunman", cand: "the gunman was shot by police" },
    ],
    lcsStep: { reference: "the cat sat on the mat", candidate: "the cat on the mat", rowsAreReference: true },
    // Illustrative inputs, authored (not computed): the Intuition builds a candidate from these reference words by
    // switching words off (off = reference positions off at the start) and swapping two positions.
    build: { reference: "the cat sat on the mat", swap: [1, 5], off: [2] },
    // Illustrative pair for the Check compute question, authored (not the worked example).
    alt: { candidate: "the cat on mat", reference: "the cat sat on the mat" },
    // Illustrative pair for the new exam problem, authored.
    exam2: { flood: { ref: "heavy rain flooded the valley", cand: "the valley flooded after heavy rain" } },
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
      "alt.rougeL": "rougeL(cand, ref) -> lcs 4, recall 0.6667, precision 1, f 0.8",
      "flood.rouge1": "rougeN(cand, ref, 1) -> recall 1, precision 0.8333, f 0.9091",
      "flood.rouge2": "rougeN(cand, ref, 2).recall = 0.5",
      "flood.rougeL": "rougeL(cand, ref) -> lcs 2, recall 0.4, precision 0.3333, f 0.3636",
    },
  },
};
