// 6.2.2 Retrieval-augmented generation (focus topic). Plain data, no DOM.
// Numbers: js/core/rag.js chunkCount, denseRetrieval, groundedness; toy scores for the handbook example.
const T = String.raw;

export const subject = {
  id: "u6-2-2",
  title: "Retrieval-augmented generation",
  theory: [
    {
      label: "Why RAG",
      points: [
        "A language model's knowledge sits in its weights: general, frozen at training time, and missing private or recent facts.",
        "Retrieval-augmented generation (RAG) first searches an external document collection, then asks the model to answer from the retrieved text.",
        "It does not retrain the model; it supplies evidence at inference time.",
      ],
      figure: "Two memory boxes joined to a generator: parametric memory (model weights, frozen) and external memory (documents, refreshable), with the retrieval arrow lit only in the RAG case.",
      pitfalls: [
        {
          lead: "RAG does not retrain the model",
          text: "The weights are unchanged; only the prompt changes. Say it supplies evidence at inference time.",
        },
      ],
    },
    {
      label: "Two pipelines",
      points: [
        "Offline indexing prepares knowledge: documents, chunk, embed, index with metadata.",
        "Online querying answers questions: question, embed the query with the same model, retrieve the nearest chunks, build the prompt, generate a grounded answer.",
        "Indexing can be slow because it runs when content changes; retrieval must be fast because it runs per question.",
      ],
      figure: "Two rows of boxes, offline above and online below, joined at the index; packets carrying shapes: documents, chunks, vectors, vector index, query vector, top-k chunks, prompt, answer.",
      pitfalls: [
        {
          lead: "Same embedding model for chunks and queries",
          text: "Vectors from two different models live in different spaces, and cosine between them is meaningless.",
        },
      ],
    },
    {
      label: "Chunking",
      points: [
        "Retrieval works on passages, not whole files.",
        "Large chunks hold more context but make retrieval less precise; small chunks are precise but may split a fact.",
        "Overlap keeps continuity at the cost of a bigger index.",
        "A 1,000-word document with chunks of 200 words and overlap 50 moves 150 words each time and gives 7 chunks.",
      ],
      formula: T`n_{\text{chunks}}=1+\left\lceil\dfrac{L-s}{s-o}\right\rceil=1+\left\lceil\dfrac{1000-200}{200-50}\right\rceil=1+\lceil5.33\rceil=7`,
      inWords: "after the first chunk, each further chunk advances by the size minus the overlap, so count how many strides fit in the rest of the document and round up.",
      figure: "A 1,000-word bar cut into overlapping windows of 200 words, each shifted 150 words; overlaps shaded; the last window ends at the document end; a counter reads 7.",
      pitfalls: [
        {
          lead: "Stride, not size",
          text: "Dividing the length by the size gives 5, which is wrong. The size minus the overlap is the step, and the ceiling counts the short last window, so the answer is 7.",
        },
      ],
    },
    {
      label: "Retrieve the evidence",
      points: [
        "The question “How long do I have to request an assessment review?” is embedded and compared by cosine with every chunk vector.",
        "Toy scores: C17 0.91, C08 0.79, C31 0.66, C04 0.12.",
        "The top 3 become evidence; C04, a parking-permit chunk, is left out.",
        "A high score is a signal, not proof the chunk is correct.",
      ],
      figure: "Query vector and four chunk cards ranked by score (0.91, 0.79, 0.66, 0.12); the top three move into an evidence tray and the parking chunk falls away.",
      pitfalls: [
        {
          lead: "Top-k is a count, not a pass mark",
          text: "C31 scores 0.66 and enters only because k is 3. With k = 2 it is left out, and with a large k a poor chunk would enter too. Choose k deliberately.",
        },
      ],
    },
    {
      label: "Build the prompt",
      points: [
        "The prompt separates instructions, evidence and question.",
        "Instruction: Answer only from the supplied context. If the answer is not supported, say that the context is insufficient.",
        "Then labelled chunks such as [C17] and [C08], then the question.",
        "Clear labels let the model cite and keep evidence apart from instructions.",
      ],
      figure: "Prompt drawn as three coloured bands: system rule, context blocks with ids [C17] and [C08], and the question at the bottom.",
    },
    {
      label: "Grounded generation",
      points: [
        "The model writes an answer conditioned on the chunks and cites them: You have 10 working days from the date the result is released to request a review. The request should include the assessment identifier and a written rationale. [C17; C08].",
        "If the evidence is missing, the system should say so rather than guess.",
      ],
      figure: "Answer sentences each linked by a thin line to the chunk that supports them; a sentence with no line is marked red and the system shows abstain.",
      pitfalls: [
        {
          lead: "RAG reduces hallucination, it does not remove it",
          text: "If retrieval returns the wrong or an outdated chunk, the model can still answer confidently from it. Measure retrieval and grounding.",
        },
      ],
    },
    {
      label: "Evaluate each part",
      points: [
        "Judge retrieval, generation and grounding separately, so you know which failed.",
        "Retrieval: Recall@k, Precision@k, MRR, nDCG. Generation: correctness, relevance, completeness. Grounding: faithfulness and citation correctness.",
        "If Recall@5 is poor, fix retrieval; if it is high but answers are wrong, inspect the prompt, ordering and generation.",
      ],
      figure: "Three meters labelled retrieval, generation and grounding; a failing meter points to the stage to debug.",
      pitfalls: [
        {
          lead: "Do not blame the model first",
          text: "Inspect the retrieved chunks, the corpus and the final prompt before changing the generator. Most failures start in chunking or retrieval.",
        },
        {
          lead: "Two meanings of Recall@k",
          text: "Another common notation calls at least one relevant chunk in the top k Recall@k, which this site calls the hit rate. Recall@k here divides by all relevant chunks that exist; use that form unless a question says otherwise.",
        },
      ],
    },
    {
      label: "RAG, fine-tuning and long context",
      points: [
        "RAG keeps knowledge outside the model, so updating means re-indexing documents, and it can cite sources.",
        "Fine-tuning changes the model's behaviour or style; it is not a fast way to add facts.",
        "A long context window can hold many pages, but RAG keeps prompts short and scales to far larger collections.",
        "Many systems combine them.",
      ],
      figure: "Three-row table: RAG, fine-tuning, long context, with columns update cost, citations, collection size.",
    },
  ],
  exam: [
    {
      title: "Explain RAG and how it reduces hallucination",
      marks: 10,
      prompt: "Explain retrieval-augmented generation (RAG) and describe how it reduces hallucination. Support your answer with a worked example.",
      parts: [
        {
          ask: "Define RAG.",
          marks: 2,
          answer: "RAG answers a question in two steps. First it retrieves the most relevant chunks from an external document collection. Then a language model generates the answer conditioned on those chunks and cites them. Marks: 1 for retrieval from an external collection, 1 for generation conditioned on the retrieved text.",
        },
        {
          ask: "Give the formula.",
          marks: 2,
          answer: "cos(q, cᵢ) = q·cᵢ / (|q||cᵢ|) to rank chunks, then the answer is the language model applied to the instructions, the top-k chunks and the question. Marks: 1 for cosine similarity, 1 for generation conditioned on the top-k chunks.",
        },
        {
          ask: "Explain how it reduces hallucination.",
          marks: 3,
          answer: "A model's knowledge is frozen at training time and can be old or missing; when it does not know it still writes a fluent answer, a hallucination. RAG puts current, relevant evidence in the prompt, tells the model to answer only from it and cite chunk ids, and to say so when the evidence is missing. Updating knowledge means re-indexing, not retraining. It does not remove hallucination: if retrieval returns the wrong chunk, the answer is wrong, so retrieval is measured with Recall@k, MRR and nDCG and answers with a groundedness check. Marks: 1 for stale or missing parametric knowledge, 1 for evidence with citations and abstention, 1 for the limit.",
        },
        {
          ask: "Give a worked example.",
          marks: 2,
          answer: "Question: How long do I have to request an assessment review? The retriever scores C17 0.91, C08 0.79, C31 0.66, C04 0.12 and passes C17 and C08 to the prompt. The grounded answer: 10 working days from the release of the result, with a written rationale [C17; C08]. Without retrieval a model might say 14 days from memory, with no source. Marks: 1 for the retrieval step with scores, 1 for contrasting the cited answer with the unsupported one.",
        },
        {
          ask: "Conclude.",
          marks: 1,
          answer: "RAG reduces hallucination by grounding answers in retrieved, citable evidence, but its quality is only as good as its retrieval.",
        },
      ],
    },
    {
      title: "Chunk count with overlap",
      marks: 5,
      prompt: "A document has 1,000 tokens. Chunks are 200 tokens with 50 tokens of overlap. Explain the chunk-size and overlap trade-off, then compute the numbers, and repeat with an overlap of 100.",
      parts: [
        {
          ask: "Explain the trade-off.",
          marks: 2,
          answer: "Large chunks keep context but retrieve less precisely and fill the prompt with irrelevant text. Small chunks are precise but can split a fact. Overlap preserves continuity across boundaries but creates duplicate evidence and a bigger index.",
        },
        {
          ask: "Stride and number of chunks for overlap 50.",
          marks: 2,
          answer: "Stride = 200 − 50 = 150. Chunks = 1 + ceil((1000 − 200) / 150) = 1 + ceil(5.33) = 1 + 6 = 7.",
        },
        {
          ask: "Number of chunks for overlap 100.",
          marks: 1,
          answer: "Stride = 100. Chunks = 1 + ceil(800 / 100) = 9. More overlap gives more chunks, so a bigger index.",
        },
      ],
    },
    {
      title: "Design a RAG assistant for 300 course documents",
      marks: 10,
      prompt: "A school wants a question-answering assistant over 300 course documents (syllabi, assessment rules, FAQs, policy PDFs). Describe the chunking unit, metadata, search type, top-k, citations, missing-evidence behaviour, retrieval evaluation and stale-document detection. Assume each document has 1,000 words, chunks of 200 words and overlap 50.",
      parts: [
        {
          ask: "Chunking and metadata.",
          marks: 3,
          answer: "Chunk by section or paragraph, about 200 words with 50 words of overlap. A 1,000-word document gives 7 chunks, so 300 documents give 2,100 chunks. Store document id, title, section, date or version, author and access level so results can be filtered and cited.",
        },
        {
          ask: "Retrieval design.",
          marks: 3,
          answer: "Use dense (embedding) search for meaning and keyword search such as BM25 for exact terms such as course codes, then combine and rerank. Start with top-k of about 3 to 5 chunks and tune on a test set.",
        },
        {
          ask: "Answering and safety.",
          marks: 2,
          answer: "Answer only from the chunks, cite chunk ids, and say that the context is insufficient when nothing relevant is found.",
        },
        {
          ask: "Evaluation and upkeep.",
          marks: 2,
          answer: "Measure retrieval with Recall@k, MRR and nDCG on a set of test questions, and answers with a groundedness check. Detect stale documents with modified dates or version metadata and re-index when they change.",
        },
      ],
    },
    {
      title: "Debug a RAG assistant",
      marks: 5,
      prompt: "A RAG assistant sometimes answers with an out-of-date policy. In a second case the right chunk is missing from the top 5. For each case name the stage that failed, a fix and one measurement.",
      parts: [
        {
          ask: "Out-of-date policy.",
          marks: 2,
          answer: "Stale index or conflicting versions. Fix with version metadata, filtering to the current version and refreshing or deleting old vectors. Check by listing the cited chunk's date.",
        },
        {
          ask: "Right chunk missing from the top 5.",
          marks: 3,
          answer: "Low retrieval recall, from bad chunking, an embedding mismatch or too small a k. Fix with structure-aware chunks and overlap, hybrid search, query rewriting or a larger candidate pool with reranking. Measure Recall@5 on a labelled question set before changing the generator.",
        },
      ],
    },
  ],
  trainer: {
    question: "Explain retrieval-augmented generation (RAG) and describe how it reduces hallucination. Support your answer with a worked example. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "RAG retrieves the most relevant chunks from an external document collection, then a language model generates the answer conditioned on those chunks and cites them. It supplies evidence at inference time and does not retrain the model. Marks: 1 for retrieving from an external collection, 1 for generating from the retrieved text.",
      },
      {
        name: "Architecture and formula",
        marks: 2,
        answer: "Two pipelines: offline (documents, chunk, embed, index) and online (question, query embedding, retrieve top-k, prompt, generate). Chunks are ranked by cos(q, c) = q·c / (|q||c|). Marks: 1 for the two pipelines, 1 for cosine ranking.",
      },
      {
        name: "How it reduces hallucination",
        marks: 3,
        answer: "Model knowledge is frozen and can be stale or missing, and the model still writes a fluent answer. RAG puts relevant evidence in the prompt, instructs the model to answer only from it, cite chunk ids and abstain when evidence is missing, so claims can be checked. Marks: 1 for stale or missing knowledge, 1 for evidence with citations, 1 for abstention.",
      },
      {
        name: "Worked example",
        marks: 2,
        answer: "Question: How long do I have to request an assessment review? Scores: C17 0.91, C08 0.79, C31 0.66, C04 0.12. Top chunks C17 and C08 go to the prompt; answer: 10 working days from the release of the result, with a written rationale [C17; C08]. Marks: 1 for the retrieval step with scores, 1 for the cited answer against an unsupported one.",
      },
      {
        name: "Limit and conclusion",
        marks: 1,
        answer: "It reduces but does not remove hallucination: wrong or outdated retrieved chunks give wrong answers, so measure Recall@k, MRR, nDCG and groundedness.",
      },
    ],
    mistakes: [
      "Saying RAG retrains or fine-tunes the model. The weights do not change; only the prompt does.",
      "Claiming RAG removes hallucination. It reduces it; wrong or missing chunks still cause errors.",
      "Describing retrieval but not the generation step that cites the chunks.",
      "Forgetting to name the similarity measure (cosine) or what is compared (question vector against chunk vectors).",
      "No mention of how to check the system: Recall@k, MRR, nDCG for retrieval, groundedness for answers.",
    ],
  },
  data: {
    chunking: { length: 1000, size: 200, overlap: 50, overlapAlt: 100, docs: 300 },
    handbook: {
      question: "How long do I have to request an assessment review?",
      chunks: [
        { id: "C17", text: "Students may request a review within 10 working days of the result being released.", score: 0.91 },
        { id: "C08", text: "A review request must include the assessment identifier and a written rationale.", score: 0.79 },
        { id: "C31", text: "Assessment results are released through the student portal after approval.", score: 0.66 },
        { id: "C04", text: "Parking permits must be renewed annually.", score: 0.12 },
      ],
      topK: 3,
    },
    prompt: {
      system: "Answer only from the supplied context. If the answer is not supported, say that the context is insufficient.",
      question: "How long do I have to request an assessment review?",
    },
    flow: {
      boxes: ["Documents", "Chunker", "Embedding model", "Vector index", "Query embedding", "Retriever", "Prompt builder", "Generator", "Answer with citations"],
      steps: [
        { box: "Documents", packet: "300 documents", caption: "Offline: collect and normalise the source documents." },
        { box: "Chunker", packet: "7 chunks per 1,000-word document", caption: "Split into overlapping passages of 200 words with a 150-word stride." },
        { box: "Embedding model", packet: "chunk vectors, each 1 x 768", caption: "Each chunk becomes one vector." },
        { box: "Vector index", packet: "vectors + text + metadata", caption: "Store vectors with chunk text and metadata." },
        { box: "Query embedding", packet: "question vector 1 x 768", caption: "Online: embed the question with the same model." },
        { box: "Retriever", packet: "top-3 chunks with scores", caption: "Cosine against the index returns C17 0.91, C08 0.79, C31 0.66." },
        { box: "Prompt builder", packet: "rule + context [C17] [C08] + question", caption: "Instructions, labelled evidence and the question are assembled." },
        { box: "Generator", packet: "answer tokens", caption: "The language model writes an answer conditioned on the context." },
        { box: "Answer with citations", packet: "answer + [C17; C08]", caption: "Claims are linked to the chunks that support them." },
      ],
    },
    computed: {
      stride: "200 - 50 = 150",
      chunksPerDoc: "chunkCount(1000, 200, 50) = 7",
      chunksTotal: "300 * chunkCount(1000, 200, 50) = 2,100",
      chunksAlt: "chunkCount(1000, 200, 100) = 9",
      ranks: "rankOf([0.91, 0.79, 0.66, 0.12]) = [1, 2, 3, 4]",
    },
  },
};
