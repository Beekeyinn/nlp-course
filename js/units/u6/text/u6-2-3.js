// 6.2.3 Retrieval metrics (focus topic). Plain data, no DOM. Numbers: js/core/rag.js recallAtK, precisionAtK, reciprocalRank, mrr, dcgTerms, dcgAt, idcgAt, ndcgAt.
const T = String.raw;

export const subject = {
  id: "u6-2-3",
  title: "Retrieval metrics: Recall, Precision, MRR and nDCG",
  theory: [
    {
      label: "Why measure retrieval separately",
      points: [
        "A wrong final answer does not say whether the retriever failed or the model misused good evidence.",
        "Retrieval metrics score the ranked list of chunks before generation.",
        "Four are used here: Recall@K (did we find everything), Precision@K (how pure is the list), MRR (how early is the first hit) and nDCG (are the best chunks first).",
      ],
      figure: "RAG pipeline with a probe on the retrieved-chunks tray feeding four metric dials, separate from a dial on the final answer.",
    },
    {
      label: "Recall@K: coverage",
      points: [
        "Recall@K is relevant chunks found in the top K divided by relevant chunks that exist.",
        "Take the ranking Chunk 3 yes, 5 no, 8 yes, 1 no, 6 no, where 2 relevant chunks exist.",
        "Both are in the top 5, so Recall@5 = 2 / 2 = 1.0. With one found, 0.5.",
      ],
      formula: T`\text{Recall@}K=\dfrac{\text{relevant found in top }K}{\text{relevant that exist}}`,
      inWords: "of everything useful, how much did the top K bring back; missing nothing gives 1.",
      figure: "Five ranked chunk cards, relevant ones green; a bar fills to the share of the two green cards that sit inside the top K.",
      pitfalls: [
        {
          lead: "Two meanings of Recall@k",
          text: "Another common notation calls at least one relevant chunk in the top k Recall@k; this site calls that the hit rate. For relevance [1, 0, 1, 0, 0] with 4 relevant chunks existing, coverage recall is 2 / 4 = 0.5 but the hit rate is 1. Use the coverage form unless a question says otherwise.",
        },
      ],
    },
    {
      label: "Precision@K: purity",
      points: [
        "Precision@K is the relevant chunks found in the top K divided by K.",
        "On the same list, 2 of 5 are relevant, so Precision@5 = 2 / 5 = 0.40.",
        "High recall can come with low precision: here 60% of the retrieved context is irrelevant, which can distract the generator and waste window space.",
      ],
      formula: T`\text{Precision@}K=\dfrac{\text{relevant found in top }K}{K}`,
      inWords: "of the K chunks returned, what share is useful; it divides by what we returned, not by what exists.",
      figure: "The same five cards; a second bar shows green over total cards in the list, filling to 40%, next to the recall bar at 100%.",
      pitfalls: [
        {
          lead: "Recall divides by what exists, precision by K",
          text: "Same list: Recall@5 = 2 / 2 = 1.0, Precision@5 = 2 / 5 = 0.40. Mixing the two denominators is the most common slip.",
        },
      ],
    },
    {
      label: "MRR: the first hit",
      points: [
        "Reciprocal rank is 1 divided by the rank of the first relevant result.",
        "For three queries with first hits at ranks 1, 2 and 4: 1, 0.5 and 0.25.",
        "Their mean, the mean reciprocal rank, is (1 + 0.5 + 0.25) / 3 = 0.5833.",
        "MRR ignores everything after the first hit; 0 counts when nothing is found.",
      ],
      formula: T`\text{MRR}=\dfrac1Q\sum_{j=1}^{Q}\dfrac{1}{\text{rank}_j}`,
      inWords: "average over queries of one over the rank of the first useful result, so rank 1 gives full credit and rank 4 a quarter.",
      figure: "Three query rows each with a marker at its first relevant rank and a 1/rank bar; a mean line at 0.5833.",
      pitfalls: [
        {
          lead: "MRR looks at the first hit only",
          text: "A query whose first hit is at rank 1 scores the same reciprocal rank whether the other relevant chunks follow at once or sit at rank 50. Use nDCG when later results matter.",
        },
      ],
    },
    {
      label: "DCG: graded relevance with a discount",
      points: [
        "nDCG uses graded relevance: 3 highly relevant, 2 relevant, 1 somewhat, 0 not.",
        "Gain is $2^{rel}-1$ and the discount is $\\log_2(i+1)$.",
        "For grades [3, 0, 2, 1] the terms are 7, 0, 3 / 2 = 1.5 and 1 / 2.3219 = 0.4307, so DCG@4 = 8.9307.",
      ],
      formula: T`\text{DCG@}K=\sum_{i=1}^{K}\dfrac{2^{rel_i}-1}{\log_2(i+1)}`,
      inWords: "each result earns a gain that grows fast with its grade and is divided by a number that grows with its position, so low positions count for less.",
      figure: "Table with rank, grade, gain 2ʳᵉˡ−1, discount log₂(i+1) and term; the four terms 7, 0, 1.5, 0.4307 add up to a total bar of 8.9307.",
      pitfalls: [
        {
          lead: "Gain is $2^{rel}-1$",
          text: "Grade 3 is worth 7, not 3. The discount is $\\log_2(i+1)$, so rank 1 has discount 1 and rank 2 has 1.585.",
        },
      ],
    },
    {
      label: "nDCG: compare with the ideal",
      points: [
        "The ideal ranking sorts the same grades best first: [3, 2, 1, 0].",
        "Its terms are 7, 3 / 1.585 = 1.8928, 1 / 2 = 0.5 and 0, so IDCG@4 = 9.3928.",
        "nDCG@4 = 8.9307 / 9.3928 = 0.9508, about 0.95: the highly relevant result is first, so the ranking is close to ideal.",
      ],
      formula: T`\text{nDCG@}K=\dfrac{\text{DCG@}K}{\text{IDCG@}K}`,
      inWords: "divide the score of the actual ranking by the best possible score, so 1 means a perfect order and lower means the good results sit too low.",
      figure: "Two stacked term bars, actual order [3, 0, 2, 1] and ideal order [3, 2, 1, 0], sharing a scale; the ratio of their totals reads 0.9508.",
      pitfalls: [
        {
          lead: "nDCG needs the ideal order",
          text: "Sort the grades from highest to lowest to build IDCG. If nDCG exceeds 1 you used the wrong ideal list.",
        },
        {
          lead: "Two forms of IDCG",
          text: "Another common form sorts only the returned results best first. The standard definition uses every relevant chunk in the collection, so if the retriever missed a relevant chunk, a retrieved-only IDCG is too small and nDCG is overstated. State which you use.",
        },
        {
          lead: "Rounded against unrounded",
          text: "Hand-rounded values are DCG@4 ≈ 8.93, IDCG@4 ≈ 9.39 and nDCG ≈ 0.95. Unrounded values are 8.9307, 9.3928 and 0.9508; rounding the parts first gives 8.93 / 9.39 = 0.951, so both round to 0.95.",
        },
      ],
    },
    {
      label: "Which metric answers which question",
      points: [
        "Recall@K asks whether we missed relevant evidence.",
        "Precision@K asks whether we brought too much irrelevant evidence.",
        "MRR cares only about the first relevant result.",
        "nDCG handles several results with graded relevance and their positions.",
        "A larger K tends to raise recall and lower precision.",
      ],
      figure: "Four question cards (missed anything, too much noise, how early, best order), each tied to its metric name, with the inputs it uses highlighted.",
    },
    {
      label: "Two variants to know",
      points: [
        "Hit rate counts a query as a success when at least one relevant chunk is in the top k.",
        "The standard IDCG uses every relevant chunk in the collection, not only the returned list.",
        "Add one missed grade-3 chunk and IDCG@4 becomes 13.3472, so nDCG drops to 0.6691.",
      ],
      figure: "Two small panels: hit rate against coverage recall on the same list; IDCG ideal list with and without the missed chunk added.",
    },
  ],
  exam: [
    {
      title: "Recall@5 and Precision@5",
      marks: 5,
      prompt: "A retriever returns chunks 3, 5, 8, 1, 6 for a question. Chunks 3 and 8 are relevant and exactly two relevant chunks exist. Compute Recall@5 and Precision@5, and say what the pair tells you.",
      parts: [
        {
          ask: "Recall@5.",
          marks: 2,
          answer: "Relevant found in the top 5 = 2 (chunks 3 and 8). Relevant that exist = 2. Recall@5 = 2 / 2 = 1.0.",
        },
        {
          ask: "Precision@5.",
          marks: 2,
          answer: "Precision@5 = 2 / 5 = 0.40.",
        },
        {
          ask: "Interpret.",
          marks: 1,
          answer: "Nothing relevant was missed (recall 100%), but 60% of the retrieved context is irrelevant, which can distract the generator and waste context space.",
        },
      ],
    },
    {
      title: "Recall, Precision and MRR on a new list",
      marks: 5,
      prompt: "A retriever returns five chunks; the relevant ones are at ranks 2, 3 and 5. Four relevant chunks exist in total. Over three queries the first hit was at ranks 2, 1 and 5. Compute Recall@5, Precision@5 and MRR.",
      parts: [
        {
          ask: "Recall@5 and Precision@5.",
          marks: 3,
          answer: "Relevant found = 3. Recall@5 = 3 / 4 = 0.75. Precision@5 = 3 / 5 = 0.60.",
        },
        {
          ask: "MRR over the three queries.",
          marks: 2,
          answer: "Reciprocal ranks: 1/2 = 0.5, 1/1 = 1, 1/5 = 0.2. MRR = (0.5 + 1 + 0.2) / 3 = 0.5667.",
        },
      ],
    },
    {
      title: "nDCG@4 with graded relevance",
      marks: 5,
      prompt: "The top four results have relevance grades 3, 0, 2, 1. Use gain 2ʳᵉˡ − 1 and discount log₂(i + 1). Compute DCG@4, IDCG@4 and nDCG@4 and interpret.",
      parts: [
        {
          ask: "DCG@4.",
          marks: 2,
          answer: "Terms: (2³ − 1)/log₂ 2 = 7; (2⁰ − 1)/log₂ 3 = 0; (2² − 1)/log₂ 4 = 3/2 = 1.5; (2¹ − 1)/log₂ 5 = 1/2.3219 = 0.4307. DCG@4 = 8.9307.",
        },
        {
          ask: "IDCG@4 from the ideal order.",
          marks: 2,
          answer: "Ideal order [3, 2, 1, 0]: 7 + 3/1.585 + 1/2 + 0 = 7 + 1.8928 + 0.5 = 9.3928. nDCG@4 = 8.9307 / 9.3928 = 0.9508.",
        },
        {
          ask: "Interpret.",
          marks: 1,
          answer: "0.95 is close to 1, so the ranking is close to ideal: the highly relevant result is already at rank 1. The loss comes from the grade-2 chunk sitting at rank 3 behind a grade-0 chunk.",
        },
      ],
    },
    {
      title: "nDCG@5 for a poorly ordered list",
      marks: 5,
      prompt: "A retriever returns five chunks with grades 2, 3, 0, 1, 0. Compute DCG@5, IDCG@5 and nDCG@5, and say what would raise the score.",
      parts: [
        {
          ask: "DCG@5.",
          marks: 2,
          answer: "Gains 3, 7, 0, 1, 0; discounts 1, 1.585, 2, 2.3219, 2.585. Terms: 3, 4.4165, 0, 0.4307, 0. DCG@5 = 7.8472.",
        },
        {
          ask: "IDCG@5 and nDCG@5.",
          marks: 2,
          answer: "Ideal order [3, 2, 1, 0, 0]: 7 + 1.8928 + 0.5 + 0 + 0 = 9.3928. nDCG@5 = 7.8472 / 9.3928 = 0.8354.",
        },
        {
          ask: "What would raise the score?",
          marks: 1,
          answer: "Putting the grade-3 chunk first and the grade-2 chunk second, then the grade-1 chunk: the ideal order, which gives nDCG = 1.0.",
        },
      ],
    },
  ],
  trainer: {
    question: "Define Recall@K, Precision@K, MRR and nDCG for evaluating a retriever, compute each on the data below, and say what each tells you. Data: ranks 1-5 are Chunk 3 (relevant), 5, 8 (relevant), 1, 6; two relevant chunks exist. First-hit ranks over three queries: 1, 2, 4. Grades of four results: 3, 0, 2, 1. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definitions and formulas",
        marks: 4,
        answer: "Recall@K = relevant found in the top K divided by relevant that exist. Precision@K = relevant found in the top K divided by K. MRR = average over queries of 1 / rank of the first relevant result. nDCG@K = DCG@K / IDCG@K with DCG = sum of (2ʳᵉˡ − 1) / log₂(i + 1). Marks: 1 for each metric defined with the right denominator.",
      },
      {
        name: "Recall and Precision",
        marks: 2,
        answer: "Both relevant chunks are in the top 5: Recall@5 = 2 / 2 = 1.0. Two of five returned are relevant: Precision@5 = 2 / 5 = 0.40. Marks: 1 each.",
      },
      {
        name: "MRR",
        marks: 1,
        answer: "Reciprocal ranks 1, 0.5, 0.25. MRR = (1 + 0.5 + 0.25) / 3 = 0.5833.",
      },
      {
        name: "nDCG",
        marks: 2,
        answer: "DCG@4 = 7 + 0 + 1.5 + 0.4307 = 8.9307. Ideal order [3, 2, 1, 0] gives IDCG@4 = 9.3928, so nDCG@4 = 0.9508. Marks: 1 for DCG, 1 for IDCG and the ratio.",
      },
      {
        name: "Interpretation",
        marks: 1,
        answer: "Perfect coverage but low purity (recall 1.0, precision 0.4); the first hit usually near the top (MRR 0.58); the ranking is close to ideal (nDCG 0.95).",
      },
    ],
    mistakes: [
      "Dividing recall by K or precision by the number of relevant chunks that exist.",
      "Using the grade itself as gain instead of 2ʳᵉˡ − 1.",
      "Using log₂(i) as the discount, which is 0 at rank 1.",
      "Building IDCG from the original order instead of sorting the grades.",
      "Reporting MRR as the rank rather than the mean of 1 / rank.",
    ],
  },
  data: {
    recallExample: { rels: [1, 0, 1, 0, 0], K: 5, total: 2, chunkIds: [3, 5, 8, 1, 6] },
    mrrExample: { ranks: [1, 2, 4] },
    ndcgExample: { rels: [3, 0, 2, 1], K: 4 },
    ndcgSlide5: { rels: [3, 0, 2], K: 3 },
    list2: { rels: [0, 1, 1, 0, 1], K: 5, total: 4, ranks: [2, 1, 5] },
    list3: { rels: [2, 3, 0, 1, 0], K: 5 },
    missedChunk: { rels: [3, 0, 2, 1], allRels: [3, 0, 2, 1, 3], K: 4 },
    computed: {
      recall: "recallAtK([1,0,1,0,0], 5, 2) = 1.0",
      recallHalf: "recallAtK([1,0,1,0,0], 5, 4) = 0.5",
      precision: "precisionAtK([1,0,1,0,0], 5) = 0.40",
      hitRate: "hitRateAtK([0,1,1,0,1], 5) = 1",
      mrr: "mrr([1, 2, 4]) = 0.5833",
      dcg: "dcgAt([3,0,2,1], 4) = 8.9307 (terms 7, 0, 1.5, 0.4307)",
      idcg: "idcgAt([3,0,2,1], 4) = 9.3928 (terms 7, 1.8928, 0.5, 0)",
      ndcg: "ndcgAt([3,0,2,1], 4) = 0.9508",
      dcg3: "dcgAt([3,0,2], 3) = 8.5; idcgAt = 8.8928; ndcgAt = 0.9558",
      list2: "recall 3/4 = 0.75; precision 3/5 = 0.60; mrr([2,1,5]) = 0.5667",
      list3: "dcgAt([2,3,0,1,0], 5) = 7.8472; idcgAt = 9.3928; ndcgAt = 0.8354",
      textbook: "idcgAt([3,0,2,1], 4, [3,0,2,1,3]) = 13.3472; ndcgAt(..) = 0.6691",
    },
  },
};
