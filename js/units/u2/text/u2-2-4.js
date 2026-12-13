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
      pitfalls: [
        {
          lead: "Take the N-th root.",
          text: "Without it a longer sentence always looks worse, because more probabilities multiply. The root makes sentences of different length comparable.",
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
        },
        {
          ask: "What perplexity does the same model give I love AI, and how does add-one smoothing change it (V = 6)?",
          marks: 2,
          answer:
            "Without smoothing love AI has probability 0, so the sentence probability is 0 and PP is infinite. With add-one smoothing the pair probabilities are 0.4444, 0.2222, 0.1429, 0.2857, the sentence probability is 0.0040 and PP = 3.9686.",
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
        },
        {
          ask: "Interpret the value using the fair-die reading, and give the perplexity of a model that gives each of four words probability 0.25.",
          marks: 3,
          answer:
            "PP = 2.5198 means the model is about as unsure as a fair die with 2.52 faces at each word. If every word has probability 0.25, the root cancels and PP = 4 exactly, a fair four-sided die.",
        },
        {
          ask: "State the relation between perplexity and cross-entropy and give H in bits for PP = 2.5198 (to 3 decimals).",
          marks: 3,
          answer: "PP = $2^H$ with H in bits, or $e^H$ with natural logs. H = log2(2.5198) = 1.333 bits per word.",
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
          "Longer sentences always have smaller probabilities, so the N-th root makes lengths comparable. PP = k reads as a fair k-sided die at every word. A bigram never seen in training has MLE probability 0, so the sentence gets probability 0 and PP is infinite. Laplace smoothing, (count + 1) / (history count + V), gives every pair a small share.",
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
          "On this sentence the model is about as unsure as a 1.3-sided die. Report perplexity on held-out text and with smoothing so that unseen pairs do not give infinity.",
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
  data: {
    corpus: { sentences: ["I like NLP", "I like AI", "I love NLP"], boundary: true },
    tests: [
      { id: "like-nlp", text: "I like NLP" },
      { id: "love-ai", text: "I love AI" },
    ],
    probs: [0.5, 0.25, 0.5],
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
