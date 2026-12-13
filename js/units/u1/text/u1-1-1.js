// 1.1.1 What NLP is. Plain data, no DOM.
export const subject = {
  id: "u1-1-1",
  title: "What NLP is",
  theory: [
    {
      label: "Define NLP",
      points: [
        "Natural language processing (NLP) is the part of AI that lets computers read, interpret and generate human language.",
        "It combines linguistics, computer science and machine learning.",
        "It bridges binary machine data and everyday English or Nepali.",
        "Typical goals: understand a legal document, detect sentiment in reviews, write meaningful text.",
      ],
      pitfalls: [
        {
          lead: "NLP is not only understanding.",
          text: "It also covers generation, as in summarization and chatbots. Define it as reading, interpreting and generating language.",
        },
      ],
      figure: "Animated timeline, empty axis from 1950 to now, headed by the line: NLP = linguistics + computer science + machine learning.",
    },
    {
      label: "Era 1: hand-written rules",
      points: [
        "Early systems ran on hand-written rules.",
        "Turing proposed his test in 1950; ELIZA (1966) chatted by pattern matching, with no understanding.",
        "Shallow parsers and early machine translation followed in the 1970s.",
        "Rules were easy to read, but every new case needed a new rule.",
      ],
      pitfalls: [
        {
          lead: "Rules did not vanish.",
          text: "Rule-based systems still suit narrow, well-defined domains and parts of today's pipelines, such as date patterns. Say that statistics took over for open-ended language, not that rules disappeared everywhere.",
        },
        {
          lead: "A fluent reply is not understanding.",
          text: "ELIZA matched patterns and echoed words back. Good-looking output alone does not show that the system understood.",
        },
      ],
      figure: "Timeline segment 1950s to 1970s lights up with markers: Turing test 1950, ELIZA 1966.",
    },
    {
      label: "Era 2: statistics",
      points: [
        "Once large text collections (corpora) existed, models learned patterns from counts.",
        "Hidden Markov models tagged parts of speech in the 1980s.",
        "IBM's Candide translated statistically in 1990, and n-gram models spread by 1999.",
        "Machine learning classifiers such as Naive Bayes, SVMs and CRFs followed.",
      ],
      figure: "Timeline segment 1980s to 2000s with markers: HMM tagging 1980s, Candide 1990, n-grams 1999.",
    },
    {
      label: "Era 3: neural networks",
      points: [
        "Word2Vec (2013) turned words into dense vectors.",
        "Sequence-to-sequence models (2014) improved translation, and attention arrived in 2015.",
        "The Transformer (2017) replaced recurrence with attention.",
        "Models now learned features from data instead of relying on hand-built ones.",
      ],
      figure: "Timeline segment 2010s with markers: Word2Vec 2013, seq2seq 2014, attention 2015, Transformer 2017.",
    },
    {
      label: "Era 4: foundation models",
      points: [
        "One large model is pretrained on huge text, then adapted to many tasks.",
        "GPT and BERT appeared in 2018; GPT-3 followed in 2020 and chat assistants such as ChatGPT in 2022.",
        "These models drive chatbots, text generation and retrieval-augmented systems.",
      ],
      pitfalls: [
        {
          lead: "Name one system per era.",
          text: "ELIZA 1966, HMM tagging 1980s, Word2Vec 2013, BERT and GPT 2018. The Transformer is 2017 and BERT is 2018; do not swap them.",
        },
      ],
      figure: "Timeline segment 2018 onwards with markers: GPT and BERT 2018, GPT-3 2020, ChatGPT 2022. All four eras now visible as coloured bands.",
    },
    {
      label: "Applications",
      points: [
        "Machine translation (Google Translate) and sentiment analysis (reviews, Twitter).",
        "Text summarization and chatbots and assistants (Siri, Alexa).",
        "Information retrieval (search engines) and question answering.",
        "Most are built from smaller tasks, such as tokenization, tagging and parsing, covered in the next topics.",
      ],
      figure: "Six labelled tiles, each linked by a thin line to the era in which it first worked well.",
    },
    {
      label: "Why language is hard: ambiguity",
      points: [
        "The same string can mean several things, at four levels.",
        "Lexical: bank is a river edge or a lender.",
        "Syntactic: I saw the man with the telescope has two structures.",
        "Semantic: Every student read a book may mean one shared book or one each.",
        "Pragmatic: Can you pass the salt? is a request.",
      ],
      pitfalls: [
        {
          lead: "Name the ambiguity level first.",
          text: "Lexical is about one word, syntactic about structure, semantic about meaning, pragmatic about the speaker's intent. Give the level, then the two readings.",
        },
      ],
      figure: "Four-row ladder, one row per ambiguity level. Each row shows the example sentence and its two readings side by side.",
    },
    {
      label: "Meaning needs context",
      points: [
        "Grammar is not enough: Colorless green ideas sleep furiously is grammatical but meaningless.",
        "Meaning also depends on context, on words with several senses and on informal language.",
        "A system must choose one reading from many.",
        "That choice is the core difficulty every later method tries to solve.",
      ],
      figure: "The Chomsky sentence with its parse intact but a red cross on meaning, then the bank sentence resolved by one context word.",
    },
  ],
};
