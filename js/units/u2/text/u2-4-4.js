// 2.4.4 GloVe. Shorter page: not an exam focus topic.
const T = String.raw;

export const subject = {
  id: "u2-4-4",
  title: "GloVe",
  theory: [
    {
      label: "Global counts instead of prediction",
      points: [
        "GloVe, from Stanford, learns vectors from global co-occurrence statistics.",
        "Word2Vec predicts neighbours one pair at a time; GloVe instead works from a matrix of how often every word occurs near every other word in the whole corpus.",
        "It then factorises that matrix.",
      ],
      pitfalls: [
        {
          lead: "Not the same as Word2Vec.",
          text: "Word2Vec predicts neighbours one pair at a time with local windows. GloVe counts all pairs first and then fits the counts. Both end up with dense vectors.",
        },
      ],
      figure: "A large co-occurrence matrix on the left feeding through a factorisation arrow into two thin tables of vectors on the right.",
    },
    {
      label: "The co-occurrence matrix",
      points: [
        "Scan the corpus with a window.",
        "Words next to each other add 1, words one apart add 1/2, two apart add 1/3, and so on.",
        "For the corpus “It is a nice evening”, “Good Evening”, “Is it a nice evening” with window 4, the entry for is and it is 1 + 1 = 2.",
      ],
      formula: T`X_{ij}=\sum_{\text{occurrences}}\dfrac{1}{d},\quad d=\text{distance between }i\text{ and }j`,
      inWords: "every time word j appears near word i, add the reciprocal of how far apart they are.",
      symbols: [
        { sym: "$X_{ij}$", means: "co-occurrence entry: how strongly word j appears near word i" },
        { sym: "$\\sum_{\\text{occurrences}}$", means: "add up the term over every place j appears near i" },
        { sym: "$d$", means: "distance in positions between the two words (adjacent words have d = 1)" },
      ],
      pitfalls: [
        {
          lead: "Distance weights are 1/d.",
          text: "Adjacent words add 1, not 1/2. A matrix of whole numbers can come from no decay (every pair adds 1), from a window of 1, or from short sentences. State the window and the weighting you use.",
        },
        {
          lead: "The matrix is symmetric.",
          text: "X(is, it) equals X(it, is). The count for a pair is added in both directions.",
        },
      ],
      figure: "The three sentences with a window sliding along them; each pair of words found drops a 1/d chip into the matrix cell, and the cell for is and it ticks up to 2.",
    },
    {
      label: "A worked row",
      points: [
        "For the same text and window 4, the entries with it are: is 2, a 1.5, nice 0.8333, evening 0.5833.",
        "Closer words count more.",
        "a is one or two positions from it; evening is three or four.",
      ],
      figure: "The row for it as a bar chart, tallest for is, shortest for evening, each bar labelled with its distance contributions.",
    },
    {
      label: "The objective",
      points: [
        "GloVe trains vectors so that the dot product of two word vectors plus biases matches the log of their co-occurrence count.",
        "A weight f limits the effect of very rare and very frequent pairs.",
        "It rises from 0 to 1 at a cutoff such as 100.",
      ],
      formula: T`J=\sum_{i,j}f(X_{ij})\bigl(\mathbf w_i\!\cdot\!\tilde{\mathbf w}_j+b_i+\tilde b_j-\ln X_{ij}\bigr)^2
f(x)=\min\!\bigl((x/x_{\text{max}})^{\alpha},1\bigr)
=\min\!\bigl((x/100)^{0.75},1\bigr)`,
      inWords: "make the vector dot product equal the log of the count, weighting each pair by how reliable its count is.",
      symbols: [
        { sym: "$J$", means: "the training loss to minimise" },
        { sym: "$\\sum_{i,j}$", means: "add up the term for every word pair" },
        { sym: "$f(X_{ij})$", means: "the GloVe weight of that entry: trusts reliable counts more" },
        { sym: "$X_{ij}$", means: "co-occurrence entry of words i and j" },
        { sym: "$\\mathbf w_i$", means: "vector of word i" },
        { sym: "$\\tilde{\\mathbf w}_j$", means: "context vector of word j" },
        { sym: "$b_i, \\tilde b_j$", means: "bias terms for word i and context word j" },
        { sym: "$\\ln$", means: "natural logarithm" },
        { sym: "$\\cdot$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$x$", means: "the input count given to the weight function" },
        { sym: "$x_{\\text{max}}$", means: "cutoff count: from here up the weight stays at its maximum" },
        { sym: "$\\alpha$", means: "exponent of the weight curve below the cutoff" },
        { sym: "$\\min$", means: "the smaller of the two values" },
      ],
      figure: "A scatter plot of dot product against ln of count with points moving onto the diagonal line as training runs.",
    },
    {
      label: "Compare with Word2Vec and FastText",
      points: [
        "All three use context.",
        "Only GloVe is built on global counts; Word2Vec and FastText learn from local windows.",
        "Neither Word2Vec nor GloVe can build a vector for an unseen word; FastText can.",
        "GloVe has a fixed vocabulary and gives one vector per word.",
      ],
      pitfalls: [
        {
          lead: "GloVe cannot embed an unseen word.",
          text: "Its vocabulary is fixed at training time. FastText covers rare and unseen words with character n-grams.",
        },
      ],
      figure: "A three-column ticked table, Word2Vec, GloVe, FastText, with rows Uses context, Global statistics, Unseen words, Subword information; ticks and crosses fill in.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-4-4.js.
  intuition: {
    text: "Move a window along each sentence. Every time two words fall inside it, add 1 divided by how many places apart they are, so close pairs count most. With a window of {{window}}, is and it sit next to each other in two sentences: 1 + 1 = {{isIt}}. The word a is one or two places from it, so its cell holds {{f.aIt}}. Choose a smaller window and the far pairs drop out.",
    figure: "Window choice 1 to 4 and a weighting choice (1/d or plain count). A table of every word against every word, each cell printing its count and shaded from pale to deep purple; the row for it is outlined and a line under it lists the entries of that row.",
  },
  workItOut: {
    kind: "calc",
    question: T`Three sentences are scanned with a window of {{window}}: {{s.sent.0}}; {{s.sent.1}}; {{s.sent.2}}. A pair of words $d$ places apart adds $1/d$ to its entry. Find the co-occurrence entry $X$ for the words {{wa}} and {{wb}}. Then find the GloVe weight $f(X)$ with cutoff {{xMax}} and exponent {{alpha}}. Give both to four decimals.`,
    steps: [
      {
        label: "Write the sentences as words",
        calc: `Sentence 1: {{s.sent.0}}
Sentence 2: {{s.sent.1}}
Sentence 3: {{s.sent.2}}
Window {{window}}: a pair counts when its words are at most {{window}} places apart.
The pair: {{wa}} and {{wb}}; a pair $d$ places apart adds $1/d$.`,
        why: "The window decides which pairs are close enough to count.",
      },
      {
        label: "Measure sentence 1",
        formula: T`\text{add}=\dfrac{1}{d}`,
        inWords: "a pair d places apart adds the reciprocal of d, so a closer pair adds more.",
        calc: `{{wb}} is word {{spots.0.b}} and {{wa}} is word {{spots.0.a}}
distance d = {{gap.0}}, which fits the window
add 1/{{gap.0}} = {{f.part.0}}`,
        why: "The distance is a difference of word positions, so the window test and the weight read the same number.",
      },
      {
        label: "Measure sentences 2 and 3",
        formula: T`\text{add}=\dfrac{1}{d}`,
        inWords: "the same reciprocal, taken in every sentence that holds both words.",
        calc: `Sentence 2 has no {{wb}}, so it adds nothing
{{wb}} is word {{spots.2.b}} and {{wa}} is word {{spots.2.a}}
distance d = {{gap.2}}, so add 1/{{gap.2}} = {{f.part.2}}`,
        why: "A sentence missing one of the two words contributes nothing to that cell.",
      },
      {
        label: "Add the contributions",
        formula: T`X_{ij}=\sum_{\text{occurrences}}\dfrac{1}{d}`,
        inWords: "the entry for a pair is the sum of 1/d over every place the pair occurs in the corpus.",
        calc: `X({{wa}}, {{wb}}) = {{f.part.0}} + {{f.part.2}} = {{f.xCell}}`,
        why: "Each sentence adds its own share, so the entry is one total over the whole corpus.",
      },
      {
        ask: "Part 2: give the GloVe weight of this count, with cutoff {{xMax}} and exponent {{alpha}}.",
        label: "Weigh the count",
        formula: T`f(x)=\min\!\bigl((x/x_{\text{max}})^{\alpha},1\bigr)`,
        inWords: "divide the count by the cutoff, raise the result to the exponent, and let the weight reach at most 1.",
        calc: `X = {{f.xCell}}, cutoff {{xMax}}, exponent {{alpha}}
f = ({{f.xCell}} / {{xMax}}) to the power {{alpha}} = {{f.fCell}}, below 1, so the cap is not reached`,
        why: "A count this small gets a weight near zero, so the objective trusts it little.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Split the {{nSent}} sentences into words and look for the pair {{wa}} and {{wb}}, using a window of {{window}}." },
      { caption: "Measure how far apart the pair sits in each sentence: {{s.gaps}}." },
      { caption: "Turn each distance into 1/d: the shares are {{s.parts}}." },
      { caption: "Add the shares: X for {{wa}} and {{wb}} is {{f.xCell}}." },
      { caption: "Scale the count by f: {{f.xCell}} gives the weight {{f.fCell}}." },
      { caption: "Take the log of the count: ln {{f.xCell}} = {{f.glove.logX}}. This is the number the vectors should reach." },
      { caption: "Predict it from the vectors: the dot product {{f.glove.dot}} plus the two biases gives {{f.glove.pred}}." },
      { caption: "Compare: the error is {{f.glove.err}}, its square {{f.glove.sq}}, and times f it becomes the pair's loss {{f.glove.term}}." },
    ],
  },
  check: [
    {
      q: "How does GloVe get its training signal, compared with Word2Vec?",
      options: [
        "Both read one window at a time, but GloVe adds character n-grams",
        "GloVe counts every word pair over the whole corpus first, then fits the counts",
        "GloVe predicts each next word from the words before it, one sentence at a time",
        "Word2Vec uses global counts, while GloVe moves a window and predicts neighbours",
      ],
      answer: 1,
      why: [
        "Not correct: character n-grams belong to FastText. GloVe does not read windows pair by pair; it works from the finished count matrix.",
        "Correct: GloVe first builds the matrix of how often every word occurs near every other word, then fits vectors to those counts.",
        "Not correct: predicting the next word from earlier words is language modelling. GloVe has no next-word target; it fits pair counts.",
        "Not correct: this swaps the two methods. Word2Vec learns from local windows one pair at a time; GloVe is the one built on global counts.",
      ],
    },
    {
      q: "In the three sentences with a window of {{window}}, the word a is next to it in one sentence and two places away in another. What does the cell for a and it hold?",
      options: [
        "{{aItPlain}}: each sentence adds 1, whatever the distance is",
        "{{aItMax}}: only the closest pair counts, and it adds just 1",
        "{{f.aIt}}: 1/2 for a pair two apart, plus 1 when adjacent",
        "{{f.aItOffset}}: each pair adds 1/(d + 1), so 1/3 and then 1/2",
      ],
      answer: 2,
      why: [
        "Not correct: this ignores the distance weight. A pair two places apart adds 1/2, not 1, so the total is smaller.",
        "Not correct: every sentence adds to the cell, not just the closest one, so the far pair's 1/2 is lost.",
        "Correct: the far sentence adds 1/2 and the near sentence adds 1, so the total is {{f.aIt}}.",
        "Not correct: the weight is 1/d, not 1/(d + 1). Words next to each other are at distance 1 and add 1, not 1/2.",
      ],
    },
    {
      q: "Why does the objective multiply each pair's squared error by f(X)?",
      options: [
        "Rare counts are noisy and common pairs dominate, so f limits both",
        "It makes the matrix symmetric, so that X(i, j) always equals X(j, i)",
        "It turns the counts into probabilities that add up to 1 for each word",
        "It gives nearby pairs a larger weight than distant pairs in the window",
      ],
      answer: 0,
      why: [
        "Correct: f is near 0 for rare pairs and stops growing at 1 for frequent pairs, so no count steers the fit too much.",
        "Not correct: symmetry comes from adding each pair in both directions while building X. The weight f plays no part in it.",
        "Not correct: f does not normalise counts. It scales each term of the error and the counts stay as they are.",
        "Not correct: closeness is handled earlier by the 1/d weights. f depends only on the size of the final count.",
      ],
    },
    {
      q: T`After training, what should $\mathbf w_i\cdot\tilde{\mathbf w}_j+b_i+\tilde b_j$ be close to for a pair of words that occur together?`,
      options: [
        "The count X(i, j) itself, with no logarithm",
        "The weight f(X(i, j)) given to that pair",
        "The average distance between the two words",
        "The natural log of the count, ln X(i, j)",
      ],
      answer: 3,
      why: [
        "Not correct: the dot product is matched to the log of the count, not the count. Using the log keeps huge counts from dominating.",
        "Not correct: f(X) only scales the error term. It is not the value the dot product is fitted to.",
        "Not correct: distance is used while building the counts, but the objective fits the finished count, not a distance.",
        "Correct: the squared error compares the dot product plus biases with ln X(i, j), so training pulls them together.",
      ],
    },
    {
      q: T`Two sentences, "{{input.sentence1}}" and "{{input.sentence2}}", are scanned with a window of {{input.window}} and 1/d weights. What is the entry of the co-occurrence matrix for the words {{input.word1}} and {{input.word2}}?`,
      compute: true,
      options: [
        "The average of the two shares",
        "Each share counted as 1/(d + 1)",
        "The shares 1/d added over both sentences",
        "Every pair counted as 1, with no decay",
      ],
      answer: 2,
      why: [
        "Not correct: this divides the total by the number of sentences, {{f.alt.average}}. X is a sum over the corpus, not a mean.",
        "Not correct: this uses 1/(d + 1), which gives {{f.alt.offset}}. A pair at distance d adds 1/d, so next-door words add 1.",
        "Correct: the distances are {{alt.gap.0}} and {{alt.gap.1}}, so the shares are {{f.alt.part.0}} and {{f.alt.part.1}}, and they add up to {{f.alt.x}}.",
        "Not correct: counting 1 per sentence ignores distance and gives {{f.alt.noDecay}}. GloVe lets nearer pairs count more.",
      ],
    },
  ],
  // Exam numbers are {{placeholders}} filled from app/src/subjects/u2-4-4.js.
  exam: [
    {
      prompt: "GloVe co-occurrence weights. (10 marks)",
      parts: [
        {
          ask: "The corpus is {{s.corpus}}. A pair of words at distance d adds 1/d to its entry. With a window of {{window}}, compute X for the pairs {{s.pairs}}.",
          marks: 10,
          answer:
            "Number the words of each sentence from 0. A pair at distance d adds 1/d, once for every sentence that holds both words. (is, it): {{s.sums.0}} = {{isIt}}. (a, it): {{s.sums.1}} = {{aIt}}. (nice, it): {{s.sums.2}} = {{f.niceIt}}. (evening, it): {{s.sums.3}} = {{f.eveningIt}}. The second sentence has no it, so it adds nothing to any of the four.",
          check: {
            label: "X for the four pairs, in the order asked (4 numbers)",
            expectedKey: "itRow",
            steps: [
              "Number the words of each sentence from 0. A pair at distance d adds 1/d, once for every sentence that holds both words.",
              "(is, it): {{s.sums.0}}. (a, it): {{s.sums.1}}.",
              "(nice, it): {{s.sums.2}}. (evening, it): {{s.sums.3}}.",
            ],
          },
        },
      ],
    },
  ],
  data: {
    text: ["It is a nice evening", "Good Evening", "Is it a nice evening"],
    window: 4,
    cells: [["is", "it"], ["a", "it"], ["nice", "it"], ["evening", "it"]],
    computed: {
      isIt: "cooccurrence(tokenize(text), 4): X[is][it]: 2",
      aIt: "X[a][it]: 1.5",
      niceIt: "X[nice][it]: 0.8333",
      eveningIt: "X[evening][it]: 0.5833",
      weights: "gloveWeight(2): 0.0532; gloveWeight(100): 1",
    },
  },
};
