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
      symbols: [
        { sym: "$\\#\\text{n-grams}$", means: "how many n-grams of length n the sentence holds" },
        { sym: "$L$", means: "the number of words in the sentence" },
        { sym: "$n$", means: "the length of each n-gram: 1 for words, 2 for word pairs" },
      ],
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
      formula: T`P_n=\dfrac{\text{clipped}}{\text{candidate n-grams}}\qquad
\text{clipped}=\sum_g\min\big(c_{cand}(g),c_{ref}(g)\big)\qquad
\text{candidate n-grams}=\sum_g c_{cand}(g)`,
      inWords: "an n-gram earns credit no more times than it appears in a reference; divide by the candidate's n-gram count.",
      symbols: [
        { sym: "$P_n$", means: "the clipped precision of order n: clipped matches over the candidate's n-grams" },
        { sym: "$g$", means: "one distinct n-gram of the candidate" },
        { sym: "$c_{cand}(g)$", means: "how many times g occurs in the candidate" },
        { sym: "$c_{ref}(g)$", means: "the most times g occurs in any one reference" },
      ],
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
      formula: T`\left(\prod_{n=1}^{N}P_n\right)^{1/N}
=\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big),\ w_n=\tfrac1N`,
      inWords: "average the logarithms of the precisions with equal weights, then undo the logarithm.",
      symbols: [
        { sym: "$N$", means: "the highest n-gram order used: 2 for BLEU-2, 4 for BLEU-4" },
        { sym: "$P_n$", means: "the clipped precision of order n" },
        { sym: "$w_n$", means: "the weight of order n; equal weights give 1/N each" },
        { sym: "$\\exp$", means: "the exponential function, which undoes the logarithm" },
      ],
      pitfalls: [
        { lead: "One zero kills unsmoothed BLEU.", text: "I love Nepal a lot against I love Nepal very much has P4 = 0, so BLEU-4 = 0 although P1 = 0.6. Smoothing (add one to the numerator and denominator for n above 1) gives 0.4949." },
      ],
      figure: "Two bars P1 = 0.8 and P2 = 0.5 merge into one bar at 0.6325, lower than the arithmetic mean marker at 0.65.",
    },
    {
      label: "Brevity penalty",
      points: [
        "Precision alone favours short outputs: the single word Nepal has P1 = 1, so BLEU adds a brevity penalty.",
        "With reference length r and candidate length |cand|, BP = 1 if |cand| is at least r, else $e^{1 - r/|cand|}$.",
        "For r = 4: |cand| = 3 gives 0.7165, |cand| = 2 gives 0.3679, |cand| = 1 gives 0.0498.",
      ],
      formula: T`\text{BP}=\begin{cases}1 & |\text{cand}|\ge r\\ e^{\,1-r/|\text{cand}|} & |\text{cand}|<r\end{cases}`,
      inWords: "no penalty when the candidate is as long as the reference or longer; a sharply growing penalty when it is shorter.",
      symbols: [
        { sym: "$\\text{BP}$", means: "the brevity penalty, a factor between 0 and 1 that multiplies the score" },
        { sym: "$|\\text{cand}|$", means: "the number of words in the candidate" },
        { sym: "$r$", means: "the reference length; with several references, the one closest to the candidate length" },
        { sym: "$e$", means: "Euler's number, the base of the natural exponential" },
      ],
      pitfalls: [
        { lead: "The brevity penalty only fires when |cand| is below r.", text: "BP = $e^{1 - r/|cand|}$ applies only for |cand| < r. A longer candidate gets BP = 1, never more than 1." },
      ],
      figure: "A curve of BP against |cand| for r = 4 rising to 1 at |cand| = 4; points at |cand| = 1, 2, 3 are marked with their values.",
    },
    {
      label: "The full formula and BLEU-2",
      points: [
        "Example 1: P1 = 0.8, P2 = 0.5, |cand| = r = 5, so BP = 1 and BLEU-2 = 0.6325.",
        "Example 2: reference I really love beautiful Nepal (r = 5), candidate I love beautiful Nepal (|cand| = 4): P1 = 1, P2 = 2/3.",
        "The mean is 0.8165, BP = 0.7788 and BLEU-2 = 0.6359.",
      ],
      formula: T`\text{BLEU}=\text{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`,
      inWords: "the geometric mean rewards overlap at every n-gram order; the brevity penalty scales it down if the output is too short.",
      symbols: [
        { sym: "$\\text{BLEU}$", means: "the score, from 0 for no match to 1 for a perfect match" },
        { sym: "$\\text{BP}$", means: "the brevity penalty for a candidate shorter than the reference" },
        { sym: "$P_n$", means: "the clipped precision of order n" },
        { sym: "$N$", means: "the highest n-gram order used" },
        { sym: "$w_n$", means: "the weight of order n, equal to 1/N" },
      ],
      pitfalls: [
        { lead: "Rounding.", text: "Some write-ups print 0.632 for P1 = 0.8 and P2 = 0.5. The exact value is 0.6325, so quote the exact value and show the working." },
      ],
      figure: "The data-flow strip from candidate to BLEU, with the worked numbers on each packet: P1 = 1, P2 = 0.6667, geometric mean 0.8165, BP 0.7788, BLEU 0.6359.",
    },
    {
      label: "Practical details and limits",
      points: [
        "With several references, clip each n-gram at its best count and take r as the reference length closest to |cand|.",
        "Short sentences often have a zero higher-order precision, so smoothing is used.",
        "Corpus BLEU adds counts over all sentences first.",
        "BLEU sees surface overlap, not meaning: car and automobile do not match, and dropping not still scores high.",
      ],
      pitfalls: [
        { lead: "Sentence level and corpus level.", text: "This site scores one sentence with natural logs and no smoothing. Corpus BLEU, as in sacreBLEU or NLTK, sums clipped counts over all sentences before dividing; the original paper defines it at corpus level." },
        { lead: "Tokenisation.", text: "This site lower-cases and drops punctuation. Other tools may keep case and punctuation, and then the numbers differ." },
        { lead: "Reference length.", text: "With several references, r is the reference length closest to |cand|, and ties go to the shorter one." },
      ],
      figure: "Two candidates with equal meaning but different words side by side with BLEU bars: the paraphrase scores low, a meaning-reversed copy scores high.",
    },
    {
      label: "BLEU-1 to BLEU-4",
      reactOnly: true,
      points: [
        "A small N sees which words appear; a larger N also sees their order.",
        "Reference {{ex.ref}} and candidate {{ex.cand}} hold the same words in another order.",
        "BLEU-1 is {{n.ex.b.0}}, BLEU-2 {{f.ex.b.1}}, BLEU-3 {{f.ex.b.2}} and BLEU-4 {{f.ex.b.3}}.",
        "The lengths are equal, so BP is {{n.ex.bp}} each time.",
      ],
      figure: "Four bars for BLEU-1 to BLEU-4 of one shuffled sentence, falling from left to right.",
    },
    {
      label: "Add-one smoothing",
      reactOnly: true,
      points: [
        "One zero precision makes the whole product 0, so a short sentence can score 0 for no good reason.",
        "Add one to the numerator and to the denominator of $P_n$ for every order n above 1.",
        "For I love Nepal a lot against I love Nepal very much, P4 becomes {{lot.add1.num.3}}/{{lot.add1.den.3}} = {{n.lot.add1.pUsed.3}}, and BLEU-4 rises from {{n.lot.bleu4}} to {{f.lot.add1.bleu}}.",
      ],
      formula: T`P_n^{+}=\dfrac{\text{clipped}+1}{\text{cand n-grams}+1}`,
      inWords: "add one to the matches and one to the count of candidate n-grams, so a zero count becomes a small positive precision.",
      symbols: [
        { sym: "$P_n^{+}$", means: "the smoothed precision of order n, used for every n above 1" },
        { sym: "$\\text{clipped}$", means: "the clipped match count of order n" },
        { sym: "$\\text{cand n-grams}$", means: "the number of n-grams of order n in the candidate" },
      ],
      figure: "Two rows of four precision bars for the same pair: unsmoothed with P4 at zero, smoothed with every bar above zero.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Clip each n-gram at its reference count.",
        "L words give L - n + 1 n-grams of length n.",
        "BLEU divides by the candidate's n-grams, then takes a geometric mean.",
        "One zero precision makes unsmoothed BLEU 0.",
        "The brevity penalty applies only to a shorter candidate.",
        "BLEU sees surface overlap, not meaning.",
      ],
      figure: "Six short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "Explain why BLEU uses clipped counts and a brevity penalty, then compute BLEU-2 for reference I really love beautiful Nepal and candidate I love beautiful Nepal. (10 marks)",
      parts: [
        {
          ask: "Give the clipped unigram and bigram precisions.",
          marks: 3,
          answer: "1 mark: all {{wk.p1.total}} candidate words appear in the reference, so P1 = {{wk.p1.clipped}}/{{wk.p1.total}} = {{n.wk.p1.p}}. 1 mark: the candidate bigrams are I love, love beautiful and beautiful Nepal. 1 mark: the last two are in the reference and I love is not, so P2 = {{wk.p2.clipped}}/{{wk.p2.total}} = {{f.wk.p2.p}}.",
          check: { label: "P1 and P2 (2 numbers)", expectedKey: "e1P", steps: ["Count the candidate words, then the word pairs, that also appear in the reference.", "Divide each count by the candidate's number of n-grams of that length."] },
        },
        {
          ask: "Give the brevity penalty.",
          marks: 2,
          answer: "1 mark: |cand| = {{wk.c}} and r = {{wk.r}}, so |cand| < r and the penalty applies. 1 mark: BP = exp(1 - {{wk.r}}/{{wk.c}}) = exp({{t.wk.exp}}) = {{f.wk.bp}}.",
          check: { label: "Brevity penalty BP", expectedKey: "e1Bp", steps: ["Compare |cand| with r: the penalty applies only when |cand| is below r."] },
        },
        {
          ask: "Combine them into BLEU-2.",
          marks: 3,
          answer: "1 mark: the geometric mean is $({{n.wk.p1.p}} × {{n.wk.p2.p}})^{1/2}$. 1 mark: this equals {{f.wk.geo}}. 1 mark: BLEU-2 = {{f.wk.bp}} × {{f.wk.geo}} = {{f.wk.bleu}}.",
          check: { label: "BLEU-2", expectedKey: "e1Bleu", steps: ["Take the square root of the product of the two precisions.", "Multiply it by the brevity penalty."] },
        },
        {
          ask: "Why clipping and why the brevity penalty?",
          marks: 2,
          answer: "1 mark: Clipping stops a repeated word from earning credit more times than it appears in the reference (the the the the the the scores 2/6, not 6/6). 1 mark: The brevity penalty stops a very short candidate from scoring well on precision alone.",
        },
      ],
    },
    {
      title: "BLEU-4 and smoothing",
      prompt: "Reference I love Nepal very much; candidate I love Nepal a lot. (10 marks)",
      parts: [
        {
          ask: "Compute P1 to P4.",
          marks: 4,
          answer: "1 mark: P1 = {{lot.orders.0.clipped}}/{{lot.orders.0.total}} = {{n.lot.orders.0.p}} (I, love, Nepal). 1 mark: P2 = {{lot.orders.1.clipped}}/{{lot.orders.1.total}} = {{n.lot.orders.1.p}} (I love, love Nepal). 1 mark: P3 = {{lot.orders.2.clipped}}/{{lot.orders.2.total}} = {{n.lot.orders.2.p}} (I love Nepal). 1 mark: P4 = {{lot.orders.3.clipped}}/{{lot.orders.3.total}} = {{n.lot.orders.3.p}} (no four-gram matches).",
          check: { label: "P1 to P4 (4 numbers)", expectedKey: "e2P", steps: ["Count the matching n-grams of each length: 1, 2, 3 and 4 words.", "Divide each count by the candidate's number of n-grams of that length."] },
        },
        {
          ask: "Compute BLEU-4 with no smoothing.",
          marks: 2,
          answer: "1 mark: |cand| = r = {{lot.c}}, so BP = {{n.lot.bp}}. 1 mark: the geometric mean contains P4 = {{n.lot.orders.3.p}}, so BLEU-4 = {{n.lot.bleu4}}.",
          check: { label: "BLEU-4 with no smoothing", expectedKey: "e2Bleu4", steps: ["Multiply the four precisions: one zero makes the product, and the score, zero."] },
        },
        {
          ask: "Apply add-one smoothing for n above 1 and compute BLEU-4 again.",
          marks: 2,
          answer: "1 mark: add one to the numerator and denominator for n above 1: P1 = {{n.lot.orders.0.p}}, P2 = {{lot.add1.num.1}}/{{lot.add1.den.1}} = {{n.lot.add1.pUsed.1}}, P3 = {{lot.add1.num.2}}/{{lot.add1.den.2}} = {{n.lot.add1.pUsed.2}}, P4 = {{lot.add1.num.3}}/{{lot.add1.den.3}} = {{n.lot.add1.pUsed.3}}. 1 mark: geometric mean = $({{n.lot.add1.pUsed.0}} × {{n.lot.add1.pUsed.1}} × {{n.lot.add1.pUsed.2}} × {{n.lot.add1.pUsed.3}})^{1/4}$ = ${{n.lot.add1.prod}}^{1/4}$ = {{f.lot.add1.bleu}}, so BLEU-4 = {{f.lot.add1.bleu}}.",
          check: { label: "BLEU-4 with add-one smoothing", expectedKey: "e2Add1", steps: ["Add one to the numerator and the denominator of P2, P3 and P4.", "Take the fourth root of the product of the four smoothed precisions."] },
        },
        {
          ask: "Why does a single zero precision give BLEU 0?",
          marks: 2,
          answer: "1 mark: The geometric mean multiplies the precisions, and anything times 0 is 0. 1 mark: This is why sentence-level BLEU often uses smoothing.",
        },
      ],
    },
    {
      prompt: "Clipping. Reference the cat is on the mat; candidate the the the the the the. (5 marks)",
      parts: [
        {
          ask: "Give the naive and the clipped unigram precision.",
          marks: 3,
          answer: "1 mark: naive precision: all {{clip.total}} candidate words are the and the occurs in the reference, so {{clip.naiveMatches}}/{{clip.total}} = {{n.clip.naive}}. 1 mark: clipped: the occurs {{clip.cap}} times in the reference, so min({{clip.total}}, {{clip.cap}}) = {{clip.clipped}}. 1 mark: P1 = {{clip.clipped}}/{{clip.total}} = {{f.clip.p1}}.",
          check: { label: "Naive and clipped P1 (2 numbers)", expectedKey: "e3Naive", steps: ["Naive precision counts every candidate word that appears in the reference.", "Clipped precision counts each word no more often than the reference holds it."] },
        },
        {
          ask: "Give BLEU-1.",
          marks: 2,
          answer: "1 mark: |cand| = r = {{clip.c}}, so BP = {{n.clip.bp}}. 1 mark: BLEU-1 = {{n.clip.bp}} × {{f.clip.p1}} = {{f.clip.bleu1}}.",
          check: { label: "BLEU-1", expectedKey: "e3Bleu1", steps: ["With one order, the geometric mean is P1 itself."] },
        },
      ],
    },
    {
      prompt: "Short candidate. Reference the cat sat on the mat; candidate the cat sat on mat. (10 marks)",
      parts: [
        {
          ask: "Compute P1 and P2.",
          marks: 4,
          answer: "1 mark: the unigrams the, cat, sat, on and mat all appear in the reference. 1 mark: P1 = {{sh.p1.clipped}}/{{sh.p1.total}} = {{n.sh.p1.p}}. 1 mark: the bigrams the cat, cat sat and sat on match and on mat does not. 1 mark: P2 = {{sh.p2.clipped}}/{{sh.p2.total}} = {{n.sh.p2.p}}.",
          check: { label: "P1 and P2 (2 numbers)", expectedKey: "e4P", steps: ["Count the candidate words, then the word pairs, that also appear in the reference.", "Divide each count by the candidate's number of n-grams of that length."] },
        },
        {
          ask: "Compute the brevity penalty.",
          marks: 3,
          answer: "1 mark: |cand| = {{sh.c}} and r = {{sh.r}}, so |cand| < r and the penalty applies. 1 mark: BP = exp(1 - {{sh.r}}/{{sh.c}}) = exp({{t.sh.exp}}). 1 mark: this equals {{f.sh.bp}}.",
          check: { label: "Brevity penalty BP", expectedKey: "e4Bp", steps: ["Compare |cand| with r: the penalty applies only when |cand| is below r."] },
        },
        {
          ask: "Compute BLEU-2.",
          marks: 3,
          answer: "1 mark: the geometric mean is $({{n.sh.p1.p}} × {{n.sh.p2.p}})^{1/2}$. 1 mark: this equals {{f.sh.geo}}. 1 mark: BLEU-2 = {{f.sh.bp}} × {{f.sh.geo}} = {{f.sh.bleu}}.",
          check: { label: "BLEU-2", expectedKey: "e4Bleu", steps: ["Take the square root of the product of the two precisions.", "Multiply it by the brevity penalty."] },
        },
      ],
    },
    {
      prompt: "Two references. Candidate I love Nepal; references I love Nepal very much and I really love Nepal. (5 marks)",
      parts: [
        {
          ask: "Give the effective reference length and the brevity penalty.",
          marks: 3,
          answer: "1 mark: the reference lengths are {{mu.refLens.0}} and {{mu.refLens.1}}. 1 mark: the one closest to |cand| = {{mu.c}} is {{mu.r}}, so r = {{mu.r}}. 1 mark: BP = exp(1 - {{mu.r}}/{{mu.c}}) = {{f.mu.bp}}.",
          check: { label: "Effective reference length r and BP (2 numbers)", expectedKey: "e5RBp", steps: ["Pick the reference length closest to the candidate's length |cand|."] },
        },
        {
          ask: "Give BLEU-2.",
          marks: 2,
          answer: "1 mark: every unigram and bigram of the candidate appears in the first reference, so P1 = {{n.mu.p1.p}} and P2 = {{n.mu.p2.p}}. 1 mark: BLEU-2 = {{f.mu.bp}} × {{n.mu.geo}} = {{f.mu.bleu}}.",
          check: { label: "BLEU-2", expectedKey: "e5Bleu", steps: ["With both precisions at 1, the geometric mean is 1 and BLEU-2 equals BP."] },
        },
      ],
    },
    {
      reactOnly: true,
      title: "Word order and BLEU",
      prompt: "Reference {{ex.ref}}; candidate {{ex.cand}}. Explain why word order matters to BLEU, then compute BLEU-2. (10 marks)",
      parts: [
        {
          ask: "Say which unigrams and bigrams of the candidate match the reference.",
          marks: 2,
          answer: "1 mark: all {{ex.p.0.total}} candidate words are in the reference, so every unigram matches. 1 mark: only the bigrams {{t.ex.m2}} match; the others, {{t.ex.u2}}, do not.",
        },
        {
          ask: "Give P1, P2, the brevity penalty and BLEU-2.",
          marks: 5,
          answer: "1 mark: P1 = {{ex.p.0.clipped}}/{{ex.p.0.total}} = {{n.ex.p.0.p}}. 1 mark: P2 = {{ex.p.1.clipped}}/{{ex.p.1.total}} = {{n.ex.p.1.p}}. 1 mark: |cand| = r = {{ex.c}}, so BP = {{n.ex.bp}}. 1 mark: the geometric mean is $({{n.ex.p.0.p}} × {{n.ex.p.1.p}})^{1/2}$ = {{f.ex.geo}}. 1 mark: BLEU-2 = {{n.ex.bp}} × {{f.ex.geo}} = {{f.ex.bleu}}.",
          check: { label: "P1, P2, BP and BLEU-2 (4 numbers)", expectedKey: "e6All", steps: ["Count the matching words and word pairs and divide by the candidate's n-grams.", "Both sentences have the same length, so the brevity penalty is 1."] },
        },
        {
          ask: "Explain why word order matters to BLEU.",
          marks: 3,
          answer: "1 mark: BLEU-1 ignores order, so this candidate scores {{n.ex.b.0}} because every word is in the reference. 1 mark: bigrams join neighbouring words, so a shuffled order breaks pairs and P2 falls to {{n.ex.p.1.p}}. 1 mark: longer runs break more often, so BLEU-3 falls to {{f.ex.b.2}} and BLEU-4 to {{f.ex.b.3}}.",
        },
      ],
    },
    {
      reactOnly: true,
      title: "BLEU for machine translation",
      prompt: "Discuss the strengths and limits of BLEU for evaluating machine translation. (10 marks)",
      parts: [
        {
          ask: "Say what BLEU measures and how it is built.",
          marks: 2,
          answer: "1 mark: BLEU compares a candidate translation with one or more human references by clipped n-gram precision. 1 mark: it combines the precisions of the orders with a geometric mean and multiplies by a brevity penalty.",
        },
        {
          ask: "Explain how clipping, the brevity penalty and the geometric mean each fix a failure.",
          marks: 3,
          answer: "1 mark: clipping fixes repetition: without it, a candidate that repeats one reference word scores a perfect precision. 1 mark: the brevity penalty fixes short output: precision alone would reward a candidate that says only a few safe words. 1 mark: the geometric mean fixes lopsided matching: one order with no matches pulls the whole score to 0.",
        },
        {
          ask: "Explain what multiple references, smoothing and corpus-level counting add.",
          marks: 3,
          answer: "1 mark: several references let a good translation match any acceptable wording, and each n-gram is clipped at its best reference count. 1 mark: smoothing, for example add-one, stops one zero precision from making a short sentence score 0. 1 mark: corpus-level counting adds clipped counts over all sentences before dividing, so one short sentence cannot dominate.",
        },
        {
          ask: "State what BLEU cannot see.",
          marks: 2,
          answer: "1 mark: BLEU counts surface overlap, so a correct paraphrase with different words can score low. 1 mark: it ignores meaning, so a copy with one reversing word such as not can still score high; human judgement or a learned metric should back it up.",
        },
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
        answer: "$P_n$ = sum of clipped counts / sum of candidate counts. BP = 1 if |cand| >= r, else exp(1 - r/|cand|). BLEU = BP × exp(sum over n of $w_n$ log $P_n$), with $w_n$ = 1/N.",
        formula: T`P_n=\dfrac{\sum_g \text{Count}_{clip}(g)}{\sum_g\text{Count}_{cand}(g)},\quad \text{BP}=\begin{cases}1&|\text{cand}|\ge r\\e^{1-r/|\text{cand}|}&|\text{cand}|<r\end{cases},\quad \text{BLEU}=\text{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`,
        inWords: "clipped n-gram precision for each n, a penalty for being too short, and a geometric mean over n with equal weights.",
        earn: "1 mark for clipped $P_n$ with $\\mathrm{Count}_{\\text{clip}}$ = min(candidate, reference). 1 mark for BP and the geometric mean with $w_n$ = 1/N.",
      },
      {
        name: "Why clipping, BP and the geometric mean",
        marks: 3,
        answer: "Clipping: without it the candidate the the the the the the scores a perfect unigram precision of 1 against the cat is on the mat; clipping each word at its reference count of 2 gives 0.3333. Brevity penalty: precision alone rewards very short output, so BP = exp(1 - r/|cand|) shrinks the score when |cand| < r (r = 4: |cand| = 3 gives 0.7165, |cand| = 2 gives 0.3679). Geometric mean: every n-gram order must be good, and one zero precision makes BLEU 0.",
        earn: "1 mark for clipping with a repeated-word example. 1 mark for why BP exists and its direction. 1 mark for the geometric mean, where a zero $P_n$ gives 0.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "Reference r = 5, candidate |cand| = 4. P1 = 4/4 = 1, P2 = 2/3 = 0.6667. Geometric mean = $(1 × 0.6667)^{1/2}$ = 0.8165. BP = exp(1 - 5/4) = 0.7788. BLEU-2 = 0.7788 × 0.8165 = 0.6359.",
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
      "Writing BP the wrong way round, $e^{1 - |cand|/r}$, or penalising a candidate that is longer than the reference.",
      "Using the arithmetic mean of the precisions. BLEU uses the geometric mean, so one zero precision gives BLEU 0.",
      "Counting L - n n-grams instead of L - n + 1.",
      "Rounding $P_n$ to two decimals before multiplying, which can miss a 0.001 tolerance.",
    ],
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u8-1-2.js.
  intuition: {
    text: "BLEU gives no credit for repeating a word. The reference holds the word the only {{clip.cap}} times, so with {{copies.max}} copies naive precision stays {{n.copies.last.naive}} while clipped precision falls to {{n.copies.last.p}}. BLEU also punishes a short candidate: cutting {{t.wk.cand}} to three words cuts BP from {{f.wk.bp}} to {{n.lens.2.bp}} and BLEU-2 from {{f.wk.bleu}} to {{n.lens.2.bleu}}. Move each control and watch the bars.",
    figure: "Two controls. Copies of the word the, from one up to the maximum, feed two bars: naive and clipped unigram precision, with the matches printed. Candidate length |cand|, from one word up to the worked candidate, feeds four bars: P1, P2, BP and BLEU-2. A polite live line repeats both readouts.",
  },
  workItOut: {
    kind: "calc",
    question: T`A candidate translation “{{t.wk.cand}}” is scored against the reference “{{t.wk.ref}}”. Find the precisions P1 and P2, their geometric mean, the brevity penalty and BLEU-2, all to four decimals. Lower-case the words and clip each n-gram by its count in the reference. Further part follows: a zero precision, and add-one smoothing.`,
    steps: [
      {
        label: "Tokenise the candidate and the reference",
        calc: T`candidate: {{t.wk.cand}} (|cand| = {{wk.c}})
reference: {{t.wk.ref}} (r = {{wk.r}})`,
        why: "BLEU lower-cases and drops punctuation, then counts words. The two lengths |cand| and r are needed later for the brevity penalty.",
      },
      {
        label: "List the candidate's unigrams and bigrams",
        formula: T`\#\text{n-grams}=L-n+1`,
        inWords: "a sentence of L words holds L minus n plus one n-grams of length n.",
        calc: T`$L$ = {{wk.c}} words
unigrams ($n$ = 1): {{wk.c}} - 1 + 1 = {{wk.p1.total}}: {{t.wk.g1}}
bigrams ($n$ = 2): {{wk.c}} - 2 + 1 = {{wk.p2.total}}: {{t.wk.g2}}`,
        why: "The counts are the denominators of the precisions, and repeats count every time they occur.",
      },
      {
        label: "Clip the unigram matches",
        formula: T`\text{clipped}=\sum_g\min\big(c_{cand}(g),c_{ref}(g)\big)`,
        inWords: "for each n-gram take the smaller of its count in the candidate and its count in the reference, then add.",
        calc: T`unigrams also in the reference: {{t.wk.m1}}
each occurs once on both sides, so each earns min(1, 1) = 1
clipped unigram matches = {{wk.p1.clipped}}`,
        why: "Credit is capped by the reference count, so repeating a word cannot raise the score. Here no word repeats, so clipping removes nothing.",
      },
      {
        label: "Divide to get P1",
        formula: T`P_n=\dfrac{\text{clipped} }{\text{candidate n-grams} }`,
        inWords: "clipped matches divided by the number of n-grams in the candidate.",
        calc: T`$P_1$ = {{wk.p1.clipped}} / {{wk.p1.total}} = {{n.wk.p1.p}}`,
        why: "The divisor is the candidate's n-grams, not the reference's, which is why BLEU is precision based.",
      },
      {
        label: "Clip the bigram matches and get P2",
        formula: T`P_n=\dfrac{\text{clipped} }{\text{candidate n-grams} }`,
        inWords: "the same division for bigrams: clipped bigram matches over the bigrams in the candidate.",
        calc: T`bigrams also in the reference: {{t.wk.m2}}
$P_2$ = {{wk.p2.clipped}} / {{wk.p2.total}} = {{f.wk.p2.p}}`,
        why: "The bigram I love is not in the reference, because really sits between I and love. One missing word breaks the pairs on both sides of it.",
      },
      {
        label: "Combine the precisions with a geometric mean",
        formula: T`\left(\prod_{n=1}^{N}P_n\right)^{1/N}`,
        inWords: "multiply the precisions of all orders and take the root of that many; with two orders it is a square root.",
        calc: T`√({{n.wk.p1.p}} × {{f.wk.p2.p}}) = {{f.wk.geo}}`,
        why: "It sits below the plain mean {{f.wk.mean}}, so a weak order pulls the score down.",
      },
      {
        label: "Apply the brevity penalty",
        formula: T`\text{BP}=e^{\,1-r/|\text{cand}|}\qquad(|\text{cand}|<r)`,
        inWords: "a candidate shorter than the reference is scaled by e to the one minus the length ratio.",
        calc: T`|cand| = {{wk.c}} is below r = {{wk.r}}, so the penalty applies
BP = e^(1 - {{wk.r}}/{{wk.c}}) = {{f.wk.bp}}`,
        why: "Without the penalty a very short candidate could score high precision. A candidate as long as the reference, or longer, keeps BP at 1.",
      },
      {
        label: "Multiply to get BLEU-2",
        formula: T`\text{BLEU}=\text{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`,
        inWords: "the brevity penalty times the geometric mean of the precisions, written with the equal weights $w_n$.",
        calc: T`BLEU-2 = {{f.wk.bp}} × {{f.wk.geo}} = {{f.wk.bleu}}`,
        why: "With equal weights the exponential of the weighted logs is the geometric mean of step 6. The hand product and the exact value agree to four decimals.",
      },
      {
        ask: T`Part 2: score “{{t.lot.cand}}” against “{{t.lot.ref}}” at BLEU-4, plain and with add-one smoothing.`,
        label: "Note: one zero precision, and add-one smoothing",
        formula: T`P_n^{+}=\dfrac{\text{clipped}+1}{\text{cand n-grams}+1}\qquad\left(\prod_{n=1}^{N}P_n^{+}\right)^{1/N}`,
        inWords: "add one to the numerator and denominator for each order above 1, keeping order 1 raw; then take the geometric mean of the results.",
        calc: T`|cand| = {{lot.c}} and r = {{lot.r}}, so BP = {{n.lot.bp}}
clipped / total for $n$ = 1 to 4: {{n.lot.orders.0.clipped}}/{{n.lot.orders.0.total}}, {{n.lot.orders.1.clipped}}/{{n.lot.orders.1.total}}, {{n.lot.orders.2.clipped}}/{{n.lot.orders.2.total}}, {{n.lot.orders.3.clipped}}/{{n.lot.orders.3.total}}
P1 to P4 = {{t.lot.p}}, so BLEU-4 = {{n.lot.bleu4}}
add-one for n above 1: ({{n.lot.orders.1.clipped}}+1)/({{n.lot.orders.1.total}}+1), ({{n.lot.orders.2.clipped}}+1)/({{n.lot.orders.2.total}}+1), ({{n.lot.orders.3.clipped}}+1)/({{n.lot.orders.3.total}}+1) = {{n.lot.add1.pUsed.1}}, {{n.lot.add1.pUsed.2}}, {{n.lot.add1.pUsed.3}}
product = {{n.lot.add1.pUsed.0}} × {{n.lot.add1.pUsed.1}} × {{n.lot.add1.pUsed.2}} × {{n.lot.add1.pUsed.3}} = {{n.lot.add1.prod}}
fourth root: BLEU-4 = {{f.lot.add1.bleu}}`,
        why: "One zero precision makes the product, and the score, zero. Adding one to P2 to P4 gives a small, non-zero score.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Lower-case and cut both sentences into words: |cand| = {{wk.c}} and r = {{wk.r}}." },
      { caption: "List the candidate's n-grams: {{wk.p1.total}} unigrams and {{wk.p2.total}} bigrams." },
      { caption: "Clip the matches against the reference: {{wk.p1.clipped}} unigrams and {{wk.p2.clipped}} bigrams count." },
      { caption: "Divide by the candidate's n-grams: P1 = {{n.wk.p1.p}} and P2 = {{n.wk.p2.p}}." },
      { caption: "Take the geometric mean of the precisions: {{f.wk.geo}}." },
      { caption: "Compare lengths: |cand| = {{wk.c}} is below r = {{wk.r}}, so BP = {{f.wk.bp}}." },
      { caption: "Multiply the two parts: BLEU-2 = {{f.wk.bp}} × {{f.wk.geo}} = {{f.wk.bleu}}." },
    ],
  },
  check: [
    {
      q: "A candidate repeats one word: {{t.q1.cand}}. The reference is {{t.q1.ref}}. What is its clipped unigram precision?",
      options: [
        "{{n.q1.naive}}: every candidate word is in the reference",
        "{{n.q1.quarter}}: only one of the {{q1.total}} words is credited",
        "{{n.q1.p}}: the word the is credited {{q1.cap}} of {{q1.total}} times",
        "{{n.q1.six}}: the value from the six-word example",
      ],
      answer: 2,
      why: [
        "Not correct: this is the naive precision, {{n.q1.naive}}. It counts every occurrence of the, but the reference holds the word the only {{q1.cap}} times, so the extra copies earn nothing.",
        "Not correct: {{n.q1.quarter}} credits one occurrence out of {{q1.total}}. The reference holds the word the {{q1.cap}} times, so {{q1.cap}} occurrences are credited, not one.",
        "Correct: the occurs {{q1.cap}} times in the reference, so min({{q1.total}}, {{q1.cap}}) = {{q1.clipped}} matches. P1 = {{q1.clipped}}/{{q1.total}} = {{n.q1.p}}.",
        "Not correct: {{n.q1.six}} belongs to the six-word candidate, where {{clip.clipped}} matches are divided by {{clip.total}} words. This candidate has {{q1.total}} words, so the denominator changes.",
      ],
    },
    {
      q: "A system outputs {{input.candidate}} for the reference {{input.reference}}. What is its BLEU-2, with clipped precisions, the brevity penalty and no smoothing?",
      compute: true,
      options: [
        "Geometric mean of $P_1$ and $P_2$, times $e^{1-r/|cand|}$",
        "Geometric mean of $P_1$ and $P_2$, with no brevity penalty",
        "Geometric mean of $P_1$ and $P_2$, times the ratio $|cand|/r$",
        "Geometric mean of $P_1$ and $P_2$, times $e^{-r/|cand|}$",
      ],
      answer: 0,
      why: [
        "Correct: P1 = {{alt.p1.clipped}}/{{alt.p1.total}} = {{n.alt.p1.p}} and P2 = {{alt.p2.clipped}}/{{alt.p2.total}} = {{n.alt.p2.p}}. With |cand| = {{alt.c}} and r = {{alt.r}}, BP = e^(1 - {{alt.r}}/{{alt.c}}) = {{f.alt.bp}}, so BLEU-2 = {{f.alt.bp}} × {{n.alt.geo}} = {{f.alt.bleu}}.",
        "Not correct: this is {{f.alt.noBp}}, the geometric mean with the brevity penalty left out. The candidate has {{alt.c}} words and the reference {{alt.r}}, so BP = {{f.alt.bp}} must multiply it.",
        "Not correct: this is {{f.alt.ratio}}, which multiplies by |cand|/r = {{alt.c}}/{{alt.r}}. The penalty is e^(1 - r/|cand|), not the plain ratio of the lengths.",
        "Not correct: this is {{f.alt.dropped}}, e^(-r/|cand|) with the 1 dropped from the exponent. The penalty is e^(1 - r/|cand|), which is {{f.alt.bp}} here.",
      ],
    },
    {
      q: "The candidate {{t.wk.cand}} has {{wk.c}} words. How many bigrams does it have, and why?",
      options: [
        "{{q3.words}}: one bigram starts at each of the words",
        "{{q3.pairs}}: every pair of words forms a bigram",
        "{{q3.short}}: the number of words minus 2 positions",
        "{{q3.bigrams}}: the number of words minus 2, plus 1",
      ],
      answer: 3,
      why: [
        "Not correct: the last word starts no bigram, because no word follows it. So {{wk.c}} words give fewer than {{wk.c}} bigrams.",
        "Not correct: {{q3.pairs}} counts every pair of words, even words that are not neighbours. A bigram is two words next to each other.",
        "Not correct: {{q3.short}} loses one position. A window of 2 words fits at the start and then moves along, and the last position must be counted too.",
        "Correct: a window of 2 words has {{wk.c}} - 2 + 1 = {{q3.bigrams}} positions: {{t.wk.g2}}.",
      ],
    },
    {
      q: "{{t.lot.cand}} is scored against {{t.lot.ref}}. Its precisions P1 to P4 are {{t.lot.p}}, yet BLEU-4 is {{n.lot.bleu4}}. Why?",
      options: [
        "The brevity penalty is 0, because the candidate is shorter than the reference.",
        "P4 is 0, and the geometric mean multiplies the precisions, so the score is 0.",
        "BLEU-4 is the same as P4, so it equals the precision of the four-grams alone.",
        "A precision below one half is ignored, so P3 and P4 are left out of the mean.",
      ],
      answer: 1,
      why: [
        "Not correct: the candidate and the reference both have {{lot.c}} words, so BP = {{n.lot.bp}}. The zero comes from P4.",
        "Correct: P4 = {{lot.orders.3.clipped}}/{{lot.orders.3.total}} = {{n.lot.orders.3.p}}. The geometric mean multiplies P1 to P4, so one zero makes BLEU-4 {{n.lot.bleu4}}, although P1 is {{n.lot.orders.0.p}}. Add-one smoothing gives {{f.lot.add1.bleu}}.",
        "Not correct: BLEU-4 combines all four precisions, {{t.lot.p}}. P4 alone is {{n.lot.orders.3.p}}, but P1, P2 and P3 still enter the product.",
        "Not correct: no precision is ignored. P2 = {{n.lot.orders.1.p}} and P3 = {{n.lot.orders.2.p}} both enter the product; only the zero P4 makes it 0.",
      ],
    },
    {
      q: "The reference is {{t.lim.ref}}. A paraphrase, {{t.lim.para}}, scores BLEU-1 {{f.lim.para}}. A copy that reverses the meaning, {{t.lim.rev}}, scores {{f.lim.rev}}. What does this show?",
      options: [
        "BLEU measures meaning, so the paraphrase is judged the worse translation.",
        "BLEU needs long sentences to work, so a short pair like this one tells us nothing at all.",
        "BLEU counts word overlap, so a good paraphrase can score below a reversed copy.",
        "Length alone decides every BLEU score, so the copy wins only by being longer.",
      ],
      answer: 2,
      why: [
        "Not correct: BLEU matches words, not meaning. The paraphrase shares only {{lim.paraMatches}} of its {{lim.paraTotal}} words with the reference, so its score is low although it means the same.",
        "Not correct: sentence length is not the cause. BLEU-1 gives {{f.lim.para}} for the paraphrase and {{f.lim.rev}} for the reversed copy, and the same happens in long sentences.",
        "Correct: the reversed copy shares {{lim.revMatches}} of its {{lim.revTotal}} words, so BLEU-1 is {{f.lim.rev}}. The paraphrase shares {{lim.paraMatches}} of {{lim.paraTotal}} and gets {{f.lim.para}}. BLEU cannot see that not reverses the meaning.",
        "Not correct: length enters only through the brevity penalty, and only below r. The paraphrase also has fewer matching words, {{lim.paraMatches}} of {{lim.paraTotal}} against {{lim.revMatches}} of {{lim.revTotal}}, so overlap matters too.",
      ],
    },
  ],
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
    // Illustrative: Intuition controls. Repeated word, copies at start and max, words kept at start.
    intuition: { word: "the", start: 6, max: 8, lengthStart: 4 },
    // Illustrative sentences, authored. Check Q5 scores them.
    limits: { ref: "the car is very fast", paraphrase: "the automobile is quick", reversed: "the car is not very fast" },
    // Illustrative: Check compute input, not the worked pair.
    alt: { cand: "the cat sat", ref: "the cat sat on the mat" },
    // Illustrative: Check Q1 repeats the word this many times.
    checkClip: { copies: 4 },
    // Illustrative: new exam problem, same words in another order.
    exam2: { ref: "Kathmandu is the capital of Nepal", cand: "the capital of Nepal is Kathmandu" },
    flow: [
      { label: "Candidate and references", packet: "token lists", caption: "The candidate translation and each reference are lower-cased and cut into words." },
      { label: "Count n-grams", packet: "L - n + 1 per order", caption: "For each n from 1 to N, list the candidate's n-grams and count them." },
      { label: "Clip matches", packet: "min(candidate, reference)", caption: "Each n-gram earns credit no more times than the best reference contains it." },
      { label: "Precision Pₙ", packet: "clipped / total", caption: "Divide the clipped matches by the candidate's n-gram count, once per order." },
      { label: "Geometric mean", packet: "exp(mean log $P_n$)", caption: "Combine the orders with equal weights. A zero precision gives 0." },
      { label: "Brevity penalty", packet: "BP from |cand| and r", caption: "Compare candidate length |cand| with the closest reference length r and scale down if short." },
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
      "multi.r": "bleu(...multi).r = 4 (closest to |cand| = 3)",
      "multi.bp": "bleu(...multi).bp = 0.7165",
      "multi.bleu2": "bleu(...multi).bleu = 0.7165",
      "bp.table": "brevityPenalty(|cand|, 4) for |cand| = 4, 3, 2, 1 = [1, 0.7165, 0.3679, 0.0498]",
      "mean.arith": "arithmeticMean([0.8, 0.5]) = 0.65",
      "mean.geo": "geometricMean([0.8, 0.5]) = 0.6325",
    },
  },
};
