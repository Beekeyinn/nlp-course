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
      formula: T`P(\text{love}\mid\text{I})=\dfrac{\text{count}(\text{I love})}{\text{count}(\text{I as first word of a pair})}=\dfrac{3}{3}=1`,
      inWords: "of every pair that starts with I, the share that continues with love; here all three.",
      pitfalls: [
        {
          lead: "Do not confuse the two directions.",
          text: "P(love | I) asks what follows I. P(I | love) asks what comes before love. They are different numbers.",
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
        "Strengths: it learns automatically, scales to large data, beats hand-written rules and adapts to new text.",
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
  data: {
    corpus: ["I love AI", "I love NLP", "I love Python"],
    computed: {
      pLoveGivenI: "bigramProb(model, 'i', 'love') from js/core/ngram.js, boundary off: 1",
      pAIGivenLove: "bigramProb(model, 'love', 'ai'): 1/3 = 0.3333",
      pNLPGivenLove: "bigramProb(model, 'love', 'nlp'): 0.3333",
    },
  },
};
