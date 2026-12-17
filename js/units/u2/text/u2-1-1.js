// 2.1.1 Statistical view of language. Statistical NLP basics, split into beats.
const T = String.raw;

export const subject = {
  id: "u2-1-1",
  title: "The statistical view of language",
  theory: [
    {
      label: "Rules break, data adapts",
      points: [
        "A hand-written rule such as 'if the sentence contains good, it is positive' fails on “The movie is not good”.",
        "Statistical NLP writes no rules by hand.",
        "It learns patterns from a large collection of text instead.",
      ],
      figure: "Two columns. Left: the rule fires on 'good' and shows a wrong green tick on 'not good'. Right: a model trained on many labelled examples gets it right.",
    },
    {
      label: "Language is not random",
      points: [
        "Words appear in predictable patterns, and the chance of a word can be learned from earlier observations.",
        "After seeing “I love AI”, “I love NLP” and “I love Python”, the model learns that love almost always follows I.",
      ],
      formula: T`P(\text{love}\mid\text{I})
=\dfrac{\text{count}(\text{I love})}{\text{count}(\text{I as first word of a pair})}
=\dfrac{3}{3}=1`,
      inWords: "of every pair that starts with I, the share that continues with love; here all three.",
      symbols: [
        { sym: "$P(\\text{love}\\mid\\text{I})$", means: "probability that love comes next, given the previous word is I" },
        { sym: "$\\mid$", means: "given, read as given that" },
        { sym: "$\\text{count}(\\cdot)$", means: "how many times that word or pair appears in the corpus" },
      ],
      pitfalls: [
        {
          lead: "Do not confuse the two directions.",
          text: "P(love | I) asks how likely love is right after I. P(I | love) asks how likely I is right after love. Here the first is 1 and the second is 0, because no sentence has I after love.",
        },
      ],
      figure: "Three short sentences stacked; the word after I is highlighted in each, and a bar shows love taking 100 percent of the next-word choices.",
    },
    {
      label: "Predict the next word",
      points: [
        "Given “I love”, the model ranks the candidates by learned probability.",
        "AI, NLP and Python each get 1/3 in this tiny corpus.",
        "The same idea powers keyboard prediction, autocomplete, speech recognition and spell checking.",
      ],
      formula: T`P(w_2\mid w_1)=\dfrac{\text{count}(w_1\,w_2)}{\text{count}(w_1)}
\text{count}(w_1)=\sum_{w}\text{count}(w_1\,w)`,
      inWords: "the chance of the next word is its pair count over the count of the word before it, and that count is the sum of the pair counts.",
      symbols: [
        { sym: "$P(w_2\\mid w_1)$", means: "probability that the second word comes next, given the first" },
        { sym: "$w_1, w_2$", means: "first and second word of a pair" },
        { sym: "$\\text{count}(\\cdot)$", means: "how many times that word or pair appears in the corpus" },
        { sym: "$\\sum_{w}$", means: "add up over every word w that can follow the first word" },
      ],
      figure: "A text box reading 'I love ___' with three candidate chips; each chip's width is its learned probability, all equal at 0.3333.",
    },
    {
      label: "Where it is used",
      points: [
        "Statistical models of language were the starting point for many applications.",
        "These include machine translation, speech recognition, predictive text and spell checking.",
        "They also include chatbots, search engines, text classification and question answering.",
      ],
      figure: "A ring of eight application icons around the word 'corpus', with arrows from the corpus to each.",
    },
    {
      label: "Strengths and limits",
      points: [
        "Strengths: it learns automatically, scales to large data, beats hand-written rules on open-ended tasks and adapts to new text.",
        "Limits: it needs a lot of data and finds rare words hard.",
        "It cannot grasp deep meaning and inherits the bias of its training text.",
      ],
      pitfalls: [
        {
          lead: "Statistics is not understanding.",
          text: "A model that predicts love after I does not know what love means. It counts. Say 'learns patterns from data', not 'understands'.",
        },
        {
          lead: "The corpus decides everything.",
          text: "The model can only learn what its corpus shows, including its bias. A news corpus gives poor predictions for chat text.",
        },
      ],
      figure: "A balance with four strengths on one side and four limits on the other; the limit 'data bias' is tinted red.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-1-1.js.
  intuition: {
    text: "Count which word comes next, and the counts become probabilities. In these three sentences I is followed by love {{countILove}} times out of {{iPairs}}, so love gets probability {{pLoveGivenI}} after I. Love is followed by AI, NLP and Python once each out of {{lovePairs}}, so each gets {{f.afterLove.0}}. Edit a sentence and the shares move. No rule is written, only counts.",
    figure: "Three editable sentences and a row of word buttons. Pick the word to continue; a bar for every word that follows it shows its count and its probability. A word that nothing follows says so instead of showing a number.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model is trained on three sentences, with no start or end markers: {{s.corpus.0}}; {{s.corpus.1}}; {{s.corpus.2}}. Count word pairs only. Find $P(\text{love}\mid\text{I})$ as a pair count over a first-word count, to four decimals. Further parts follow.`,
    steps: [
      {
        label: "Write down the three sentences",
        calc: T`Sentence 1: {{s.corpus.0}}
Sentence 2: {{s.corpus.1}}
Sentence 3: {{s.corpus.2}}`,
        why: "These sentences are the only text the model learns from.",
      },
      {
        label: "Count the pairs that start with I",
        formula: T`\text{count}(w_1)
=\sum_{w}\text{count}(w_1\,w)`,
        inWords: "the count of a first word is the total of its pair counts, taken over every word that can follow it.",
        calc: T`Pairs that start with I: {{iPairs}}
Of those, the pair $\text{I love}$: {{countILove}}`,
        why: "A pair is two words side by side; only pairs that start with the given word count.",
      },
      {
        label: "Divide to get the probability",
        formula: T`P(w_2\mid w_1)
=\dfrac{\text{count}(w_1\,w_2)}{\text{count}(w_1)}`,
        inWords: "of the pairs that start with the first word, the share that continue with the second.",
        calc: T`$P(\text{love}\mid\text{I})$ = {{countILove}} / {{iPairs}} = {{f.pLoveGivenI}}`,
        why: "A probability of one means love is the only word seen after I in these sentences, not that it always follows I.",
      },
      {
        ask: T`Part 2: find the probability of each word that follows $\text{love}$, to four decimals.`,
        label: "Count what follows love",
        formula: T`\text{count}(w_1)
=\sum_{w}\text{count}(w_1\,w)`,
        inWords: "here the first word is love: add the pair counts for AI, NLP and Python.",
        calc: T`Pairs that start with love: {{lovePairs}}
love AI: {{afterLoveCounts.0}}   love NLP: {{afterLoveCounts.1}}   love Python: {{afterLoveCounts.2}}`,
        why: "Each sentence adds one pair that starts with love.",
      },
      {
        label: "Divide each count",
        formula: T`P(w_2\mid w_1)
=\dfrac{\text{count}(w_1\,w_2)}{\text{count}(w_1)}`,
        inWords: "the same division, once for each word that follows love.",
        calc: T`$P(\text{AI}\mid\text{love})$ = {{afterLoveCounts.0}} / {{lovePairs}} = {{f.afterLove.0}}
$P(\text{NLP}\mid\text{love})$ = {{afterLoveCounts.1}} / {{lovePairs}} = {{f.afterLove.1}}
$P(\text{Python}\mid\text{love})$ = {{afterLoveCounts.2}} / {{lovePairs}} = {{f.afterLove.2}}`,
        why: "The three shares add up to one, because every pair that starts with love is counted once.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Mark every I and the word right after it: {{iPairs}} pairs start with I, and all {{countILove}} are I love." },
      { caption: "Mark every love and the word right after it: {{lovePairs}} pairs start with love, one each for AI, NLP and Python." },
      { caption: "Tally the pairs: I love {{countILove}} of {{iPairs}}, and love AI, love NLP and love Python {{afterLoveCounts.0}} each of {{lovePairs}}." },
      { caption: "Divide each pair count by the count of its first word: love gets {{pLoveGivenI}} after I, and AI, NLP and Python get {{f.afterLove.0}} each after love." },
    ],
  },
  // Old Check mapping: 2.1 #0 (rule against data) and #5 (unseen pair) moved here; #1 to #4 belong to u2-1-2.
  check: [
    {
      q: "Why does a statistical approach handle “The movie is not good” better than the rule 'if the sentence contains good, it is positive'?",
      options: [
        "It keeps a much longer list of hand-written rules, so more sentences are covered.",
        "It learns from labelled examples that “not good” differs from “good”; no rule is written.",
        "It reads the sentence twice and checks its grammar before it labels the word good.",
        "It deletes the word not first, so the sentence is scored as if it only said good.",
      ],
      answer: 1,
      why: [
        "Not correct: a longer list is still written by hand, and no list can cover every phrase such as “not good”.",
        "Correct: statistical NLP learns patterns from data, so the effect of not is picked up from examples instead of being coded by hand.",
        "Not correct: reading twice and checking grammar does not teach the model that not flips the meaning; examples do.",
        "Not correct: deleting not would make “not good” look positive, which is the very mistake the hand-written rule makes.",
      ],
    },
    {
      q: "A model counts the three sentences with plain counts and is then asked for P(I | love), a pair it never saw. What does it give?",
      options: [
        "A very small positive probability that the model adds on its own, so the pair is never zero.",
        "It leaves the pair out and scores the sentence from the pairs that it has seen before.",
        "Probability {{f.pIGivenLove}}, and any sentence that contains this pair then gets probability {{f.pIGivenLove}} too.",
        "It stops with an error, because a pair that was not in the training text cannot be scored.",
      ],
      answer: 2,
      why: [
        "Not correct: plain counts add nothing on their own; a pair that was never seen has count 0, so its share is 0, not a small positive number.",
        "Not correct: the model does not skip the pair; it multiplies by the pair's probability, and that probability is 0.",
        "Correct: the pair never occurs, so its count is 0 and its probability is {{f.pIGivenLove}}; a product with a zero factor is 0.",
        "Not correct: a count of 0 is a valid number, so no error occurs; the damage is that the probability is 0.",
      ],
    },
    {
      q: "Which question does P(AI | love) answer?",
      options: [
        "How likely AI is to be the word right after love.",
        "How likely love is to be the word right after AI.",
        "How often AI appears anywhere in the whole corpus.",
        "How many sentences contain both AI and love.",
      ],
      answer: 0,
      why: [
        "Correct: the word after the bar is the one we are given, so this is the share of times AI follows love; here it is {{f.afterLove.0}}.",
        "Not correct: that swaps the two words. It is P(love | AI), and no sentence puts a word after AI, so these sentences cannot compute it.",
        "Not correct: that is the share of AI among all words, which ignores which word comes before it.",
        "Not correct: counting sentences with both words ignores order, but P(AI | love) depends on the word right after love.",
      ],
    },
    {
      q: "After love, the model gives AI, NLP and Python {{f.afterLove.0}} each. Where does that number come from?",
      options: [
        "The model picks the next word at random, so the three words must share the probability equally.",
        "Love starts {{lovePairs}} pairs and AI, NLP and Python each end one of them.",
        "The vocabulary has {{V}} words, so every possible next word gets one share out of {{V}}.",
        "Each of the three words appears once among all the {{N}} words that the corpus contains.",
      ],
      answer: 1,
      why: [
        "Not correct: nothing is random here; the equal shares come from counts that happen to be equal.",
        "Correct: love starts {{lovePairs}} pairs and each of AI, NLP and Python ends one of them, so each gets 1/{{lovePairs}} = {{f.afterLove.0}}.",
        "Not correct: sharing out {{V}} ways would give {{f.uniform}} each and ignores the counts; I and love never follow love, yet would get a share.",
        "Not correct: one of {{N}} words is the share of a word anywhere in the text, {{f.perWord}}, not its share after love.",
      ],
    },
    {
      q: "A corpus has four sentences: {{input.corpus.0}}, {{input.corpus.1}}, {{input.corpus.2}} and {{input.corpus.3}}. With plain counts, what is P({{input.next}} | {{input.history}})?",
      compute: true,
      options: [
        "The count of eat rice divided by every word in the corpus",
        "The count of eat rice divided by every pair in the corpus",
        "The sentences with eat rice divided by all the sentences",
        "The count of eat rice divided by the pairs that start with eat",
      ],
      answer: 3,
      why: [
        "Not correct: {{alt.count}} out of all {{alt.words}} words is {{f.alt.byWords}}; it divides by every word, not just the pairs that start with {{input.history}}.",
        "Not correct: {{alt.count}} out of all {{alt.pairs}} pairs is {{f.alt.byPairs}}; it divides by every pair, not just the pairs that start with {{input.history}}.",
        "Not correct: {{alt.withPair}} of {{alt.sentences}} sentences contain the pair, giving {{f.alt.bySentences}}; that divides by sentences, not by the pairs that start with {{input.history}}.",
        "Correct: {{input.history}} starts {{alt.context}} pairs and {{alt.count}} of them are {{input.history}} {{input.next}}, so {{alt.count}} / {{alt.context}} = {{f.alt.right}}.",
      ],
    },
  ],
  data: {
    corpus: ["I love AI", "I love NLP", "I love Python"],
    computed: {
      pLoveGivenI: "bigramProb(model, 'i', 'love') from js/core/ngram.js, boundary off: 1",
      pAIGivenLove: "bigramProb(model, 'love', 'ai'): 1/3 = 0.3333",
      pNLPGivenLove: "bigramProb(model, 'love', 'nlp'): 0.3333",
    },
  },
};
