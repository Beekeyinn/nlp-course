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
      symbols: [
        { sym: "$V$", means: "vocabulary size, number of distinct words" },
        { sym: "$d$", means: "width of each word vector" },
        { sym: "$k$", means: "number of random negative words sampled" },
        { sym: "$\\approx$", means: "approximately equal, the rough cost" },
      ],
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
          text: "A sampled negative must never be the true context word, so a correct sampler skips that draw. Giving a negative label 1 undoes the learning.",
        },
        {
          lead: "k is the number of negatives per positive.",
          text: "The loss has 1 positive term and k negative terms, so k + 1 sigmoids in all. Typical choices are k = 5 to 20 for a small corpus and k = 2 to 5 for a large one.",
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
      formula: T`J=-\ln\sigma(\mathbf u_c\!\cdot\!\mathbf e)
\;-\;\sum_{j=1}^{k}\ln\sigma(-\mathbf u_{n_j}\!\cdot\!\mathbf e)
\sigma(x)=\dfrac{1}{1+\exp(-x)}`,
      inWords: "reward a high score on the true context word and a low score on each random word.",
      symbols: [
        { sym: "$J$", means: "the training loss for one example" },
        { sym: "$\\sigma(x)$", means: "sigmoid: squashes any score into a probability between zero and one" },
        { sym: "$x$", means: "the score fed into the sigmoid" },
        { sym: "$\\exp$", means: "the exponential function: e raised to the power of its argument" },
        { sym: "$\\ln$", means: "natural logarithm" },
        { sym: "$\\mathbf u_c$", means: "output vector of the true context word" },
        { sym: "$\\mathbf e$", means: "vector of the centre word" },
        { sym: "$\\cdot$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$\\sum_{j=1}^{k}$", means: "add up the term for each of the sampled negatives" },
        { sym: "$\\mathbf u_{n_j}$", means: "output vector of the j-th negative word" },
        { sym: "$k$", means: "number of random negative words sampled" },
      ],
      figure: "A sigmoid curve with the positive score marked on the right half and the negative score on the left half; loss bars shrink as the points move to their correct side.",
    },
    {
      label: "Worked update",
      points: [
        "Take e = [1, 0.5], positive u+ = [0.5, 1], negative u- = [-1, 0.5].",
        "Scores: 1 and -0.75. Probabilities: 0.7311 and 0.3208. Loss 0.7001.",
        "The gradient on e is [-0.4553, -0.1085].",
        "With learning rate 0.5 the centre vector moves to [1.2276, 0.5543]. The two word vectors move too, and the loss falls to 0.4915.",
      ],
      formula: T`p_{+}=\sigma(\mathbf e\cdot\mathbf u^{+})\qquad p_{-}=\sigma(\mathbf e\cdot\mathbf u^{-})\qquad g_{+}=p_{+}-1\qquad g_{-}=p_{-}
\nabla_{\mathbf e}J=g_{+}\mathbf u^{+}+g_{-}\mathbf u^{-}\qquad\mathbf e'=\mathbf e-\eta\,\nabla_{\mathbf e}J\qquad\mathbf u'=\mathbf u-\eta\,g\,\mathbf e`,
      inWords: "each word's error is its probability minus its label; every vector then steps against its gradient, scaled by the learning rate.",
      symbols: [
        { sym: "$\\mathbf u^{+}, \\mathbf u^{-}$", means: "vector of the real context word (u_c above) and of the random word" },
        { sym: "$p_{+}, p_{-}$", means: "probability that the real pair and the random pair are real" },
        { sym: "$g_{+}, g_{-}$", means: "error of each word: its probability minus its label" },
        { sym: "$\\nabla_{\\mathbf e}J$", means: "gradient of the loss with respect to the centre vector" },
        { sym: "$\\eta$", means: "learning rate, the size of each step" },
        { sym: "$\\mathbf e', \\mathbf u'$", means: "the centre vector and a word vector after the step" },
        { sym: "$g$", means: "the error of the word whose vector is being updated" },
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
      symbols: [
        { sym: "$P_n(w)$", means: "chance of drawing word w as a negative" },
        { sym: "$U(w)$", means: "unigram count of word w" },
        { sym: "$U(v)$", means: "unigram count of any word v" },
        { sym: "$\\sum_{v}$", means: "add up over every word v in the vocabulary" },
      ],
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
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-4-3.js.
  intuition: {
    text: "A real pair should score high and a random pair low. The centre vector is [{{e.0}}, {{e.1}}]. The real word scores {{f.scores.0}}, and the sigmoid turns that into {{f.probs.0}}. The random word scores {{f.scores.1}}, which becomes {{f.probs.1}}. The loss is {{f.loss}}. Change a number and watch both probabilities move: the loss falls as the real one nears 1 and the random one nears 0.",
    figure:
      "Six sliders in three groups (centre vector, real word, random word), two numbers each. A table below gives, for the real pair and the random pair, the score, the probability that the pair is real as a bar with its number, and the loss term, then the total loss. Everything updates as a slider moves.",
  },
  workItOut: {
    kind: "calc",
    question: T`A centre word has the vector $\mathbf e$ = [{{e.0}}, {{e.1}}]. A real context word has $\mathbf u^{+}$ = [{{uPos.0}}, {{uPos.1}}] with label 1, and a random word has $\mathbf u^{-}$ = [{{uNeg.0}}, {{uNeg.1}}] with label 0. Find the two scores, their sigmoid probabilities and the loss $J$ to four decimals. Keep full precision until the end, so $J=-\ln p_{+}-\ln(1-p_{-})$. Further parts follow.`,
    steps: [
      {
        label: "Set up one real word and one random word",
        calc: T`$\mathbf e$ = [{{e.0}}, {{e.1}}]   learning rate = {{lr}}
$\mathbf u^{+}$ = [{{uPos.0}}, {{uPos.1}}]   label 1
$\mathbf u^{-}$ = [{{uNeg.0}}, {{uNeg.1}}]   label 0`,
        why: "The real context word gets label 1 and the randomly drawn word gets label 0.",
      },
      {
        label: "Score each pair",
        formula: T`\mathbf e\cdot\mathbf u^{+}\qquad\mathbf e\cdot\mathbf u^{-}`,
        inWords: "multiply the centre vector and the word vector entry by entry, then add the products.",
        calc: T`$\mathbf e\cdot\mathbf u^{+}$ = {{e.0}}·({{uPos.0}}) + {{e.1}}·({{uPos.1}}) = {{f.scores.0}}
$\mathbf e\cdot\mathbf u^{-}$ = {{e.0}}·({{uNeg.0}}) + {{e.1}}·({{uNeg.1}}) = {{f.scores.1}}`,
        why: "A bigger score means the two words look more alike.",
      },
      {
        label: "Turn each score into a probability",
        formula: T`p_{+}=\sigma(\mathbf e\cdot\mathbf u^{+})\qquad p_{-}=\sigma(\mathbf e\cdot\mathbf u^{-})`,
        inWords: "put each score through the sigmoid to get the probability that the pair is real.",
        calc: T`$\sigma$({{f.scores.0}}) = {{f.probs.0}}
$\sigma$({{f.scores.1}}) = {{f.probs.1}}`,
        why: "The sigmoid squeezes any score into a probability that the pair is real.",
      },
      {
        label: "Add the two loss terms",
        formula: T`J=-\ln p_{+}-\ln(1-p_{-})`,
        inWords: "the real word costs the surprise of its probability; the random word costs the surprise of not being real.",
        calc: T`$-\ln$ {{f.probs.0}} = {{f.terms.0}}
$-\ln(1-{{f.probs.1}})$ = {{f.terms.1}}
printed terms: {{f.terms.0}} + {{f.terms.1}} = {{f.termsSum}}
$J$ = {{f.loss}} from the unrounded terms`,
        why: "Each term is small when its pair is on the right side. The terms come from the unrounded probabilities: ln of the printed {{f.probs.0}} gives {{f.lnPrinted0}}. Adding the printed terms gives {{f.termsSum}}; the exact J is {{f.loss}}.",
      },
      {
        ask: T`Part 2: with learning rate {{lr}}, find each word's error, the centre-vector gradient, the updated vectors and the new loss. Keep unrounded values.`,
        label: "Find the error of each word",
        formula: T`g_{+}=p_{+}-1\qquad g_{-}=p_{-}`,
        inWords: "subtract the label from the probability: 1 for the real word, 0 for the random word.",
        calc: T`$g_{+}$ = {{f.probs.0}} − 1 = {{f.g.0}}
$g_{-}$ = {{f.probs.1}} − 0 = {{f.g.1}}`,
        why: "Negative means the score should go up, positive means it should go down.",
      },
      {
        label: "Build the gradient for the centre vector",
        formula: T`\nabla_{\mathbf e}J=g_{+}\mathbf u^{+}+g_{-}\mathbf u^{-}`,
        inWords: "multiply each word vector by its error, then add the two results.",
        calc: T`$g_{+}\mathbf u^{+}$ = [{{f.gradParts.0.0}}, {{f.gradParts.0.1}}]
$g_{-}\mathbf u^{-}$ = [{{f.gradParts.1.0}}, {{f.gradParts.1.1}}]
sum = [{{f.gE.0}}, {{f.gE.1}}]`,
        why: "Each word vector is weighted by its error, so a word with a bigger error pulls the centre vector harder.",
      },
      {
        label: "Update the vectors",
        formula: T`\mathbf e'=\mathbf e-\eta\,\nabla_{\mathbf e}J\qquad\mathbf u'=\mathbf u-\eta\,g\,\mathbf e`,
        inWords: "move the centre vector against its gradient; move each word vector against its own error times the centre vector.",
        calc: T`$\mathbf e'$ = [{{e.0}}, {{e.1}}] − {{lr}}·[{{f.gE.0}}, {{f.gE.1}}] = [{{f.newE.0}}, {{f.newE.1}}]
$\mathbf u^{+}$ = [{{uPos.0}}, {{uPos.1}}] − {{lr}}·({{f.g.0}})·[{{e.0}}, {{e.1}}]
$\mathbf u^{+}$ becomes [{{f.newUPos.0}}, {{f.newUPos.1}}]
$\mathbf u^{-}$ = [{{uNeg.0}}, {{uNeg.1}}] − {{lr}}·{{f.g.1}}·[{{e.0}}, {{e.1}}]
$\mathbf u^{-}$ becomes [{{f.newUNeg.0}}, {{f.newUNeg.1}}]
loss now = {{f.lossAfter}}`,
        why: "The real score rises, the random score falls and the loss drops. Use the unrounded gradient: the printed entry gives {{s.eTie}} for the first number of the centre vector, a tie at four decimals, while the exact value is {{f.newE.0}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the centre vector [{{e.0}}, {{e.1}}], the real word [{{uPos.0}}, {{uPos.1}}] with label 1 and one random word [{{uNeg.0}}, {{uNeg.1}}] with label 0." },
      { caption: "Dot the centre vector with each word: the scores are {{f.scores.0}} and {{f.scores.1}}." },
      { caption: "The sigmoid turns the scores into the probabilities {{f.probs.0}} and {{f.probs.1}}." },
      { caption: "Add the two loss terms {{f.terms.0}} and {{f.terms.1}}: the loss is {{f.loss}}." },
      { caption: "Subtract each label from its probability: the errors are {{f.g.0}} and {{f.g.1}}." },
      { caption: "Weight each word vector by its error and add: the gradient for the centre vector is [{{f.gE.0}}, {{f.gE.1}}]." },
      { caption: "Step all three vectors against their gradients with learning rate {{lr}}: the centre vector becomes [{{f.newE.0}}, {{f.newE.1}}] and the loss falls to {{f.lossAfter}}." },
    ],
  },
  check: [
    {
      q: T`Three words have counts {{samplerCounts.0}}, {{samplerCounts.1}} and {{samplerCounts.2}}. Negatives are drawn with probability proportional to $\text{count}^{{{power}}}$. Which probabilities do the three words get?`,
      options: [
        "{{f.samplerRaw.0}}, {{f.samplerRaw.1}}, {{f.samplerRaw.2}}",
        "{{f.samplerRoot.0}}, {{f.samplerRoot.1}}, {{f.samplerRoot.2}}",
        "{{f.sampler.0}}, {{f.sampler.1}}, {{f.sampler.2}}",
        "{{f.uniform}}, {{f.uniform}}, {{f.uniform}}",
      ],
      answer: 2,
      why: [
        "Not correct: these are the raw shares, the power 1. The power {{power}} lifts the rare words, so the frequent word gets less than this.",
        "Not correct: these come from the square root, the power one half. The power here is {{power}}, which flattens the counts less.",
        "Correct: {{samplerCounts.0}} to the power {{power}} is {{f.powered.0}}, the other two stay {{f.powered.1}}, the total is {{f.poweredSum}}, and each share is its value over that total.",
        "Not correct: equal shares ignore frequency altogether. The power {{power}} softens the gap between words but keeps the frequent word ahead.",
      ],
    },
    {
      q: T`A vocabulary has $V$ = {{c.V}} words, each vector has $d$ = {{cost.d}} numbers, and $k$ = {{cost.k}} random words are drawn as negatives. About how many multiplications does negative sampling need for one training pair?`,
      options: [
        T`$k\cdot d$ = {{kd}}`,
        T`$(k+1)\cdot d$ = {{sgnsMults}}`,
        T`$(k+1)\cdot V$ = {{c.kPlus1V}}`,
        T`$V\cdot d$ = {{c.fullSoftmax}}`,
      ],
      answer: 1,
      why: [
        T`Not correct: this leaves out the real word. There are $k+1$ = {{kPlus1}} words to score, not $k$.`,
        T`Correct: the real word and the {{cost.k}} random words make {{kPlus1}} scores, and each score is a dot product that costs {{cost.d}} multiplications.`,
        "Not correct: a score is a dot product of two vectors of {{cost.d}} numbers, so it costs d multiplications. V counts words, not the length of a vector.",
        T`Not correct: $V\cdot d$ is the cost of a full softmax, which scores every one of the {{c.V}} words. Negative sampling scores only {{kPlus1}} of them.`,
      ],
    },
    {
      q: "For the centre word sat the real context word is cat, and the sampler draws banana. Which training pair and label does banana create?",
      options: [
        "(sat, banana) with label 0, because a random word counts as a wrong answer",
        "(sat, banana) with label 1, because every pair the sampler makes is a real pair",
        "(cat, banana) with label 0, because negatives pair with the real context word",
        "No pair, because only real pairs update the vectors and banana is skipped",
      ],
      answer: 0,
      why: [
        "Correct: banana does not occur in the context of sat, so the pair (sat, banana) gets label 0 and the update pushes its score down.",
        "Not correct: label 1 belongs only to words that really occur in the context. Giving banana label 1 would pull it toward sat and undo the learning.",
        "Not correct: the negative pair keeps the centre word, so it is (sat, banana). Cat is the real context word, not the centre.",
        "Not correct: skipping negatives removes the push apart. With real pairs only, every score can simply grow and nothing separates real neighbours from random words.",
      ],
    },
    {
      q: "One update step is taken on a real pair and a random pair. What happens to the centre vector's score with each word?",
      options: [
        "Both scores rise, because every step makes the centre vector stronger",
        "Both scores fall, because the loss only ever pushes scores down",
        "The real score falls and the random score rises, which balances the two",
        "The real score rises and the random score falls, so the loss drops",
      ],
      answer: 3,
      why: [
        "Not correct: the random word has label 0, so its error {{f.g.1}} is positive and the step lowers its score.",
        "Not correct: the real word has label 1, so its error {{f.g.0}} is negative and the step raises its score.",
        "Not correct: this reverses the labels. The real word is pulled toward the centre vector and the random word is pushed away.",
        "Correct: the real score goes from {{f.scores.0}} to {{f.newScores.0}} and the random score from {{f.scores.1}} to {{f.newScores.1}}, so the loss falls from {{f.loss}} to {{f.lossAfter}}.",
      ],
    },
    {
      q: T`The centre vector is $\mathbf e$ = [{{input.e1}}, {{input.e2}}] and the real word's vector is $\mathbf u$ = [{{input.u1}}, {{input.u2}}]. What probability does the model give that this pair is real?`,
      compute: true,
      options: [
        T`The sigmoid of minus the score`,
        T`The loss of the pair`,
        T`The sigmoid of the score`,
        T`The raw score`,
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.negProb}} is the sigmoid of minus the score, the probability that the pair is not real. The score is positive, so the real probability is above one half.",
        "Not correct: {{f.alt.loss}} is the loss, minus the log of the probability. It measures how wrong the model is, not the probability itself.",
        "Correct: the score is {{input.e1}}·{{input.u1}} + {{input.e2}}·{{input.u2}} = {{alt.score}}, and the sigmoid of that score is {{f.alt.prob}}.",
        "Not correct: {{alt.score}} is the score. A probability must lie between 0 and 1, so the sigmoid still has to be applied.",
      ],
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
          check: {
            label: "Two scores, then two probabilities (4 numbers)",
            expectedKey: "scoresProbs",
            steps: [
              "Multiply matching numbers of the centre vector and each word vector, then add them: that is the score.",
              "Put each score through the sigmoid: one divided by one plus e to the power of minus the score.",
            ],
          },
        },
        {
          ask: "Compute the loss J = -ln sigma(e.u+) - ln sigma(-e.u-).",
          marks: 2,
          answer: "J = -ln 0.7311 - ln(1 - 0.3208) = 0.7001, from the terms 0.3133 and 0.3869 (they sum to 0.7001 before rounding).",
          check: {
            label: "Loss for one real word and one random word (1 number)",
            expectedKey: "loss",
            steps: ["Add minus the natural log of the real word's probability to minus the natural log of one minus the random word's probability."],
          },
        },
        {
          ask: "Compute the update of e, using g = sigma(score) - label.",
          marks: 4,
          answer:
            "g+ = 0.7311 - 1 = -0.2689 and g- = 0.3208 - 0 = 0.3208. Gradient on e = g+ u+ + g- u- = [-0.4553, -0.1085]. e' = e - 0.5 x gradient = [1.2276, 0.5543]. With the updated vectors the score with u+ rises to 1.3704 and the score with u- falls to -1.1919.",
          check: {
            label: "Gradient on the centre vector, then the new centre vector (4 numbers)",
            expectedKey: "updateAnswer",
            steps: [
              "Subtract each label from its probability to get one error per word.",
              "Weight each word vector by its error and add the results: that is the gradient.",
              "Subtract the learning rate times the gradient from the centre vector.",
            ],
          },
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
          check: {
            label: "Multiplications with a full softmax, then with negative sampling (2 numbers, no commas inside a number)",
            expectedKey: "costAnswer",
            steps: ["Full softmax: the vocabulary size times the vector length.", "Negative sampling: one real word plus k random words, times the vector length."],
          },
        },
        {
          ask: "Three words have counts 8, 1 and 1. Compute their probability of being drawn as a negative with $P \\propto \\text{count}^{0.75}$, and say why the power is used.",
          marks: 4,
          answer:
            "$8^{0.75}$ = 4.757 and $1^{0.75}$ = 1; total 6.757. Probabilities 0.7040, 0.1480, 0.1480. Raw counts would give 0.8, 0.1, 0.1. The power lifts rare words and tames very frequent ones.",
          check: {
            label: "Probabilities of being drawn as a negative (3 numbers)",
            expectedKey: "samplerAnswer",
            steps: ["Raise each count to the power {{power}}, then divide each result by the total of the three."],
          },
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
