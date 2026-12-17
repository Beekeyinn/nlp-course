// 2.2.4 Perplexity. Worked on a tiny corpus; shared with Unit 8 evaluation metrics.
const T = String.raw;

export const subject = {
  id: "u2-2-4",
  title: "Perplexity",
  theory: [
    {
      label: "Surprise per word",
      points: [
        "Perplexity measures how surprised a language model is by a test text.",
        "A good model gives the real words high probability and is rarely surprised.",
        "Lower perplexity is better.",
        "It is the standard intrinsic score for an n-gram language model.",
      ],
      pitfalls: [
        {
          lead: "Lower perplexity is better.",
          text: "A perplexity of 85 beats 120. It means the model is as unsure as an 85-sided fair die per word, not that it is 85 percent correct.",
        },
      ],
      figure: "A test sentence with a probability chip on every word; low chips are red and tall chips green, with a surprise meter that falls as the chips rise.",
    },
    {
      label: "The formula",
      points: [
        "Take the probability the model gives the whole test text and apply a root so that length does not matter.",
        "For N predicted words, perplexity is the inverse probability raised to 1/N.",
      ],
      formula: T`\mathrm{PP}(W)=P(w_1w_2\dots w_N)^{-1/N}=\sqrt[N]{\dfrac{1}{P(w_1\dots w_N)}}`,
      inWords: "the geometric mean of the inverse word probabilities: how many choices the model feels it has at each word.",
      symbols: [
        { sym: "$\\mathrm{PP}(W)$", means: "perplexity of the text W, the model's effective number of choices" },
        { sym: "$W$", means: "the test text, a sequence of words" },
        { sym: "$P(w_1\\dots w_N)$", means: "probability the model gives the whole text" },
        { sym: "$N$", means: "number of words in the text" },
        { sym: "$\\sqrt[N]{\\ }$", means: "the N-th root, the geometric mean over words" },
      ],
      pitfalls: [
        {
          lead: "Take the N-th root.",
          text: "Without it a longer sentence looks worse, because more probabilities multiply. The root makes sentences of different length comparable.",
        },
      ],
      figure: "A long product of chips collapsing under an N-th root sign into one number labelled PP.",
    },
    {
      label: "From cross-entropy",
      points: [
        "Take logs: the average negative log probability per word is the cross-entropy H.",
        "Perplexity is the exponential of H.",
        "That is e to the H with natural logs, or 2 to the H when H is in bits.",
        "The two give the same number.",
      ],
      formula: T`H=-\dfrac1N\sum_{i=1}^{N}\log P(w_i\mid w_{i-1}),\qquad \mathrm{PP}=e^{H}\ \ (\text{or }2^{H}\text{ for bits})`,
      inWords: "average the surprise of each word, then convert it back into a number of choices.",
      symbols: [
        { sym: "$H$", means: "cross-entropy: average surprise per word" },
        { sym: "$N$", means: "number of words in the text" },
        { sym: "$\\sum_{i=1}^{N}$", means: "add up the term for every word from the first to the last" },
        { sym: "$\\log$", means: "logarithm, turns a probability into surprise" },
        { sym: "$P(w_i\\mid w_{i-1})$", means: "chance of word i given the word before it" },
        { sym: "$\\mathrm{PP}$", means: "perplexity, the effective number of choices" },
        { sym: "$e^{H}$", means: "convert the average surprise back into a count of choices" },
      ],
      figure: "Three stages left to right: word probabilities, their logs averaged to a bar H, then the exponential giving PP.",
    },
    {
      label: "Data flow: probabilities to perplexity",
      points: [
        "Take the test sentence with markers and look up each pair probability in the model.",
        "Multiply them, or add their logs.",
        "Apply the root or divide by N, then exponentiate.",
        "Each stage shows its value for the current sentence.",
      ],
      formula: T`P(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}\,w_i)}{C(w_{i-1})}
P(W)=\prod_{i=1}^{N}P(w_i\mid w_{i-1})
\mathrm{PP}(W)=P(W)^{-1/N}`,
      inWords: "look up each pair's share, multiply the shares, then take the N-th root of the inverse.",
      symbols: [
        { sym: "$P(w_i\\mid w_{i-1})$", means: "chance of word i given the word before it" },
        { sym: "$C(\\cdot)$", means: "count of that word or pair in the training text" },
        { sym: "$P(W)$", means: "probability the model gives the whole text" },
        { sym: "$\\prod_{i=1}^{N}$", means: "multiply the term for every predicted word from the first to the last" },
        { sym: "$N$", means: "number of predicted words in the text, the end marker included" },
        { sym: "$\\mathrm{PP}(W)$", means: "perplexity of the text W, the model's effective number of choices" },
      ],
      figure: "Boxes in a row: test tokens, pair lookup, product, N-th root, PP; a packet carries the sentence and each box shows the running value.",
    },
    {
      label: "The die reading",
      points: [
        "If every word has probability 1/k, the root cancels the power and the perplexity is exactly k.",
        "A fair six-sided die has perplexity 6; four equally likely words give 4.",
        "Perplexity is the size of the fair die the model is as unsure as.",
      ],
      formula: T`P(W)=\left(\dfrac1k\right)^{N}\ \Rightarrow\ \mathrm{PP}=k`,
      inWords: "perplexity is the number of equally likely choices the model is torn between at each word.",
      symbols: [
        { sym: "$P(W)$", means: "probability the model gives the whole text" },
        { sym: "$k$", means: "number of equally likely choices at each word" },
        { sym: "$N$", means: "number of words in the text" },
        { sym: "$\\Rightarrow$", means: "which implies" },
        { sym: "$\\mathrm{PP}$", means: "perplexity, the effective number of choices" },
      ],
      figure: "A six-faced die next to a probability row of six equal bars; the PP readout shows 6 and the bar row is redrawn as a loaded die with PP near 4.4721.",
    },
    {
      label: "Worked example",
      points: [
        "The bigram model trained on “I like NLP”; “I like AI”; “I love NLP” with markers gives “I like NLP” the pair probabilities 1, 0.6667, 0.5, 1.",
        "The product is 0.3333 and N = 4 predicted tokens: I, like, NLP and </s>.",
        "$PP=0.3333^{-1/4}=1.3161$.",
      ],
      pitfalls: [
        {
          lead: "Count every predicted token.",
          text: "N includes the end marker when it is predicted. In the worked example N = 4, not 3. The start marker is context only and is not predicted.",
        },
      ],
      figure: "Four chips 1, 0.6667, 0.5, 1; product 0.3333; the root step shows 3 raised to 0.25 = 1.3161; a bits readout shows H = 0.3962.",
    },
    {
      label: "Why smoothing is needed first",
      points: [
        "Score I love AI on the same model: the pair love AI was never seen, so its probability is 0.",
        "The product is 0 and perplexity is infinite.",
        "With Laplace smoothing (V = 6) the factors become 0.4444, 0.2222, 0.1429, 0.2857 and PP = 3.9686.",
      ],
      formula: T`P(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}\,w_i)+1}{C(w_{i-1})+V}`,
      inWords: "add one to the pair count and V to the history count, so an unseen pair gets a small share.",
      symbols: [
        { sym: "$P(w_i\\mid w_{i-1})$", means: "chance of word i given the word before it" },
        { sym: "$C(\\cdot)$", means: "count of that word or pair in the training text" },
        { sym: "$V$", means: "vocabulary size, number of distinct tokens the model can predict" },
      ],
      pitfalls: [
        {
          lead: "One zero makes it infinite.",
          text: "A single unseen pair gives P = 0 and PP = infinity. Smooth first, and say which smoothing and which V you used.",
        },
      ],
      figure: "The same chip row with one chip at 0 turning red and PP showing infinity; a smoothing toggle fills the chip and PP drops to a finite number.",
    },
    {
      label: "Using perplexity fairly",
      points: [
        "Compare models only on the same test text, vocabulary and tokenisation, because N and V change the number.",
        "Lower is better.",
        "Report it on held-out text, not the training text, where it can be unrealistically low.",
      ],
      pitfalls: [
        {
          lead: "Do not compare across vocabularies.",
          text: "A different tokeniser or vocabulary changes N and V. A perplexity of 50 under one tokeniser may be worse than 80 under another.",
        },
      ],
      figure: "Two models side by side scored on one test set, their PP bars aligned; a third bar on a different vocabulary is greyed with a 'not comparable' tag.",
    },
  ],
  exam: [
    {
      prompt: "Explain perplexity and compute it for a bigram model. (10 marks)",
      parts: [
        {
          ask: "Define perplexity, give its formula and say whether a higher or lower value is better.",
          marks: 3,
          answer:
            "Perplexity measures how surprised a language model is by a test text: $\\mathrm{PP}(W) = P(w_1 \\dots w_N)^{-1/N}$, the inverse probability of the text normalised by the number of words. Lower is better.",
        },
        {
          ask: "A bigram model is trained on I like NLP; I like AI; I love NLP with <s> and </s> added and no smoothing. Give the probabilities the model assigns to I like NLP and its perplexity.",
          marks: 5,
          answer:
            "P(I | <s>) = 1, P(like | I) = 2/3 = 0.6667, P(NLP | like) = 1/2 = 0.5, P(</s> | NLP) = 2/2 = 1. The probability of the sentence is 0.3333. N = 4 predicted tokens, so PP = $0.3333^{-1/4}$ = 1.3161.",
          check: {
            label: "Four pair probabilities, the sentence probability, then the perplexity (6 numbers)",
            expectedKey: "likeChain",
            steps: [
              "Count each pair and divide by the count of its first word, with {{s.tokens}} as the token list.",
              "Multiply the four probabilities to get {{f.prob}}.",
            ],
          },
        },
        {
          ask: "What perplexity does the same model give I love AI, and how does add-one smoothing change it (V = 6)?",
          marks: 2,
          answer:
            "Without smoothing love AI has probability 0, so the sentence probability is 0 and PP is infinite. With add-one smoothing the pair probabilities are 0.4444, 0.2222, 0.1429, 0.2857, the sentence probability is 0.0040 and PP = 3.9686.",
          check: {
            label: "Perplexity of I love AI after add-one smoothing",
            expectedKey: "smoothPp",
            steps: [
              "Add one to each pair count and {{V}} to each history count: the factors are {{f.smoothFactors.0}}, {{f.smoothFactors.1}}, {{f.smoothFactors.2}} and {{f.smoothFactors.3}}.",
              "Multiply them to get {{f.smoothProb}}, then take the power −1/{{N}}.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Perplexity from word probabilities. (10 marks)",
      parts: [
        {
          ask: "A bigram model gives the three words of a sentence the probabilities 0.5, 0.25 and 0.5. Compute the sentence probability and the perplexity.",
          marks: 4,
          answer: "Product = 0.5 x 0.25 x 0.5 = 0.0625. PP = $0.0625^{-1/3}$ = 2.5198.",
          check: {
            label: "Sentence probability, then perplexity (2 numbers)",
            expectedKey: "threeProductPp",
            steps: ["Multiply: {{probs.0}} × {{probs.1}} × {{probs.2}} = {{f.product}}.", "Take the inverse to the power 1/{{nProbs}}."],
          },
        },
        {
          ask: "Interpret the value using the fair-die reading, and give the perplexity of a model that gives each of four words probability 0.25.",
          marks: 3,
          answer:
            "PP = 2.5198 means the model is about as unsure as choosing between 2.52 equally likely words at each word. If every word has probability 0.25, the root cancels and PP = 4 exactly, a fair four-sided die.",
          check: {
            label: "Perplexity when four words each have probability {{fourP}}",
            expectedKey: "four",
            steps: ["Every factor is 1/4, so the root cancels the power."],
          },
        },
        {
          ask: "State the relation between perplexity and cross-entropy and give H in bits for PP = 2.5198 (to 3 decimals).",
          marks: 3,
          answer: "PP = $2^H$ with H in bits, or $e^H$ with natural logs. H = log2(2.5198) = 1.333 bits per word.",
          check: {
            label: "Cross-entropy H in bits",
            expectedKey: "bits3",
            steps: ["H is the log base 2 of the perplexity {{f.pp3}}."],
          },
        },
      ],
    },
    {
      prompt: "Compare two models. (5 marks)",
      parts: [
        {
          ask: "Model A has perplexity 120 and model B has 85 on the same test text and vocabulary. Which is better and what does 85 mean? What would stop you comparing them?",
          marks: 5,
          answer:
            "Model B is better, because lower perplexity means less surprise. 85 means B is as unsure as a fair die with 85 faces at each word. The comparison is only fair if the test text, vocabulary and tokenisation are the same, and if both are scored on held-out text.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain what perplexity measures and why a bigram language model needs smoothing. A bigram model is trained on I like NLP; I like AI; I love NLP with <s> and </s> added and no smoothing. Compute the probability and the perplexity of the test sentence I like NLP, and the add-one smoothed P(AI | love).",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Perplexity measures how surprised a language model is by a test sentence. It is the inverse probability of the sentence, taken per word. Lower is better.",
        earn: "1 mark: surprise or inverse probability. 1 mark: per word, and lower is better.",
      },
      {
        name: "Formula",
        marks: 2,
        answer:
          "$\\mathrm{PP}(W) = P(w_1 \\dots w_N)^{-1/N} = \\exp\\!\\big(-\\tfrac{1}{N}\\sum_i \\ln P(w_i \\mid w_{i-1})\\big)$. In words: the geometric mean of the inverse word probabilities, which is the exponential of the cross-entropy.",
        earn: "1 mark: P to the power -1/N. 1 mark: the bigram chain or the exp(cross-entropy) form.",
      },
      {
        name: "Why per word, and why smooth",
        marks: 3,
        answer:
          "A longer sentence gets a smaller probability, because every extra word multiplies by a number at most 1, so the N-th root makes lengths comparable. PP = k reads as a fair k-sided die at every word. A bigram never seen in training has MLE probability 0, so the sentence gets probability 0 and PP is infinite. Laplace smoothing, (count + 1) / (history count + V), gives every pair a small share.",
        earn: "1 mark: normalise by N. 1 mark: the branching-factor or cross-entropy reading. 1 mark: zero probability breaks PP and smoothing is the fix.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "With markers the four probabilities are 1, 0.6667, 0.5 and 1. P(sentence) = 0.3333. PP = $0.3333^{-1/4}$ = 1.3161. With add-one smoothing and V = 6, P(AI | love) = (0 + 1) / (1 + 6) = 0.1429.",
        earn: "1 mark: the probabilities and the product. 1 mark: PP and the smoothed value.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "On this sentence the model is about as unsure as choosing between 1.3 equally likely words at each step. Report perplexity on held-out text and with smoothing so that unseen pairs do not give infinity.",
        earn: "1 mark: interpret the number and name held-out text or smoothing.",
      },
    ],
    mistakes: [
      "Using the sentence probability without the -1/N root, so longer sentences look worse.",
      "Taking N as the number of words and forgetting that </s> is also predicted.",
      "Forgetting that V in the Laplace denominator counts every word type, including </s>.",
      "Dividing by C(w) from the unigram table when the question defines the context count as the first word of a pair.",
      "Calling a higher perplexity better.",
    ],
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-2-4.js.
  intuition: {
    text: T`Perplexity is the number of equally likely words the model feels it is choosing between at each step. A word with probability {{probs.0}} stands for {{f.choices.0}} choices, and one with {{probs.1}} for {{f.choices.1}}. Perplexity combines those choice counts with a geometric mean. For the probabilities {{probs.0}}, {{probs.1}} and {{probs.2}} it comes to {{f.pp3}}, so the model is torn between about {{f.pp3}} words at every step.`,
    figure:
      "Three probability controls (slider plus number box, 0 to 1). Below them three grey bars, one per word, show the choices 1/p each probability stands for, and a fourth accent bar shows the perplexity. The product and the root are printed as a line of numbers, with a sentence reading the result as a number of equally likely words. A probability of 0 shows infinite perplexity in words.",
  },
  workItOut: {
    kind: "calc",
    question: T`A bigram model is trained on {{s.corpus.0}}; {{s.corpus.1}}; {{s.corpus.2}}, each wrapped in <s> and </s>, with no smoothing. Find the probability of the test sentence {{s.sentence}} and its perplexity to four decimals, counting every predicted token, the end marker included. Check it with the cross-entropy in natural logs. Further parts follow.`,
    steps: [
      {
        label: "Mark the sentence",
        calc: T`Test sentence: {{s.sentence}}
With markers: {{s.tokens}}
Predicted words: {{s.predicted}}, so $N$ = {{N}}`,
        why: "The start marker is only context; every other token gets a probability.",
      },
      {
        label: "Look up each pair",
        formula: T`P(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}\,w_i)}{C(w_{i-1})}`,
        inWords: "the pair count over the count of its first word; the start marker counts as a first word.",
        calc: T`{{s.pair0}} = {{pairCounts.0.0}} / {{pairCounts.0.1}} = {{f.factors.0}}
{{s.pair1}} = {{pairCounts.1.0}} / {{pairCounts.1.1}} = {{f.factors.1}}
{{s.pair2}} = {{pairCounts.2.0}} / {{pairCounts.2.1}} = {{f.factors.2}}
{{s.pair3}} = {{pairCounts.3.0}} / {{pairCounts.3.1}} = {{f.factors.3}}`,
        why: "{{s.pair0}} divides by the count of <s>, which is the number of training sentences, {{pairCounts.0.1}}.",
      },
      {
        label: "Multiply the probabilities",
        formula: T`P(W)=\prod_{i=1}^{N}P(w_i\mid w_{i-1})`,
        inWords: "multiply one probability for each predicted word, the end marker included.",
        calc: T`$P(W)$ = {{f.factors.0}} × {{f.factors.1}} × {{f.factors.2}} × {{f.factors.3}} = {{f.prob}}`,
        why: "Each factor is at most one, so a longer sentence gets a smaller product. Multiplying the printed factors rounds to {{s.handProd}}; the exact product is {{f.prob}} to four decimals.",
      },
      {
        label: "Take the root",
        formula: T`\mathrm{PP}(W)=P(W)^{-1/N}`,
        inWords: "raise the sentence probability to the power minus one over N: the inverse probability, rooted N times.",
        calc: T`$P(W)$ = {{f.prob}} and $N$ = {{N}}
$\mathrm{PP}(W)$ = $({{f.prob}})^{-1/{{N}}}$ = {{f.pp}}`,
        why: "The root gives a value per word, so sentences of different length can be compared.",
      },
      {
        label: "Check it through cross-entropy",
        formula: T`H=-\dfrac1N
\sum_{i=1}^{N}\log P(w_i\mid w_{i-1})
\mathrm{PP}=e^{H}`,
        inWords: "average the log probability of each word, flip the sign, then exponentiate back to a number of choices.",
        calc: T`Sum of the {{N}} logs = {{f.logSum}}
Flip the sign: {{f.negLogSum}}, so $H$ = {{f.negLogSum}} / {{N}} = {{f.nats}} nats, which is {{f.bits}} bits
$e^{H}$ = {{f.pp}}, and $2^{H}$ with H in bits = {{f.twoToH}}`,
        why: "Both routes give the same number, because perplexity is the exponential of the cross-entropy. Converting the printed {{f.nats}} nats gives {{s.bitsFromNats}} bits; the unrounded H gives {{f.bits}}. Raising 2 to the printed {{f.bits}} gives {{s.twoToHand}}; the unrounded bits give {{f.twoToH}}.",
      },
      {
        ask: T`Part 2: score {{s.loveSentence}} on the same model, with no smoothing.`,
        label: "See what an unseen pair does",
        formula: T`P(W)
=\prod_{i=1}^{N}P(w_i\mid w_{i-1})=0
\mathrm{PP}(W)=P(W)^{-1/N}\to\infty`,
        inWords: "one zero factor makes the whole product zero, and zero raised to a negative power is infinite.",
        calc: T`Test sentence: {{s.loveSentence}}
{{s.pairUnseen}} = {{unseenCounts.0}} / {{unseenCounts.1}} = {{loveFactors.2}}
The product is {{loveProb}}, and a product of 0 gives an infinite perplexity.`,
        why: "Ask first whether every pair was seen in training; if not, smooth before you score.",
      },
      {
        ask: T`Part 3: smooth every pair count by adding one, with $V$ = {{V}}, and find the new perplexity of {{s.loveSentence}}.`,
        label: "Smooth the counts",
        formula: T`P(w_i\mid w_{i-1})
=\dfrac{C(w_{i-1}\,w_i)+1}{C(w_{i-1})+V}
\mathrm{PP}(W)=P(W)^{-1/N}`,
        inWords: "add one to the pair count and V to the history count, then score as before.",
        calc: T`{{s.pairLove.0}} = ({{smoothCounts.0.0}} + 1) / ({{smoothCounts.0.1}} + {{V}}) = {{f.smoothFactors.0}}
{{s.pairLove.1}} = ({{smoothCounts.1.0}} + 1) / ({{smoothCounts.1.1}} + {{V}}) = {{f.smoothFactors.1}}
{{s.pairLove.2}} = ({{smoothCounts.2.0}} + 1) / ({{smoothCounts.2.1}} + {{V}}) = {{f.smoothFactors.2}}
{{s.pairLove.3}} = ({{smoothCounts.3.0}} + 1) / ({{smoothCounts.3.1}} + {{V}}) = {{f.smoothFactors.3}}
Product = {{f.smoothProb}} to four decimals, so from the unrounded product $\mathrm{PP}(W)$ = {{f.smoothPp}}`,
        why: "Add-one smoothing gives every pair a share, so the perplexity is finite. Root the unrounded product: the printed {{f.smoothProb}} would give {{s.smoothPpHand}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Wrap the test sentence in markers: {{s.tokens}}. The {{N}} tokens after the start marker are predicted." },
      { caption: "Each pair gets its probability from the training counts: {{f.factors.0}}, {{f.factors.1}}, {{f.factors.2}} and {{f.factors.3}}." },
      { caption: "Take the natural log of each probability: {{f.logs.0}}, {{f.logs.1}}, {{f.logs.2}} and {{f.logs.3}}." },
      { caption: "Add the logs, flip the sign and divide by {{N}}: H = {{f.nats}} nats, which is {{f.bits}} bits." },
      { caption: "Exponentiate: e to the power {{f.nats}} gives the perplexity {{f.pp}}." },
      { caption: "Read it as choices: the model is about as unsure as picking between {{f.pp}} equally likely words at each step." },
    ],
  },
  check: [
    {
      q: "Why does perplexity take the N-th root of the inverse sentence probability?",
      options: [
        "So the result is a probability between 0 and 1 that can be read as a percentage.",
        "So sentences of different length give per-word values that can be compared.",
        "So the end marker and the start marker are both left out of the count.",
        "So a word the model has never seen no longer makes the value infinite.",
      ],
      answer: 1,
      why: [
        "Not correct: perplexity is at least 1, because it comes from an inverse probability; it reads as a number of choices, not a percentage.",
        "Correct: a longer sentence multiplies in more probabilities and has a smaller product; the root takes it back to one value per word, so different lengths can be compared.",
        "Not correct: the end marker is predicted and counts in N; in the worked example N = {{N}}. The root does not change N.",
        "Not correct: the root does not touch a zero factor. An unseen pair still gives probability 0 and an infinite perplexity; smoothing is the fix.",
      ],
    },
    {
      q: "A language model gives each of {{eq.n}} test words the probability 1/{{eq.k}}. What is the perplexity?",
      options: ["{{eq.k}}", "{{eq.n}}", "{{eq.times}}", "{{eq.p}}"],
      answer: 0,
      why: [
        "Correct: every factor is 1/{{eq.k}}, so the root cancels the power and the perplexity is exactly {{eq.k}}, like a fair die with {{eq.k}} faces.",
        "Not correct: {{eq.n}} is the number of words, N. Perplexity is a number of choices per word, not the length of the text.",
        "Not correct: {{eq.times}} is {{eq.n}} times {{eq.k}}. The root removes the length, so the word count is never multiplied in.",
        "Not correct: {{eq.p}} is the probability of one word. Perplexity is its inverse when all words are equally likely.",
      ],
    },
    {
      q: "Model A has perplexity {{ab.A}} and model B has {{ab.B}} on the same test text and vocabulary. Which statement is right?",
      options: [
        "Model A is better, because a higher perplexity means the model is more confident.",
        "The two are equal, because perplexity cannot rank two models on one text.",
        "Model A is better, because a bigger number shows that it has learned more.",
        "Model B is better, because a lower perplexity means the model is less surprised.",
      ],
      answer: 3,
      why: [
        "Not correct: a higher perplexity means more surprise, so {{ab.A}} is worse than {{ab.B}}, not more confident.",
        "Not correct: on the same test text and vocabulary perplexity does rank models, and the lower value wins.",
        "Not correct: a bigger perplexity means more choices at each word, which is worse, so it shows less learned, not more.",
        "Correct: {{ab.B}} is lower than {{ab.A}}, so model B is less surprised, as unsure as a fair die with {{ab.B}} faces at each word.",
      ],
    },
    {
      q: "An unsmoothed bigram model never saw the pair love AI in training. What is the perplexity of the test sentence I love AI?",
      options: [
        "It is 0, because a zero factor means the model matched the sentence exactly.",
        "It is the average of the other pairs, because a zero factor is skipped.",
        "It is infinite, because the product is 0, and smoothing the counts fixes it.",
        "It is 1, because the model is never surprised by a pair it has not seen.",
      ],
      answer: 2,
      why: [
        "Not correct: a zero factor means the model gave the pair no chance, not a perfect match; perplexity can never be below 1.",
        "Not correct: the zero factor is not skipped; it multiplies the whole product to 0, which leaves no finite perplexity.",
        "Correct: the pair gives the factor {{loveFactors.2}}, so the product is {{loveProb}} and the perplexity is infinite. Add-one smoothing with V = {{V}} gives {{f.smoothPp}} instead.",
        "Not correct: an unseen pair is the most surprising case, not the least. It gets probability 0, and that gives an infinite perplexity.",
      ],
    },
    {
      q: "A model gives the three words of a sentence the probabilities {{input.p1}}, {{input.p2}} and {{input.p3}}. What is the perplexity?",
      compute: true,
      options: [
        "The product of the probabilities, with no root",
        "The inverse of the product, to the power 1/N",
        "The plain average of the inverse probabilities",
        "The inverse of the product, with no root",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.product}} is the product of the three probabilities. Perplexity takes the inverse and then the root.",
        "Correct: the product is {{f.alt.product}}, and its inverse to the power 1/{{nProbs}} gives {{f.alt.right}}.",
        "Not correct: {{f.alt.meanInverse}} is the plain average of the inverse probabilities. Perplexity uses the product and a root, not a sum.",
        "Not correct: {{f.alt.invProduct}} is the inverse of the product. The root of order {{nProbs}} is still missing.",
      ],
    },
  ],
  data: {
    corpus: { sentences: ["I like NLP", "I like AI", "I love NLP"], boundary: true },
    tests: [
      { id: "like-nlp", text: "I like NLP" },
      { id: "love-ai", text: "I love AI" },
    ],
    probs: [0.5, 0.25, 0.5],
    alt: { p1: 0.5, p2: 0.25, p3: 0.125 },
    ab: { A: 120, B: 85 },
    eq: { n: 3, k: 8 },
    die: { sides: 6, loadedFirst: 0.5 },
    ex11: { sentences: ["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"], test: "You love NLP" },
    computed: {
      factorsLikeNlp: "sentencePerplexity(model, tokens).factors: [1, 0.6667, 0.5, 1]",
      probLikeNlp: "sentencePerplexity(...).prob: 0.3333",
      N: "sentencePerplexity(...).N: 4",
      ppLikeNlp: "sentencePerplexity(...).perplexity: 1.3161",
      bits: "sentencePerplexity(...).crossEntropyBits: 0.3962; crossEntropyNats: 0.2747",
      ppLoveAiMle: "sentencePerplexity(model, I love AI, 0).perplexity: Infinity",
      factorsLoveAiK1: "sentencePerplexity(model, I love AI, 1).factors: [0.4444, 0.2222, 0.1429, 0.2857]",
      ppLoveAiK1: "sentencePerplexity(model, I love AI, 1).perplexity: 3.9686 (prob 0.0040)",
      ppLikeNlpK1: "sentencePerplexity(model, I like NLP, 1).perplexity: 2.913",
      pAILove: "bigramProb(model, 'love', 'ai', 1): 0.1429",
      ppThreeProbs: "perplexity([0.5, 0.25, 0.5]): 2.5198; product 0.0625",
      ppFourEqual: "perplexity([0.25, 0.25, 0.25, 0.25]): 4",
      bitsThree: "crossEntropy([0.5, 0.25, 0.5], 2) = 1.333; 2 ** 1.333 = 2.5198",
      dieSix: "effectiveBranching(loadedDie(6, 1/6)): 6; loadedDie(6, 0.5): 4.4721",
    },
  },
};
