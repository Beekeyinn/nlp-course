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
        "IDF is global: the log of N over DF, so it grows as fewer documents contain the word.",
        "A word in all documents has IDF 0; a rarer word has a larger IDF.",
      ],
      formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d},\qquad \mathrm{IDF}(t)=\log_{10}\dfrac{N}{\mathrm{DF}(t)}`,
      inWords: "TF is the share of this document's words; IDF grows as fewer of the N documents contain the word.",
      symbols: [
        { sym: "$\\mathrm{TF}(t,d)$", means: "term frequency: how prominent word t is in document d" },
        { sym: "$t$", means: "the word (term) we are scoring" },
        { sym: "$d$", means: "the document we are looking at" },
        { sym: "$\\mathrm{IDF}(t)$", means: "inverse document frequency: how rare word t is across documents" },
        { sym: "$N$", means: "total number of documents" },
        { sym: "$\\mathrm{DF}(t)$", means: "number of documents that contain word t" },
        { sym: "$\\log_{10}$", means: "logarithm to base ten" },
      ],
      pitfalls: [
        {
          lead: "IDF is not upside down.",
          text: "IDF = log(N / DF), not DF / N. Rare words must score higher. N is the number of documents, not the number of words.",
        },
        {
          lead: "TF divides by words in the document.",
          text: "Not by the number of documents or the vocabulary size. In the worked example every TF in Doc 1 is 1/3. In the sentence \"the cat sat on the mat.\", counting the full stop as a word changes TF(the) from 2/6 to 2/7, so state your tokenisation.",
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
      formula: T`\mathrm{TF\text{-}IDF}(t,d)
=\mathrm{TF}(t,d)\times\mathrm{IDF}(t)`,
      inWords: "how often here, times how unusual across all documents.",
      symbols: [
        { sym: "$\\mathrm{TF\\text{-}IDF}(t,d)$", means: "weight of word t in document d, high when frequent here but rare elsewhere" },
        { sym: "$\\mathrm{TF}(t,d)$", means: "how prominent word t is in document d" },
        { sym: "$\\mathrm{IDF}(t)$", means: "how rare word t is across all documents" },
        { sym: "$\\times$", means: "multiply" },
      ],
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
          text: "TfidfVectorizer uses the raw count as TF, IDF = ln((1 + N) / (1 + DF)) + 1 (never 0), scales every row to length 1 and drops one-letter words. Its IDF(the) in the 5-document corpus is 1.1823, not 0.0969. For the first document of that corpus, The cat sat., its defaults give sat 0.7525, cat 0.5040 and the 0.4240.",
        },
      ],
      figure: "Bar chart of the Doc 1 TF-IDF row; NLP towers over I and like; an inset shows a word in all documents at height zero.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-3-2.js.
  // Template literals: the maths keeps every {{x}} outside $...$; no "$" sits right before "{{".
  intuition: {
    text: "A word scores high when it is common in one document and rare in the rest. Take a word that occurs {{chg.count}} time in a {{chg.len}}-word document, so its TF is {{f.chg.tf}}. In a collection of {{slider.N}} documents where only {{slider.df}} contains it, its IDF is {{f.slider.idf}} and its TF-IDF is {{f.slider.w}}. If all {{slider.N}} contain it, its IDF and its TF-IDF are 0. Move the document frequency below: the score falls to 0 once the word is everywhere.",
    figure: "Slider for the document frequency DF of one word, out of N documents drawn as a row of squares (filled = contains the word). Three bars share one scale: TF (fixed), IDF, and their product TF-IDF. Every value is printed beside its bar; at DF = N the IDF and TF-IDF bars are empty and a note says so.",
  },
  workItOut: {
    kind: "calc",
    question: T`A collection has $N$ = {{N}} documents: Doc 1 “{{docs.0}}”, Doc 2 “{{docs.1}}” and Doc 3 “{{docs.2}}”. Find the TF, the IDF and the TF-IDF of NLP in Doc 1 to four decimals. Use $\log_{10}$, divide the count by the words of that document, and take the log of $N$ over $\mathrm{DF}$. Further parts follow.`,
    steps: [
      {
        label: "Take the document and the word",
        calc: T`Doc 1 = {{docs.0}}, which has {{nlp.len}} words
NLP occurs {{nlp.count}} time in Doc 1
The collection has $N$ = {{N}} documents`,
        why: "TF-IDF needs one word, one document and the size of the collection.",
      },
      {
        label: "Work out TF",
        formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d}`,
        inWords: "divide how often the word occurs in this document by the number of words the document has.",
        calc: T`$\mathrm{TF}$ = {{nlp.count}} / {{nlp.len}} = {{f.nlp.tf}}`,
        why: "TF is the share of this document's words that the word makes up.",
      },
      {
        label: "Count the documents with the word",
        calc: T`NLP is in Doc 1 only, so $\mathrm{DF}$ = {{nlp.df}} out of {{N}}`,
        why: "DF counts documents, not occurrences.",
      },
      {
        label: "Work out IDF",
        formula: T`\mathrm{IDF}(t)=\log_{10}\dfrac{N}{\mathrm{DF}(t)}`,
        inWords: "divide the number of documents by the number that contain the word, then take the base-ten log.",
        calc: T`$\mathrm{IDF}$ = $\log_{10}$ ({{N}} / {{nlp.df}}) = {{f.nlp.idf}}`,
        why: "The fewer documents contain the word, the larger its IDF.",
      },
      {
        label: "Multiply the two",
        formula: T`\mathrm{TF\text{-}IDF}(t,d)
=\mathrm{TF}(t,d)\times\mathrm{IDF}(t)`,
        inWords: "multiply the word's share of this document by how rare the word is across the collection.",
        calc: T`$\mathrm{TF\text{-}IDF}$ = {{f.nlp.tf}} × {{f.nlp.idf}} = {{f.nlp.w}}`,
        why: "The product is high only when the word is common here and rare elsewhere.",
      },
      {
        ask: "Part 2: find the TF, the IDF and the TF-IDF of AI in Doc 3.",
        label: "Repeat for AI in Doc 3",
        formula: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d}\qquad\mathrm{IDF}(t)=\log_{10}\dfrac{N}{\mathrm{DF}(t)}\qquad\mathrm{TF\text{-}IDF}=\mathrm{TF}\times\mathrm{IDF}`,
        inWords: "the same three moves for a new word and document: its share of the document, its rarity, then the product.",
        calc: T`Doc 3 = {{docs.2}}, which has {{ai3.len}} words; AI occurs {{ai3.count}} time in it
$\mathrm{TF}$ = {{ai3.count}} / {{ai3.len}} = {{f.ai3.tf}}
AI is in {{ai3.df}} of {{N}} documents, so $\mathrm{DF}$ = {{ai3.df}}
$\mathrm{IDF}$ = $\log_{10}$ ({{N}} / {{ai3.df}}) = {{f.ai3.idf}}
$\mathrm{TF\text{-}IDF}$ = {{f.ai3.tf}} × {{f.ai3.idf}} = {{f.ai3.w}}`,
        why: "AI is in more documents than NLP, so its IDF and its score are smaller, though its TF is the same.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the three documents: {{docs.0}}, {{docs.1}} and {{docs.2}}." },
      { caption: "Count every word in every document: NLP occurs {{nlp.count}} time in Doc 1." },
      { caption: "Divide each count by the length of its document: TF of NLP in Doc 1 is {{nlp.count}} / {{nlp.len}} = {{f.nlp.tf}}." },
      { caption: "Count the documents that contain each word: NLP is in {{nlp.df}} of {{N}}." },
      { caption: "Take the log of N over DF for each word: for NLP the IDF is {{f.nlp.idf}}." },
      { caption: "Multiply each TF by the IDF of its word: NLP in Doc 1 is {{f.nlp.tf}} × {{f.nlp.idf}} = {{f.nlp.w}}." },
    ],
  },
  check: [
    {
      q: "Why does a word that appears in every document get a TF-IDF of 0?",
      options: [
        "Stop words are removed before TF-IDF is computed, so the score is 0.",
        T`Its IDF is $\log_{10}(N/N)$ = 0, so the product is 0 whatever its TF is.`,
        "Its DF is 0, so N / DF cannot be computed and the score defaults to 0.",
        "Its TF is 0 in every document, so the product with any IDF is 0.",
      ],
      answer: 1,
      why: [
        "Not correct: removing stop words is a separate step. TF-IDF gives a common word 0 because its IDF is 0, with or without that step.",
        T`Correct: DF = N, so N / DF = 1 and $\log_{10}$ 1 = 0. The word cannot tell the documents apart, so its weight is 0.`,
        "Not correct: a word in every document has DF = N, not 0. DF = 0 describes a word that is in no document.",
        "Not correct: TF is above 0 in every document that contains the word. It is the IDF that is 0.",
      ],
    },
    {
      q: "Take the three documents {{varDocs.0}}, {{varDocs.1}} and {{varDocs.2}}. Which word of the third document scores highest?",
      options: ["The word a", "The word b", "The word c", "The word d"],
      answer: 3,
      why: [
        "Not correct: a is in all {{varN}} documents, so its IDF is {{varIdf.0}} and its TF-IDF is {{varD3.0}}.",
        "Not correct: b is in {{varDf.1}} of {{varN}} documents, so its IDF is only {{f.varIdf.1}} and its TF-IDF is {{f.varD3.1}}.",
        "Not correct: c is in {{varDf.2}} of {{varN}} documents, so its IDF is only {{f.varIdf.2}} and its TF-IDF is {{f.varD3.2}}.",
        "Correct: all four words have TF {{f.varTf}} in the third document, so the IDF decides. d is in {{varDf.3}} document, so its IDF is the largest, {{f.varIdf.3}}, and its TF-IDF is {{f.varD3.3}}.",
      ],
    },
    {
      q: T`There are $N$ = {{catQ.N}} documents. The word cat is in {{catQ.df}} of them and occurs {{catQ.count}} times in a {{catQ.len}}-word document. With $\mathrm{IDF}=\log_{10}(N/\mathrm{DF})$, what is its TF-IDF in that document?`,
      options: [
        "{{f.catQ.w}}: the TF times the IDF",
        "{{f.catQ.tf}}: the TF on its own",
        "{{f.catQ.idf}}: the IDF on its own",
        "{{f.catQ.wOnce}}: TF from one occurrence",
      ],
      answer: 0,
      why: [
        T`Correct: TF = {{catQ.count}} / {{catQ.len}} = {{f.catQ.tf}}, IDF = $\log_{10}$ ({{catQ.N}} / {{catQ.df}}) = {{f.catQ.idf}}, and the product is {{f.catQ.w}}.`,
        "Not correct: {{f.catQ.tf}} is only the TF. The IDF factor of {{f.catQ.idf}} is missing.",
        "Not correct: {{f.catQ.idf}} is only the IDF. The TF factor of {{f.catQ.tf}} is missing.",
        "Not correct: {{f.catQ.wOnce}} counts the word once instead of {{catQ.count}} times, which makes TF {{f.catQ.tfOnce}} instead of {{f.catQ.tf}}.",
      ],
    },
    {
      q: "A collection has {{big.N}} documents and a word appears in {{big.df}} of them. What is its IDF with base 10?",
      options: [
        "{{big.ratio}}: N / DF with no log",
        "{{big.logDf}}: the log of DF alone",
        "{{big.idf}}: the log of N / DF",
        "{{big.invRatio}}: DF / N, upside down",
      ],
      answer: 2,
      why: [
        "Not correct: {{big.ratio}} is N / DF. The log of it is still to be taken, and the log of {{big.ratio}} is {{big.idf}}.",
        T`Not correct: $\log_{10}$ {{big.df}} = {{big.logDf}} ignores N. IDF takes the log of N / DF, not of DF.`,
        T`Correct: $\log_{10}$ ({{big.N}} / {{big.df}}) = $\log_{10}$ {{big.ratio}} = {{big.idf}}.`,
        "Not correct: DF / N = {{big.invRatio}} is upside down and has no log. IDF must grow as the word gets rarer, and DF / N shrinks.",
      ],
    },
    {
      q: T`A collection has $N$ = {{input.N}} documents. A word appears in {{input.DF}} of them and occurs {{input.count}} times in a document of {{input.words}} words. What is its TF-IDF in that document, with $\log_{10}$?`,
      compute: true,
      options: [
        "TF with the word counted once",
        "TF times the IDF with log base ten",
        "TF times the natural-log IDF",
        "TF times N / DF, with no log",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.wOnce}} counts the word once, so TF = 1 / {{input.words}} = {{f.alt.tfOnce}}. The word occurs {{input.count}} times, so TF = {{input.count}} / {{input.words}} = {{f.alt.tf}}.",
        T`Correct: TF = {{input.count}} / {{input.words}} = {{f.alt.tf}}, IDF = $\log_{10}$ ({{input.N}} / {{input.DF}}) = {{f.alt.idf}}, and the product is {{f.alt.w}}.`,
        "Not correct: {{f.alt.wLn}} uses the natural log, which gives an IDF of {{f.alt.idfLn}}. The question asks for base 10, and the base changes every number.",
        "Not correct: {{f.alt.wNoLog}} multiplies TF by N / DF = {{f.alt.ratio}} and skips the log.",
      ],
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
          check: {
            label: "TF, IDF, then TF-IDF of NLP in Doc 1 (3 numbers)",
            expectedKey: "nlp1Chain",
            steps: [
              "TF = {{nlp.count}} / {{nlp.len}} = {{f.nlp.tf}}.",
              "NLP is in {{nlp.df}} of {{N}} documents, so IDF = log10({{N}} / {{nlp.df}}) = {{f.nlp.idf}}.",
              "Multiply: {{f.nlp.tf}} × {{f.nlp.idf}} = {{f.nlp.w}}.",
            ],
          },
        },
        {
          ask: "Compute TF, IDF and TF-IDF of AI in Doc 3.",
          marks: 3,
          answer:
            "TF = 1/3 = 0.3333. AI is in Docs 2 and 3, so DF = 2 and IDF = log10(3/2) = 0.1761. TF-IDF = 0.3333 x 0.1761 = 0.0587.",
          check: {
            label: "TF, IDF, then TF-IDF of AI in Doc 3 (3 numbers)",
            expectedKey: "ai3Chain",
            steps: [
              "TF = {{ai3.count}} / {{ai3.len}} = {{f.ai3.tf}}.",
              "AI is in {{ai3.df}} of {{N}} documents, so IDF = log10({{N}} / {{ai3.df}}) = {{f.ai3.idf}}.",
              "Multiply: {{f.ai3.tf}} × {{f.ai3.idf}} = {{f.ai3.w}}.",
            ],
          },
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
          check: {
            label: "IDF of a, then b, then c, then d (4 numbers)",
            expectedKey: "varIdf",
            steps: [
              "Count the documents that contain each word: {{varDf.0}}, {{varDf.1}}, {{varDf.2}} and {{varDf.3}} out of {{varN}}.",
              "Take log10({{varN}} / DF) for each word: a gives {{varIdf.0}}, b and c give {{f.varIdf.1}}, d gives {{f.varIdf.3}}.",
            ],
          },
        },
        {
          ask: "Compute the TF-IDF of b in D1, of d in D3 and of a in D1.",
          marks: 4,
          answer:
            "b in D1: TF = 2/3, TF-IDF = 0.6667 x 0.1761 = 0.1174. d in D3: TF = 1/4 = 0.25, TF-IDF = 0.25 x 0.4771 = 0.1193. a in D1: TF = 1/3 but IDF = 0, so TF-IDF = 0.",
          check: {
            label: "TF-IDF of b in D1, d in D3, then a in D1 (3 numbers)",
            expectedKey: "varCells",
            steps: [
              "b in D1: TF = {{varB1.count}} / {{varB1.len}} = {{f.varB1.tf}}, so TF-IDF = {{f.varB1.tf}} × {{f.varB1.idf}} = {{f.varB1.w}}.",
              "d in D3: TF = {{varD3Cell.count}} / {{varD3Cell.len}} = {{f.varD3Cell.tf}}, so TF-IDF = {{f.varD3Cell.tf}} × {{f.varD3Cell.idf}} = {{f.varD3Cell.w}}.",
              "a is in every document, so its IDF is 0 and its TF-IDF is 0 in D1.",
            ],
          },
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
          check: {
            label: "IDF of cat, then IDF of the, in base 10 (2 numbers)",
            expectedKey: "catThe",
            steps: [
              "cat is in {{lec.catDf}} of {{lec.N}} documents: log10({{lec.N}} / {{lec.catDf}}) = {{f.lec.cat}}.",
              "the is in {{lec.theDf}} of {{lec.N}} documents: log10({{lec.N}} / {{lec.theDf}}) = {{f.lec.the}}.",
            ],
          },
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
