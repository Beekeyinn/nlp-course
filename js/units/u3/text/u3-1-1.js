// 3.1.1 Deep learning for NLP. Short subject: theory and pitfalls, one live softmax number in data.
const T = String.raw;

export const subject = {
  id: "u3-1-1",
  title: "Deep learning for NLP",
  theory: [
    {
      label: "Why neural networks",
      points: [
        "Rule-based systems, bag-of-words and TF-IDF often miss meaning, word order and context.",
        "A bag of words keeps only how often each word occurs, so “dog bites man” and “man bites dog” look the same.",
        "Neural networks learn layered representations from data.",
        "They can model sequential dependencies in text.",
      ],
      figure: "Two sentences, “dog bites man” and “man bites dog,” give the same bag-of-words counts on the left; on the right a network keeps them apart. The swapped words are coloured.",
    },
    {
      label: "From text to numbers",
      points: [
        "Tokenization splits the text into tokens.",
        "An embedding layer maps each token id to a dense vector, as Word2Vec and GloVe do (BERT also produces vectors, but they are contextual: the same word gets a different vector in each sentence).",
        "With a vocabulary of 10,000 words, a one-hot vector has 10,000 entries and a 100-dimensional embedding has 100.",
      ],
      formula: T`\mathbf{e}_w = E_{w,:}\qquad E\in\mathbb{R}^{|V|\times d}`,
      inWords: "the embedding of word w is row w of the embedding matrix E, which has one row per vocabulary word and d columns.",
      symbols: [
        { sym: "$\\mathbf{e}_w$", means: "embedding vector of word w" },
        { sym: "$E$", means: "embedding matrix, one row per vocabulary word" },
        { sym: "$E_{w,:}$", means: "row w of E, all its columns" },
        { sym: "$\\mathbb{R}$", means: "real numbers" },
        { sym: "$|V|$", means: "vocabulary size, the number of distinct words" },
        { sym: "$d$", means: "embedding dimension, the length of each word vector" },
      ],
      figure: "A token id picks one row out of a tall embedding table; the row moves out as a short coloured vector.",
      pitfalls: [
        {
          lead: "Do not call a one-hot vector an embedding.",
          text: "In a one-hot vector every pair of words is equally far apart, so dog is as far from cat as from car. Only a learned embedding places related words close together; name the right one.",
        },
        {
          lead: "Neural does not mean no preprocessing.",
          text: "The network still receives token ids and vectors, so tokenization comes first. Tokenization and embedding together are the input representation.",
        },
      ],
    },
    {
      label: "Hidden layers",
      points: [
        "The hidden part can be fully connected layers (basic models), recurrent layers (RNNs), convolutional layers (CNNs) or transformer layers (attention-based).",
        "Recurrent layers read a sequence in order.",
        "Transformers use attention.",
        "Unit 3 covers recurrence and Unit 4 covers attention.",
      ],
      figure: "Four stacked blocks labelled fully connected, recurrent, convolutional and transformer between an input row and an output row; recurrent is highlighted.",
    },
    {
      label: "Output layers",
      points: [
        "The output layer matches the task.",
        "Softmax gives one probability per class, and the probabilities sum to 1.",
        "Sigmoid gives one yes-or-no probability. A linear layer gives a free number.",
        "Scores [2, 1, 0] become [0.6652, 0.2447, 0.0900] under softmax.",
      ],
      formula: T`p_k=\mathrm{softmax}(z)_k=\dfrac{e^{z_k}}{\sum_{j}e^{z_j}}`,
      inWords: "exponentiate each score, then divide by the total so the results are positive and add up to 1.",
      symbols: [
        { sym: "$\\mathrm{softmax}$", means: "turns scores into probabilities that add up to 1" },
        { sym: "$z_k$", means: "score of option k" },
        { sym: "$e$", means: "Euler's number, the base of the natural exponential" },
        { sym: "$z_j$", means: "score of option j, one term of the total" },
        { sym: "$\\sum$", means: "add up the terms that follow" },
        { sym: "$j$", means: "index running over all options" },
        { sym: "$p_k, p_j$", means: "share (probability) given to option k, or to option j" },
      ],
      figure: "Three bars for scores 2, 1, 0 morph into three bars of heights 0.6652, 0.2447, 0.0900 that together fill a unit-length stack.",
      pitfalls: [
        {
          lead: "Match the output layer to the task.",
          text: "Softmax spreads one unit of probability over several classes. Sigmoid scores one yes-or-no question on its own. Using softmax for a two-label problem where both labels can be true forces them to compete.",
        },
      ],
    },
    {
      label: "Tasks and shapes",
      points: [
        "Typical tasks are sentiment analysis, machine translation, named entity recognition, question answering, summarisation and language modelling.",
        "Tasks differ in how many items go in and how many come out.",
        "The output can be one label for a whole sentence, one tag per word, or a new sentence of a different length.",
      ],
      figure: "Three small diagrams: many tokens to one label, many tokens to many tags, and a short sentence to a longer one.",
    },
    {
      label: "Why sequences are special",
      points: [
        "Sentences differ in length, and word order carries meaning.",
        "A network with a fixed input size cannot read a 5-word and a 50-word sentence the same way.",
        "Padding is one fix.",
        "A recurrent network is another: it reuses one set of weights at every position, so any length works.",
      ],
      figure: "A 5-word and a 12-word sentence enter the same box; the fixed-size box rejects the long one and the recurrent chain simply gets longer.",
      pitfalls: [
        {
          lead: "A fixed input size cannot read sentences of different lengths on its own.",
          text: "Feedforward layers need the same number of inputs every time. Say how you handle length: padding or truncation, or a recurrent layer.",
        },
      ],
    },
    {
      label: "Remember",
      points: [
        "A bag of words keeps counts but loses order.",
        "Tokenize first, then look up an embedding row per token.",
        "Output layer: softmax for classes, sigmoid for yes or no, linear for a number.",
        "Softmax shares are positive and add up to 1.",
        "A recurrent layer reuses one set of weights, so any length works.",
      ],
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-1-1.js.
  intuition: {
    text: T`The last layer of a network gives one raw score per class, here {{logits.0}}, {{logits.1}} and {{logits.2}}. Raw scores can be any size and need not add up to anything. Softmax turns them into the shares {{f.probs.0}}, {{f.probs.1}} and {{f.probs.2}}. Every share is positive, the shares add up to 1, and a higher score always takes a bigger share.`,
    figure: "Three classes, each with a score slider and a number box. Beside each score a bar shows its softmax share, with the exponential of the score and the share printed. A total row shows the sum of the exponentials and the sum of the shares. A reset button restores the worked scores.",
  },
  workItOut: {
    kind: "calc",
    question: T`A network's last layer gives {{classes}} raw class scores: {{logits.0}}, {{logits.1}} and {{logits.2}}. Compute the softmax share of every class, to four decimals, and show that the shares add up to 1, allowing one digit of rounding. Trap: raise $e$ to each score first; do not divide the raw scores by their total.`,
    steps: [
      {
        label: "Pick the scores",
        calc: T`$z$ = [{{logits.0}}, {{logits.1}}, {{logits.2}}]
one raw score for each of the {{classes}} classes`,
        why: "The output layer gives one raw score per class.",
      },
      {
        label: "Raise e to each score",
        formula: T`e^{z_k}`,
        inWords: "raise e to the power of the score of class k, once for every class.",
        calc: T`$e^{{{logits.0}}}$ = {{f.exps.0}}
$e^{{{logits.1}}}$ = {{f.exps.1}}
$e^{{{logits.2}}}$ = {{f.exps.2}}`,
        why: "Exponentials are always positive, and a higher score gives a much higher value.",
      },
      {
        label: "Add them up",
        formula: T`\sum_{j}e^{z_j}`,
        inWords: "add the exponentials of all the scores into one total.",
        calc: "sum = {{f.exps.0}} + {{f.exps.1}} + {{f.exps.2}} = {{f.expSum}}",
        why: "The sum is the total that every share is measured against. Adding the rounded exponentials by hand gives {{f.handSum}}, against the exact {{f.expSum}}; the shares agree at four decimals either way.",
      },
      {
        label: "Divide each by the sum",
        formula: T`p_k=\dfrac{e^{z_k}}{\sum_{j}e^{z_j}}`,
        inWords: "the share of a class is its exponential divided by the total of all the exponentials.",
        calc: T`$p_1$ = {{f.exps.0}} / {{f.expSum}} = {{f.probs.0}}
$p_2$ = {{f.exps.1}} / {{f.expSum}} = {{f.probs.1}}
$p_3$ = {{f.exps.2}} / {{f.expSum}} = {{f.probs.2}}`,
        why: "Each share is its exponential over the total, so no share can be negative.",
      },
      {
        label: "Check the shares",
        formula: T`\sum_{j}p_j=1`,
        inWords: "add the share of every class and compare the total with one.",
        calc: "{{f.probs.0}} + {{f.probs.1}} + {{f.probs.2}} adds to {{f.handProbSum}} by hand, {{f.probSum}} unrounded",
        why: "The shares add up to one, and the largest score owns the largest share. The printed shares are rounded, so adding them by hand can land one digit off; {{f.probSum}} is the unrounded sum.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The text {{s.context}} is split into tokens, and a vocabulary of {{c.size}} words gives every token one of {{c.size}} ids: {{toy.ids.0}} and {{toy.ids.1}}." },
      { caption: "Each token id picks one row of the embedding table: a one-hot vector would hold {{c.size}} numbers, the embedding row only {{dim}}. The first {{toy.shown}} numbers of the two rows are drawn." },
      { caption: "The hidden layers read the {{dim}}-number vectors and hand one hidden vector to the output layer: it starts [{{f.toy.hidden.0}}, {{f.toy.hidden.1}}, {{f.toy.hidden.2}}, {{f.toy.hidden.3}}]." },
      { caption: "The output layer gives one raw score per class: {{logits.0}}, {{logits.1}} and {{logits.2}}." },
      { caption: "Softmax turns the scores into the shares {{f.probs.0}}, {{f.probs.1}} and {{f.probs.2}}, which add up to 1." },
    ],
  },
  check: [
    {
      q: "Scores [{{logits.0}}, {{logits.1}}, {{logits.2}}] go through softmax. What share does the first class get?",
      options: [
        "{{f.rawShare}}: the first score divided by the total of the scores",
        T`{{f.probs.0}}: $e^{{{logits.0}}}$ divided by the sum of the three exponentials`,
        "{{f.sigmoidOne}}: the sigmoid of the second score on its own",
        "{{f.evenShare}}: one third, because softmax shares evenly",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.rawShare}} divides the raw score by the raw total. Softmax raises e to each score first, so the shares come out differently.",
        T`Correct: $e^{{{logits.0}}}$ = {{f.exps.0}} and the three exponentials add up to {{f.expSum}}, which gives {{f.probs.0}}.`,
        "Not correct: {{f.sigmoidOne}} is the sigmoid of the single score {{logits.1}}. Softmax compares all the scores, not one.",
        "Not correct: equal shares of {{f.evenShare}} would need equal scores, but the first score is the largest, so its share is larger.",
      ],
    },
    {
      q: "The vocabulary has {{c.size}} words. How many numbers describe one word as a one-hot vector, and as a {{dim}}-dimensional embedding?",
      options: [
        "{{dim}} for the one-hot vector and {{c.size}} for the embedding",
        "{{c.size}} for both: the embedding is a renamed one-hot vector",
        "{{c.size}} for the one-hot vector and {{dim}} for the embedding",
        "1 for the one-hot vector and {{dim}} for the embedding",
      ],
      answer: 2,
      why: [
        "Not correct: this swaps the two. A one-hot vector needs one slot for every vocabulary word, so it is the long one.",
        "Not correct: an embedding is a different object, a short dense row of the embedding table, not the one-hot vector renamed.",
        "Correct: the one-hot vector has one slot per word ({{c.size}}), almost all zeros, and the embedding is a dense row of only {{dim}} numbers.",
        "Not correct: a one-hot vector still has one slot per vocabulary word. The single 1 marks which word, but the vector has {{c.size}} entries.",
      ],
    },
    {
      q: "A model must output one probability that a review is positive. Which output layer fits?",
      options: [
        "A softmax over a single class, since it gives probabilities",
        "A linear layer, because it gives any real number",
        "A ReLU layer, because it gives any number above zero",
        "A sigmoid layer, because it gives one number from 0 to 1",
      ],
      answer: 3,
      why: [
        "Not correct: softmax over one class always outputs 1, because the single share must take the whole total.",
        "Not correct: a linear output can be negative or above one, so it is not a probability.",
        "Not correct: ReLU has no upper limit, so its output can be above one and is not a probability.",
        "Correct: sigmoid squeezes any score into the range 0 to 1, which fits one yes-or-no probability.",
      ],
    },
    {
      q: "Why do “dog bites man” and “man bites dog” look the same to a bag of words?",
      options: [
        "It counts how often each word occurs and ignores the order",
        "It drops the verb, so only two words are left to compare",
        "It maps every word to the same embedding vector",
        "It splits each sentence into letters instead of words",
      ],
      answer: 0,
      why: [
        "Correct: both sentences contain the same words the same number of times, and a bag of words keeps only those counts, not the order.",
        "Not correct: a bag of words keeps every word, the verb included. The two sentences match because the counts match.",
        "Not correct: a bag of words does not use embeddings at all. It only counts words.",
        "Not correct: it still works with words. Splitting into letters would be a different tokenization and would not explain the match.",
      ],
    },
    {
      q: "A network's output layer gives scores {{input.score1}}, {{input.score2}} and {{input.score3}} for three classes. After softmax, what share does the first class get?",
      compute: true,
      options: [
        "The first score over the total of the scores",
        "Softmax over all three scores",
        "Softmax over the first two scores only",
        "The sigmoid of the first score",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.rawShare}} is {{input.score1}} over the raw total {{alt.total}}. Softmax raises e to each score first.",
        "Correct: the exponentials are {{f.alt.exps.0}}, {{f.alt.exps.1}} and {{f.alt.exps.2}}, they add up to {{f.alt.expSum}}, and the first share is {{f.alt.probs.0}}.",
        "Not correct: {{f.alt.twoOnly}} leaves out the third class. Its exponential still counts in the total, so leaving it out makes the share too high.",
        "Not correct: {{f.alt.sigmoid}} is the sigmoid of {{input.score1}} alone. Softmax compares all the scores, so one score cannot give the share.",
      ],
    },
  ],
  exam: [
    {
      prompt: "A classifier gives three raw class scores. Explain the role of the softmax output layer, compute the softmax shares for the scores [2, 1, 0], and size the embedding table of a vocabulary of 10,000 words with 100-dimensional embeddings. Say why a bag of words cannot tell two sentences with the same words apart. (10 marks)",
      parts: [
        {
          ask: "What does a softmax output layer do for a three-class task?",
          marks: 2,
          answer:
            "1 mark: softmax turns the raw scores into positive shares, one per class, that add up to 1. 1 mark: the largest score gets the largest share, so the shares can be read as class probabilities.",
        },
        {
          ask: "Compute the softmax shares for the scores [2, 1, 0].",
          marks: 4,
          answer:
            "1 mark: e² = 7.3891, e¹ = 2.7183 and e⁰ = 1. 1 mark: their sum is 11.1073. 1 mark: the first share is 7.3891 / 11.1073 = 0.6652. 1 mark: the other two shares are 2.7183 / 11.1073 = 0.2447 and 1 / 11.1073 = 0.0900.",
          check: {
            label: "Softmax shares (3 numbers)",
            expectedKey: "probs",
            steps: ["Raise e to each score: {{f.exps.0}}, {{f.exps.1}}, {{f.exps.2}}.", "Divide each by their sum, {{f.expSum}}."],
          },
        },
        {
          ask: "How many numbers does the embedding table hold?",
          marks: 2,
          answer: "1 mark: the table has one row per vocabulary word and one column per dimension. 1 mark: 10,000 × 100 = 1,000,000 numbers.",
          check: { label: "Numbers in the embedding table (1 number)", expectedKey: "tableSize", steps: ["Rows × columns: {{size}} words, {{dim}} numbers each."] },
        },
        {
          ask: "Why can a bag of words not tell “dog bites man” from “man bites dog”?",
          marks: 2,
          answer: "1 mark: a bag of words keeps only how often each word occurs. 1 mark: both sentences hold the same three words once each, so the counts match and the order is lost.",
        },
      ],
    },
  ],
  data: {
    softmax: { logits: [2, 1, 0] },
    bag: { a: "dog bites man", b: "man bites dog" },
    vocab: { size: 10000, dim: 100 },
    computed: {
      "softmax.probs": "softmax(data.softmax.logits) from js/core/attention.js, shown to 4 decimals",
      "vocab.oneHotLength": "data.vocab.size",
      "vocab.embeddingLength": "data.vocab.dim",
    },
  },
};
