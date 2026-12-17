// 1.1.1 What NLP is. Plain data, no DOM.
const T = String.raw;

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
        "Machine translation began in the 1950s, and hand-built grammars and parsers grew through the 1970s.",
        "Rules were easy to read, but every new case needed a new rule.",
      ],
      formula: T`g=t_{\text{late}}-t_{\text{early}}`,
      inWords: "the gap between two landmarks is the later year minus the earlier year.",
      symbols: [
        { sym: "$g$", means: "number of years between the two landmarks" },
        { sym: "$t_{\\text{late}}$", means: "year of the later landmark" },
        { sym: "$t_{\\text{early}}$", means: "year of the earlier landmark" },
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
      figure: "Timeline segment 1950s to 1970s lights up with markers: Turing test 1950, first machine translation demonstration 1954, ELIZA 1966.",
    },
    {
      label: "Era 2: statistics",
      points: [
        "Once large text collections (corpora) existed, models learned patterns from counts.",
        "Hidden Markov models tagged parts of speech in the 1980s.",
        "IBM researchers published a statistical approach to translation in 1990 (the work behind Candide), and n-gram models became standard in the 1990s.",
        "Machine learning classifiers such as Naive Bayes, SVMs and CRFs followed.",
      ],
      figure: "Timeline segment 1980s to 2000s with markers: HMM tagging 1980s, IBM statistical translation 1990, n-gram models 1990s.",
    },
    {
      label: "Era 3: neural networks",
      points: [
        "Word2Vec (2013) turned words into dense vectors.",
        "Sequence-to-sequence models (2014) improved translation, and attention was added to them in 2014 and 2015.",
        "The Transformer (2017) replaced recurrence with attention.",
        "Models now learned features from data instead of relying on hand-built ones.",
      ],
      figure: "Timeline segment 2010s with markers: Word2Vec 2013, seq2seq 2014, attention 2014 to 2015, Transformer 2017.",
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
  // New site fields; old site ignores them. {{x}} filled by app/src/subjects/u1-1-1.js from data.eras.
  intuition: {
    text: "A sentence on the page is just a string of symbols, yet a reader finds one meaning in it. A computer must do the same. Pick a level to see one string with two readings: {{levels}} levels, from a single word to the speaker's intent. Choosing between readings is the problem that the methods of the {{span}} years from {{year.turing}} to {{year.chatgpt}} each try to handle.",
    figure: "Four radio buttons, one per ambiguity level (Lexical, Syntactic, Semantic, Pragmatic). Choosing one prints its example string and, beneath it, two numbered readings side by side: reading 1 with a solid outline, reading 2 with a dashed outline. A hidden live region speaks the level, the string and both readings.",
  },
  workItOut: {
    kind: "walk",
    question:
      "ELIZA ({{year.eliza}}) matched hand-written patterns and echoed words back: name its era. Then place HMM tagging ({{when.hmm}}), Word2Vec ({{year.word2vec}}) and BERT ({{year.gptbert}}) in their eras, find the years from the Turing test ({{year.turing}}) to ELIZA, and name the ambiguity level of the word {{amb.0.text}} with its two readings.",
    steps: [
      {
        label: "Name the system and its era",
        calc: "ELIZA, {{year.eliza}}: it matched hand-written patterns and echoed words back\nEra: {{s.era.0}}",
        why: "A system that follows rules written by hand and learns nothing from data belongs to the first era.",
      },
      {
        label: "Order three landmarks",
        calc: "HMM tagging, {{when.hmm}}: {{s.era.1}}\nWord2Vec, {{year.word2vec}}: {{s.era.2}}\nBERT, {{year.gptbert}}: {{s.era.3}}",
        why: "Each landmark belongs to the era whose method it uses, and the eras come in this order.",
      },
      {
        label: "Count the years between two landmarks",
        formula: T`g=t_{\text{late}}-t_{\text{early}}`,
        inWords: "the gap between two landmarks is the later year minus the earlier year.",
        calc: "Turing test {{year.turing}} to ELIZA {{year.eliza}}\n{{year.eliza}} − {{year.turing}} = {{gap.turingEliza}} years",
        why: "Counting both end years would add one too many: a gap counts the years between the landmarks, not the landmarks themselves.",
      },
      {
        label: "Name the ambiguity level, then both readings",
        calc: "{{amb.0.text}}: {{amb.0.level}} ambiguity\nReading 1: {{amb.0.a}}\nReading 2: {{amb.0.b}}",
        why: "The level says where the two readings come from, and the system must still choose one.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Era 1 ({{s.era.0}}) puts {{perEra.0}} landmarks on the line, from {{year.turing}} to {{year.eliza}}." },
      { caption: "Era 2 ({{s.era.1}}) adds {{perEra.1}} more, so the line now holds {{cum.1}}." },
      { caption: "Era 3 ({{s.era.2}}) adds {{perEra.2}}, from {{year.word2vec}} to {{year.transformer}}, so the line holds {{cum.2}}." },
      { caption: "Era 4 ({{s.era.3}}) adds {{perEra.3}}, and all {{cum.3}} landmarks now span {{span}} years." },
    ],
  },
  check: [
    {
      q: "ELIZA ({{year.eliza}}) belongs to which era of NLP, and how did it work?",
      options: [
        "Statistical era: it learned word probabilities from a large text collection.",
        "Rule-based era: it matched hand-written patterns and echoed the user's words.",
        "Neural era: it turned each word into a vector and predicted the next reply.",
        "Foundation-model era: it was pretrained on web text and then adapted.",
      ],
      answer: 1,
      why: [
        "Not correct: ELIZA learned nothing from data. Word probabilities counted over large text collections belong to the statistics era, which came later.",
        "Correct: ELIZA ({{year.eliza}}) is a rule-based system. Its hand-written patterns picked a reply and echoed the user's words, with no understanding.",
        "Not correct: turning words into vectors is the neural era, which began with Word2Vec in {{year.word2vec}}, long after ELIZA.",
        "Not correct: pretraining on web text is the foundation-model era, which began with GPT and BERT in {{year.gptbert}}.",
      ],
    },
    {
      q: "Match each system to its era, in order: hidden Markov model tagging ({{when.hmm}}), Word2Vec ({{when.word2vec}}), BERT ({{when.gptbert}}).",
      options: [
        "Neural, statistical, foundation model.",
        "Statistical, neural, foundation model.",
        "Rule-based, neural, foundation model.",
        "Statistical, foundation model, neural.",
      ],
      answer: 1,
      why: [
        "Not correct: this swaps the first two eras. HMM tagging counts patterns in tagged text, so it is statistical, and Word2Vec is neural.",
        "Correct: HMM tagging learns from counts (statistical), Word2Vec starts the neural era, and BERT is a pretrained foundation model.",
        "Not correct: HMM tagging is not hand-written rules. It learns its tag probabilities from tagged text, so it is statistical.",
        "Not correct: this swaps the last two. Word2Vec learns word vectors, so it is neural, and BERT is pretrained on huge text, so it is a foundation model.",
      ],
    },
    {
      q: "Which sentence is an example of lexical ambiguity?",
      options: [
        "I saw the man with the telescope.",
        "Every student read a book today.",
        "After lunch she walked to the bank.",
        "Can you pass the salt at dinner?",
      ],
      answer: 2,
      why: [
        "Not correct: this is syntactic ambiguity. The words group in two ways, because with the telescope can attach to saw or to the man.",
        "Not correct: this is semantic ambiguity. Every and a can take either scope, giving one shared book or one book each.",
        "Correct: bank has two senses, the edge of a river and a lender, and one word is what makes the sentence unclear.",
        "Not correct: this is pragmatic ambiguity. It can be a question about ability or a request for the salt.",
      ],
    },
    {
      q: "A system reads a customer's question and writes a reply. Which word in the definition of NLP covers the writing step?",
      options: [
        "Reading, since the system must take the question in first.",
        "Interpreting, since the system must decide what was meant.",
        "Generating, since the system produces new text for the user.",
        "Understanding, since a fluent reply shows it understood.",
      ],
      answer: 2,
      why: [
        "Not correct: reading is the input step. Taking the question in is separate from writing the reply.",
        "Not correct: interpreting decides what the input means. It comes before the reply and does not write it.",
        "Correct: generating covers producing new text, as in summarization and chatbots.",
        "Not correct: ELIZA ({{year.eliza}}) wrote fluent replies by matching patterns. A fluent reply alone does not show understanding.",
      ],
    },
    {
      q: "ELIZA appeared in {{input.from}} and the Transformer in {{input.to}}. How many years passed between them?",
      compute: true,
      options: [
        "The gap measured to Word2Vec instead",
        "The later year minus the earlier year",
        "The gap with both end years counted",
        "The gap measured from the Turing test",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.toWord2vec}} is {{year.word2vec}} minus {{input.from}}. That ends at Word2Vec, but the question asks about the Transformer, which came later.",
        "Correct: {{input.to}} minus {{input.from}} is {{alt.right}} years.",
        "Not correct: {{alt.inclusive}} adds one by counting both end years. A gap between two years is the later year minus the earlier year.",
        "Not correct: {{alt.fromTuring}} starts at the Turing test ({{year.turing}}). The question starts at ELIZA, in {{input.from}}.",
      ],
    },
  ],
  // year text stays a span (1980s, 1990s, 2014-2015) where no single year is sourced; the bind reads plain years only.
  // Dates: Georgetown-IBM demo 1954; IBM statistical MT paper 1990; seq2seq and attention 2014 (Luong attention 2015).
  data: {
    eras: [
      {
        id: "rules",
        name: "Hand-written rules",
        events: [
          { id: "turing", year: "1950", label: "Turing test" },
          { id: "mt", year: "1954", label: "First machine translation demonstration" },
          { id: "eliza", year: "1966", label: "ELIZA" },
        ],
      },
      {
        id: "statistics",
        name: "Statistics",
        events: [
          { id: "hmm", year: "1980s", label: "HMM tagging" },
          { id: "ibm", year: "1990", label: "IBM statistical translation" },
          { id: "ngram", year: "1990s", label: "n-gram models become standard" },
        ],
      },
      {
        id: "neural",
        name: "Neural networks",
        events: [
          { id: "word2vec", year: "2013", label: "Word2Vec" },
          { id: "seq2seq", year: "2014", label: "Sequence-to-sequence models" },
          { id: "attention", year: "2014-2015", label: "Attention added to translation" },
          { id: "transformer", year: "2017", label: "Transformer" },
        ],
      },
      {
        id: "foundation",
        name: "Foundation models",
        events: [
          { id: "gptbert", year: "2018", label: "GPT and BERT" },
          { id: "gpt3", year: "2020", label: "GPT-3" },
          { id: "chatgpt", year: "2022", label: "ChatGPT" },
        ],
      },
    ],
    ambiguity: [
      { level: "Lexical", text: "bank", a: "edge of a river", b: "a lender" },
      { level: "Syntactic", text: "I saw the man with the telescope", a: "I used the telescope", b: "the man has the telescope" },
      { level: "Semantic", text: "Every student read a book", a: "one book shared by all", b: "one book each" },
      { level: "Pragmatic", text: "Can you pass the salt?", a: "a question about ability", b: "a request for the salt" },
    ],
  },
};
