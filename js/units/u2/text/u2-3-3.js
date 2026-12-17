// 2.3.3 Vector space model. Cosine is taught in full on 2.5.1; used here as the comparison tool.
const T = String.raw;

export const subject = {
  id: "u2-3-3",
  title: "The vector space model",
  theory: [
    {
      label: "A document is a vector",
      points: [
        "In the vector space model each document is a vector with one dimension per vocabulary word, often weighted by TF-IDF.",
        "With the vocabulary cat, dog, bird, the document cat dog is [1, 1, 0].",
        "The document cat bird is [1, 0, 1].",
      ],
      figure: "A 3D axis labelled cat, dog, bird with two arrows drawn from the origin, [1,1,0] and [1,0,1], the angle between them shaded.",
    },
    {
      label: "Compare vectors, not text",
      points: [
        "Machine learning algorithms compare vectors rather than raw text.",
        "The usual comparison is the angle between two vectors, measured by the cosine.",
        "Here the two vectors share one of two active words, and their cosine is 0.5.",
      ],
      formula: T`\cos(d_a,d_b)=\dfrac{d_a\cdot d_b}{\lVert d_a\rVert\,\lVert d_b\rVert}
=\dfrac{1}{\sqrt2\cdot\sqrt2}=0.5`,
      inWords: "dot product of the two vectors divided by both lengths: 1 when the directions agree and 0 when they share no weighted word.",
      symbols: [
        { sym: "$\\cos(d_a,d_b)$", means: "cosine similarity between document vectors d_a and d_b" },
        { sym: "$d_a, d_b$", means: "the two document vectors being compared" },
        { sym: "$\\cdot$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$\\lVert d\\rVert$", means: "length of vector d" },
      ],
      pitfalls: [
        {
          lead: "An all-zero vector has no cosine.",
          text: "If no query word is in the vocabulary, or the document has no weight, the length is 0 and the cosine is not defined, and it is not 0. Libraries often return 0 by convention; state it if you use it.",
        },
      ],
      figure: "The two arrows from the previous figure with the dot product, the two lengths and the division written as three chips feeding the result 0.5.",
    },
    {
      label: "Search by similarity",
      points: [
        "A search engine turns the query into a vector over the same vocabulary, with the same IDF weights.",
        "It ranks the documents by cosine, highest first.",
        "Unknown query words are not in the vocabulary and add nothing.",
      ],
      pitfalls: [
        {
          lead: "Same vocabulary, same weights.",
          text: "The query must be vectorised with the vocabulary and IDF of the documents. A word outside the vocabulary has no dimension and is ignored.",
        },
        {
          lead: "Cosine is not a distance.",
          text: "A larger cosine means closer. Rank documents from highest to lowest cosine, not lowest to highest.",
        },
      ],
      figure: "A query arrow among document arrows; the documents are ranked by angle, a ranked list on the right with scores beside.",
    },
    {
      label: "Worked example: rank three documents",
      points: [
        "Documents I like NLP, I like AI, AI is amazing, with TF-IDF weights.",
        "The query AI amazing has TF 1/2 for each word, so its vector is [0, 0, 0, 0.0880, 0, 0.2386].",
        "Cosines: Doc 3 0.7293, Doc 2 0.1999, Doc 1 0.",
        "Rank Doc 3, Doc 2, Doc 1.",
      ],
      figure: "The query vector and three document vectors as rows of heat cells over the shared vocabulary; cosine scores appear at the right and rows reorder best first.",
    },
    {
      label: "Why TF-IDF weights help",
      points: [
        "With plain counts, the cat sat on the mat and the dog sat on the log have cosine 0.75 because they share the, sat and on.",
        "Those words occur in both documents, so IDF is 0 and the TF-IDF cosine is 0.",
        "Only the informative words count.",
      ],
      figure: "Two count vectors with shared words filled, cosine 0.75; a toggle switches to TF-IDF and the shared cells go blank, cosine falls to 0.",
    },
    {
      label: "Uses and limits",
      points: [
        "Used in search engines, information retrieval, document clustering, spam detection and document similarity.",
        "Limits: it ignores word order, treats every word independently and cannot capture meaning or context.",
        "It gives sparse, high-dimensional vectors.",
      ],
      pitfalls: [
        {
          lead: "Dimensions are as many as the vocabulary.",
          text: "A real vocabulary has tens of thousands of words, so each document vector is long and almost all zero. Two documents about the same thing in different words look unrelated.",
        },
        {
          lead: "Order and meaning are lost.",
          text: "Dog bites man and man bites dog have the same vector, and car and automobile are different dimensions.",
        },
      ],
      figure: "Two columns: five application chips left, four limitation chips right; the limitation 'sparse' is shown as a long vector mostly empty.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-3-3.js.
  intuition: {
    text: "A document becomes an arrow: one axis per vocabulary word, and the counts say how far to go along each. With the vocabulary {{s.docWords}}, the document cat dog is [{{docA.0}}, {{docA.1}}, {{docA.2}}] and cat bird is [{{docB.0}}, {{docB.1}}, {{docB.2}}]. Each arrow is {{f.docNormA}} long and the two are {{f.docAngle}} degrees apart, so the cosine is {{f.docCos}}. Turn one arrow onto the other and the cosine reaches 1. An all-zero vector has no arrow, so it has no cosine.",
    figure: "Two documents as arrows from one origin, drawn in the plane they span, with six count boxes (three words for each document). Editing a count moves the arrow and updates the dot product, both lengths, the angle and a cosine bar. If a document has all counts 0 its arrow disappears and the cosine reads undefined.",
  },
  workItOut: {
    kind: "calc",
    steps: [
      {
        label: "Vectorise the query",
        calc: T`The query has {{queryLen}} words, so each word has TF = 1/{{queryLen}} = {{f.queryTf}}
IDF of AI = {{f.idfAi}}   IDF of amazing = {{f.idfAmazing}}
weight of AI = {{f.queryTf}} · {{f.idfAi}} = {{f.qAi}}
weight of amazing = {{f.queryTf}} · {{f.idfAmazing}} = {{f.qAmazing}}`,
        why: "Each query word gets its TF times the IDF the documents give that word; every other word has weight 0.",
      },
      {
        label: "Dot product with Doc 3",
        calc: T`Doc 3 weights: AI {{f.d3Ai}}, amazing {{f.d3Amazing}}
$q\cdot d_3$ = {{f.qAi}}·{{f.d3Ai}} + {{f.qAmazing}}·{{f.d3Amazing}} = {{f.dot3}}`,
        why: "Only a word with weight in both vectors adds to the dot product.",
      },
      {
        label: "Take both lengths",
        calc: T`$\lVert q\rVert$ = {{f.normQ}}
$\lVert d_3\rVert$ = {{f.norm3}}`,
        why: "A length is the square root of the sum of the squared weights, here taken from weights rounded to four decimals, as by hand.",
      },
      {
        label: "Divide to get the cosine",
        calc: T`$\cos(q,d_3)$ = {{f.dot3}} / ({{f.normQ}} · {{f.norm3}}) = {{f.cos3}}`,
        why: "The dot product over both lengths measures the angle, not the size of the documents.",
      },
      {
        label: "Score the others and rank",
        calc: T`Doc 2 shares only AI: cosine {{f.scores.1}}
Doc 1 shares no word: cosine {{f.scores.0}}
Ranking: {{s.rank}}`,
        why: "A larger cosine means a closer match, so the ranking starts at the largest.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Give the query a weight on each word: TF {{f.queryTf}} times the IDF gives {{f.qAi}} for AI and {{f.qAmazing}} for amazing, and 0 for every other word." },
      { caption: "Multiply the matching weights of the query and Doc 3 and add them: the dot product is {{f.dot3}}." },
      { caption: "Take the length of the query, {{f.normQ}}, and of Doc 3, {{f.norm3}} (from weights rounded to 4 decimals)." },
      { caption: "Divide the dot product by both lengths: the cosine with Doc 3 is {{f.cos3}}." },
      { caption: "Score the other documents: Doc 2 shares only AI and gets {{f.scores.1}}; Doc 1 shares no word and gets {{f.scores.0}}." },
      { caption: "Sort from the highest cosine to the lowest: {{s.rank}}." },
    ],
  },
  check: [
    {
      q: "With the vocabulary {{s.docWords}}, the documents cat dog and cat bird have the vectors [{{docA.0}}, {{docA.1}}, {{docA.2}}] and [{{docB.0}}, {{docB.1}}, {{docB.2}}]. What is their cosine similarity?",
      options: [
        "{{docDot}}: the dot product, with no division by the lengths",
        "{{f.docOneLength}}: the dot product divided by one length only",
        "{{f.docCos}}: the dot product divided by both lengths",
        "Zero: the two documents have no word in common",
      ],
      answer: 2,
      why: [
        "Not correct: {{docDot}} is only the top of the fraction. Both lengths, {{f.docNormA}} and {{f.docNormB}}, still divide it.",
        "Not correct: {{f.docOneLength}} divides by {{f.docNormA}} alone. The other vector has a length too, and it must divide as well.",
        "Correct: the dot product is {{docDot}} and each length is {{f.docNormA}}, so the cosine is {{docDot}} / ({{f.docNormA}} × {{f.docNormB}}) = {{f.docCos}}.",
        "Not correct: both documents contain cat, so the dot product is {{docDot}} and the cosine is above zero.",
      ],
    },
    {
      q: "The documents the cat sat on the mat and the dog sat on the log have a count-vector cosine of {{f.countCos}}. Their TF-IDF cosine is {{tfidfCos}}. Why does it drop?",
      options: [
        "The shared words the, sat and on are in both documents, so their IDF is 0 and they add no weight.",
        "TF-IDF drops every word that occurs more than once in a document, so the overlap disappears.",
        "Cosine is undefined for TF-IDF weights, so the tool reports zero in its place.",
        "TF-IDF keeps only the rarest word of each document, and the two documents differ there.",
      ],
      answer: 0,
      why: [
        "Correct: a word that is in every document has IDF 0, so the, sat and on carry no weight, and the words cat, mat, dog and log share nothing.",
        "Not correct: IDF depends on how many documents contain a word, not on repeats inside one document.",
        "Not correct: cosine works on any vectors, TF-IDF included. Here it is a well-defined 0 because the overlap is gone.",
        "Not correct: TF-IDF keeps every word with a positive IDF. The words cat, mat, dog and log stay in their vectors; they simply share no axis.",
      ],
    },
    {
      q: "The query {{s.queryText}} gets one extra word, zebra, that none of the documents contain. How does zebra change the ranking?",
      options: [
        "It lowers every cosine, because the query vector gets longer.",
        "It makes every cosine undefined, because zebra has no weight.",
        "It adds a new axis, and the document vectors move to match it.",
        "It changes nothing: zebra has no axis, so the cosines stay the same.",
      ],
      answer: 3,
      why: [
        "Not correct: zebra gets no axis, and the other query weights only shrink together, which leaves every cosine as it was.",
        "Not correct: the query still has weight on AI and amazing, so its length is not zero and every cosine is defined.",
        "Not correct: the vocabulary is fixed by the documents. A word outside it gets no axis, and the document vectors do not change.",
        "Correct: a word outside the document vocabulary is ignored, so Doc 3, Doc 2 and Doc 1 keep {{f.scores.2}}, {{f.scores.1}} and {{f.scores.0}}.",
      ],
    },
    {
      q: "No word of a query is in the vocabulary, so its vector is all zeros. What is its cosine with a document?",
      options: [
        "Zero: the query shares no word with the document, so nothing adds up.",
        "Undefined: its length is zero, so the division has no result.",
        "One: a vector of zeros is taken to point the same way as any other.",
        "Minus one: a vector of zeros is taken to point away from the document.",
      ],
      answer: 1,
      why: [
        "Not correct: the dot product is zero, but the cosine divides it by a length of zero, and zero over zero has no value.",
        "Correct: the cosine is the dot product over both lengths, and a zero vector has length 0. The division has no result, so the document cannot be ranked.",
        "Not correct: a vector of zeros has no direction at all, so it does not point the same way as anything.",
        "Not correct: with no direction it cannot point away from anything. The cosine is undefined, not minus one.",
      ],
    },
    {
      q: "Document A is “{{input.documentA}}” and document B is “{{input.documentB}}”. With the vocabulary {{s.altWords}}, count the words and find the cosine of the two count vectors.",
      compute: true,
      options: [
        "The dot product divided by both lengths",
        "The dot product divided by one length only",
        "The cosine of word presence instead of counts",
        "The dot product alone",
      ],
      answer: 0,
      why: [
        "Correct: the vectors are [{{alt.A.0}}, {{alt.A.1}}, {{alt.A.2}}] and [{{alt.B.0}}, {{alt.B.1}}, {{alt.B.2}}]. The dot product is {{alt.dot}} and the lengths are {{f.alt.normA}} and {{f.alt.normB}}, so the cosine is {{f.alt.cos}}.",
        "Not correct: {{f.alt.oneLength}} divides by {{f.alt.normA}} alone. The length of B, {{f.alt.normB}}, must divide the dot product too.",
        "Not correct: {{f.alt.presence}} marks each word as present or absent. Document A has blue twice, and a count vector must show that.",
        "Not correct: {{alt.dot}} is the dot product alone. It is only the top of the fraction and is not divided by the lengths.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Vector space model basics. (5 marks)",
      parts: [
        {
          ask: "Using the vocabulary cat, dog, bird, write the vectors of cat dog and cat bird and compute their cosine similarity.",
          marks: 3,
          answer:
            "cat dog = [1, 1, 0] and cat bird = [1, 0, 1]. Dot product = 1. Each length is sqrt(2) = 1.4142. Cosine = 1 / (1.4142 x 1.4142) = 0.5.",
          check: {
            label: "Cosine of the two vectors",
            expectedKey: "docCos",
            steps: [
              "cat dog is [{{docA.0}}, {{docA.1}}, {{docA.2}}] and cat bird is [{{docB.0}}, {{docB.1}}, {{docB.2}}].",
              "Divide the dot product, {{docDot}}, by both lengths.",
            ],
          },
        },
        {
          ask: "Name two applications and two limitations of the vector space model.",
          marks: 2,
          answer:
            "Applications: search engines, document clustering, spam detection, document similarity. Limitations: ignores word order, treats each word independently, cannot capture meaning, sparse and high-dimensional vectors.",
        },
      ],
    },
    {
      prompt: "Rank documents for a query. (10 marks)",
      parts: [
        {
          ask: "Documents: Doc 1 I like NLP, Doc 2 I like AI, Doc 3 AI is amazing. With IDF = log10(N / DF), the IDF of AI is 0.1761 and of amazing is 0.4771. Vectorise the query AI amazing.",
          marks: 4,
          answer:
            "The query has 2 words, so TF = 1/2 for AI and amazing. Query weights: AI 0.5 x 0.1761 = 0.0880 and amazing 0.5 x 0.4771 = 0.2386. All other dimensions are 0.",
          check: {
            label: "Query weights for AI and amazing (2 numbers)",
            expectedKey: "queryWeights",
            steps: ["TF is 1/{{queryLen}} = {{f.queryTf}} for each query word.", "Multiply by the IDF of the word: AI {{f.idfAi}}, amazing {{f.idfAmazing}}."],
          },
        },
        {
          ask: "Compute the cosine of the query with Doc 3 (weights AI 0.0587, is 0.1590, amazing 0.1590) and rank the three documents.",
          marks: 6,
          answer:
            "Dot = 0.0880 x 0.0587 + 0.2386 x 0.1590 = 0.0431. |query| = 0.2543 and |Doc 3| = 0.2324 (from weights rounded to 4 decimals), so cosine = 0.0431 / (0.2543 x 0.2324) = 0.7293. Doc 2 shares only AI: cosine 0.1999. Doc 1 shares no word: cosine 0. Ranking: Doc 3, Doc 2, Doc 1.",
          check: {
            label: "Cosines with Doc 3, Doc 2, Doc 1 (3 numbers)",
            expectedKey: "rankedScores",
            steps: ["Doc 3: dot {{f.dot3}}, lengths {{f.normQ}} and {{f.norm3}}."],
          },
        },
      ],
    },
    {
      prompt: "Counts versus TF-IDF. (5 marks)",
      parts: [
        {
          ask: "Documents the cat sat on the mat and the dog sat on the log. Find the cosine of their count vectors, then of their TF-IDF vectors, and explain the difference.",
          marks: 5,
          answer:
            "Vocabulary: the, cat, sat, on, mat, dog, log. Counts [2,1,1,1,1,0,0] and [2,0,1,1,0,1,1]: dot 2x2 + 1 + 1 = 6, lengths sqrt(8) each, cosine = 6/8 = 0.75. The words the, sat, on are in both documents, so IDF = log10(2/2) = 0 and they vanish. The TF-IDF vectors share no non-zero dimension, so the cosine is 0.",
          check: {
            label: "Cosine of counts, then of TF-IDF vectors (2 numbers)",
            expectedKey: "countTfidfCos",
            steps: ["Count vectors share the, sat and on: dot {{countDot}}, each length {{f.countNorm}}.", "Those words have IDF 0, so no shared weight remains."],
          },
        },
      ],
    },
  ],
  data: {
    slideDocs: [["cat", "dog"], ["cat", "bird"]],
    vocab: ["cat", "dog", "bird"],
    docs: ["I like NLP", "I like AI", "AI is amazing"],
    queries: ["AI amazing", "NLP", "I like AI"],
    countDocs: ["the cat sat on the mat", "the dog sat on the log"],
    computed: {
      slideVectors: "countMatrix([['cat','dog'],['cat','bird']], vocab): [[1,1,0],[1,0,1]]",
      slideCosine: "cosine([1,1,0],[1,0,1]): 0.5",
      queryVector: "rankDocuments(model, 'AI amazing').vector: [0,0,0,0.0880,0,0.2386]",
      queryScores: "rankDocuments(model, 'AI amazing').scores: [0, 0.1999, 0.7293], order [2,1,0]",
      countCosine: "cosine(countMatrix(countDocs)): 0.75",
      tfidfCosine: "cosine(tfidf(countDocs).tfidf): 0",
    },
  },
};
