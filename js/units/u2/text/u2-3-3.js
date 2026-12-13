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
      formula: T`\cos(d_a,d_b)=\dfrac{d_a\cdot d_b}{\lVert d_a\rVert\,\lVert d_b\rVert}=\dfrac{1}{\sqrt2\cdot\sqrt2}=0.5`,
      inWords: "dot product of the two vectors divided by both lengths: 1 when the directions agree and 0 when they share no weighted word.",
      pitfalls: [
        {
          lead: "An all-zero vector has no cosine.",
          text: "If no query word is in the vocabulary, or the document has no weight, the length is 0 and the cosine is not defined; it is not 0.",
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
  exam: [
    {
      prompt: "Vector space model basics. (5 marks)",
      parts: [
        {
          ask: "Using the vocabulary cat, dog, bird, write the vectors of cat dog and cat bird and compute their cosine similarity.",
          marks: 3,
          answer:
            "cat dog = [1, 1, 0] and cat bird = [1, 0, 1]. Dot product = 1. Each length is sqrt(2) = 1.4142. Cosine = 1 / (1.4142 x 1.4142) = 0.5.",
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
        },
        {
          ask: "Compute the cosine of the query with Doc 3 (weights AI 0.0587, is 0.1590, amazing 0.1590) and rank the three documents.",
          marks: 6,
          answer:
            "Dot = 0.0880 x 0.0587 + 0.2386 x 0.1590 = 0.0431. |query| = 0.2543 and |Doc 3| = 0.2324, so cosine = 0.0431 / (0.2543 x 0.2324) = 0.7293. Doc 2 shares only AI: cosine 0.1999. Doc 1 shares no word: cosine 0. Ranking: Doc 3, Doc 2, Doc 1.",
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
