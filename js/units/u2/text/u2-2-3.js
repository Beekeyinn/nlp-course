// 2.2.3 Smoothing: Laplace, add-k, Good-Turing idea, back-off.
const T = String.raw;

export const subject = {
  id: "u2-2-3",
  title: "Smoothing",
  theory: [
    {
      label: "Why smoothing",
      points: [
        "Natural language has huge variety, so even a large corpus misses valid pairs.",
        "An unseen pair gets probability 0 by MLE, which sets the whole sentence probability to 0.",
        "Smoothing gives unseen events a small positive probability and takes it from seen ones.",
      ],
      figure: "A bar chart of next-word probabilities for one history; unseen words sit at height 0 before, then small bars appear and the tall seen bars shrink slightly.",
    },
    {
      label: "Laplace (add-one) smoothing",
      points: [
        "Add 1 to every count.",
        "For a bigram, add 1 to the pair count and V to the history count, where V is the number of distinct words.",
        "For a unigram, the denominator is the token total N plus V.",
        "Every pair now has a positive count.",
      ],
      formula: T`P=\dfrac{\text{Count}+1}{\text{Total}+\text{Vocabulary}},\qquad P(w_n\mid w_{n-1})=\dfrac{C(w_{n-1}w_n)+1}{C(w_{n-1})+V}`,
      inWords: "pretend every word has been seen once more after every history, and recount.",
      symbols: [
        { sym: "$P$", means: "smoothed probability of the word" },
        { sym: "$\\text{Count}$", means: "how many times the word or pair was seen" },
        { sym: "$\\text{Total}$", means: "how many times the history was seen" },
        { sym: "$\\text{Vocabulary}, V$", means: "number of distinct words in the vocabulary" },
        { sym: "$w_n$", means: "the word being predicted" },
        { sym: "$w_{n-1}$", means: "the word just before it, the history" },
        { sym: "$C(\\cdot)$", means: "count of that word or pair in the corpus" },
      ],
      pitfalls: [
        {
          lead: "V counts word types.",
          text: "V is the number of distinct words, not the number of tokens. If the end marker is predicted it counts as a type. A wrong V changes every smoothed probability.",
        },
        {
          lead: "Add V, not 1, to the denominator.",
          text: "The numerator gets +1 for one pair, but the denominator gets +V because every one of the V possible next words gained 1. Otherwise the row no longer sums to 1.",
        },
      ],
      figure: "A count table with a +1 badge on every cell including the zero cells; the row total grows by V and the row is renormalised.",
    },
    {
      label: "Worked example: unigram Laplace",
      points: [
        "Counts: cat 4, dog 3, bird 1. Total 8 and V = 3.",
        "Unsmoothed: 0.5, 0.375, 0.125.",
        "With Laplace the denominator is 8 + 3 = 11, giving 5/11 = 0.4545, 4/11 = 0.3636 and 2/11 = 0.1818.",
        "These add to 1.",
      ],
      pitfalls: [
        {
          lead: "Check that the answers add to 1.",
          text: "Values such as 0.50, 0.40 and 0.20 add up to 1.1, so they cannot be probabilities. With counts 4, 3, 1 (total 8, V = 3) the formula gives 5/11, 4/11 and 2/11.",
        },
      ],
      figure: "Two stacked bars per word, unsmoothed and smoothed, with the smoothed bars of the biggest word falling and of the smallest word rising.",
    },
    {
      label: "Worked example: bigram Laplace",
      points: [
        "Corpus: I like NLP, I like AI, I love NLP, so V = 5 and C(I) = 3.",
        "P(like | I) falls from 2/3 to 3/8 = 0.375 and P(love | I) from 1/3 to 2/8 = 0.25.",
        "The unseen P(AI | I) rises from 0 to 1/8 = 0.125.",
        "The whole row still sums to 1.",
      ],
      pitfalls: [
        {
          lead: "Check the row sum.",
          text: "A smoothed row must still add to 1: 0.375 + 0.25 + 0.125 + 0.125 + 0.125 = 1. If it does not, V or the counts are wrong.",
        },
      ],
      figure: "A five-cell row for the history I, cells I, like, NLP, AI, love, with MLE values on top and smoothed values below; sum counters read 1 and 1.",
    },
    {
      label: "Add-k smoothing",
      points: [
        "Laplace moves a lot of mass to unseen events when V is large.",
        "Add-k uses a smaller k, such as 0.1.",
        "In the bigram example k = 0.1 gives P(like | I) = 0.6, P(love | I) = 0.3143 and P(AI | I) = 0.0286.",
      ],
      formula: T`P_k(w_n\mid w_{n-1})=\dfrac{C(w_{n-1}w_n)+k}{C(w_{n-1})+kV}`,
      inWords: "add k to each count and k times V to the total. k = 0 is MLE and k = 1 is Laplace.",
      symbols: [
        { sym: "$P_k$", means: "probability after adding k to every count" },
        { sym: "$k$", means: "the amount added to each count" },
        { sym: "$w_n$", means: "the word being predicted" },
        { sym: "$w_{n-1}$", means: "the word just before it, the history" },
        { sym: "$C(\\cdot)$", means: "count of that word or pair in the corpus" },
        { sym: "$V$", means: "vocabulary size, number of distinct words" },
      ],
      pitfalls: [
        {
          lead: "Laplace takes a lot from seen events.",
          text: "In the example, with k = 1, P(like | I) drops from 0.6667 to 0.375. With a big vocabulary the loss is far larger. This is why add-k or Good-Turing is preferred in practice.",
        },
      ],
      figure: "A slider for k from 0 to 1; the bars for like, love and AI morph between MLE and Laplace.",
    },
    {
      label: "Good-Turing, back-off and interpolation",
      points: [
        "Good-Turing re-estimates a count c from how many n-grams occur c + 1 times.",
        "It sets the mass of unseen events from the n-grams seen once.",
        "Back-off falls to a shorter n-gram when the longer one has count 0.",
        "Interpolation always blends the orders.",
      ],
      formula: T`c^{*}=(c+1)\dfrac{N_{c+1}}{N_{c}},\quad P_{\text{unseen}}=\dfrac{N_{1}}{N},\quad \hat P(w\mid v)=\lambda_{1}P(w\mid v)+\lambda_{2}P(w),\ \lambda_{1}+\lambda_{2}=1`,
      inWords: "borrow from the events seen once to pay for the unseen; or mix a bigram with a unigram.",
      symbols: [
        { sym: "$c^{*}$", means: "the adjusted count that replaces c" },
        { sym: "$c$", means: "the original count of an event" },
        { sym: "$N_{c}$", means: "number of different events seen exactly c times" },
        { sym: "$N_{c+1}$", means: "number of different events seen exactly c plus one times" },
        { sym: "$P_{\\text{unseen}}$", means: "probability mass kept for events never seen" },
        { sym: "$N$", means: "total number of observed events" },
        { sym: "$\\hat P(w\\mid v)$", means: "the mixed probability of w after v" },
        { sym: "$\\lambda_{1}, \\lambda_{2}$", means: "mixing weights for the bigram and unigram, adding to one" },
        { sym: "$P(w\\mid v)$", means: "bigram probability of w given the previous word v" },
        { sym: "$P(w)$", means: "unigram probability of w on its own" },
      ],
      pitfalls: [
        {
          lead: "Smoothing is not back-off.",
          text: "Smoothing reshapes the same n-gram distribution. Back-off and interpolation switch to or blend shorter n-grams. They can be combined.",
        },
      ],
      figure: "A frequency-of-frequencies histogram with the N1 bar labelled as the pool for unseen events; below, a trigram falling back to bigram then unigram when counts are 0.",
    },
  ],
  exam: [
    {
      prompt: "Laplace smoothing of word probabilities. (5 marks)",
      parts: [
        {
          ask: "Counts are cat 4, dog 3, bird 1. Using P(w) = (Count + 1) / (Total + Vocabulary), find the smoothed and the unsmoothed probabilities.",
          marks: 4,
          answer:
            "Total = 8, V = 3. Unsmoothed: 4/8 = 0.5, 3/8 = 0.375, 1/8 = 0.125. Smoothed: 5/11 = 0.4545, 4/11 = 0.3636, 2/11 = 0.1818. Both sets add up to 1.",
          check: {
            label: "Unsmoothed then Laplace probabilities (6 numbers)",
            expectedKey: "uniAnswer",
            steps: [
              "Unsmoothed: divide each count by the total {{uniTotal}}.",
              "Laplace: add 1 to each count and divide by the total plus V, {{uniTotal}} + {{uniV}} = {{uniDen}}.",
            ],
          },
        },
        {
          ask: "Why do the smoothed values of the rare word rise and of the common word fall?",
          marks: 1,
          answer: "Adding 1 to every count helps the smallest counts most in relative terms, and the added mass has to come from somewhere, so the largest share shrinks.",
        },
      ],
    },
    {
      prompt: "Zero probability and bigram smoothing. (10 marks)",
      parts: [
        {
          ask: "Explain why an unsmoothed bigram model gives probability 0 to an unseen pair and what that does to a sentence.",
          marks: 3,
          answer:
            "MLE uses observed frequencies only, so a pair never seen has count 0 and probability 0. A sentence probability is a product of pair probabilities, so one zero makes the whole sentence impossible even if it is valid. This is data sparsity.",
        },
        {
          ask: "Corpus: I like NLP; I like AI; I love NLP (no markers). Find P(like | I), P(love | I) and P(AI | I) without smoothing and with Laplace, V = 5.",
          marks: 5,
          answer:
            "C(I) = 3. MLE: 2/3 = 0.6667, 1/3 = 0.3333, 0/3 = 0. Laplace, (C + 1) / (3 + 5): like 3/8 = 0.375, love 2/8 = 0.25, AI 1/8 = 0.125.",
          check: {
            label: "Unsmoothed then Laplace probabilities for like, love and AI (6 numbers)",
            expectedKey: "bigramAnswer",
            steps: [
              "Unsmoothed: divide each pair count by the history count {{C}}.",
              "Laplace: add 1 to each pair count and divide by {{C}} + {{V}} = {{total}}.",
            ],
          },
        },
        {
          ask: "Give the add-k value of P(AI | I) for k = 0.1 and say which of Laplace and add-0.1 moves more mass to unseen pairs.",
          marks: 2,
          answer:
            "(0 + 0.1) / (3 + 0.1 x 5) = 0.1/3.5 = 0.0286. Laplace moves more: unseen pairs get 0.375 of the row in total against {{unseenPairs}} x {{s.addkAi7}} = {{f.unseenAddK}} here (AI, I and NLP each 0.0286).",
          check: {
            label: "Add-k probability of AI after I (one number)",
            expectedKey: "addKAnswer",
            steps: ["Add k to the pair count and k times V to the history count: ({{count.ai}} + {{kSmall}}) / ({{C}} + {{kSmall}} × {{V}})."],
          },
        },
      ],
    },
    {
      prompt: "Compare smoothing methods. (5 marks)",
      parts: [
        {
          ask: "Name three ways to handle unseen n-grams and give one sentence on each.",
          marks: 5,
          answer:
            "Laplace or add-k smoothing adds a constant to every count so no pair is 0. Good-Turing re-estimates counts from the number of n-grams seen once, twice and so on, and gives N1/N to unseen events. Back-off or interpolation uses a shorter n-gram, such as the unigram, when the longer one is unseen. Each trades a little accuracy on seen events for coverage of unseen ones.",
        },
      ],
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-2-3.js.
  intuition: {
    text: "Look at the words that follow I. Like follows it {{count.like}} times, love once and AI never. With no smoothing AI gets {{f.mle.ai}}, so any sentence using that pair scores 0. Add 1 to every count and AI gets {{f.lap.ai}}, paid for by like, which falls from {{f.mle.like}} to {{f.lap.like}}. A smaller k, such as {{kSmall}}, takes less: AI gets {{f.addk.ai}}.",
    figure:
      "Slider for k from 0 to 1. One row of five bars, one per word that can follow I; a tick on each bar marks the unsmoothed value. The never-seen bars grow from 0 and the seen bars shrink as k rises. Every probability is printed beside its bar, with the row sum.",
  },
  workItOut: {
    kind: "calc",
    question: T`A bigram model is trained on {{s.corpus.0}}; {{s.corpus.1}}; {{s.corpus.2}}, with no markers, and its vocabulary has $V$ = {{V}} words. Use add-one smoothing to find the probability of like, love and AI after I, to four decimals. Add $V$, not 1, to the history count. Further parts follow.`,
    steps: [
      {
        label: "Count what follows I",
        calc: T`$C(\text{I},\text{like})$ = {{count.like}}   $C(\text{I},\text{love})$ = {{count.love}}   $C(\text{I},\text{AI})$ = {{count.ai}}
$C(\text{I})$ = {{C}}, and the vocabulary has $V$ = {{V}} words`,
        why: "The history count is the total of the pair counts that start with I.",
      },
      {
        label: "Add 1 to every pair count",
        formula: T`C(w_{n-1}\,w_n)+1`,
        inWords: "add one to every pair count, the unseen pair too.",
        calc: T`like: {{count.like}} + 1 = {{plusOne.like}}
love: {{count.love}} + 1 = {{plusOne.love}}
AI: {{count.ai}} + 1 = {{plusOne.ai}}`,
        why: "The unseen pair AI now has a count of one.",
      },
      {
        label: "Grow the total by V",
        formula: T`C(w_{n-1})+V`,
        inWords: "the history count grows by V, one for each word that can follow.",
        calc: T`$C(\text{I})$ + $V$ = {{C}} + {{V}} = {{total}}`,
        why: "Adding 1 instead of V would leave a row that adds up to more than one.",
      },
      {
        label: "Divide",
        formula: T`P(w_n\mid w_{n-1})
=\dfrac{C(w_{n-1}\,w_n)+1}{C(w_{n-1})+V}`,
        inWords: "the raised pair count over the raised history count.",
        calc: T`$P(\text{like}\mid\text{I})$ = {{plusOne.like}} / {{total}} = {{f.lap.like}}
$P(\text{love}\mid\text{I})$ = {{plusOne.love}} / {{total}} = {{f.lap.love}}
$P(\text{AI}\mid\text{I})$ = {{plusOne.ai}} / {{total}} = {{f.lap.ai}}`,
        why: "AI now has a small positive probability, taken from like and love.",
      },
      {
        ask: T`Part 2: with $k$ = {{kSmall}}, find $P(\text{like}\mid\text{I})$ and $P(\text{AI}\mid\text{I})$ by add-k smoothing.`,
        label: "Try a smaller k",
        formula: T`P_k(w_n\mid w_{n-1})
=\dfrac{C(w_{n-1}\,w_n)+k}{C(w_{n-1})+kV}`,
        inWords: "add k to the pair count and k times V to the history count; a small k takes less from the seen pairs.",
        calc: T`$k$ = {{kSmall}}, so $C(\text{I})$ + $kV$ = {{C}} + {{kSmall}}·{{V}} = {{addkDen}}
like: ({{count.like}} + {{kSmall}}) / {{addkDen}} = {{f.addk.like}}
AI: ({{count.ai}} + {{kSmall}}) / {{addkDen}} = {{f.addk.ai}}`,
        why: "Add-one gives AI {{f.lap.ai}} but cuts like from {{f.mle.like}} to {{f.lap.like}}; at this k, like keeps {{f.addk.like}}, close to {{f.mle.like}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Count the pairs that start with I: like {{count.like}} and love {{count.love}}; the other words {{count.ai}} each." },
      { caption: "Add 1 to every count, the zeros too: like becomes {{plusOne.like}}, love {{plusOne.love}} and AI {{plusOne.ai}}." },
      { caption: "Each of the {{V}} words gained 1, so the history count {{C}} grows by {{V}} to {{total}}." },
      { caption: "Divide each new count by {{total}}: like {{f.lap.like}}, love {{f.lap.love}} and AI, never seen, {{f.lap.ai}}." },
      { caption: "Add the row up: {{f.rowSum}}. It is still one, so V and the counts are right." },
    ],
  },
  check: [
    {
      q: "The counts are cat {{uniCounts.0}}, dog {{uniCounts.1}} and bird {{uniCounts.2}}, with a total of {{uniTotal}}. With Laplace smoothing, what is the probability of bird?",
      options: ["{{f.uniMle.2}}", "{{f.uniPlusOneDen}}", "{{f.uniLap.2}}", "{{f.uniNoDen}}"],
      answer: 2,
      why: [
        "Not correct: {{f.uniMle.2}} is the unsmoothed share, bird's count over the total {{uniTotal}}. Laplace raises the count by 1 and the total by V first.",
        "Not correct: {{f.uniPlusOneDen}} adds only 1 to the total. Every one of the {{uniV}} words gained 1, so the total must grow by {{uniV}}.",
        "Correct: bird's count becomes {{uniPlus.2}} and the total becomes {{uniTotal}} + {{uniV}} = {{uniDen}}, so bird gets {{f.uniLap.2}}.",
        "Not correct: {{f.uniNoDen}} raises the count but leaves the total at {{uniTotal}}. Shares like that add up to more than 1.",
      ],
    },
    {
      q: "Add-one smoothing adds 1 to each of the {{V}} counts after a history word. Why does the history count grow by {{V}} and not by 1?",
      options: [
        "Each of the {{V}} next words gained 1, so the total gains {{V}} and the shares still add to 1.",
        "{{V}} counts the words in the sentence being scored, so longer sentences need a bigger total.",
        "Adding {{V}} to the total is what gives an unseen pair a positive count in the numerator.",
        "Only the never-seen words need extra, so the total grows by their number, {{unseenPairs}}.",
      ],
      answer: 0,
      why: [
        "Correct: all {{V}} counts rose by 1, so the new counts add up to {{C}} + {{V}} = {{total}}, and dividing by that total keeps the row at 1.",
        "Not correct: V is the number of distinct words in the vocabulary, here {{V}}, not the length of any sentence.",
        "Not correct: the unseen pair gets its positive count from the 1 added to the numerator. The total only keeps the shares adding to 1.",
        "Not correct: the seen words gained 1 as well, so all {{V}} counts rose. Adding only {{unseenPairs}} would make the row add up to {{f.unseenDenSum}}.",
      ],
    },
    {
      q: "The same row is smoothed with k = {{kSmall}} instead of k = 1. Compared with Laplace, what happens to AI, never seen after I, and to like?",
      options: [
        "AI gets more than under Laplace, and like keeps less of its unsmoothed share.",
        "AI gets the same as under Laplace, because any positive k adds one full count.",
        "AI still gets {{f.mle.ai}}, because a k below 1 is too small to count.",
        "AI gets less than under Laplace, and like keeps more of its unsmoothed share.",
      ],
      answer: 3,
      why: [
        "Not correct: with k = {{kSmall}} AI gets {{f.addk.ai}}, less than the {{f.lap.ai}} Laplace gave it, and like keeps {{f.addk.like}}, more than {{f.lap.like}}.",
        "Not correct: k is the amount added, so k = {{kSmall}} adds only {{kSmall}} of a count and AI gets {{f.addk.ai}}, not {{f.lap.ai}}.",
        "Not correct: any k above 0 gives AI a positive probability. Here it is {{f.addk.ai}}, not {{f.mle.ai}}.",
        "Correct: a smaller k adds less to every count, so AI gets {{f.addk.ai}} instead of {{f.lap.ai}} and like keeps {{f.addk.like}} instead of {{f.lap.like}}.",
      ],
    },
    {
      q: "A vocabulary has {{bigV}} words and the history I is followed by only {{seen}} of them. What does add-one smoothing do to that row?",
      options: [
        "It leaves the seen pairs almost unchanged, because adding 1 is tiny next to {{bigV}} words.",
        "Almost all the row's probability moves to never-seen words; the seen pairs keep very little.",
        "The row adds up to more than 1, because {{bigV}} words each gained a count.",
        "It gives the never-seen words probability 0 again, because their counts stay too small.",
      ],
      answer: 1,
      why: [
        "Not correct: the history count is only {{C}}, so adding 1 to {{bigV}} words is large by comparison. Like falls from {{f.mle.like}} to {{f.bigLike}}.",
        "Correct: the never-seen words each get a count of 1 and the total is only {{C}} + {{bigV}} = {{bigDen}}, so together they take {{f.bigUnseen}} of the row.",
        "Not correct: the total grows by {{bigV}} as well, so the row still adds up to 1.",
        "Not correct: every count rose by 1, so a never-seen word is no longer 0. Together they hold {{f.bigUnseen}} of the row.",
      ],
    },
    {
      q: "Three words have counts {{input.counts.0}}, {{input.counts.1}} and {{input.counts.2}}. With Laplace smoothing, what is the probability of the word whose count is {{input.counts.2}}?",
      compute: true,
      options: [
        "The raw count over the larger total",
        "The count plus one over the total plus V",
        "The count plus one over the total plus one",
        "The count plus one over the unchanged total",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.noPlusOne}} divides the raw count by the larger total {{alt.den}} but forgets to add 1 to the count.",
        "Correct: the count becomes {{alt.plus}} and the total becomes {{alt.total}} + {{alt.V}} = {{alt.den}}, so the word gets {{f.alt.right}}.",
        "Not correct: {{f.alt.denPlusOne}} adds only 1 to the total. Every one of the {{alt.V}} words gained 1, so the total must grow by {{alt.V}}.",
        "Not correct: {{f.alt.noV}} adds 1 to the count but leaves the total at {{alt.total}}. Shares like that add up to more than 1.",
      ],
    },
  ],
  data: {
    unigram: { counts: [4, 3, 1], words: ["cat", "dog", "bird"] },
    bigram: { sentences: ["I like NLP", "I like AI", "I love NLP"], boundary: false, history: "i", words: ["like", "love", "ai"] },
    ks: [0, 0.1, 1],
    computed: {
      unsmoothed: "addK([4,3,1], 0): [0.5, 0.375, 0.125]",
      laplace: "addK([4,3,1], 1): [0.4545, 0.3636, 0.1818]",
      mleRow: "bigramProb(model, 'i', w, 0): like 0.6667, love 0.3333, ai 0",
      laplaceRow: "bigramProb(model, 'i', w, 1): like 0.375, love 0.25, ai 0.125",
      addKRow: "bigramProb(model, 'i', w, 0.1): like 0.6, love 0.3143, ai 0.0286",
      rowSum: "bigramRow(model, 'i', 1) summed: 1",
      unseenMass: "unseenMass(model, 'i', 1): 0.375",
      V: "model.V: 5",
    },
  },
};
