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
      symbols: [
        { sym: "$\\cos(q,c)$", means: "cosine similarity of the query and one chunk, between -1 and 1" },
        { sym: "$q$", means: "the query embedding, one vector" },
        { sym: "$c$", means: "one chunk embedding, a vector of the same length as q" },
        { sym: "$q\\cdot c$", means: "dot product: multiply matching numbers, then add" },
        { sym: "$\\lVert q\\rVert,\\ \\lVert c\\rVert$", means: "the lengths of the two vectors" },
        { sym: "$q_i,\\ c_i$", means: "the i-th number of each vector" },
        { sym: "$\\sum_i$", means: "add over every position i of the vectors" },
      ],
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
      formula: T`\text{exact multiplications}=N\,d\qquad\text{IVF comparisons}=n_{\text{probe}}\,\dfrac{N}{n_{\text{cells}}}+n_{\text{cells}}\qquad\text{speed-up}=\dfrac{N}{\text{IVF comparisons}}`,
      inWords: "an exact scan multiplies all N vectors by d numbers; IVF compares only the vectors in the probed cells plus the cell centres; the speed-up is the ratio of comparisons.",
      symbols: [
        { sym: T`$N$`, means: "number of vectors stored" },
        { sym: T`$d$`, means: "numbers per vector, the dimension" },
        { sym: T`$n_{\text{cells}}$`, means: "number of cells the vectors are grouped into" },
        { sym: T`$n_{\text{probe}}$`, means: "number of nearest cells the search scans" },
        { sym: T`$\text{speed-up}$`, means: "how many times fewer comparisons the index makes" },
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
      formula: T`\text{ANN recall}=\dfrac{\text{true neighbours among the index top-}k}{k}`,
      inWords: "the share of the true nearest neighbours that the approximate search also returned (this is index recall, not the retrieval Recall@k of the evaluation topic); more cells probed raises it and slows the search.",
      symbols: [
        { sym: "$\\text{ANN recall}$", means: "share of the true k nearest neighbours that the index also returned" },
        { sym: "$k$", means: "how many neighbours are requested" },
        { sym: "$\\text{index top-}k$", means: "the k results of the approximate search" },
        { sym: "$\\text{exact top-}k$", means: "the k true nearest neighbours from a full scan; a result in this set counts as found" },
      ],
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
      symbols: [
        { sym: "$N$", means: "number of vectors stored" },
        { sym: "$d$", means: "numbers per vector, the dimension" },
        { sym: "$4$", means: "bytes in one float32 number" },
        { sym: "$b$", means: "bytes kept per vector after product quantisation" },
        { sym: "$\\text{ratio}$", means: "how many times smaller the compressed index is" },
      ],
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
    {
      label: "Keyword, semantic and hybrid compared",
      points: [
        "Each search type handles some queries well and others badly. The table sets them side by side.",
        "Treat it as a guide, not a guarantee: results depend on the embedding model and the data.",
      ],
      table: {
        caption: "Which search handles which query",
        cols: ["Query type", "Keyword search", "Semantic search", "Hybrid search"],
        rows: [
          ["An exact error code or product name", "Strong: the exact term matches", "May miss: embeddings can blur rare strings", "Usually strong: the keyword side catches it"],
          ["A paraphrase with no shared words", "May miss: there is no shared term to match", "Strong: similar meaning gives a nearby vector", "Usually strong: the semantic side catches it"],
          ["A rare word or a person's name", "Strong when the spelling matches", "Variable: depends on the embedding model", "Usually strong"],
          ["A conceptual question", "Weak: needs the same wording", "Strong", "Usually strong"],
          ["What the index needs", "A term index", "A vector index, often approximate", "Both, plus a step that merges the two lists"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Combining two rankings",
      points: [
        "Semantic search ranks the chunks {{hyb.semList.0}}, {{hyb.semList.1}}, {{hyb.semList.2}}; keyword search ranks them {{hyb.kwList.0}}, {{hyb.kwList.1}}, {{hyb.kwList.2}}.",
        "Rank fusion adds 1 / ($k_{\\text{RRF}}$ + rank) from each list, with $k_{\\text{RRF}}$ = {{hyb.k}}. Fused scores: {{f.hyb.rrf.0}}, {{f.hyb.rrf.1}}, {{f.hyb.rrf.2}}, so {{hyb.firstRrf}} wins.",
        "A weighted blend mixes the scores instead: alpha = {{n.hyb.alpha}} gives {{f.hyb.blend.0}}, {{f.hyb.blend.1}}, {{f.hyb.blend.2}}.",
      ],
      formula: T`\text{RRF}(\text{chunk})=\sum_{r}\dfrac{1}{k_{\text{RRF}}+\operatorname{rank}_r(\text{chunk})},\qquad s_{\text{hybrid}}=\alpha\,s_{\text{dense}}+(1-\alpha)\,s_{\text{sparse}}`,
      inWords: "fusion adds one share per list, larger for a better rank; the blend takes a weighted average of the two scores.",
      symbols: [
        { sym: "$\\text{RRF}(\\text{chunk})$", means: "the fused score of one chunk; higher is better" },
        { sym: "$s_{\\text{hybrid}}$", means: "the weighted blend of the dense and sparse scores of one chunk" },
        { sym: "$r$", means: "one ranked list, for example the semantic list or the keyword list" },
        { sym: "$\\operatorname{rank}_r(\\text{chunk})$", means: "position of the chunk in list r, counting from 1" },
        { sym: "$k_{\\text{RRF}}$", means: "a constant that softens the gap between top ranks" },
        { sym: "$\\alpha$", means: "weight on the dense score, between 0 and 1" },
        { sym: "$s_{\\text{dense}},\\ s_{\\text{sparse}}$", means: "the semantic score and the keyword score of one chunk" },
      ],
      pitfalls: [
        {
          lead: "Do not add scores from different scales",
          text: "A keyword score and a cosine are measured differently, so adding them can let one list dominate. Rank fusion uses ranks only; a blend needs both scores brought to the same range first.",
        },
      ],
      figure: "Two ranked lists feeding a merge box; fused scores printed under each chunk.",
    },
    {
      label: "Remember",
      points: [
        "An embedding turns text into a vector; nearby vectors mean related meaning.",
        "Cosine divides the dot product by both lengths: only direction counts.",
        "A vector database stores, indexes and filters vectors; the model creates them.",
        "An approximate index scans few cells: faster, smaller, slightly lower recall.",
        "Keyword wins on exact terms, semantic on meaning; hybrid combines both.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-2-1.js.
  intuition: {
    text: "A search turns the question and every chunk into vectors, then keeps the chunks that point the same way. For the query {{m.q}}, chunk 1 scores {{f.cosines.0}} and chunk 3 scores {{f.cosines.2}}, so chunk 1 comes first. An index avoids scoring every chunk: probing {{toy.one.nprobe}} of {{toy.cells}} cells scans {{toy.one.scanned}} of {{toy.n}} points and finds {{toy.one.found}} of the {{toy.k}} true neighbours.",
    figure: "Two controls. Pick a chunk (three radio buttons): its vector, the dot product with the query, both lengths, the cosine as a bar with the value printed, and its rank. Pick how many cells to probe (six radio buttons): points scanned out of all points as a bar with both numbers printed, and recall.",
  },
  workItOut: {
    kind: "calc",
    question: T`A query vector $q$ = {{m.q}} meets three chunk vectors: $c_1$ = {{m.C.0}}, $c_2$ = {{m.C.1}} and $c_3$ = {{m.C.2}}. Compute the dot product, both lengths and the cosine for each chunk, to four decimals, then rank them and keep the top $k$ = {{k}}. Chunks 1 and 2 tie on the dot product: say why their cosines differ. Further parts follow.`,
    steps: [
      {
        label: "Write the query and the chunks as vectors",
        calc: T`query $q$ = {{m.q}}
chunk $c_1$ = {{m.C.0}}, $c_2$ = {{m.C.1}}, $c_3$ = {{m.C.2}}`,
        why: "The texts are already embedded; the search only compares vectors.",
      },
      {
        label: "Take the dot product with each chunk",
        formula: T`q\cdot c=\sum_i q_i c_i`,
        inWords: "multiply the two vectors entry by entry, then add the products.",
        calc: T`$q\cdot c_1$ = {{q.0}}·{{C.0.0}} + {{q.1}}·{{C.0.1}} = {{dots.0}}
$q\cdot c_2$ = {{q.0}}·{{C.1.0}} + {{q.1}}·{{C.1.1}} = {{dots.1}}
$q\cdot c_3$ = {{q.0}}·({{C.2.0}}) + {{q.1}}·{{C.2.1}} = {{dots.2}}`,
        why: "The dot product is large when the two vectors are big and point the same way, so it mixes size with direction.",
      },
      {
        label: "Measure the lengths",
        formula: T`\lVert q\rVert=\sqrt{\sum_i q_i^2}\qquad\lVert c\rVert=\sqrt{\sum_i c_i^2}`,
        inWords: "square every entry, add the squares and take the square root.",
        calc: T`$\lVert q\rVert$ = √(({{q.0}})² + ({{q.1}})²) = {{h.qNorm}}
$\lVert c_1\rVert$ = √(({{C.0.0}})² + ({{C.0.1}})²) = {{h.norms.0}}
$\lVert c_2\rVert$ = √(({{C.1.0}})² + ({{C.1.1}})²) = {{h.norms.1}}
$\lVert c_3\rVert$ = √(({{C.2.0}})² + ({{C.2.1}})²) = {{h.norms.2}}`,
        why: "Dividing by the lengths later removes the effect of size and leaves direction.",
      },
      {
        label: "Divide to get each cosine",
        formula: T`\cos(q,c)=\dfrac{q\cdot c}{\lVert q\rVert\,\lVert c\rVert}`,
        inWords: "divide the dot product by the product of the two lengths.",
        calc: T`$\cos(q,c_1)$ = {{dots.0}} / ({{h.qNorm}} × {{h.norms.0}}) = {{dots.0}} / {{h.denoms.0}} = {{h.cosines.0}}
$\cos(q,c_2)$ = {{dots.1}} / ({{h.qNorm}} × {{h.norms.1}}) = {{dots.1}} / {{h.denoms.1}} = {{h.cosines.1}}
$\cos(q,c_3)$ = {{dots.2}} / ({{h.qNorm}} × {{h.norms.2}}) = {{dots.2}} / {{h.denoms.2}} = {{h.cosines.2}}`,
        why: "Chunks 1 and 2 tie on the dot product, but the longer chunk 2 sits under a bigger divisor, so its cosine is smaller.",
      },
      {
        label: "Sort and keep the top k",
        calc: T`cosines: {{m.cosines4}}
top-{{k}}: chunk {{topIds.0}}, then chunk {{topIds.1}}`,
        why: "The highest cosine is the closest in direction, so those chunks go to the next stage.",
      },
      {
        ask: T`Part 2: $N$ = {{g.scale.n}} vectors of $d$ = {{scale.dim}} numbers sit in {{scale.cells}} cells, and IVF probes {{scale.nprobe}}. Find both costs and the speed-up.`,
        label: "Count the work an index saves",
        formula: T`\text{exact}=N\,d\qquad\text{IVF}=n_{\text{probe}}\,\dfrac{N}{n_{\text{cells}}}+n_{\text{cells}}\qquad\text{speed-up}=\dfrac{N}{\text{IVF}}`,
        inWords: "exact scans N vectors; IVF compares the query with the vectors in the probed cells and with the cell centres; speed-up is their ratio.",
        calc: T`$N$ = {{g.scale.n}}, $d$ = {{scale.dim}}, $n_{\text{cells}}$ = {{scale.cells}}, $n_{\text{probe}}$ = {{scale.nprobe}}
exact: {{g.scale.n}} × {{scale.dim}} = {{g.scale.exactCost}} multiplications
IVF: {{scale.nprobe}} × {{g.scale.cellSize}} + {{scale.cells}} = {{g.scale.work}} comparisons
speed-up: {{g.scale.n}} / {{g.scale.work}} = {{f.scale.ratio}}, about {{scale.speedup}} times fewer comparisons`,
        why: "The index compares the query with the cell centres, then scans only the nearest cells. Each IVF comparison also costs $d$ multiplications, so the speed-up in multiplications is the same ratio, {{g.scale.n}} / {{g.scale.work}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Embed the query and the chunks: q = {{m.q}} and the chunks are {{m.C.0}}, {{m.C.1}} and {{m.C.2}}." },
      { caption: "Take the dot product of q with each chunk: {{dots.0}}, {{dots.1}} and {{dots.2}}." },
      { caption: "Measure the lengths: |q| = {{f.qNorm}} and the chunks {{f.norms.0}}, {{f.norms.1}} and {{f.norms.2}}." },
      { caption: "Divide each dot product by the two lengths: the cosines are {{m.cosines}}." },
      { caption: "Sort by cosine and keep the top {{k}}: chunk {{topIds.0}}, then chunk {{topIds.1}}." },
      { caption: "At scale an index compares {{g.scale.work}} of {{g.scale.n}} vectors, about {{scale.speedup}} times fewer." },
    ],
  },
  check: [
    {
      q: "A teammate says the vector database creates the embeddings. Which description is correct?",
      options: [
        "The vector database creates the vectors, and the embedding model stores and searches them.",
        "Both are one component, so there is nothing to tell apart or to keep consistent.",
        "The embedding model turns text into vectors, and the database stores, indexes and searches them.",
        "The database turns text into vectors, but only after the index has been built with several cells.",
      ],
      answer: 2,
      why: [
        "Not correct: this swaps the roles. The model creates vectors; storing and searching is the database's job.",
        "Not correct: they are separate parts. Chunks and queries must use the same embedding model, which the database does not guarantee.",
        "Correct: the model creates the vectors, and the database stores them with ids and metadata, indexes them and finds the nearest ones.",
        "Not correct: a database never turns text into vectors, with or without cells. Cells only organise vectors that already exist.",
      ],
    },
    {
      q: "In the worked search, chunks 1 and 2 have the same dot product with the query ({{dots.0}}), yet cosines {{f.cosines.0}} and {{f.cosines.1}}. Why do they differ?",
      options: [
        "Cosine divides by the chunk length; chunk 2 is longer, so it points further from the query.",
        "Cosine ignores the query and ranks only by chunk length, so a longer chunk is always lower.",
        "Softmax is applied to the dot products, which always favours whichever chunk comes first.",
        "Ties are broken by listing order, so the cosines differ by that rule alone, not by geometry.",
      ],
      answer: 0,
      why: [
        "Correct: the lengths are {{f.norms.0}} and {{f.norms.1}}, so the same dot product gives a smaller cosine for the longer chunk.",
        "Not correct: the query is in the numerator and in the denominator. Length enters only through the division, not as a ranking rule.",
        "Not correct: cosine similarity involves no softmax. It is a dot product divided by two lengths.",
        "Not correct: the order of listing does not enter. The values differ because the lengths differ.",
      ],
    },
    {
      q: "A query has embedding $q$ = {{input.q}} and a chunk has embedding $c$ = {{input.c}}. What is their cosine similarity?",
      compute: true,
      options: [
        "Add up the products of matching numbers and stop there",
        "Divide the dot product by both vector lengths",
        "Measure the straight-line distance between the two points",
        "Divide the dot product by the sum of the squared lengths",
      ],
      answer: 1,
      why: [
        "Not correct: this is only the dot product, {{alt.dot}}. It grows with vector length, so it is not a cosine and can exceed 1.",
        "Correct: the dot product is {{alt.dot}} and both lengths are {{f.alt.lenQ}}, so cosine = {{alt.dot}} / ({{f.alt.lenQ}} × {{f.alt.lenC}}) = {{f.alt.cos}}.",
        "Not correct: this is the Euclidean distance, {{f.alt.distance}}. A distance is small for close points, the opposite way round from a similarity.",
        "Not correct: this divides by the sum of the squared lengths, which is not the cosine formula. The two lengths must be multiplied, not squared and added.",
      ],
    },
    {
      q: "An IVF index probes only the nearest cells. What does that shortcut cost?",
      options: [
        "It returns exactly the same neighbours as a full scan, only in a different order.",
        "It needs the query to be embedded again with a second model for every skipped cell.",
        "It disables metadata filters, because filters cannot work on cells.",
        "A true neighbour in a skipped cell is missed, so recall can fall below one.",
      ],
      answer: 3,
      why: [
        "Not correct: an exact scan and an approximate one can return different neighbours. Probing {{toy.one.nprobe}} cell found only {{toy.one.found}} of the {{toy.k}} true ones.",
        "Not correct: the query is embedded once. Cells are chosen by comparing that one vector with the cell centres.",
        "Not correct: filters and cells work together; indexes usually keep metadata next to each vector.",
        "Correct: probing {{toy.one.nprobe}} cell gave recall {{n.toy.one.recall}}, and probing {{toy.two.nprobe}} cells gave recall {{n.toy.two.recall}}. More probes raise recall and cost.",
      ],
    },
    {
      q: "Which query is hardest for semantic search alone, and best served by hybrid search?",
      options: [
        "A long question that restates a policy in different words from the document.",
        "A general question about the topic of a whole document, with no exact terms.",
        "An exact error code or a rare name that embeddings may blur with similar strings.",
        "A question whose answer is spread over several nearby paragraphs of one page.",
      ],
      answer: 2,
      why: [
        "Not correct: paraphrase is where semantic search is strongest, because similar meaning gives a nearby vector.",
        "Not correct: broad, conceptual questions suit embeddings; keyword search is the weaker one here.",
        "Correct: exact identifiers and rare names are matched best by shared terms, so hybrid retrieval adds a keyword list to cover them.",
        "Not correct: neighbouring paragraphs are a chunking question, not a reason to prefer keyword matching.",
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
          answer: "1 mark: embed the query with the same model as the chunks, score every chunk vector against the query vector with cosine similarity, sort by score and return the top-k.",
        },
        {
          ask: "Dot products and lengths.",
          marks: 2,
          answer: "1 mark: q·c1 = {{dots.0}}, q·c2 = {{dots.1}}, q·c3 = {{dots.2}}. 1 mark: |q| = {{f.qNorm}}; |c1| = {{f.norms.0}}, |c2| = {{f.norms.1}}, |c3| = {{f.norms.2}}.",
          check: {
            label: "Dot products q·c1, q·c2, q·c3 (3 numbers)",
            expectedKey: "exDots",
            steps: ["Multiply the matching components and add them up, once for each chunk."],
          },
        },
        {
          ask: "Cosines and the top-2.",
          marks: 2,
          answer: "1 mark: each cosine is the dot product divided by |q| × |c|: {{m.cosines}}. 1 mark: the top-2 are chunk {{topIds.0}} then chunk {{topIds.1}}.",
          check: {
            label: "Cosines with c1, c2, c3 (3 numbers, 4 decimals)",
            expectedKey: "exCosines",
            steps: ["Divide each dot product by |q| × |c|: {{dots.0}} / ({{f.qNorm}} × {{f.norms.0}}) = {{f.cosines.0}} for chunk 1."],
          },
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
          answer: "1 mark: a·b = {{f.abTerms.0}} + {{f.abTerms.1}} + {{f.abTerms.2}} + {{f.abTerms.3}} = {{f.ab.dot}}. 1 mark: a·c = ({{f.acTerms.0}}) + ({{f.acTerms.1}}) + ({{f.acTerms.2}}) + {{f.acTerms.3}} = {{f.ac.dot}}.",
          check: {
            label: "a·b and a·c (2 numbers, 4 decimals)",
            expectedKey: "exAbDots",
            steps: ["Multiply the matching components and add them up."],
          },
        },
        {
          ask: "Lengths and cosines.",
          marks: 2,
          answer: "1 mark: |a| = {{f.norms4.0}}, |b| = {{f.norms4.1}}, |c| = {{f.norms4.2}}. 1 mark: cos(a, b) = {{f.ab.dot}} / (|a| × |b|) = {{f.ab.cos}}; cos(a, c) = {{f.ac.dot}} / (|a| × |c|) = {{f.ac.cos}}, using the unrounded lengths.",
          check: {
            label: "cos(a, b) and cos(a, c) (2 numbers, 4 decimals)",
            expectedKey: "exAbCos",
            steps: ["|a| = {{f.norms4.0}}, |b| = {{f.norms4.1}}, |c| = {{f.norms4.2}}. Divide each dot product by the two lengths."],
          },
        },
        {
          ask: "Interpret.",
          marks: 1,
          answer: "1 mark: a and b point almost the same way ({{f.ab.cos}}) although they share no words, so semantic search retrieves appeal my grade for a review request; c has a negative cosine, so it is unrelated.",
        },
      ],
    },
    {
      title: "Exact against approximate search at scale",
      marks: 10,
      prompt: "An index holds {{g.exs.n}} vectors of dimension {{exs.dim}}. Explain exact against approximate nearest-neighbour search, using an IVF index with {{exs.cells}} equal cells and nprobe = {{exs.nprobe}}, and compare memory for a flat index with product quantisation at {{exs.pqBytes}} bytes per vector.",
      parts: [
        {
          ask: "Describe exact search and its cost.",
          marks: 2,
          answer: "1 mark: exact search compares the query with all {{g.exs.n}} vectors, so it always returns the true nearest neighbours. 1 mark: the cost is about {{g.exs.n}} × {{exs.dim}} = {{g.exs.exactCost}} multiplications per query, which is slow at scale.",
        },
        {
          ask: "Describe IVF and count the work.",
          marks: 3,
          answer: "1 mark: IVF clusters the vectors into {{exs.cells}} cells with k-means. 1 mark: a query is compared with the {{exs.cells}} cell centres, then only the {{exs.nprobe}} nearest cells of {{g.exs.cellSize}} vectors are scanned. 1 mark: {{exs.nprobe}} × {{g.exs.cellSize}} + {{exs.cells}} = {{g.exs.work}} comparisons instead of {{g.exs.n}}, about {{exs.speedup}} times fewer.",
          check: {
            label: "Comparisons with IVF: cells + nprobe × cell size (1 number)",
            expectedKey: "exWork",
            steps: ["{{exs.nprobe}} × {{g.exs.cellSize}} + {{exs.cells}} = {{g.exs.work}}."],
          },
        },
        {
          ask: "State the trade-off and name another ANN family.",
          marks: 2,
          answer: "1 mark: a true neighbour in a skipped cell is missed, so recall falls; raising nprobe raises recall and cost. 1 mark: HNSW is the graph-based alternative: it walks a layered neighbour graph from sparse top layers to a dense bottom layer.",
        },
        {
          ask: "Compare memory for flat and product-quantised indexes.",
          marks: 3,
          answer: "1 mark: flat = N × d × 4 = {{g.exs.n}} × {{exs.dim}} × 4 = {{g.exs.flat}} bytes. 1 mark: product quantisation = N × b = {{g.exs.n}} × {{exs.pqBytes}} = {{g.exs.pq}} bytes. 1 mark: ratio = {{g.exs.flat}} / {{g.exs.pq}} = {{exs.ratio}} times smaller, at a small cost in accuracy.",
          check: {
            label: "Flat bytes, PQ bytes and the ratio (3 numbers)",
            expectedKey: "exMem",
            steps: ["{{g.exs.n}} × {{exs.dim}} × 4 = {{g.exs.flat}}.", "{{g.exs.n}} × {{exs.pqBytes}} = {{g.exs.pq}}; the ratio is {{exs.ratio}}."],
          },
        },
      ],
    },
    {
      title: "Hybrid retrieval by hand",
      marks: 10,
      prompt: "Explain why a retrieval system may combine keyword and semantic search. For three chunks the semantic cosine scores are {{m.hybDense}} and the normalised keyword scores are {{m.hybSparse}}. Compute the reciprocal rank fusion score of each chunk with k = {{hyb.k}}, then the weighted blend with alpha = {{n.hyb.alpha}}.",
      parts: [
        {
          ask: "Explain why combining keyword and semantic search helps.",
          marks: 2,
          answer: "1 mark: keyword search wins on exact codes, names and rare words but misses paraphrases. 1 mark: semantic search wins on meaning but can blur exact identifiers, so hybrid retrieval covers both.",
        },
        {
          ask: "Rank the chunks by each score and compute the reciprocal rank fusion score of each chunk.",
          marks: 4,
          answer: "1 mark: the semantic ranks of c1, c2, c3 are {{hyb.semRanks.0}}, {{hyb.semRanks.1}}, {{hyb.semRanks.2}}. 1 mark: the keyword ranks are {{hyb.kwRanks.0}}, {{hyb.kwRanks.1}}, {{hyb.kwRanks.2}}. 1 mark: RRF = 1 / (k + semantic rank) + 1 / (k + keyword rank), with k = {{hyb.k}}. 1 mark: the scores are {{f.hyb.rrf.0}}, {{f.hyb.rrf.1}}, {{f.hyb.rrf.2}}.",
          check: {
            label: "Fusion scores of c1, c2, c3 (3 numbers, 4 decimals)",
            expectedKey: "exRrf",
            tol: 0.0001,
            steps: ["For c1: 1 / ({{hyb.k}} + {{hyb.semRanks.0}}) + 1 / ({{hyb.k}} + {{hyb.kwRanks.0}}) = {{f.hyb.rrf.0}}."],
          },
        },
        {
          ask: "Compute the weighted blend of the semantic and keyword scores.",
          marks: 3,
          answer: "1 mark: blend = alpha × semantic + (1 − alpha) × keyword. 1 mark: for c1, {{n.hyb.alpha}} × {{f.hyb.dense.0}} + {{n.hyb.beta}} × {{n.hyb.sparse.0}} = {{f.hyb.blend.0}}. 1 mark: the blended scores are {{f.hyb.blend.0}}, {{f.hyb.blend.1}}, {{f.hyb.blend.2}}.",
          check: {
            label: "Blended scores of c1, c2, c3 (3 numbers, 4 decimals)",
            expectedKey: "exBlend",
            tol: 0.0001,
            steps: ["Each blend is {{n.hyb.alpha}} × semantic + {{n.hyb.beta}} × keyword."],
          },
        },
        {
          ask: "Which chunk comes first under each method, and why can the two methods disagree?",
          marks: 1,
          answer: "1 mark: {{hyb.firstRrf}} comes first by fusion and {{hyb.firstBlend}} by the blend; fusion uses ranks only while the blend uses the sizes of the scores, so they can disagree on other data.",
        },
      ],
    },
    {
      title: "Vector databases and approximate search",
      marks: 10,
      prompt: "Discuss the role of a vector database in a retrieval system. Cover what it stores, why it uses an approximate index, and how keyword, semantic and hybrid search differ. (10 marks)",
      parts: [
        {
          ask: "What a vector database stores and does.",
          marks: 3,
          answer: "1 mark: it stores each chunk's vector with its text or id. 1 mark: it keeps metadata such as source, date, version and permissions, used for filters. 1 mark: it finds the vectors nearest to the query vector; it does not create embeddings, the embedding model does.",
        },
        {
          ask: "Why an approximate index, and how IVF and HNSW work.",
          marks: 3,
          answer: "1 mark: exact search compares the query with every vector, which is too slow at scale. 1 mark: IVF clusters vectors into cells and probes only the nearest nprobe cells; HNSW walks a layered graph from sparse top layers to a dense bottom layer. 1 mark: the trade-off is that a true neighbour in a skipped cell can be missed, so recall falls as speed rises.",
        },
        {
          ask: "Compare keyword, semantic and hybrid search.",
          marks: 2,
          answer: "1 mark: keyword search wins on exact codes, names and rare words; semantic search wins on paraphrase and meaning. 1 mark: hybrid retrieval combines both lists, for example by rank fusion, and a reranker can reorder the short list.",
        },
        {
          ask: "Name two limits and how each is managed.",
          marks: 2,
          answer: "1 mark: high similarity is not proof the chunk is correct, current or allowed, so metadata filters and evaluation with recall@k, MRR and nDCG are needed. 1 mark: memory grows with N × d, so product quantisation trades a little accuracy for a much smaller index.",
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
        answer: "Semantic search finds text by meaning, not by shared words. Each chunk is mapped to a vector by an embedding model; the query is mapped to the same space and the nearest chunk vectors are returned.",
        earn: "1 mark for meaning against words. 1 mark for query and chunks embedded in the same space.",
      },
      {
        name: "Mechanism and formula",
        marks: 3,
        answer: "Score each chunk by cosine similarity, cos(q, c) = q·c / (|q||c|), then sort and keep the top-k. Worked example: q = [1, 1] and chunks [2, 1], [0, 3], [−1, 1] give 0.9487, 0.7071 and 0, so chunks 1 and 2 are the top-2.",
        earn: "1 mark for the formula. 1 mark for the arithmetic. 1 mark for sorting to top-k.",
      },
      {
        name: "Vector database",
        marks: 3,
        answer: "It stores vectors with chunk text and metadata, supports nearest-neighbour search, metadata filters and often hybrid search. An approximate index (IVF, HNSW) avoids comparing the query with every vector: IVF probes a few cells and finds most true neighbours at a fraction of the cost; product quantisation shrinks memory. The database is not the embedding model.",
        earn: "1 mark for what it stores. 1 mark for why an index. 1 mark for the approximate trade-off.",
      },
      {
        name: "Keyword, semantic and hybrid",
        marks: 1,
        answer: "Keyword search wins on exact codes and names; semantic search wins on paraphrase; hybrid retrieval combines both.",
        earn: "1 mark for keyword, semantic and hybrid with when each wins.",
      },
      {
        name: "Limits",
        marks: 1,
        answer: "A high similarity is not proof of correctness, and approximate search can miss a true neighbour; the system still needs evaluation with Recall@k, MRR and nDCG.",
        earn: "1 mark for one limit, with the metric that measures it.",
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
    hybrid: { k: 60, alpha: 0.7, sparse: [0.2, 0.9, 0.5] },
    toyIndex: { points: 60, clusters: 6, seed: 7, spread: 0.9, cells: 6, query: [2, 1.2], k: 5 },
    scale: { n: 1e6, dim: 384, cells: 100, nprobe: 5, pqBytes: 48 },
    examScale: { n: 1000, dim: 4, cells: 10, nprobe: 2, pqBytes: 2 },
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
      ivfWork: "5 * (1e6 / 100) + 100 = 50,100",
      examWork: "ivfWork({n:1000, cells:10, nprobe:2}) = 2 * 100 + 10 = 210",
      examMem: "indexMemory({n:1000, dim:4, pqBytes:2}) = flat 16,000; pq 2,000; ratio 8",
    },
  },
};
