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
      symbols: [
        { sym: "$\\text{Recall@}K$", means: "share of the existing relevant chunks that appear in the top K, from 0 to 1" },
        { sym: "$K$", means: "how many top-ranked chunks are counted" },
        { sym: "$\\text{relevant found in top }K$", means: "relevant chunks among the first K returned" },
        { sym: "$\\text{relevant that exist}$", means: "all relevant chunks in the collection, found or not" },
      ],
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
      symbols: [
        { sym: "$\\text{Precision@}K$", means: "share of the K returned chunks that are relevant, from 0 to 1" },
        { sym: "$K$", means: "how many top-ranked chunks are counted; also the number returned" },
        { sym: "$\\text{relevant found in top }K$", means: "relevant chunks among the first K returned" },
      ],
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
      symbols: [
        { sym: "$\\text{MRR}$", means: "mean reciprocal rank over all queries, from 0 to 1" },
        { sym: "$Q$", means: "number of queries" },
        { sym: "$j$", means: "index of one query, from 1 to Q" },
        { sym: "$\\text{rank}_j$", means: "position of the first relevant result for query j, counting from 1" },
      ],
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
      symbols: [
        { sym: "$\\text{DCG@}K$", means: "discounted cumulative gain of the first K results" },
        { sym: "$i$", means: "position in the ranked list, counting from 1" },
        { sym: "$rel_i$", means: "relevance grade of the result at position i" },
        { sym: "$2^{rel_i}-1$", means: "gain: grows fast with the grade, 0 for grade 0" },
        { sym: "$\\log_2(i+1)$", means: "discount: 1 at rank 1 and larger further down" },
      ],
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
      symbols: [
        { sym: "$\\text{nDCG@}K$", means: "DCG divided by the best possible DCG, from 0 to 1" },
        { sym: "$\\text{DCG@}K$", means: "discounted cumulative gain of the actual ranking" },
        { sym: "$\\text{IDCG@}K$", means: "DCG of the ideal ranking: the same grades sorted best first" },
      ],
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
    {
      label: "Remember",
      points: [
        "Recall divides by what exists; precision divides by K.",
        "Hit rate needs one relevant chunk; coverage recall needs them all.",
        "MRR averages one over the first-hit rank.",
        "Gain is two to the grade minus one, over log base two of position plus one.",
        "nDCG is DCG over the ideal DCG, built from sorted grades.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-2-3.js.
  intuition: {
    text: "A retrieval metric scores the ranked list before the model reads it. Here {{rc.found}} of the top {{rc.K}} chunks are relevant and {{rc.total}} relevant chunks exist. Recall asks how many of the existing ones the top K caught: {{f.rc.recall}}. Precision asks how much of the top K is useful: {{f.rc.precision}}. Change K or the number that exist and watch the two move apart.",
    figure: "Two controls. Pick K (five radio buttons) and pick how many relevant chunks exist (two radio buttons). A ranked list of five chunks shows each as relevant or not and inside or beyond K, then Recall, Precision and the hit rate as bars with the values printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`A retriever returns chunks {{rc.chunkIds.0}}, {{rc.chunkIds.1}}, {{rc.chunkIds.2}}, {{rc.chunkIds.3}} and {{rc.chunkIds.4}} in that order. Relevant (1) or not (0): {{rc.rels.0}}, {{rc.rels.1}}, {{rc.rels.2}}, {{rc.rels.3}}, {{rc.rels.4}}; {{rc.total}} relevant chunks exist. Find Recall@{{rc.K}} and Precision@{{rc.K}} to four decimals. Later parts find MRR, DCG and nDCG, then two variants; for nDCG also divide the two-decimal DCG and IDCG. Trap: recall divides by what exists, precision by $K$.`,
    steps: [
      {
        label: "Mark each ranked chunk relevant or not",
        calc: T`rank 1 to {{rc.K}}: chunks {{rc.chunkIds.0}}, {{rc.chunkIds.1}}, {{rc.chunkIds.2}}, {{rc.chunkIds.3}}, {{rc.chunkIds.4}}
relevant (1) or not (0): {{rc.rels.0}}, {{rc.rels.1}}, {{rc.rels.2}}, {{rc.rels.3}}, {{rc.rels.4}}
relevant chunks that exist: {{rc.total}}`,
        why: "Every metric below starts from this yes-or-no column and from the number of relevant chunks that exist.",
      },
      {
        label: "Recall and precision",
        formula: T`\text{Recall@}K=\dfrac{\text{found in top }K}{\text{all relevant}}\qquad \text{Precision@}K=\dfrac{\text{found in top }K}{K}`,
        inWords: "recall divides the relevant chunks found by those that exist; precision divides the same count by $K$.",
        calc: T`$K$ = {{rc.K}}, relevant found in the top {{rc.K}} = {{rc.found}}, relevant that exist = {{rc.total}}
Recall@{{rc.K}} = {{rc.found}} / {{rc.total}} = {{g.rc.recall}}
Precision@{{rc.K}} = {{rc.found}} / {{rc.K}} = {{g.rc.precision}}`,
        why: "Extra irrelevant chunks lower precision but leave recall alone, so a full recall can come with a poor precision.",
      },
      {
        ask: T`Three queries find their first relevant chunk at ranks {{mr.ranks.0}}, {{mr.ranks.1}} and {{mr.ranks.2}}. Find the reciprocal ranks and the MRR.`,
        label: "Reciprocal rank of three queries",
        formula: T`\text{MRR}=\dfrac1Q\sum_{j=1}^{Q}\dfrac{1}{\text{rank}_j}`,
        inWords: "take one over the rank of each query's first relevant chunk, add them and divide by the number of queries.",
        calc: T`$Q$ = {{mr.n}} queries, first hits at ranks {{mr.ranks.0}}, {{mr.ranks.1}}, {{mr.ranks.2}}
1 / {{mr.ranks.0}} = {{g.mr.recips.0}}, 1 / {{mr.ranks.1}} = {{g.mr.recips.1}}, 1 / {{mr.ranks.2}} = {{g.mr.recips.2}}
MRR = ({{g.mr.recips.0}} + {{g.mr.recips.1}} + {{g.mr.recips.2}}) / {{mr.n}} = {{f.mr.mrr}}`,
        why: "A first hit at the top earns full credit and a later one earns less; MRR ignores every relevant chunk after the first.",
      },
      {
        ask: T`Ranked grades are {{nd.rels.0}}, {{nd.rels.1}}, {{nd.rels.2}} and {{nd.rels.3}}. Find DCG, IDCG and nDCG at $K$ = {{nd.K}}.`,
        label: "Gain and discount for graded relevance",
        formula: T`\text{gain}=2^{rel_i}-1\qquad \text{discount}=\log_2(i+1)`,
        inWords: "the gain grows quickly with the grade; the discount grows slowly with the position $i$.",
        calc: T`grades $rel_i$: {{nd.rels.0}}, {{nd.rels.1}}, {{nd.rels.2}}, {{nd.rels.3}}
gain $2^{rel_i}-1$: {{nd.terms.0.gain}}, {{nd.terms.1.gain}}, {{nd.terms.2.gain}}, {{nd.terms.3.gain}}
discount $\log_2(i+1)$ at ranks 1 to {{nd.K}}: {{f.nd.terms.0.discount}}, {{f.nd.terms.1.discount}}, {{f.nd.terms.2.discount}}, {{f.nd.terms.3.discount}}`,
        why: "A top grade is worth far more than a lower one, and the logarithm keeps the discount gentle for later ranks.",
      },
      {
        label: "Add the terms to get DCG",
        formula: T`\text{DCG@}K=\sum_{i=1}^{K}\dfrac{2^{rel_i}-1}{\log_2(i+1)}`,
        inWords: "divide each gain by its discount to get a term, then add the terms of the first $K$ positions.",
        calc: T`terms = gain / discount: {{nd.terms.0.gain}} / {{f.nd.terms.0.discount}} = {{f.nd.terms.0.term}}, {{nd.terms.1.gain}} / {{f.nd.terms.1.discount}} = {{f.nd.terms.1.term}}, {{nd.terms.2.gain}} / {{f.nd.terms.2.discount}} = {{f.nd.terms.2.term}}, {{nd.terms.3.gain}} / {{f.nd.terms.3.discount}} = {{f.nd.terms.3.term}}
DCG@{{nd.K}} = {{f.nd.terms.0.term}} + {{f.nd.terms.1.term}} + {{f.nd.terms.2.term}} + {{f.nd.terms.3.term}} = {{f.nd.dcg}}`,
        why: "The sum rewards putting high grades early; the same grades in a worse order would give a smaller sum.",
      },
      {
        label: "Sort the grades for the ideal DCG",
        formula: T`\text{IDCG@}K=\text{DCG@}K\text{ (sorted)}`,
        inWords: "sort the same grades from best to worst, then compute the DCG of that order.",
        calc: T`ideal order: {{nd.ideal.0}}, {{nd.ideal.1}}, {{nd.ideal.2}}, {{nd.ideal.3}}
terms: {{nd.idTerms.0.gain}} / {{f.nd.idTerms.0.discount}} = {{f.nd.idTerms.0.term}}, {{nd.idTerms.1.gain}} / {{f.nd.idTerms.1.discount}} = {{f.nd.idTerms.1.term}}, {{nd.idTerms.2.gain}} / {{f.nd.idTerms.2.discount}} = {{f.nd.idTerms.2.term}}, {{nd.idTerms.3.gain}} / {{f.nd.idTerms.3.discount}} = {{f.nd.idTerms.3.term}}
IDCG@{{nd.K}} = {{f.nd.idTerms.0.term}} + {{f.nd.idTerms.1.term}} + {{f.nd.idTerms.2.term}} + {{f.nd.idTerms.3.term}} = {{f.nd.idcg}}`,
        why: "The ideal ranking is the best possible order of the same grades, so its DCG is the ceiling. Dividing by the printed discount gives {{u.idHand}} for the second term; the exact discount gives {{f.nd.idTerms.1.term}}, which the sum uses.",
      },
      {
        label: "Divide to get nDCG",
        formula: T`\text{nDCG@}K=\dfrac{\text{DCG@}K}{\text{IDCG@}K}`,
        inWords: "divide the actual DCG by the ideal DCG; a perfect order scores one.",
        calc: T`nDCG@{{nd.K}} = {{f.nd.dcg}} / {{f.nd.idcg}} = {{f.nd.ndcg}}
two-decimal values: {{nd.hand.dcg}} / {{nd.hand.idcg}} = {{f.nd.hand.ndcg}}`,
        why: "The exact division gives {{f.nd.ndcg}} and the two-decimal division {{f.nd.hand.ndcg}}: they differ in the last digits and agree at two decimals, {{u.nd2}}.",
      },
      {
        ask: T`With {{rc.moreTotal}} relevant chunks existing, find the hit rate and the coverage recall. Add a missed grade-{{ms.allRels.4}} chunk and find nDCG.`,
        label: "Two variants to know",
        formula: T`\text{hit rate}=1\text{ if top }K\text{ has a hit}\qquad \text{coverage recall}=\dfrac{\text{found}}{\text{all that exist}}\qquad \text{IDCG@}K=\text{DCG@}K\text{ (all grades)}`,
        inWords: "hit rate: one if the top K holds a relevant chunk. Coverage recall: divide by all that exist. Ideal list: every relevant grade.",
        calc: T`hit rate = {{rc.hit}}: a relevant chunk is in the top {{rc.K}}
coverage recall = {{rc.found}} / {{rc.moreTotal}} = {{f.rc.recallMore}}
with the missed grade-{{ms.allRels.4}} chunk, ideal grades {{ms.ideal.0}}, {{ms.ideal.1}}, {{ms.ideal.2}}, {{ms.ideal.3}}: terms {{f.ms.idTerms.0.term}}, {{f.ms.idTerms.1.term}}, {{f.ms.idTerms.2.term}}, {{f.ms.idTerms.3.term}}
IDCG@{{nd.K}} = {{f.ms.idcg}}, nDCG@{{nd.K}} = {{f.ms.dcg}} / {{f.ms.idcg}} = {{f.ms.ndcg}}`,
        why: "A hit rate can be full while coverage is half, and an ideal list built from every relevant chunk is stricter. Dividing {{ms.idTerms.1.gain}} by the printed discount {{f.ms.idTerms.1.discount}} gives {{f.ms.hand.term}} and an IDCG of {{f.ms.hand.idcg}}; the exact discount gives {{f.ms.idTerms.1.term}} and {{f.ms.idcg}}. nDCG is {{f.ms.ndcg}} either way.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Four results with grades {{nd.rels.0}}, {{nd.rels.1}}, {{nd.rels.2}}, {{nd.rels.3}}. The gain 2^grade − 1 is {{nd.terms.0.gain}}, {{nd.terms.1.gain}}, {{nd.terms.2.gain}}, {{nd.terms.3.gain}}." },
      { caption: "The discount at ranks 1 to 4 is {{f.nd.terms.0.discount}}, {{f.nd.terms.1.discount}}, {{f.nd.terms.2.discount}}, {{f.nd.terms.3.discount}}." },
      { caption: "Each term is gain over discount: {{f.nd.terms.0.term}}, {{f.nd.terms.1.term}}, {{f.nd.terms.2.term}}, {{f.nd.terms.3.term}}." },
      { caption: "Adding the terms gives DCG@{{nd.K}} = {{f.nd.dcg}}." },
      { caption: "The same chunks sorted by grade, best first, give the ideal order: {{nd.ideal.0}}, {{nd.ideal.1}}, {{nd.ideal.2}}, {{nd.ideal.3}}." },
      { caption: "Its terms add up to IDCG@{{nd.K}} = {{f.nd.idcg}}, the best this list could score." },
      { caption: "nDCG@{{nd.K}} = {{f.nd.dcg}} / {{f.nd.idcg}} = {{f.nd.ndcg}}: close to 1, so the order is close to ideal." },
    ],
  },
  check: [
    {
      q: "A report says Recall@{{rc.K}} is 1 because the top {{rc.K}} held a relevant chunk, yet {{rc.moreTotal}} relevant chunks exist and only {{rc.found}} were found. What does that number measure?",
      options: [
        "Ordinary Recall@K, with the relevant chunks that were missed simply left out",
        "The hit rate: any relevant chunk counts, while coverage recall divides by all that exist",
        "Precision@K, because it only looks at what the top K contains and ignores what exists",
        "MRR, because a relevant chunk near the top gives the whole query full credit",
      ],
      answer: 1,
      why: [
        "Not correct: coverage recall divides by every relevant chunk that exists, here {{rc.found}} / {{rc.moreTotal}} = {{f.rc.recallMore}}, so missed chunks are not left out.",
        "Correct: the hit rate is {{rc.hit}} because one relevant chunk is enough, while coverage recall is {{f.rc.recallMore}}. Use the coverage form unless told otherwise.",
        "Not correct: precision divides by K, here {{rc.found}} / {{rc.K}} = {{f.rc.precision}}. It is neither the hit rate nor coverage recall.",
        "Not correct: MRR averages one over the first-hit rank across queries. It is not a yes-or-no share of what was found.",
      ],
    },
    {
      q: "On one list, {{rc.found}} relevant chunks are in the top {{rc.K}} and {{rc.total}} exist. Recall is {{f.rc.recall}} and precision is {{f.rc.precision}}. Why do they differ?",
      options: [
        "Recall uses the whole collection ranked by score, and precision uses only the first chunk",
        "Precision uses graded relevance and recall uses yes or no, which changes the arithmetic",
        "Recall is rounded up when everything is found, and precision is always rounded down",
        "They divide the same count by different totals: recall by what exists, precision by K",
      ],
      answer: 3,
      why: [
        "Not correct: both metrics count relevant chunks in the same top K. Only the denominators differ.",
        "Not correct: both use yes-or-no relevance here. Graded relevance belongs to DCG and nDCG.",
        "Not correct: nothing is rounded up or down. The values are exact ratios of two counts.",
        "Correct: {{rc.found}} / {{rc.total}} = {{f.rc.recall}} for recall and {{rc.found}} / {{rc.K}} = {{f.rc.precision}} for precision. Mixing the denominators is the usual slip.",
      ],
    },
    {
      q: "Three queries found their first relevant chunk at ranks $r$ = {{input.ranks}}. What is the mean reciprocal rank?",
      compute: true,
      options: [
        "Average the ranks of the first hits",
        "Take one over the average rank",
        "Average one over each first-hit rank",
        "Multiply the three reciprocals together",
      ],
      answer: 2,
      why: [
        "Not correct: this gives the mean rank, {{f.alt.meanRank}}. A rank is not a reciprocal rank, and a lower rank is better, so the number points the wrong way.",
        "Not correct: this gives 1 / mean rank = {{f.alt.reciprocalOfMean}}. The reciprocal of the mean is not the mean of the reciprocals.",
        "Correct: the reciprocals are {{f.alt.recips.0}}, {{f.alt.recips.1}} and {{f.alt.recips.2}}, so MRR = ({{f.alt.recips.0}} + {{f.alt.recips.1}} + {{f.alt.recips.2}}) / {{alt.n}} = {{f.alt.mrr}}.",
        "Not correct: the product of the reciprocals is {{f.alt.product}}. MRR averages the reciprocals; it does not multiply them.",
      ],
    },
    {
      q: "A ranking has DCG@{{nd.K}} = {{f.nd.dcg}}. Why is that number hard to judge on its own?",
      options: [
        "It has no fixed top value, so dividing by the ideal DCG of the same grades fixes the scale",
        "It ignores the order of the results, so the ideal list is used to put the order back",
        "It is always above one, so it must be capped before different lists can be compared",
        "It counts only the top grade, so the ideal list adds the lower grades back in",
      ],
      answer: 0,
      why: [
        "Correct: the ideal DCG of these grades is {{f.nd.idcg}}, so nDCG = {{f.nd.dcg}} / {{f.nd.idcg}} = {{f.nd.ndcg}}, which reads against 1 as a perfect order.",
        "Not correct: DCG does depend on order, because the discount grows with the position. The ideal list is a reference, not a repair.",
        "Not correct: DCG has no fixed maximum; it depends on the grades and K, so it needs a reference value.",
        "Not correct: every grade counts. A grade {{nd.rels.3}} result still earns a gain of {{nd.terms.3.gain}}.",
      ],
    },
    {
      q: "The retriever missed a grade-3 chunk that exists in the collection. What happens if IDCG is built only from the returned chunks?",
      options: [
        "nDCG is understated, because the ideal list is too long for the returned results",
        "nDCG is unchanged, since a chunk that was never returned cannot affect the ranking",
        "nDCG falls only when the missed chunk has a lower grade than every returned chunk",
        "nDCG is overstated, because the ideal list leaves out the best chunk that was missed",
      ],
      answer: 3,
      why: [
        "Not correct: the returned-only ideal is too short on quality, not too long. It makes IDCG too small, which raises nDCG.",
        "Not correct: the ranking is unchanged, but the ideal it is compared with should include the missed chunk. Leaving it out hides the miss.",
        "Not correct: a missed chunk with a high grade is exactly the case that matters; a low-grade miss would barely change the ideal.",
        "Correct: with the missed grade added, IDCG@{{nd.K}} rises from {{f.nd.idcg}} to {{f.ms.idcg}} and nDCG falls from {{f.nd.ndcg}} to {{f.ms.ndcg}}. State which form you use.",
      ],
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
          answer: "1 mark: relevant found in the top {{rc.K}} = {{rc.found}} (chunks {{rc.chunkIds.0}} and {{rc.chunkIds.2}}), and {{rc.total}} relevant chunks exist. 1 mark: Recall@{{rc.K}} = {{rc.found}} / {{rc.total}} = {{f.rc.recall}}.",
          check: {
            label: "Recall@5",
            expectedKey: "exRecall",
            tol: 0.0001,
            steps: ["Divide the relevant chunks found in the top 5 by the relevant chunks that exist."],
          },
        },
        {
          ask: "Precision@5.",
          marks: 2,
          answer: "1 mark: precision divides by K, not by what exists. 1 mark: Precision@{{rc.K}} = {{rc.found}} / {{rc.K}} = {{f.rc.precision}}.",
          check: {
            label: "Precision@5",
            expectedKey: "exPrecision",
            tol: 0.0001,
            steps: ["Divide the relevant chunks found in the top 5 by 5."],
          },
        },
        {
          ask: "Interpret.",
          marks: 1,
          answer: "1 mark: nothing relevant was missed (recall {{u.recallPct}}), but {{u.wasted}} of the retrieved context is irrelevant, which can distract the generator and waste context space.",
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
          answer: "1 mark: relevant found = {{l2.found}}. 1 mark: Recall@{{l2.K}} = {{l2.found}} / {{l2.total}} = {{f.l2.recall}}. 1 mark: Precision@{{l2.K}} = {{l2.found}} / {{l2.K}} = {{f.l2.precision}}.",
          check: {
            label: "Recall@5 then Precision@5 (2 numbers)",
            expectedKey: "exL2",
            tol: 0.0001,
            steps: ["Recall divides the relevant found by the relevant that exist; precision divides by 5."],
          },
        },
        {
          ask: "MRR over the three queries.",
          marks: 2,
          answer: "1 mark: reciprocal ranks 1/{{l2.ranks.0}} = {{f.l2.recips.0}}, 1/{{l2.ranks.1}} = {{f.l2.recips.1}}, 1/{{l2.ranks.2}} = {{f.l2.recips.2}}. 1 mark: MRR = ({{f.l2.recips.0}} + {{f.l2.recips.1}} + {{f.l2.recips.2}}) / 3 = {{f.l2.mrr}}.",
          check: {
            label: "MRR of the three queries",
            expectedKey: "exL2Mrr",
            tol: 0.0001,
            steps: ["Take one over each first-hit rank, then average the three values."],
          },
        },
      ],
    },
    {
      title: "nDCG@4 with graded relevance",
      marks: 5,
      prompt: "The top four results have relevance grades 3, 0, 2, 1. Use gain 2^rel − 1 and discount log2(i + 1). Compute DCG@4, IDCG@4 and nDCG@4 and interpret.",
      parts: [
        {
          ask: "DCG@4.",
          marks: 2,
          answer: "1 mark: gains {{nd.terms.0.gain}}, {{nd.terms.1.gain}}, {{nd.terms.2.gain}}, {{nd.terms.3.gain}} over discounts {{f.nd.terms.0.discount}}, {{f.nd.terms.1.discount}}, {{f.nd.terms.2.discount}}, {{f.nd.terms.3.discount}} give terms {{f.nd.terms.0.term}}, {{f.nd.terms.1.term}}, {{f.nd.terms.2.term}}, {{f.nd.terms.3.term}}. 1 mark: DCG@{{nd.K}} = {{f.nd.dcg}}.",
          check: {
            label: "DCG@4",
            expectedKey: "exNdDcg",
            tol: 0.0001,
            steps: ["Gain is 2^grade − 1; divide it by log2(rank + 1); add the four terms."],
          },
        },
        {
          ask: "IDCG@4 from the ideal order.",
          marks: 2,
          answer: "1 mark: the ideal order is {{nd.ideal.0}}, {{nd.ideal.1}}, {{nd.ideal.2}}, {{nd.ideal.3}}, with terms {{f.nd.idTerms.0.term}}, {{f.nd.idTerms.1.term}}, {{f.nd.idTerms.2.term}}, {{f.nd.idTerms.3.term}}, so IDCG@{{nd.K}} = {{f.nd.idcg}}. 1 mark: nDCG@{{nd.K}} = {{f.nd.dcg}} / {{f.nd.idcg}} = {{f.nd.ndcg}}.",
          check: {
            label: "IDCG@4 then nDCG@4 (2 numbers, 4 decimals)",
            expectedKey: "exNdIdcg",
            tol: 0.0001,
            steps: ["Sort the grades from highest to lowest, compute the DCG of that order, then divide the actual DCG by it."],
          },
        },
        {
          ask: "Interpret.",
          marks: 1,
          answer: "1 mark: {{f.nd.ndcg}} is close to 1, so the ranking is close to ideal: the highly relevant result is already at rank 1. The loss comes from the grade-2 chunk sitting at rank 3 behind a grade-0 chunk.",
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
          answer: "1 mark: gains {{l3.terms.0.gain}}, {{l3.terms.1.gain}}, {{l3.terms.2.gain}}, {{l3.terms.3.gain}}, {{l3.terms.4.gain}} over discounts {{f.l3.terms.0.discount}}, {{f.l3.terms.1.discount}}, {{f.l3.terms.2.discount}}, {{f.l3.terms.3.discount}}, {{f.l3.terms.4.discount}}. 1 mark: terms {{f.l3.terms.0.term}}, {{f.l3.terms.1.term}}, {{f.l3.terms.2.term}}, {{f.l3.terms.3.term}}, {{f.l3.terms.4.term}}, so DCG@{{l3.K}} = {{f.l3.dcg}}.",
          check: {
            label: "DCG@5",
            expectedKey: "exL3Dcg",
            tol: 0.0001,
            steps: ["Gain is 2^grade − 1; divide it by log2(rank + 1); add the five terms."],
          },
        },
        {
          ask: "IDCG@5 and nDCG@5.",
          marks: 2,
          answer: "1 mark: the ideal order is {{l3.ideal.0}}, {{l3.ideal.1}}, {{l3.ideal.2}}, {{l3.ideal.3}}, {{l3.ideal.4}}, so IDCG@{{l3.K}} = {{f.l3.idTerms.0.term}} + {{f.l3.idTerms.1.term}} + {{f.l3.idTerms.2.term}} + {{f.l3.idTerms.3.term}} + {{f.l3.idTerms.4.term}} = {{f.l3.idcg}}. 1 mark: nDCG@{{l3.K}} = {{f.l3.dcg}} / {{f.l3.idcg}} = {{f.l3.ndcg}}.",
          check: {
            label: "IDCG@5 then nDCG@5 (2 numbers, 4 decimals)",
            expectedKey: "exL3Ndcg",
            tol: 0.0001,
            steps: ["Sort the five grades from highest to lowest and add its terms, then divide the actual DCG by that sum."],
          },
        },
        {
          ask: "What would raise the score?",
          marks: 1,
          answer: "1 mark: putting the grade-3 chunk first, then the grade-2 chunk, then the grade-1 chunk: the ideal order, which gives nDCG = 1.",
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
        answer: "Recall@K = relevant found in the top K divided by relevant that exist. Precision@K = relevant found in the top K divided by K. MRR = average over queries of 1 / rank of the first relevant result. nDCG@K = DCG@K / IDCG@K with DCG = sum of (2ʳᵉˡ − 1) / log₂(i + 1).",
        earn: "1 mark for each metric defined with the right denominator.",
      },
      {
        name: "Recall and Precision",
        marks: 2,
        answer: "Both relevant chunks are in the top 5: Recall@5 = 2 / 2 = 1.0. Two of five returned are relevant: Precision@5 = 2 / 5 = 0.40.",
        earn: "1 mark for recall. 1 mark for precision.",
      },
      {
        name: "MRR",
        marks: 1,
        answer: "Reciprocal ranks 1, 0.5, 0.25. MRR = (1 + 0.5 + 0.25) / 3 = 0.5833.",
        earn: "1 mark for the reciprocal ranks averaged.",
      },
      {
        name: "nDCG",
        marks: 2,
        answer: "DCG@4 = 7 + 0 + 1.5 + 0.4307 = 8.9307. Ideal order [3, 2, 1, 0] gives IDCG@4 = 9.3928, so nDCG@4 = 0.9508.",
        earn: "1 mark for DCG. 1 mark for IDCG and the ratio.",
      },
      {
        name: "Interpretation",
        marks: 1,
        answer: "Perfect coverage but low purity (recall 1.0, precision 0.4); the first hit near the top (MRR 0.58); the ranking is close to ideal (nDCG 0.95).",
        earn: "1 mark for reading the four values together.",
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
    seeScores: [0.92, 0.85, 0.77, 0.64],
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
      seeScores: [0.92, 0.85, 0.77, 0.64],
    list3: "dcgAt([2,3,0,1,0], 5) = 7.8472; idcgAt = 9.3928; ndcgAt = 0.8354",
      textbook: "idcgAt([3,0,2,1], 4, [3,0,2,1,3]) = 13.3472; ndcgAt(..) = 0.6691",
    },
  },
};
