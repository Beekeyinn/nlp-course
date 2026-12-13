// 6.2.1 Vector databases and semantic search (focus topic). Plain data, no DOM.
// Numbers: js/core/rag.js denseRetrieval, indexMemory, makePoints, kmeans, probeCurve; js/core/tfidf.js cosine.
const T = String.raw;

export const subject = {
  id: "u6-2-1",
  title: "Vector databases and semantic search",
  theory: [
    {
      label: "Text becomes a vector",
      points: [
        "An embedding model maps a text to one fixed-length vector, for example 768 numbers per chunk.",
        "Related meanings get nearby vectors even with different words: appeal my grade lands near request an assessment review, far from renew a parking permit.",
        "On four illustrative numbers the cosines are 0.9968 and −0.4311. Real embeddings have hundreds of unnamed dimensions.",
      ],
      figure: "2-D map with three labelled points: assessment review and appeal grade close together (same colour), parking permit far away; each point carries its short vector [0.12, -0.44, ...].",
    },
    {
      label: "Cosine similarity",
      points: [
        "To score closeness, compare the angle between the query vector q and a chunk vector c.",
        "Cosine is 1 for the same direction, 0 for unrelated and negative for opposed.",
        "Dividing by the lengths means it ignores size: cos([1, 1], [2, 2]) = 1.",
        "Euclidean distance on unit-length vectors ranks like cosine, so a 2-D scatter can use distance.",
      ],
      formula: T`\cos(q,c)=\dfrac{q\cdot c}{\lVert q\rVert\,\lVert c\rVert}=\dfrac{\sum_i q_i c_i}{\sqrt{\sum_i q_i^2}\ \sqrt{\sum_i c_i^2}}`,
      inWords: "multiply matching numbers and add them up, then divide by the two vector lengths, so only direction matters.",
      figure: "Two arrows from the origin with the angle between them shaded; the cosine value updates as one arrow rotates, equal to 1 at zero angle.",
      pitfalls: [
        {
          lead: "Cosine ignores length",
          text: "cos([1, 1], [2, 2]) = 1 although the dot product is 4 and the vectors differ in length. State that cosine compares direction.",
        },
        {
          lead: "Similarity is not correctness",
          text: "A high cosine means the embedding model thinks the texts are related. It does not prove the chunk is right, current or allowed.",
        },
      ],
    },
    {
      label: "Worked search by hand",
      points: [
        "Query q = [1, 1]; chunks c1 = [2, 1], c2 = [0, 3], c3 = [−1, 1].",
        "Dot products: 3, 3, 0. Lengths: |q| = 1.4142; |c| = 2.2361, 3, 1.4142.",
        "Cosines: 0.9487, 0.7071, 0. Ranked: c1, c2, c3, so the top-2 are chunks 1 and 2.",
      ],
      figure: "Query arrow and three chunk arrows on a plane; each chunk arrow's cosine printed at its tip, the top-2 highlighted and c3 drawn at a right angle.",
    },
    {
      label: "What a vector database does",
      points: [
        "A vector database stores each chunk's vector with its text or id and metadata such as source, date, version and permissions.",
        "It finds the nearest vectors, filters by metadata and sometimes mixes keyword and vector scores.",
        "It is not the embedding model: the model creates vectors, the database stores and searches them.",
      ],
      figure: "Table row for one chunk: vector, chunk id, text, metadata; below, the three jobs (store, search, filter) with separate icons; embedding model drawn as a separate box feeding it.",
      pitfalls: [
        {
          lead: "A vector database is not an embedding model",
          text: "The model creates vectors; the database stores, indexes and searches them. Use the same embedding model for chunks and queries.",
        },
      ],
    },
    {
      label: "Why an index: exact against approximate",
      points: [
        "Exact search compares the query with all N vectors, costing about N × d multiplications.",
        "An approximate nearest-neighbour (ANN) index checks only likely regions.",
        "IVF groups vectors into cells with k-means and probes the nearest nprobe cells.",
        "HNSW walks a layered graph from sparse top layers to dense bottom ones.",
      ],
      figure: "60-point scatter in six cells: left, every point scanned; right, only the nprobe nearest cells filled in, with the query cross and missed neighbours ringed with a dashed line.",
      pitfalls: [
        {
          lead: "ANN is approximate by design",
          text: "It can miss a true neighbour that sits in a skipped cell. The trade-off is speed for a little recall; name both when you describe IVF or HNSW.",
        },
      ],
    },
    {
      label: "The speed and recall trade-off",
      points: [
        "In the site's 60-point toy with 6 cells and k = 5, probing 1 cell scans 9 points (15%) and finds 3 of the 5 true neighbours: recall 0.6.",
        "Probing 2 cells scans 20 points (33%) and recall is 1.0.",
        "At scale, 1,000,000 vectors in 100 equal cells with nprobe = 5 scan about 50,100 comparisons, roughly 20 times fewer.",
      ],
      formula: T`\text{recall@}k=\dfrac{\lvert\text{index top-}k\cap\text{exact top-}k\rvert}{k}`,
      inWords: "the share of the true nearest neighbours that the approximate search also returned; more cells probed raises it and slows the search.",
      figure: "Recall curve rising to 1.0 by 2 cells, with a dashed share-scanned curve rising more slowly; a slider on nprobe moves a marker along both.",
    },
    {
      label: "Memory and compression",
      points: [
        "A flat index of 10 million 768-dimensional float32 vectors takes 10,000,000 × 768 × 4 = 30,720,000,000 bytes, about 28.6 GiB.",
        "Product quantisation stores each vector as 64 bytes: 640,000,000 bytes, about 610 MiB.",
        "That is 48 times smaller, at a small cost in accuracy.",
      ],
      formula: T`\text{flat}=N\,d\cdot 4\ \text{bytes},\qquad \text{PQ}=N\cdot b,\qquad \text{ratio}=\dfrac{4d}{b}`,
      inWords: "a float32 number takes 4 bytes, so a flat index takes N times d times 4 bytes; compression replaces each vector with b bytes.",
      figure: "Two bars on a log scale, flat 28.6 GiB and compressed 610 MiB, with the ratio 48 printed between them.",
    },
    {
      label: "Keyword, semantic and hybrid",
      points: [
        "Keyword (lexical) search rewards shared terms and wins on exact codes, names and rare words.",
        "Semantic search wins on paraphrase and meaning. Hybrid retrieval combines both.",
        "Around the search sit top-k (how many chunks), metadata filters (eligible chunks) and reranking (a slower model reorders the short list).",
      ],
      figure: "Three query examples (an error code, a paraphrase, a mixed question) each routed to the search type that finds it; hybrid combines both result lists.",
      pitfalls: [
        {
          lead: "Semantic search does not replace keyword search",
          text: "Exact identifiers, codes and rare names can be missed by embeddings. Hybrid retrieval covers both.",
        },
      ],
    },
  ],
  exam: [
    {
      title: "Dense retrieval by hand",
      marks: 5,
      prompt: "Explain how dense retrieval ranks chunks. A query has embedding q = [1, 1] and three chunks have embeddings c1 = [2, 1], c2 = [0, 3] and c3 = [−1, 1]. Compute the cosine score of each and give the top-2.",
      parts: [
        {
          ask: "Explain how dense retrieval ranks chunks.",
          marks: 1,
          answer: "Embed the query with the same model as the chunks, score every chunk vector against the query vector with cosine similarity, sort by score and return the top-k.",
        },
        {
          ask: "Dot products and lengths.",
          marks: 2,
          answer: "q·c1 = 2 + 1 = 3, q·c2 = 0 + 3 = 3, q·c3 = −1 + 1 = 0. |q| = √2 = 1.4142; |c1| = √5 = 2.2361; |c2| = 3; |c3| = √2 = 1.4142.",
        },
        {
          ask: "Cosines and the top-2.",
          marks: 2,
          answer: "cos(q, c1) = 3 / (1.4142 × 2.2361) = 0.9487; cos(q, c2) = 3 / (1.4142 × 3) = 0.7071; cos(q, c3) = 0. Top-2: chunk 1 then chunk 2.",
        },
      ],
    },
    {
      title: "Which texts are closest?",
      marks: 5,
      prompt: "Three texts are embedded, showing four components: a = request an assessment review = [0.12, −0.44, 0.08, 0.31]; b = appeal my grade = [0.10, −0.39, 0.11, 0.29]; c = renew a parking permit = [−0.53, 0.18, −0.21, 0.05]. Compute a·b and a·c, then the cosines.",
      parts: [
        {
          ask: "Dot products a·b and a·c.",
          marks: 2,
          answer: "a·b = 0.012 + 0.1716 + 0.0088 + 0.0899 = 0.2823. a·c = −0.0636 − 0.0792 − 0.0168 + 0.0155 = −0.1441.",
        },
        {
          ask: "Lengths and cosines.",
          marks: 2,
          answer: "|a| = 0.5572, |b| = 0.5082, |c| = 0.5999. cos(a, b) = 0.2823 / (0.5572 × 0.5082) = 0.9968. cos(a, c) = −0.1441 / (0.5572 × 0.5999) = −0.4311.",
        },
        {
          ask: "Interpret.",
          marks: 1,
          answer: "a and b are almost the same direction (0.9968) although they share no words, so semantic search retrieves appeal my grade for a review request; c points the opposite way (negative), so it is unrelated.",
        },
      ],
    },
    {
      title: "Exact against approximate search at scale",
      marks: 10,
      prompt: "An index holds 1,000,000 vectors of dimension 384. Explain exact against approximate nearest-neighbour search, using an IVF index with 100 equal cells and nprobe = 5, and compare memory for a flat index with product quantisation at 48 bytes per vector.",
      parts: [
        {
          ask: "Describe exact search and its cost.",
          marks: 2,
          answer: "Exact search compares the query with all 1,000,000 vectors, each of 384 numbers: about 384 million multiplications per query. It always returns the true nearest neighbours but is slow at scale.",
        },
        {
          ask: "Describe IVF and count the work.",
          marks: 3,
          answer: "IVF clusters the vectors into 100 cells with k-means. For a query it compares against the 100 cell centres, then scans only the 5 nearest cells: 5 × 10,000 = 50,000 vectors, plus 100 centres, so 50,100 comparisons instead of 1,000,000, about 20 times fewer.",
        },
        {
          ask: "State the trade-off and name another ANN family.",
          marks: 2,
          answer: "A true neighbour in a skipped cell is missed, so recall falls; raising nprobe raises recall and cost. HNSW is the graph-based alternative: it walks a layered neighbour graph from sparse top layers to a dense bottom layer.",
        },
        {
          ask: "Compare memory for flat and product-quantised indexes.",
          marks: 3,
          answer: "Flat: 1,000,000 × 384 × 4 bytes = 1,536,000,000 bytes, about 1.43 GiB. Product quantisation at 48 bytes per vector: 48,000,000 bytes, about 46 MiB. Ratio: 1,536,000,000 / 48,000,000 = 32 times smaller, at a small cost in accuracy.",
        },
      ],
    },
  ],
  trainer: {
    question: "Explain semantic search and the role of a vector database in a retrieval system. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Semantic search finds text by meaning, not by shared words. Each chunk is mapped to a vector by an embedding model; the query is mapped to the same space and the nearest chunk vectors are returned. Marks: 1 for meaning against words, 1 for query and chunks embedded in the same space.",
      },
      {
        name: "Mechanism and formula",
        marks: 3,
        answer: "Score each chunk by cosine similarity, cos(q, c) = q·c / (|q||c|), then sort and keep the top-k. Worked example: q = [1, 1] and chunks [2, 1], [0, 3], [−1, 1] give 0.9487, 0.7071 and 0, so chunks 1 and 2 are the top-2. Marks: 1 for the formula, 1 for the arithmetic, 1 for sorting to top-k.",
      },
      {
        name: "Vector database",
        marks: 3,
        answer: "It stores vectors with chunk text and metadata, supports nearest-neighbour search, metadata filters and often hybrid search. An approximate index (IVF, HNSW) avoids comparing the query with every vector: IVF probes a few cells and finds most true neighbours at a fraction of the cost; product quantisation shrinks memory. The database is not the embedding model. Marks: 1 for what it stores, 1 for why an index, 1 for the approximate trade-off.",
      },
      {
        name: "Keyword, semantic and hybrid",
        marks: 1,
        answer: "Keyword search wins on exact codes and names; semantic search wins on paraphrase; hybrid retrieval combines both.",
      },
      {
        name: "Limits",
        marks: 1,
        answer: "A high similarity is not proof of correctness, and approximate search can miss a true neighbour; the system still needs evaluation with Recall@k, MRR and nDCG.",
      },
    ],
    mistakes: [
      "Using different embedding models for chunks and queries.",
      "Describing cosine without dividing by the vector lengths.",
      "Saying the vector database creates the embeddings.",
      "Claiming approximate search always finds the exact nearest neighbours.",
      "Omitting keyword and hybrid search, losing the comparison marks.",
    ],
  },
  data: {
    dense: { q: [1, 1], C: [[2, 1], [0, 3], [-1, 1]], k: 2 },
    slideVectors: { a: [0.12, -0.44, 0.08, 0.31], b: [0.1, -0.39, 0.11, 0.29], c: [-0.53, 0.18, -0.21, 0.05] },
    toyIndex: { points: 60, clusters: 6, seed: 7, spread: 0.9, cells: 6, query: [2, 1.2], k: 5 },
    scale: { n: 1e6, dim: 384, cells: 100, nprobe: 5, pqBytes: 48 },
    memory: { n: 1e7, dim: 768, pqBytes: 64 },
    flow: {
      boxes: ["Question", "Embedding model", "Vector index", "Filter and top-k", "Reranker", "Chunks"],
      steps: [
        { box: "Question", packet: "text: How long do I have to request an assessment review?", caption: "The user question arrives as plain text." },
        { box: "Embedding model", packet: "vector 1 x 768", caption: "The same embedding model used for the chunks turns it into one vector." },
        { box: "Vector index", packet: "N scores", caption: "The index scores the query against stored vectors; ANN scans only likely cells." },
        { box: "Filter and top-k", packet: "k ids + metadata", caption: "Metadata filters drop ineligible chunks and the k best are kept." },
        { box: "Reranker", packet: "k reordered ids", caption: "An optional slower model reorders the short list." },
        { box: "Chunks", packet: "k chunks with ids", caption: "The chunk texts, with ids, go to the next stage." },
      ],
    },
    computed: {
      dots: "denseRetrieval(q, C).dots = [3, 3, 0]",
      norms: "denseRetrieval(q, C).norms = [2.2361, 3, 1.4142], qNorm = 1.4142",
      cosines: "denseRetrieval(q, C).cosines = [0.9487, 0.7071, 0]",
      top: "denseRetrieval(q, C, 2).top = [0, 1] (chunks 1 and 2)",
      ab: "dot(a, b) = 0.2823; cosine(a, b) = 0.9968",
      ac: "dot(a, c) = -0.1441; cosine(a, c) = -0.4311",
      norms4: "|a| = 0.5572, |b| = 0.5082, |c| = 0.5999",
      probe1: "probeCurve(points, index, q, 5)[0] = { recall: 0.6, scanned: 9 }",
      probe2: "probeCurve(points, index, q, 5)[1] = { recall: 1, scanned: 20 }",
      flat: "indexMemory({n:1e7, dim:768, pqBytes:64}).flat = 30,720,000,000",
      pq: "indexMemory(...).pq = 640,000,000; ratio = 48",
      flatSmall: "indexMemory({n:1e6, dim:384, pqBytes:48}).flat = 1,536,000,000",
      pqSmall: "indexMemory(...).pq = 48,000,000; ratio = 32",
      ivfWork: "5 * (1e6 / 100) + 100 = 50,100",
    },
  },
};
