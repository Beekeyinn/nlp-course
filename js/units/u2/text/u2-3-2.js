// 2.3.2 TF-IDF. Base-10 form: TF = count / words, IDF = log10(N / DF), no smoothing, no normalisation.
const T = String.raw;

export const subject = {
  id: "u2-3-2",
  title: "TF-IDF",
  theory: [
    {
      label: "Importance of a word to a document",
      points: [
        "TF-IDF tells how important a word is to one document within a collection.",
        "A word in every document, like AI or is, is not informative.",
        "A word in only one, like changing, is informative.",
        "TF-IDF gives changing a high score and is a low score.",
      ],
      figure: "Three documents as rows of word chips; chips for AI and is are grey in every row, the single chip for changing glows and is labelled high.",
    },
    {
      label: "TF, DF and IDF",
      points: [
        "TF is local: how common the word is in this document.",
        "DF is the number of documents that contain the word.",
        "IDF is global: the log of how many times fewer documents contain it.",
        "A word in all documents has IDF 0; a rarer word has a larger IDF.",
      ],
      formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d},\qquad \mathrm{IDF}(t)=\log_{10}\dfrac{N}{\mathrm{DF}(t)}`,
      inWords: "TF is the share of this document's words; IDF grows as fewer of the N documents contain the word.",
      pitfalls: [
        {
          lead: "IDF is not upside down.",
          text: "IDF = log(N / DF), not DF / N. Rare words must score higher. N is the number of documents, not the number of words.",
        },
        {
          lead: "TF divides by words in the document.",
          text: "Not by the number of documents or the vocabulary size. In the worked example every TF in Doc 1 is 1/3. Counting the full stop as a word changes TF(the) from 2/6 to 2/7, so state your tokenisation.",
        },
        {
          lead: "The log base changes the numbers.",
          text: "In a 5-document corpus IDF(cat) = 0.2218 and IDF(the) = 0.0969 in base 10, but 0.5108 and 0.2231 with the natural log. The ranking of words is the same; only the scale differs. Say which base you use.",
        },
      ],
      figure: "A word with a document-shaped bar: left bar for TF within one document, right bar showing DF out of N documents, then IDF read off a log scale.",
    },
    {
      label: "The score",
      points: [
        "Multiply the two: a word scores high only when it is frequent here and rare elsewhere.",
        "Frequent everywhere gives 0 because IDF is 0.",
        "Rare but absent from this document also gives 0 because TF is 0.",
      ],
      formula: T`\mathrm{TF\text{-}IDF}(t,d)=\mathrm{TF}(t,d)\times\mathrm{IDF}(t)`,
      inWords: "how often here, times how unusual across all documents.",
      pitfalls: [
        {
          lead: "A word in every document scores 0.",
          text: "log(N / N) = log 1 = 0, so TF-IDF is 0 however often the word occurs. This is the point: it cannot tell documents apart.",
        },
      ],
      figure: "Two bars multiplying into a third bar; sliders for TF and DF move the result, and DF = N flattens it to zero.",
    },
    {
      label: "Data flow: documents to matrix",
      points: [
        "Tokenise the documents and build the count matrix.",
        "Divide each row by its length to get the TF rows.",
        "Compute DF and IDF per column.",
        "Multiply each TF row by the IDF vector to get the TF-IDF matrix.",
        "The first stages are shared with a bag of words.",
      ],
      figure: "Boxes in a row: documents, tokens, counts, TF matrix; a second lane runs counts to DF to IDF vector; the two lanes meet in a multiply box and emit the TF-IDF matrix.",
    },
    {
      label: "Worked example: three documents",
      points: [
        "Doc 1 I like NLP, Doc 2 I like AI, Doc 3 AI is amazing. N = 3.",
        "NLP is in 1 document: IDF = log10(3) = 0.4771. AI, I and like are in 2: IDF = log10(1.5) = 0.1761.",
        "In Doc 1 every TF is 1/3, so NLP scores 0.3333 x 0.4771 = 0.1590 and I or like 0.0587.",
      ],
      figure: "A 3-by-6 count grid, then TF rows, then an IDF row under the columns, then the final TF-IDF grid with the NLP cell in Doc 1 brightest.",
    },
    {
      label: "Reading the result",
      points: [
        "In Doc 1, NLP (0.1590) outranks I and like (0.0587 each), so NLP marks what that document is about.",
        "In Doc 3, AI scores 0.0587 while is and amazing score 0.1590 each.",
        "A word in every document scores 0 whatever its count.",
      ],
      pitfalls: [
        {
          lead: "A word in no document has no defined IDF.",
          text: "DF = 0 would divide by zero. A query word outside the vocabulary has no IDF and is dropped when a document is compared.",
        },
        {
          lead: "scikit-learn uses a different formula",
          text: "TfidfVectorizer uses the raw count as TF, IDF = ln((1 + N) / (1 + DF)) + 1 (never 0), scales every row to length 1 and drops one-letter words. Its IDF(the) in the 5-document corpus is 1.1823, not 0.0969. For a seven-word first document its defaults give 0.3015 for most words and 0.6030 for the.",
        },
      ],
      figure: "Bar chart of the Doc 1 TF-IDF row; NLP towers over I and like; an inset shows a word in all documents at height zero.",
    },
  ],
  exam: [
    {
      prompt: "Explain TF-IDF and compute it. (10 marks)",
      parts: [
        {
          ask: "Explain what TF-IDF measures and why a word that appears in every document gets weight zero.",
          marks: 4,
          answer:
            "TF-IDF scores how important a word is to one document inside a collection: TF (how common in this document) times IDF (how rare across the documents). A word in all N documents has DF = N, so IDF = log(N / N) = log 1 = 0, and the weight is 0 however often it occurs. It cannot tell documents apart.",
        },
        {
          ask: "Given Doc 1 I like NLP, Doc 2 I like AI, Doc 3 AI is amazing, compute TF, IDF (base 10) and TF-IDF of NLP in Doc 1.",
          marks: 3,
          answer:
            "TF = 1/3 = 0.3333. DF = 1, N = 3, IDF = log10(3/1) = 0.4771. TF-IDF = 0.3333 x 0.4771 = 0.1590.",
        },
        {
          ask: "Compute TF, IDF and TF-IDF of AI in Doc 3.",
          marks: 3,
          answer:
            "TF = 1/3 = 0.3333. AI is in Docs 2 and 3, so DF = 2 and IDF = log10(3/2) = 0.1761. TF-IDF = 0.3333 x 0.1761 = 0.0587.",
        },
      ],
    },
    {
      prompt: "What TF-IDF rewards and penalises. (10 marks)",
      parts: [
        {
          ask: "Documents: D1 a b b; D2 a c; D3 a b c d. Compute IDF (base 10) of a, b, c and d.",
          marks: 4,
          answer:
            "N = 3. a is in 3 documents: IDF = log10(1) = 0. b and c are each in 2: IDF = log10(1.5) = 0.1761. d is in 1: IDF = log10(3) = 0.4771.",
        },
        {
          ask: "Compute the TF-IDF of b in D1, of d in D3 and of a in D1.",
          marks: 4,
          answer:
            "b in D1: TF = 2/3, TF-IDF = 0.6667 x 0.1761 = 0.1174. d in D3: TF = 1/4 = 0.25, TF-IDF = 0.25 x 0.4771 = 0.1193. a in D1: TF = 1/3 but IDF = 0, so TF-IDF = 0.",
        },
        {
          ask: "State what TF-IDF rewards and what it penalises.",
          marks: 2,
          answer:
            "It rewards words frequent in the document and rare in the collection (d scores highest here). It penalises words that occur in many documents, down to zero for a word in all of them.",
        },
      ],
    },
    {
      prompt: "The 5-document corpus. (5 marks)",
      parts: [
        {
          ask: "Documents: The cat sat.; Dogs are great.; The cat and dog.; The dog barked.; The cat is playful. Compute IDF(cat) and IDF(the) with log base 10, and say what changes with the natural log.",
          marks: 5,
          answer:
            "cat is in 3 of 5 documents: IDF = log10(5/3) = 0.2218. the is in 4 of 5: IDF = log10(5/4) = 0.0969. With the natural log they become 0.5108 and 0.2231: the scale changes, the ranking (cat above the) does not.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain what TF-IDF measures and why a word that appears in every document gets a weight of zero. Given three documents Doc 1: I like NLP, Doc 2: I like AI, Doc 3: AI is amazing, compute the TF, IDF (base 10) and TF-IDF of NLP in Doc 1 and of AI in Doc 3.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "TF-IDF scores how important a word is to one document inside a collection. Term frequency (TF) says how common the word is in that document. Inverse document frequency (IDF) says how rare it is across the documents.",
        earn: "1 mark: importance to a document within a collection. 1 mark: naming TF as local and IDF as global.",
      },
      {
        name: "Formula",
        marks: 2,
        answer:
          "TF(t, d) = (count of t in d) / (words in d). IDF(t) = log10(N / DF(t)). TF-IDF(t, d) = TF(t, d) x IDF(t). In words: how often the word appears here, times how unusual the word is across all documents.",
        earn: "1 mark: TF as count over words in the document. 1 mark: IDF = log(N / DF) and the product.",
      },
      {
        name: "Why it works",
        marks: 3,
        answer:
          "A word in every document has DF = N, so IDF = log(1) = 0 and its weight is 0 however often it appears: common words such as the are switched off. A word in one document has the largest IDF and marks what is special about that document. The log stops IDF growing too fast for rare words. Weakness: it ignores word order and meaning, and only counts words.",
        earn: "1 mark: IDF = 0 when DF = N. 1 mark: rare words get a high weight. 1 mark: a limit (order or meaning ignored).",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "N = 3. NLP in Doc 1: TF = 1/3 = 0.3333, DF = 1, IDF = log10(3/1) = 0.4771, TF-IDF = 0.1590. AI in Doc 3: TF = 1/3 = 0.3333, DF = 2, IDF = log10(3/2) = 0.1761, TF-IDF = 0.0587.",
        earn: "1 mark for each correct TF-IDF. Show TF, DF and IDF on the way.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "TF-IDF keeps the words that tell documents apart and mutes the words that appear everywhere. NLP is the more telling word here because it occurs in one document only.",
        earn: "1 mark: link the numbers back to why IDF matters.",
      },
    ],
    mistakes: [
      "Dividing by the number of documents instead of the number of words in the document when computing TF.",
      "Writing IDF = DF / N, upside down. Rare words must score higher.",
      "Taking N as the total word count. N is the number of documents.",
      "Mixing log bases without saying so. Base 10 is used here; ln gives larger values.",
      "Saying IDF is zero for a rare word. It is zero only when the word is in every document.",
    ],
  },
  data: {
    docs: ["I like NLP", "I like AI", "AI is amazing"],
    intuitionDocs: ["AI is useful.", "AI is changing the world.", "AI is everywhere."],
    varDocs: ["a b b", "a c", "a b c d"],
    lecturerDocs: ["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."],
    computed: {
      idf: "tfidf(docs).idf: [0.1761, 0.1761, 0.4771, 0.1761, 0.4771, 0.4771] for I, like, NLP, AI, is, amazing",
      tfDoc1: "tfidf(docs).tf[0]: [0.3333, 0.3333, 0.3333, 0, 0, 0]",
      tfidfDoc1: "tfidf(docs).tfidf[0]: [0.0587, 0.0587, 0.1590, 0, 0, 0]",
      tfidfDoc3: "tfidf(docs).tfidf[2]: [0, 0, 0, 0.0587, 0.1590, 0.1590]",
      nlpDoc1: "tf 0.3333, df 1, idf 0.4771, tfidf 0.1590",
      aiDoc3: "tf 0.3333, df 2, idf 0.1761, tfidf 0.0587",
      varIdf: "tfidf(varDocs).idf: a 0, b 0.1761, c 0.1761, d 0.4771",
      varCells: "b in D1 0.1174, d in D3 0.1193, a in D1 0",
      lecturerIdf: "idf(df, 5): cat 0.2218, the 0.0969; with base Math.E: 0.5108, 0.2231",
      sklearnThe: "tfidf(lecturerDocs, {variant:'sklearn'}).idf of the: 1.1823",
      intuitionIdf: "tfidf(intuitionDocs).idf: AI 0, is 0, changing 0.4771",
    },
  },
};
