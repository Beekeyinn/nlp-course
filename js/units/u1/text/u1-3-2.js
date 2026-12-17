// 1.3.2 Viterbi. Wording copied from js/modules/preprocessing/text.js, split into beats only.
const T = String.raw;

// Step formula for the second and third word: the recursion split into rows so each fits the 320px panel.
const RECURSION = T`\delta_t(j)=\max_i[\delta_{t-1}(i)\,a_{ij}]
\quad\times\,b_j(w_t)
\psi_t(j)=\arg\max_i
\quad[\delta_{t-1}(i)\,a_{ij}]`;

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
      symbols: [
        { sym: "$\\delta_t(j)$", means: "best score of any tag path ending in tag j at word t" },
        { sym: "$\\delta_1(j)$", means: "the same score at the first word: only the start and the emission count" },
        { sym: "$j$", means: "the tag being scored at the current word" },
        { sym: "$i$", means: "a possible tag at the previous word" },
        { sym: "$t$", means: "word position in the sentence" },
        { sym: "$t-1$", means: "the previous word position" },
        { sym: "$\\pi_j$", means: "probability of starting with tag j" },
        { sym: "$b_j(w_t)$", means: "emission: probability that tag j produces word w_t" },
        { sym: "$w_1$", means: "the first word of the sentence" },
        { sym: "$a_{ij}$", means: "transition: probability of moving from tag i to tag j" },
        { sym: "$\\max_i$", means: "take the largest value over all tags i" },
        { sym: "$\\psi_t(j)$", means: "back-pointer: the best previous tag for tag j at word t" },
        { sym: "$\\arg\\max_i$", means: "the tag i that gives the largest value" },
      ],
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
      symbols: [
        { sym: "$\\hat t_T$", means: "chosen tag for the last word" },
        { sym: "$\\hat t_{t-1}$", means: "chosen tag for the word before position t" },
        { sym: "$\\arg\\max_j$", means: "the tag j that gives the largest value" },
        { sym: "$\\delta_T(j)$", means: "best path score ending in tag j at the last word" },
        { sym: "$\\psi_t$", means: "back-pointer table: best previous tag for each tag" },
        { sym: "$T$", means: "number of words in the sentence" },
      ],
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
      symbols: [
        { sym: "$N$", means: "number of possible tags" },
        { sym: "$T$", means: "number of words in the sentence" },
        { sym: "$N^{T}$", means: "number of tag paths a brute-force search must check" },
        { sym: "$T\\,N^{2}$", means: "steps Viterbi needs: N tags times N earlier tags at each of T words" },
      ],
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
      symbols: [
        { sym: "$\\ln$", means: "natural logarithm" },
        { sym: "$\\ln\\delta_t(j)$", means: "log of the best path score ending in tag j at word t" },
        { sym: "$\\max_i$", means: "take the largest value over all tags i" },
        { sym: "$a_{ij}$", means: "transition: probability of moving from tag i to tag j" },
        { sym: "$b_j(w_t)$", means: "emission: probability that tag j produces word w_t" },
        { sym: "$t-1$", means: "the previous word position" },
      ],
      figure: "Product of repeated 0.1 shrinking to 0 next to the running sum of logs reaching -921.0.",
    },
  ],
  // New site fields (old site ignores them). {{x}} fills from app/src/subjects/u1-3-2.js.
  intuition: {
    text: T`With {{nTags}} tags, a {{T}}-word sentence has {{paths}} possible tag chains, and Viterbi takes {{steps}} steps: a tie. Every extra word multiplies the chains by {{nTags}} but adds only {{perWord}} steps. At {{longT}} words that is {{c.pathsLong}} chains against {{stepsLong}} steps. Move the length below and watch the two counts part ways.`,
    figure: "Slider and number box for the sentence length T from 1 to 10, with N = 3 tags. A log-scale line chart plots the brute-force chain count (dashed line, round markers) and the Viterbi step count (solid line, square markers) against T; the lines meet at T = 3. The counts at the chosen T are printed beside the markers and under the chart, and a table lists every length.",
  },
  workItOut: {
    kind: "calc",
    question: T`A tagger has the tags {{s.tagList}}; step 1 lists its start, transition and emission probabilities. Tag the sentence {{s.sentence}}: fill the trellis column by column, keeping only the best way into each tag, and give the largest score in the last column, to four decimals, with its tag. A tag that cannot emit a word scores 0. Two more parts follow.`,
    steps: [
      {
        label: "Write down the sentence and the model",
        calc: T`Words: {{s.sentence}}   Tags: {{s.tagList}}
Start $\pi$ = [{{pi.0}}, {{pi.1}}, {{pi.2}}] for {{s.tagList}}
Transitions $a_{ij}$ from PRP, VB, NN in turn to PRP, VB, NN:
[{{s.A.0}}], [{{s.A.1}}], [{{s.A.2}}]
Emissions $b_j$ of {{s.vocab}} for PRP, VB, NN in turn:
[{{s.B.0}}], [{{s.B.1}}], [{{s.B.2}}]`,
        why: "The tags are hidden, so every word is scored against every tag.",
      },
      {
        label: "First word: start times emission",
        formula: T`\delta_1(j)=\pi_j\,b_j(w_1)`,
        inWords: "the chance of starting in tag j times the chance that tag j gives the first word.",
        calc: T`$\delta_1$(PRP) = {{pi.0}} × {{B.0.0}} = {{f.delta.0.0}}
$\delta_1$(VB) = {{pi.1}} × {{B.1.0}} = {{f.delta.0.1}}
$\delta_1$(NN) = {{pi.2}} × {{B.2.0}} = {{f.delta.0.2}}`,
        why: "Only PRP can emit the first word, so the other tags start at zero.",
      },
      {
        label: "Second word: keep the best way into each tag",
        formula: RECURSION,
        inWords: "the best earlier score times its transition into tag j, times the emission of the word; ψ names the earlier tag that won.",
        calc: T`VB: candidates {{f.candidates.0.1.0}}, {{f.candidates.0.1.1}}, {{f.candidates.0.1.2}} from PRP, VB, NN
keep the largest: {{s.win.0.1}}
$\delta_2$(VB) = {{f.pick.0.1}} × {{B.1.1}} = {{f.delta.1.1}}
NN: candidates {{f.candidates.0.2.0}}, {{f.candidates.0.2.1}}, {{f.candidates.0.2.2}} from PRP, VB, NN
keep the largest: {{s.win.0.2}}
$\delta_2$(NN) = {{f.pick.0.2}} × {{B.2.1}} = {{f.delta.1.2}}
PRP emits the second word with chance {{B.0.1}}, so $\delta_2$(PRP) = {{f.delta.1.0}}`,
        why: "Only the best candidate survives: a chain through a weaker earlier tag is always beaten, so one number per tag is enough.",
      },
      {
        label: "Third word: the same again",
        formula: RECURSION,
        inWords: "the same rule on the next column, using the scores just found for the second word.",
        calc: T`VB: candidates {{f.candidates.1.1.0}}, {{f.candidates.1.1.1}}, {{f.candidates.1.1.2}} from PRP, VB, NN
keep the largest: {{s.win.1.1}}
$\delta_3$(VB) = {{f.pick.1.1}} × {{B.1.2}} = {{f.delta.2.1}}
NN: candidates {{f.candidates.1.2.0}}, {{f.candidates.1.2.1}}, {{f.candidates.1.2.2}} from PRP, VB, NN
keep the largest: {{s.win.1.2}}
$\delta_3$(NN) = {{f.pick.1.2}} × {{B.2.2}} = {{f.delta.2.2}}
PRP emits the third word with chance {{B.0.2}}, so $\delta_3$(PRP) = {{f.delta.2.0}}`,
        why: "The work per word stays the same however long the sentence is, because older columns are never looked at again.",
      },
      {
        label: "Pick the best last tag",
        formula: T`\hat t_T=\arg\max_j\delta_T(j)`,
        inWords: "the tag with the largest score in the last column ends the best chain.",
        calc: T`$\max_j\delta_3(j)$ = max({{f.delta.2.0}}, {{f.delta.2.1}}, {{f.delta.2.2}}) = {{f.bestProb}}
The best chain ends in {{s.last}}.`,
        why: "The last column only says which tag ends the best chain.",
      },
      {
        ask: "Part 2: follow the back-pointers and name the tag of each word.",
        label: "Follow the back-pointers",
        formula: T`\hat t_{t-1}=\psi_t(\hat t_t)`,
        inWords: "the back-pointer of the chosen tag at word t gives the chosen tag at the word before it.",
        calc: T`Last word is {{s.path.2}}; its back-pointer names {{s.path.1}} for the middle word
Middle word is {{s.path.1}}; its back-pointer names {{s.path.0}} for the first word
Tags in reading order: {{s.tagLine}}`,
        why: "A middle word's own best tag counts only if a back-pointer leads to it.",
      },
      {
        ask: "Part 3: score every chain and compare the work with Viterbi's steps, for this sentence and for {{longT}} words.",
        label: "Check against every chain",
        formula: T`\text{brute force}=N^{T}\qquad \text{Viterbi}=T\,N^{2}`,
        inWords: "brute force scores N to the power T chains; Viterbi needs T times N squared steps.",
        calc: T`$N$ = {{nTags}} tags, $T$ = {{T}} words
All {{paths}} chains scored: the largest is {{f.bruteBest}}, for {{s.bruteTags}}
$N^T$ = {{nTags}} to the power {{T}} = {{paths}} chains
$T N^2$ = {{T}} × {{nTags}} × {{nTags}} = {{steps}} steps, and Viterbi found the same chain
At {{longT}} words: {{c.pathsLong}} chains against {{stepsLong}} steps`,
        why: "Both methods agree here and tie at this length; only Viterbi stays affordable as the sentence grows.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The trellis has a column for each of the {{T}} words and a row for each of the {{nTags}} tags: {{cells}} cells, none filled yet." },
      { caption: "First word: start times emission gives {{f.delta.0.0}} for {{s.tags.0}} and zero for the other tags." },
      { caption: "Second word: each tag keeps its best way in, so {{s.tags.1}} gets {{f.delta.1.1}} and {{s.tags.2}} gets {{f.delta.1.2}}, both from {{s.from.1.1}}." },
      { caption: "Third word: {{s.tags.1}} gets {{f.delta.2.1}} and {{s.tags.2}} gets {{f.delta.2.2}}, both from {{s.from.2.1}}." },
      { caption: "The largest score in the last column is {{f.bestProb}}, in {{s.last}}: the best chain ends there." },
      { caption: "Follow the back-pointers from {{s.path.2}} to {{s.path.1}} to {{s.path.0}}: the tags are {{s.tagLine}}." },
    ],
  },
  check: [
    {
      q: "A sentence has T = {{longT}} words and the tagger has N = {{nTags}} tags. About how many steps does Viterbi take, and how many chains would brute force score?",
      options: [
        "{{stepsLinear}} steps and {{c.pathsLong}} chains",
        "{{c.pathsLong}} steps and {{stepsLong}} chains",
        "{{stepsLong}} steps and {{c.pathsLong}} chains",
        "{{stepsLong}} steps and {{c.pathsFlipped}} chains",
      ],
      answer: 2,
      why: [
        T`Not correct: {{stepsLinear}} is T times N. Every column needs N tags times N earlier tags, so the steps are $T N^2$, not T N.`,
        T`Not correct: these are swapped. The exponential count $N^T$ belongs to brute force, and Viterbi takes the small one.`,
        T`Correct: Viterbi takes about $T N^2$ = {{stepsLong}} steps, while brute force scores $N^T$ = {{c.pathsLong}} chains.`,
        T`Not correct: {{c.pathsFlipped}} is $T^N$ with base and exponent swapped. Each of the T words picks one of N tags, so the chains number $N^T$.`,
      ],
    },
    {
      q: T`In the Viterbi trellis, what does the number $\delta_t(j)$ in the cell for word t and tag j stand for?`,
      options: [
        "The best score of any tag chain that ends in tag j at word t.",
        "The chance that tag j produces word t, read from the emission table.",
        "The total score of all tag chains that end in tag j at word t, added up.",
        "The chance of moving from the previous word's tag into tag j.",
      ],
      answer: 0,
      why: [
        "Correct: the cell holds a maximum over the earlier tags, so it is the best score among all chains that end in tag j at word t.",
        T`Not correct: that is the emission $b_j(w_t)$, which is only one factor of the cell's score.`,
        "Not correct: adding the scores of all chains is the forward algorithm. Viterbi takes the maximum instead.",
        T`Not correct: that is a transition $a_{ij}$, another factor of the score, not the cell's value.`,
      ],
    },
    {
      q: "At the third word, tag VB can be reached from PRP, VB and NN with candidate scores {{f.candidates.1.1.0}}, {{f.candidates.1.1.1}} and {{f.candidates.1.1.2}}. What does Viterbi keep before it multiplies by the emission?",
      options: [
        "The sum of the three, {{f.candSum}}, as the total score of the cell",
        "All three candidates, one per earlier tag, to compare again later",
        "The one from PRP, {{f.candidates.1.1.0}}, as PRP has the largest transition into VB",
        "Only the largest candidate, {{f.pick.1.1}}, and a back-pointer to {{s.from.2.1}}",
      ],
      answer: 3,
      why: [
        "Not correct: adding the candidates gives a total over chains, as the forward algorithm does. Viterbi keeps one best chain.",
        "Not correct: keeping all three would bring back the growth in chains. Viterbi drops the losers at once.",
        "Not correct: the winner depends on the earlier score times the transition, not on the transition alone. The PRP candidate is {{f.candidates.1.1.0}}.",
        "Correct: the largest candidate is {{f.pick.1.1}}, from {{s.from.2.1}}; the back-pointer remembers where it came from.",
      ],
    },
    {
      q: "In the Viterbi table the best score in the last column belongs to the tag {{s.last}}. What does that tell you?",
      options: [
        "{{s.last}} is the best tag for every word of the sentence, not just the last.",
        "The best chain ends in {{s.last}}; the back-pointers give the tags before it.",
        "The sentence has just one {{s.last}} word, and it is the last word.",
        "Every chain that ends in another tag has a score of zero, so only {{s.last}} counts.",
      ],
      answer: 1,
      why: [
        "Not correct: the last column fixes only the final tag. The earlier tags come from the back-pointers and can differ from each word's own best tag.",
        "Correct: the last column picks only the final tag; following the back-pointers recovers the tags before it.",
        "Not correct: the tag says nothing about how many words carry it; {{s.last}} may appear at several words.",
        "Not correct: chains that end in other tags can still have non-zero scores; they simply score less than the {{s.last}} chain.",
      ],
    },
    {
      q: "Using the same tables as the worked example, Viterbi tags the sentence {{input.words}}. What probability does the best tag chain get?",
      compute: true,
      options: [
        "The NN entry of the last column",
        "The largest entry of the last column",
        "The sum over every tag chain",
        "The best candidate before the last emission",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.lastNN}} is the NN entry of the last column. Viterbi takes the largest entry, which is the VB entry {{f.alt.lastVB}}.",
        "Correct: the last column is [{{f.alt.lastPRP}}, {{f.alt.lastVB}}, {{f.alt.lastNN}}] for PRP, VB, NN, and its largest entry, {{f.alt.best}}, is the score of the best chain.",
        "Not correct: {{f.alt.forward}} adds the scores of all {{alt.paths}} chains, which is the forward algorithm. Viterbi keeps only the largest.",
        "Not correct: {{f.alt.noEmission}} is the best candidate before the last word's emission. Multiplying by the emission {{B.1.3}} gives {{f.alt.best}}.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain the Viterbi algorithm for part-of-speech tagging with a hidden Markov model, and compute the best tag sequence for a sentence. (10 marks)",
      parts: [
        {
          ask: T`Explain how the Viterbi algorithm tags a sentence with a hidden Markov model: what the hidden states are, what $\delta$ and $\psi$ store, and why it beats listing every tag chain.`,
          marks: 4,
          answer: T`The tags are the hidden states: each tag emits a word, and a tag depends only on the previous tag. $\delta_t(j)$ is the best score of any chain that ends in tag j at word t: the best earlier tag's score times the transition, times the emission of the word. $\psi_t(j)$ remembers which earlier tag won. After the last word take the largest $\delta$, then follow $\psi$ backwards. Listing every chain scores $N^T$ chains; Viterbi takes about $T N^2$ steps. For {{T}} words these are {{paths}} and {{steps}}, but at {{longT}} words they are {{c.pathsLong}} and {{stepsLong}}.`,
        },
        {
          ask: T`Tags PRP, VB, NN. Start probabilities [{{s.pi}}]. Transitions, from PRP, VB, NN in turn to PRP, VB, NN: [{{s.A.0}}], [{{s.A.1}}], [{{s.A.2}}]. Emissions of {{s.vocab}}: PRP [{{s.B.0}}], VB [{{s.B.1}}], NN [{{s.B.2}}]. For the sentence {{s.sentence}}, fill the trellis. Give the last column for PRP, VB, NN, then the probability of the best chain.`,
          marks: 3,
          answer: "Column 1: [{{f.delta.0.0}}, {{f.delta.0.1}}, {{f.delta.0.2}}]. Column 2: [{{f.delta.1.0}}, {{f.delta.1.1}}, {{f.delta.1.2}}]. Column 3: [{{f.delta.2.0}}, {{f.delta.2.1}}, {{f.delta.2.2}}]. The largest is {{f.bestProb}}, in {{s.last}}.",
          check: {
            label: "Last column for PRP, VB, NN, then the best probability (4 numbers)",
            expectedKey: "examLast",
            tol: 1e-4,
            steps: [
              "First word: only PRP can emit it, so column 1 is [{{f.delta.0.0}}, {{f.delta.0.1}}, {{f.delta.0.2}}].",
              "Second word: keep the best way into each tag, then multiply by the emission. Column 2 is [{{f.delta.1.0}}, {{f.delta.1.1}}, {{f.delta.1.2}}].",
              "Third word: the same step on column 2 gives [{{f.delta.2.0}}, {{f.delta.2.1}}, {{f.delta.2.2}}].",
            ],
          },
        },
        {
          ask: "With the same tables, which tag does each word get? Answer 1 for PRP, 2 for VB and 3 for NN.",
          marks: 3,
          answer: "{{s.path.2}} at the last word came from {{s.path.1}} at the middle word, which came from {{s.path.0}} at the first word. The tags are {{s.tagLine}}.",
          check: {
            label: "Tag number for each of the three words (3 numbers)",
            expectedKey: "examTags",
            steps: ["Start at the largest entry of the last column, then follow each back-pointer to the word before."],
          },
        },
      ],
    },
    {
      prompt: "Explain why Viterbi keeps one best path per tag instead of listing every path, then run it on a longer sentence. (10 marks)",
      parts: [
        {
          ask: "Explain why Viterbi keeps only one best path into each tag at each word, and why dropping the others cannot lose the best chain.",
          marks: 4,
          answer: T`A tag depends only on the previous tag, so how a chain continues after tag j at word t does not depend on how it got there. Among all chains into the same cell only the best one can be part of the best overall chain, so the rest can be dropped. That turns $N^T$ chains into about $T N^2$ steps: for {{varT}} words, {{varPaths}} chains against {{varSteps}} steps. A back-pointer per cell recovers the chain.`,
        },
        {
          ask: "Use the same tables for the four-word sentence {{s.varSentence}}. Give the last column for PRP, VB, NN, then the probability of the best chain.",
          marks: 3,
          answer: "Column 3 is [{{f.delta.2.0}}, {{f.delta.2.1}}, {{f.delta.2.2}}]. Column 4 is [{{f.varDelta.3.0}}, {{s.varLastVB}}, {{s.varLastNN}}]. The largest is {{s.varBestText}}, in VB.",
          check: {
            label: "Last column for PRP, VB, NN, then the best probability (4 numbers)",
            expectedKey: "varLast",
            tol: 1e-4,
            steps: [
              "The first three columns are the same as for the three-word sentence.",
              "Fourth word: the candidates into VB are {{f.varCand.0}}, {{f.varCand.1}} and {{f.varCand.2}}, so keep the largest and multiply by the emission {{B.1.3}}.",
            ],
          },
        },
        {
          ask: "Which tag does each word get? Answer 1 for PRP, 2 for VB and 3 for NN.",
          marks: 3,
          answer: "VB at the last word keeps the candidate {{f.varCand.2}} from NN, which beats {{f.varCand.1}} from VB. So the tags are {{s.varTagLine}}. The third word is NN although VB scored higher at that word: the best tag at a word is not the best chain.",
          check: {
            label: "Tag number for each of the four words (4 numbers)",
            expectedKey: "varTags",
            steps: ["Start at the largest entry of the last column, then follow each back-pointer to the word before."],
          },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain the Viterbi algorithm for part-of-speech tagging with a hidden Markov model, and compute the best tag sequence for the sentence {{s.sentence}}. Start probabilities for PRP, VB, NN: [{{s.pi}}]. Transitions from PRP, VB, NN in turn: [{{s.A.0}}], [{{s.A.1}}], [{{s.A.2}}]. Emissions of {{s.vocab}}: PRP [{{s.B.0}}], VB [{{s.B.1}}], NN [{{s.B.2}}].",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Part-of-speech tagging gives each word a tag. An HMM treats the tags as hidden states that follow a Markov chain (a tag depends only on the previous tag), and each tag emits a word. The Viterbi algorithm finds the single most probable tag sequence by dynamic programming.",
        earn: "1 mark for tags as hidden states with transition and emission probabilities. 1 mark for Viterbi finding the most probable sequence.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\delta_1(j)=\pi_j\,b_j(w_1),
\delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t),
\psi_t(j)=\arg\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]`,
        inWords: "the best score of any chain that ends in tag j at word t is the best earlier tag times the transition, times the emission; ψ remembers which earlier tag won.",
        answer: T`Start with $\delta_1(j)=\pi_j\,b_j(w_1)$. Then $\delta_t(j)=\max_i[\delta_{t-1}(i)\,a_{ij}]\,b_j(w_t)$ and $\psi_t(j)$ is the $i$ that wins the maximum.`,
        earn: "1 mark for the start and the max recursion. 1 mark for the back-pointer and the final argmax.",
      },
      {
        name: "Why Viterbi",
        marks: 3,
        answer:
          T`Trying every chain costs $N^T$ = {{paths}} chains here and explodes with length. Viterbi keeps only the best path into each (word, tag) cell, so it takes about $T N^2$ = {{steps}} steps. At {{T}} words the two counts happen to match; at {{longT}} words they are {{c.pathsLong}} chains against {{stepsLong}} steps. Viterbi takes a maximum, not a sum (the forward algorithm sums and gives the total probability of the words), and back-pointers recover the chain. For long sentences use log probabilities to avoid underflow.`,
        earn: "1 mark for exponential brute force against polynomial dynamic programming. 1 mark for max with back-pointers, not sum. 1 mark for log space or the Markov assumption.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Words: {{s.sentence}}. Column 1: [{{f.delta.0.0}}, {{f.delta.0.1}}, {{f.delta.0.2}}]. Column 2: [{{f.delta.1.0}}, {{f.delta.1.1}}, {{f.delta.1.2}}]. Column 3: [{{f.delta.2.0}}, {{f.delta.2.1}}, {{f.delta.2.2}}]. The largest is {{f.bestProb}}, in {{s.last}}. Following the back-pointers gives {{s.tagLine}}.",
        earn: "1 mark for the trellis columns. 1 mark for the best probability and the tag sequence.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: T`The best tag sequence is {{s.tagLine}} with probability {{f.bestProb}}. Viterbi finds it in about $T N^2$ steps instead of $N^T$ chains, a saving that grows with sentence length.`,
        earn: "1 mark for the answer stated with the saving.",
      },
    ],
    mistakes: [
      "Adding instead of taking the maximum in the recursion. That is the forward algorithm, not Viterbi.",
      T`Leaving out the emission term $b_j(w_t)$, or using it at the wrong word.`,
      "Picking the best tag for each word on its own. Start from the best last cell and follow the back-pointers.",
      "Starting with a transition from nothing. The first column uses the start probabilities.",
      "Multiplying many small probabilities without logs on long sentences.",
    ],
  },
};
