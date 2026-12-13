// Focus questions, Units 6, 8 and 9 (prompting, RAG, metrics, explainability, responsible AI).

export const questionsApplications = [
  {
    id: "fq-prompt-1",
    topic: "ft-prompting",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Define zero-shot, few-shot and chain-of-thought prompting. For a sentiment task, write one example prompt for each, explain what the model is doing when it learns from the examples in the prompt (in-context learning), and state two limitations.",
    parts: [
      {
        ask: "Define the three prompting styles and write one example prompt for each on a sentiment task.",
        marks: 4,
        modelAnswer:
          "Zero-shot prompting gives only an instruction and the input: 'Classify the sentiment of this review as Positive, Negative or Neutral: The case arrived broken. Sentiment:'. Few-shot prompting adds a small number k of worked examples before the input: 'Review: I love the fast screen. Sentiment: Positive. Review: It works, but nothing stands out. Sentiment: Neutral. Review: The case arrived broken. Sentiment:'. Chain-of-thought prompting asks the model, or shows it in the examples, to write intermediate reasoning before the answer: 'The review says the case arrived broken, which is a complaint, so the sentiment is Negative.' It helps most on multi-step problems such as arithmetic and logic ('Let us think step by step').",
      },
      {
        ask: "Explain what the model is doing when it learns from examples in the prompt (in-context learning).",
        marks: 3,
        modelAnswer:
          "In-context learning means the model adapts to a task from the prompt alone, with no change to its weights. The examples condition the next-token distribution: they show the task, the label set, the output format and the style, and the large pretrained model, which has seen many similar patterns, continues the pattern. The adaptation lasts only as long as the prompt is in the context window; it is a form of pattern completion, not training.",
      },
      {
        ask: "State two limitations of prompting.",
        marks: 3,
        modelAnswer:
          "Results are sensitive to wording, the choice and order of the examples and the format, so small changes can alter accuracy. The prompt also uses up context: with 10 instruction tokens, 4 demonstrations of 30 tokens each and a 25-token query, the prompt already costs 10 + 4 x 30 + 25 = 155 tokens, and more tokens mean more cost and latency. Chain-of-thought can produce fluent but wrong reasoning, works poorly on small models, and no prompt adds knowledge the model does not have.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 4, earns: "1 mark for the zero-shot definition with a prompt; 1 for few-shot with labelled examples in the prompt; 1 for chain-of-thought with visible reasoning; 1 for a correct sentiment example in at least two of the three." },
      { part: 1, marks: 3, earns: "1 mark for no weight update; 1 for conditioning the next-token distribution on the examples; 1 for the role of pretraining or the context window." },
      { part: 2, marks: 3, earns: "1 mark per limitation (sensitivity, context cost, unreliable reasoning), up to 2; 1 for a concrete illustration such as the 155-token budget." },
    ],
    commonMistakes: [
      "Saying few-shot prompting fine-tunes the model.",
      "Defining chain-of-thought as simply a longer prompt; it elicits intermediate reasoning steps.",
      "Giving a few-shot prompt without any labelled examples.",
      "Claiming chain-of-thought always improves accuracy.",
    ],
    data: {
      k: 4,
      demoTokens: 30,
      queryTokens: 25,
      instrTokens: 10,
      computed: { promptTokens: "instrTokens + k * demoTokens + queryTokens" },
      expected: { promptTokens: 155 },
    },
  },
  {
    id: "fq-prompt-2",
    topic: "ft-prompting",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A language model labels a review as Positive, Negative or Neutral. Given a zero-shot prompt, the logits of the three label tokens are [2.2, 1.1, 0.4]. (a) Give a one-line prompt for each of zero-shot, few-shot (two examples) and chain-of-thought for this task. (b) Convert the logits to probabilities at temperature T = 1. (c) Repeat at T = 0.5 and explain what temperature does. (d) With chain-of-thought and self-consistency, three independent reasoning paths are sampled and the majority answer is taken. If each path is correct with probability 0.6, what is the probability that the majority answer is correct?",
    parts: [
      {
        ask: "Write a one-line prompt for each of zero-shot, few-shot (two examples) and chain-of-thought.",
        marks: 3,
        modelAnswer:
          "Zero-shot: 'Label the review as Positive, Negative or Neutral: <review>'. Few-shot: 'Review: Great screen. Label: Positive. Review: Battery died in a day. Label: Negative. Review: <review> Label:'. Chain-of-thought: 'Label the review as Positive, Negative or Neutral. Think step by step, then give the label: <review>'.",
      },
      {
        ask: "Convert the logits [2.2, 1.1, 0.4] to probabilities at T = 1.",
        marks: 2,
        modelAnswer:
          "softmax(z) = $e^z$ / sum $e^{z.}$ $e^{2.2}$ = 9.0250, $e^{1.1}$ = 3.0042, $e^{0.4}$ = 1.4918, sum = 13.5210. Probabilities: Positive 0.6675, Negative 0.2222, Neutral 0.1103.",
      },
      {
        ask: "Repeat the conversion at T = 0.5 and explain the effect of temperature.",
        marks: 2,
        modelAnswer:
          "Divide the logits by T = 0.5, giving [4.4, 2.2, 0.8], then softmax: [0.8786, 0.0974, 0.0240]. A lower temperature sharpens the distribution (the top label gains probability, 0.6675 to 0.8786) and makes sampling more deterministic; a higher temperature flattens it and makes outputs more varied; T tending to 0 is greedy decoding.",
      },
      {
        ask: "Compute the probability that the majority of three independent chain-of-thought samples is correct.",
        marks: 3,
        modelAnswer:
          "The majority is correct if at least 2 of the 3 paths are correct: P = 3 x $0.6^2$ x 0.4 + $0.6^3$ = 0.432 + 0.216 = 0.648, which is higher than the 0.6 of a single path. Voting helps when each path is better than chance and the errors are independent; in practice paths from the same model are correlated, so the real gain is smaller.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark per correct prompt style (instruction only; labelled examples; explicit step-by-step reasoning)." },
      { part: 1, marks: 2, earns: "1 mark for the exponentials and their sum; 1 for the probabilities [0.6675, 0.2222, 0.1103]." },
      { part: 2, marks: 2, earns: "1 mark for the probabilities at T = 0.5; 1 for the explanation that lower T sharpens and higher T flattens." },
      { part: 3, marks: 3, earns: "1 mark for at least 2 of 3 correct; 1 for the binomial terms 0.432 and 0.216; 1 for 0.648 and the independence caveat." },
    ],
    commonMistakes: [
      "Multiplying the logits by T instead of dividing.",
      "Applying the temperature after the softmax.",
      "Forgetting the all-three-correct term in the majority vote ($0.6^3$).",
      "Believing that temperature changes which label is ranked first; it only changes how peaked the distribution is.",
    ],
    data: {
      labels: ["Positive", "Negative", "Neutral"],
      logits: [2.2, 1.1, 0.4],
      T1: 1,
      T2: 0.5,
      p: 0.6,
      computed: {
        probsT1: "$attn.softmax(logits.map((z) => z / T1))",
        probsT2: "$attn.softmax(logits.map((z) => z / T2))",
        majorityOfThree: "3 * p ** 2 * (1 - p) + p ** 3",
      },
      expected: { probsT1: [0.6675, 0.2222, 0.1103], probsT2: [0.8786, 0.0974, 0.024], majorityOfThree: 0.648 },
    },
  },
  {
    id: "fq-rag-1",
    topic: "ft-rag",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "(a) Describe the stages of a retrieval-augmented generation (RAG) pipeline and say why documents are split into overlapping chunks. (b) A 450-word document is split into chunks of 100 words with an overlap of 20 words. How many chunks result? (c) The chunk embeddings are c1 = [1, 0], c2 = [1, 1] and c3 = [0, 1], and the query embedding is q = [1, 2]. Compute the cosine similarity of the query with each chunk and give the top-2 chunks. (d) Why is cosine similarity preferred to the raw dot product for retrieval?",
    parts: [
      {
        ask: "Describe the stages of a RAG pipeline and say why chunks overlap.",
        marks: 3,
        modelAnswer:
          "Indexing: split documents into chunks, embed each chunk with an encoder and store the vectors in a vector database. Query time: embed the question, retrieve the top-k most similar chunks, put them in the prompt together with the question, and let the language model generate an answer grounded in that context. Chunks overlap so that a sentence or idea cut at a chunk boundary still appears whole in at least one chunk and is not lost to retrieval.",
      },
      {
        ask: "Count the chunks for a 450-word document, chunk size 100 and overlap 20.",
        marks: 2,
        modelAnswer:
          "The window moves by the stride 100 - 20 = 80 words. The number of chunks is 1 + ceil((450 - 100) / 80) = 1 + ceil(4.375) = 1 + 5 = 6 chunks; the last chunk is shorter or ends at the end of the document.",
      },
      {
        ask: "Compute the cosine similarity of q with each chunk and give the top-2 chunks.",
        marks: 3,
        modelAnswer:
          "|q| = sqrt(5) = 2.2361. c1: q.c1 = 1, |c1| = 1, cosine = 1 / 2.2361 = 0.4472. c2: q.c2 = 3, |c2| = 1.4142, cosine = 3 / (2.2361 x 1.4142) = 0.9487. c3: q.c3 = 2, |c3| = 1, cosine = 2 / 2.2361 = 0.8944. The top-2 chunks are c2 (0.9487) and c3 (0.8944).",
      },
      {
        ask: "Why is cosine similarity preferred to the raw dot product for retrieval?",
        marks: 2,
        modelAnswer:
          "The dot product grows with vector length, so a long vector can win regardless of direction (here q.c2 = 3 is larger than q.c3 = 2 partly because of |c2| = 1.4142). Cosine compares direction only and is independent of scale, which is what encodes meaning. When the embeddings are normalised to unit length the dot product equals the cosine, which is how most vector databases compute it quickly.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for indexing (chunk, embed, store); 1 for retrieval, prompt augmentation and generation; 1 for the reason for overlap." },
      { part: 1, marks: 2, earns: "1 mark for the stride 80; 1 for the answer 6 with the ceiling." },
      { part: 2, marks: 3, earns: "1 mark for the dot products and norms; 1 for the three cosines (0.4472, 0.9487, 0.8944); 1 for the top-2 (c2, c3)." },
      { part: 3, marks: 2, earns: "1 mark for the dot product depending on vector length; 1 for cosine being scale-free, or the unit-vector equivalence." },
    ],
    commonMistakes: [
      "Using stride = chunk size and ignoring the overlap.",
      "Forgetting the ceiling in the chunk count.",
      "Returning the lowest cosine as the 'closest' chunk.",
      "Describing RAG as fine-tuning the model on the documents.",
    ],
    data: {
      len: 450,
      size: 100,
      overlap: 20,
      q: [1, 2],
      C: [[1, 0], [1, 1], [0, 1]],
      computed: {
        chunks: "$rag.chunkCount(len, size, overlap)",
        cosines: "$rag.denseRetrieval(q, C, 2).cosines",
        topChunks: "$rag.denseRetrieval(q, C, 2).top.map((i) => i + 1)",
      },
      expected: { chunks: 6, cosines: [0.4472, 0.9487, 0.8944], topChunks: [2, 3] },
    },
  },
  {
    id: "fq-rag-2",
    topic: "ft-rag",
    kind: "numeric",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A retriever returns five results for query A with graded relevance [0, 2, 1, 0, 0] (0 = irrelevant, 2 = highly relevant); the corpus holds 4 relevant chunks for this query. For query B the first relevant result is at rank 4. (a) Define precision@k, recall@k, MRR and nDCG@k. (b) Compute precision@3 and recall@3 for query A. (c) The first relevant result for A is at rank 2 and for B at rank 4: compute the MRR. (d) Compute DCG@4, the ideal DCG@4 and nDCG@4 for A, with gain $2^{rel}$ - 1 and discount log2(rank + 1).",
    parts: [
      {
        ask: "Define precision@k, recall@k, MRR and nDCG@k.",
        marks: 3,
        modelAnswer:
          "Precision@k is the fraction of the top k results that are relevant. Recall@k is the number of relevant results in the top k divided by the total number of relevant chunks in the corpus. MRR (mean reciprocal rank) averages 1 / rank of the first relevant result over queries. nDCG@k is DCG@k divided by the ideal DCG@k, where DCG@k is the sum over ranks of ($2^{rel}$ - 1) / log2(rank + 1): it rewards relevant results that are highly graded and ranked early, and lies between 0 and 1.",
      },
      {
        ask: "Compute precision@3 and recall@3 for query A.",
        marks: 2,
        modelAnswer:
          "In the top 3 [0, 2, 1] there are 2 relevant results (ranks 2 and 3). Precision@3 = 2 / 3 = 0.6667. Recall@3 = 2 / 4 = 0.5.",
      },
      {
        ask: "Compute the MRR over the two queries.",
        marks: 2,
        modelAnswer:
          "Reciprocal ranks: query A 1/2 = 0.5, query B 1/4 = 0.25. MRR = (0.5 + 0.25) / 2 = 0.375.",
      },
      {
        ask: "Compute DCG@4, the ideal DCG@4 and nDCG@4 for query A.",
        marks: 3,
        modelAnswer:
          "Ranks and terms: rank 1 rel 0 gives 0; rank 2 rel 2 gives ($2^2$ - 1) / log2(3) = 3 / 1.5850 = 1.8928; rank 3 rel 1 gives ($2^1$ - 1) / log2(4) = 1 / 2 = 0.5; rank 4 rel 0 gives 0. DCG@4 = 2.3928. The ideal order of the retrieved list is [2, 1, 0, 0]: 3 / log2(2) + 1 / log2(3) = 3 + 0.6309 = 3.6309. nDCG@4 = 2.3928 / 3.6309 = 0.6590. (If the ideal ranking also contained the missed relevant chunks, the ideal DCG would be larger and nDCG lower; state the convention you use.)",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for precision@k and recall@k with their different denominators; 1 for MRR; 1 for nDCG with the gain and the discount." },
      { part: 1, marks: 2, earns: "1 mark for precision@3 = 0.6667; 1 for recall@3 = 0.5." },
      { part: 2, marks: 2, earns: "1 mark for the reciprocal ranks 0.5 and 0.25; 1 for the mean 0.375." },
      { part: 3, marks: 3, earns: "1 mark for the DCG terms and DCG@4 = 2.3928; 1 for the ideal DCG@4 = 3.6309; 1 for nDCG@4 = 0.6590." },
    ],
    commonMistakes: [
      "Dividing recall by k instead of by the number of relevant chunks in the corpus.",
      "Using the rank in the discount instead of log2(rank + 1).",
      "Using gain = rel instead of $2^{rel}$ - 1.",
      "Averaging the ranks and then inverting (the mean of the reciprocals is required).",
    ],
    data: {
      relsA: [0, 2, 1, 0, 0],
      totalA: 4,
      ranks: [2, 4],
      computed: {
        precisionAt3: "$rag.precisionAtK(relsA, 3)",
        recallAt3: "$rag.recallAtK(relsA, 3, totalA)",
        mrr: "$rag.mrr(ranks)",
        dcgAt4: "$rag.dcgAt(relsA, 4)",
        idcgAt4: "$rag.idcgAt(relsA, 4)",
        ndcgAt4: "$rag.ndcgAt(relsA, 4)",
      },
      expected: { precisionAt3: 0.6667, recallAt3: 0.5, mrr: 0.375, dcgAt4: 2.3928, idcgAt4: 3.6309, ndcgAt4: 0.659 },
    },
  },
  {
    id: "fq-rag-3",
    topic: "ft-rag",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Describe the architecture of a retrieval-augmented generation (RAG) system, including the role of the vector database and semantic search. Explain how approximate nearest-neighbour indexes trade accuracy for speed and memory, and name three ways a RAG system can fail.",
    parts: [
      {
        ask: "Describe the architecture of a RAG system.",
        marks: 4,
        modelAnswer:
          "Offline indexing: collect documents, clean and split them into chunks (with overlap), embed every chunk with an encoder model and store the vectors with their text and metadata in a vector database. Online query: embed the user question with the same encoder, run a similarity search for the top-k chunks, optionally rerank them with a more accurate cross-encoder, place the chunks and the question in a prompt that tells the model to answer from the context, and let the language model generate the answer, ideally with citations to the chunks. RAG (Lewis et al., 2020) combines a parametric memory (the model weights) with a non-parametric memory (the retrieved documents), so knowledge can be updated by changing the index, not by retraining.",
      },
      {
        ask: "Explain the role of the vector database and semantic search, and how approximate nearest-neighbour indexes trade accuracy for speed and memory.",
        marks: 3,
        modelAnswer:
          "Semantic search compares meaning, not words: the question and chunks are vectors, and cosine similarity finds chunks about the same thing even when they share no words (car and automobile), unlike keyword search. Exact search compares the query with every vector, O(N d), which is too slow for millions of vectors. Approximate indexes such as IVF (cluster the vectors and search only the nearest clusters) or HNSW (a graph of neighbours) look at a small part of the data and may miss some true neighbours, which lowers recall. Product quantisation compresses the vectors: 1,000,000 vectors of 768 float32 numbers need 3,072,000,000 bytes, whereas 64 bytes per vector need 64,000,000 bytes, 48 times less memory, at some cost in accuracy.",
      },
      {
        ask: "Name three ways a RAG system can fail.",
        marks: 3,
        modelAnswer:
          "(1) Retrieval misses: poor chunking or an embedding that does not match the question wording means the relevant passage is not in the top k. (2) Irrelevant or conflicting context distracts the model, or relevant text is buried in a long prompt and ignored. (3) The model still hallucinates: it answers beyond the context or contradicts it. Others are a stale index, context-window overflow and prompt injection through retrieved text.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 4, earns: "1 mark for chunking and embedding; 1 for storing in a vector database; 1 for retrieval and prompt augmentation at query time; 1 for generation with grounding, citations or the parametric versus non-parametric memory idea." },
      { part: 1, marks: 3, earns: "1 mark for semantic versus keyword search; 1 for approximate indexes (IVF or HNSW) trading recall for speed; 1 for compression or the memory example." },
      { part: 2, marks: 3, earns: "1 mark per failure mode, up to 3." },
    ],
    commonMistakes: [
      "Saying RAG retrains the model on the documents.",
      "Embedding the query and the chunks with different encoders.",
      "Forgetting that approximate search can miss the true nearest neighbours.",
      "Treating retrieval as a guarantee against hallucination.",
    ],
    data: {
      n: 1000000,
      dim: 768,
      pqBytes: 64,
      computed: {
        flatBytes: "$rag.indexMemory({ n, dim, pqBytes }).flat",
        pqTotalBytes: "$rag.indexMemory({ n, dim, pqBytes }).pq",
        compressionRatio: "$rag.indexMemory({ n, dim, pqBytes }).ratio",
      },
      expected: { flatBytes: 3072000000, pqTotalBytes: 64000000, compressionRatio: 48 },
    },
  },
  {
    id: "fq-hall-1",
    topic: "ft-hallucination",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Define hallucination in large language models, distinguish its types, explain why it happens, and describe three mitigation strategies including retrieval grounding.",
    parts: [
      {
        ask: "Define hallucination and distinguish its types.",
        marks: 3,
        modelAnswer:
          "Hallucination is fluent generated text that is not supported by the input or by facts. Intrinsic hallucination contradicts the source or the prompt (a summary that states the opposite of the document). Extrinsic hallucination adds content that cannot be verified from the source, or states false facts (an invented citation). It is also described as a failure of faithfulness (to the given context) or of factuality (to the world).",
      },
      {
        ask: "Explain why hallucination happens.",
        marks: 3,
        modelAnswer:
          "The training objective rewards the next token that is probable, not true, so a fluent guess scores well. Training data has gaps, errors and outdated facts, and the model has no access to a source at generation time, only to compressed parametric memory. Sampling randomness and the model's own earlier mistakes (exposure bias) push the text further from the facts, and errors compound: if each of 8 claims is correct with probability 0.95, the chance that all 8 are correct is $0.95^8$ = 0.6634.",
      },
      {
        ask: "Describe three mitigation strategies.",
        marks: 4,
        modelAnswer:
          "(1) Retrieval grounding (RAG): give the model retrieved passages and instruct it to answer only from them, with citations, so claims can be checked against sources. (2) Better decoding and prompting: lower temperature, instruct the model to say 'I do not know' when the context lacks the answer, and use chain-of-thought with self-consistency voting. (3) Verification and training: check claims with tools or a second model, fine-tune or align the model (for example with human feedback) to abstain, and keep a human in the loop for high-stakes use. Evaluate with faithfulness measures such as the share of supported claims.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the definition (fluent but unsupported); 1 for intrinsic with an example; 1 for extrinsic with an example." },
      { part: 1, marks: 3, earns: "1 mark for the objective rewarding plausibility; 1 for data or knowledge gaps and no source access; 1 for decoding randomness, exposure bias or compounding errors." },
      { part: 2, marks: 4, earns: "2 marks for retrieval grounding with citations; 1 for a decoding or prompting method; 1 for verification or alignment." },
    ],
    commonMistakes: [
      "Saying hallucination only happens when the model is uncertain; models are often confidently wrong.",
      "Treating RAG as a complete cure; the model can still ignore or misread the context.",
      "Mixing up intrinsic (contradicts the source) and extrinsic (goes beyond the source).",
      "Blaming only the training data and ignoring the objective and decoding.",
    ],
    data: {
      p: 0.95,
      n: 8,
      computed: { allClaimsCorrect: "p ** n" },
      expected: { allClaimsCorrect: 0.6634 },
    },
  },
  {
    id: "fq-hall-2",
    topic: "ft-hallucination",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "(a) Distinguish intrinsic and extrinsic hallucination and explain what 'grounding' means. (b) A hallucination detector reviews 40 generated sentences. 8 sentences are truly hallucinated; the detector flags 10 sentences, 6 of which are truly hallucinated. Compute its precision, recall and F1. (c) A RAG answer contains 5 factual claims, of which 4 are supported by the retrieved passages. Compute the groundedness (faithfulness) score and say what the unsupported claim tells you.",
    parts: [
      {
        ask: "Distinguish intrinsic and extrinsic hallucination and explain grounding.",
        marks: 3,
        modelAnswer:
          "Intrinsic hallucination contradicts the provided source (the document says revenue rose, the summary says it fell); extrinsic hallucination adds claims that the source does not support or that are false in the world. Grounding means tying the model's output to external evidence, for example retrieved passages or a database, and requiring that claims can be traced to it, so that unsupported statements can be detected and removed.",
      },
      {
        ask: "Compute the precision, recall and F1 of the detector.",
        marks: 4,
        modelAnswer:
          "TP = 6 (flagged and truly hallucinated), FP = 10 - 6 = 4 (flagged but fine), FN = 8 - 6 = 2 (hallucinated but missed). Precision = 6 / (6 + 4) = 0.6. Recall = 6 / (6 + 2) = 0.75. F1 = 2 x 0.6 x 0.75 / (0.6 + 0.75) = 0.9 / 1.35 = 0.6667.",
      },
      {
        ask: "Compute the groundedness score of the RAG answer and interpret the unsupported claim.",
        marks: 3,
        modelAnswer:
          "Groundedness = supported claims / total claims = 4 / 5 = 0.8. The unsupported claim is an extrinsic hallucination, or a sign that the retriever missed the needed passage: the model filled the gap from its own memory. The remedies are to inspect the retrieved context, improve retrieval, instruct the model to abstain when the context is insufficient, and remove or flag the unsupported claim.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for intrinsic with an example; 1 for extrinsic with an example; 1 for the definition of grounding." },
      { part: 1, marks: 4, earns: "1 mark for TP, FP and FN (6, 4, 2); 1 for precision 0.6; 1 for recall 0.75; 1 for F1 0.6667." },
      { part: 2, marks: 3, earns: "1 mark for the formula; 1 for 0.8; 1 for the interpretation (extrinsic hallucination or retrieval gap) and a remedy." },
    ],
    commonMistakes: [
      "Taking FP as 10 (all flagged) instead of 10 - 6.",
      "Taking FN as 8 instead of 8 - 6.",
      "Computing recall as TP over the number flagged (that is precision).",
      "Calling the groundedness score an accuracy of the facts; it only measures support by the retrieved text.",
    ],
    data: {
      tp: 6,
      fp: 4,
      fn: 2,
      supported: 4,
      claims: 5,
      computed: {
        precision: "$evaluation.prf(tp, fp, fn).precision",
        recall: "$evaluation.prf(tp, fp, fn).recall",
        f1: "$evaluation.prf(tp, fp, fn).f",
        groundedness: "supported / claims",
      },
      expected: { precision: 0.6, recall: 0.75, f1: 0.6667, groundedness: 0.8 },
    },
  },
  {
    id: "fq-bleu-1",
    topic: "ft-bleu-rouge",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "(a) Explain how BLEU scores a machine translation, including the clipped n-gram precision and the brevity penalty. (b) The reference is 'the cat sat on the mat' and the candidate is 'the cat sat on mat'. Compute the modified unigram precision P1 and bigram precision P2. (c) Compute the brevity penalty. (d) Compute BLEU-2 with uniform weights and no smoothing.",
    parts: [
      {
        ask: "Explain how BLEU scores a translation, including clipping and the brevity penalty.",
        marks: 3,
        modelAnswer:
          "BLEU compares the n-grams of the candidate with those of one or more references. The modified (clipped) precision $P_n$ counts each candidate n-gram at most as often as it appears in the reference, which stops a candidate from scoring by repeating a common word. The precisions for n = 1 ... N are combined by a geometric mean, and the result is multiplied by a brevity penalty BP = 1 if c >= r, otherwise exp(1 - r/c), where c is the candidate length and r the reference length, so that very short candidates (which could have high precision) are penalised. BLEU = BP x exp(sum $w_n$ ln $P_n$).",
      },
      {
        ask: "Compute the modified unigram precision P1 and bigram precision P2.",
        marks: 3,
        modelAnswer:
          "Candidate unigrams: the, cat, sat, on, mat. Every one occurs in the reference with a sufficient count (the occurs twice there and once here), so P1 = 5/5 = 1. Candidate bigrams: 'the cat', 'cat sat', 'sat on', 'on mat'. The reference bigrams are 'the cat', 'cat sat', 'sat on', 'on the', 'the mat'. Three match ('on mat' does not), so P2 = 3/4 = 0.75.",
      },
      {
        ask: "Compute the brevity penalty.",
        marks: 2,
        modelAnswer:
          "The candidate has c = 5 words and the reference has r = 6, so c < r and BP = exp(1 - 6/5) = exp(-0.2) = 0.8187.",
      },
      {
        ask: "Compute BLEU-2 with uniform weights.",
        marks: 2,
        modelAnswer:
          "The geometric mean of the precisions with weights 1/2 each is $(1 x 0.75)^{1/2}$ = 0.8660. BLEU-2 = BP x 0.8660 = 0.8187 x 0.8660 = 0.7090.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for n-gram precision against references; 1 for clipping and its purpose; 1 for the brevity penalty and the geometric mean." },
      { part: 1, marks: 3, earns: "1 mark for the n-grams listed; 1 for P1 = 1; 1 for P2 = 0.75." },
      { part: 2, marks: 2, earns: "1 mark for c = 5 and r = 6; 1 for BP = 0.8187." },
      { part: 3, marks: 2, earns: "1 mark for the geometric mean 0.8660; 1 for BLEU-2 = 0.7090." },
    ],
    commonMistakes: [
      "Using the arithmetic mean of the precisions instead of the geometric mean.",
      "Dropping the brevity penalty when the candidate is shorter.",
      "Writing BP = exp(1 - c/r); the reference length is in the numerator.",
      "Counting bigrams across the sentence boundary or counting 'on mat' as a match.",
    ],
    data: {
      cand: "the cat sat on mat",
      ref: "the cat sat on the mat",
      computed: {
        p1: "$evaluation.bleu($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], { maxN: 2 }).orders[0].p",
        p2: "$evaluation.bleu($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], { maxN: 2 }).orders[1].p",
        bp: "$evaluation.bleu($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], { maxN: 2 }).bp",
        geometricMean: "$evaluation.bleu($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], { maxN: 2 }).geoMean",
        bleu2: "$evaluation.bleu($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], { maxN: 2 }).bleu",
      },
      expected: { p1: 1, p2: 0.75, bp: 0.8187, geometricMean: 0.866, bleu2: 0.709 },
    },
  },
  {
    id: "fq-bleu-2",
    topic: "ft-bleu-rouge",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "(a) Explain why BLEU is precision-oriented and ROUGE is recall-oriented. The reference summary is 'police killed the gunman'. (b) Candidate S2 is 'police kill the gunman'. Compute ROUGE-1 recall, precision and F1, and ROUGE-2 recall. (c) Candidate S3 is 'the gunman kill police'. Compute the ROUGE-1 recall of S3 and the ROUGE-L recall of S2 and S3 (longest common subsequence with the reference). (d) Which variant separates S2 from S3?",
    parts: [
      {
        ask: "Explain why BLEU is precision-oriented and ROUGE is recall-oriented.",
        marks: 3,
        modelAnswer:
          "BLEU asks 'how much of what the system produced appears in the reference?': it divides matched n-grams by the number of candidate n-grams (precision), which suits translation, where output should not contain wrong words, and uses a brevity penalty to stop short outputs. ROUGE asks 'how much of the reference content did the system cover?': it divides matched n-grams by the number of reference n-grams (recall), which suits summarisation, where missing key content is the main error. ROUGE is usually also reported with precision and F1.",
      },
      {
        ask: "Compute ROUGE-1 recall, precision and F1, and ROUGE-2 recall for S2.",
        marks: 3,
        modelAnswer:
          "Reference unigrams: police, killed, the, gunman (4). S2 = police, kill, the, gunman: the matches are police, the and gunman = 3. ROUGE-1 recall = 3/4 = 0.75, precision = 3/4 = 0.75, F1 = 0.75. Reference bigrams: 'police killed', 'killed the', 'the gunman' (3). S2 bigrams: 'police kill', 'kill the', 'the gunman'; only 'the gunman' matches, so ROUGE-2 recall = 1/3 = 0.3333.",
      },
      {
        ask: "Compute the ROUGE-1 recall of S3 and the ROUGE-L recall of S2 and S3.",
        marks: 3,
        modelAnswer:
          "S3 = the, gunman, kill, police: the matching words are police, the, gunman, so ROUGE-1 recall = 3/4 = 0.75, the same as S2. ROUGE-L uses the longest common subsequence (words in order, not necessarily adjacent). For S2 the LCS with the reference is police, the, gunman (length 3), so recall = 3/4 = 0.75. For S3 the LCS is 'the gunman' (length 2), so recall = 2/4 = 0.5.",
      },
      {
        ask: "Which variant separates S2 from S3?",
        marks: 1,
        modelAnswer:
          "ROUGE-L (0.75 against 0.5). ROUGE-1 gives both 0.75 and ROUGE-2 gives both 0.3333, because they ignore word order beyond adjacent pairs; ROUGE-L rewards the in-order match of S2.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for BLEU dividing by candidate n-grams; 1 for ROUGE dividing by reference n-grams; 1 for the task link (translation versus summarisation)." },
      { part: 1, marks: 3, earns: "1 mark for the ROUGE-1 counts (3 of 4); 1 for recall, precision and F1 = 0.75; 1 for ROUGE-2 recall = 0.3333." },
      { part: 2, marks: 3, earns: "1 mark for the ROUGE-1 recall of S3 = 0.75; 1 for the LCS length 3 and recall 0.75 for S2; 1 for the LCS length 2 and recall 0.5 for S3." },
      { part: 3, marks: 1, earns: "1 mark for ROUGE-L with the reason (word order)." },
    ],
    commonMistakes: [
      "Dividing by the candidate length for ROUGE recall.",
      "Treating the longest common subsequence as a longest common substring (it need not be contiguous).",
      "Counting 'kill' as a match for 'killed'; ROUGE matches exact tokens unless stemming is switched on.",
      "Dropping the precision and F1 when the question asks for them.",
    ],
    data: {
      ref: "police killed the gunman",
      s2: "police kill the gunman",
      s3: "the gunman kill police",
      computed: {
        s2Rouge1Recall: "$evaluation.rougeN($evaluation.evalTokens(s2), $evaluation.evalTokens(ref), 1).recall",
        s2Rouge1Precision: "$evaluation.rougeN($evaluation.evalTokens(s2), $evaluation.evalTokens(ref), 1).precision",
        s2Rouge1F1: "$evaluation.rougeN($evaluation.evalTokens(s2), $evaluation.evalTokens(ref), 1).f",
        s2Rouge2Recall: "$evaluation.rougeN($evaluation.evalTokens(s2), $evaluation.evalTokens(ref), 2).recall",
        s3Rouge1Recall: "$evaluation.rougeN($evaluation.evalTokens(s3), $evaluation.evalTokens(ref), 1).recall",
        s2RougeLRecall: "$evaluation.rougeL($evaluation.evalTokens(s2), $evaluation.evalTokens(ref)).recall",
        s3RougeLRecall: "$evaluation.rougeL($evaluation.evalTokens(s3), $evaluation.evalTokens(ref)).recall",
      },
      expected: { s2Rouge1Recall: 0.75, s2Rouge1Precision: 0.75, s2Rouge1F1: 0.75, s2Rouge2Recall: 0.3333, s3Rouge1Recall: 0.75, s2RougeLRecall: 0.75, s3RougeLRecall: 0.5 },
    },
  },
  {
    id: "fq-bleu-3",
    topic: "ft-bleu-rouge",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Compare BLEU and ROUGE: what each measures, how each is computed and where each is used. Explain why clipping and the brevity penalty are needed, and discuss three weaknesses of n-gram overlap metrics.",
    parts: [
      {
        ask: "Compare BLEU and ROUGE: what they measure, how they are computed and where they are used.",
        marks: 3,
        modelAnswer:
          "BLEU (Papineni et al., 2002) measures the precision of candidate n-grams (n = 1 to 4) against one or more references, combines them with a geometric mean and applies a brevity penalty; it is the standard metric for machine translation. ROUGE (Lin, 2004) measures recall of reference content: ROUGE-N is the share of reference n-grams found in the candidate, and ROUGE-L uses the longest common subsequence; it is the standard for summarisation. Both are cheap, automatic and need reference texts.",
      },
      {
        ask: "Explain why clipping and the brevity penalty are needed, with numbers.",
        marks: 4,
        modelAnswer:
          "Without clipping a candidate can repeat one correct word: for the reference 'the cat is on the mat' and the candidate 'cat cat cat cat', the naive unigram precision is 4/4 = 1.0, but the reference contains cat only once, so the clipped precision is 1/4 = 0.25. Without a brevity penalty a very short candidate that contains only safe words can reach a precision of 1. The penalty BP = exp(1 - r/c) for c < r reduces the score: with r = 6, a candidate of 6 words keeps BP = 1, 4 words gives 0.6065 and 3 words gives 0.3679.",
      },
      {
        ask: "Discuss three weaknesses of n-gram overlap metrics.",
        marks: 3,
        modelAnswer:
          "(1) They count surface matches, so a correct paraphrase or synonym ('car' for 'automobile') scores low and a fluent wrong sentence that reuses reference words can score high. (2) They are weak on word order and meaning beyond a few words, and do not measure fluency, fact correctness or coverage of meaning. (3) They depend on the choice and number of references, correlate poorly with human judgement at sentence level, and are blind to hallucination. Learned metrics such as BERTScore and COMET and human or model-based judges address some of these problems.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for BLEU as precision with geometric mean and brevity penalty; 1 for ROUGE as recall (N-gram and LCS); 1 for the tasks (translation, summarisation)." },
      { part: 1, marks: 4, earns: "1 mark for the clipping idea; 1 for the worked clipping example (1.0 against 0.25); 1 for why a brevity penalty is needed; 1 for the formula with a worked value." },
      { part: 2, marks: 3, earns: "1 mark per weakness (paraphrase and synonyms, word order and meaning, reference dependence or poor correlation), up to 3." },
    ],
    commonMistakes: [
      "Saying BLEU measures recall, or ROUGE precision only.",
      "Forgetting that clipping uses the maximum count in any single reference.",
      "Believing a higher BLEU always means a better translation.",
      "Using BLEU to judge factual accuracy.",
    ],
    data: {
      r: 6,
      cs: [6, 4, 3],
      cand: "cat cat cat cat",
      ref: "the cat is on the mat",
      computed: {
        naivePrecision: "$evaluation.naivePrecision($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], 1)",
        clippedPrecision: "$evaluation.modifiedPrecision($evaluation.evalTokens(cand), [$evaluation.evalTokens(ref)], 1)",
        brevityPenalties: "cs.map((c) => $evaluation.brevityPenalty(c, r))",
      },
      expected: { naivePrecision: 1, clippedPrecision: 0.25, brevityPenalties: [1, 0.6065, 0.3679] },
    },
  },
  {
    id: "fq-maps-1",
    topic: "ft-heatmaps",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Describe the concept of a heatmap and its applications in representing data intensity or relationships. Explain how colour scales and normalisation affect what a reader sees, using a confusion matrix and an attention map as examples.",
    parts: [
      {
        ask: "Describe the concept of a heatmap.",
        marks: 3,
        modelAnswer:
          "A heatmap is a grid in which each cell is coloured according to a number, so the eye sees magnitude and pattern at once instead of reading values one by one. Rows and columns are categories or items (classes, tokens, documents), the colour scale maps low to high values, a colour legend gives the scale, and cells are often annotated with the values. It turns a table into a picture of intensity and structure.",
      },
      {
        ask: "Give applications of heatmaps in NLP and machine learning.",
        marks: 3,
        modelAnswer:
          "Confusion matrix: true class by predicted class, showing which classes a classifier mixes up. Attention map: query token by key token, showing how strongly each token attends to each other token. Correlation or cosine-similarity matrix: relationships between features or words. Co-occurrence and term-document matrices: which words appear together or in which documents. Others: gene expression, geographic intensity, training loss over a hyperparameter grid.",
      },
      {
        ask: "Explain how colour scales and normalisation change what the reader sees.",
        marks: 4,
        modelAnswer:
          "Use a sequential scale (light to dark in one hue) for values with a natural zero or order, such as counts and probabilities, and a diverging scale (two hues around a neutral centre) for values that go both ways, such as correlations from -1 to 1. Choose a colour-blind-safe palette with enough lightness contrast and keep the same scale across plots that are compared. Normalisation changes the message: for the confusion matrix [[8, 2], [3, 7]] the raw counts are dominated by class sizes, while row-normalising gives [[0.8, 0.2], [0.3, 0.7]], the recall of each class (0.80 and 0.70) and an overall accuracy of 15/20 = 0.75. An attention map is already row-normalised (each row sums to 1), so a bright cell means a large share of that token's attention, not a large absolute activation.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for a grid of colour-coded values; 1 for the axes and legend; 1 for the purpose (intensity and relationships at a glance)." },
      { part: 1, marks: 3, earns: "1 mark for each of three applications (confusion matrix, attention map, correlation or co-occurrence)." },
      { part: 2, marks: 4, earns: "1 mark for sequential versus diverging scales; 1 for accessibility (colour-blind-safe, shared scale); 1 for the effect of normalisation with the confusion-matrix numbers; 1 for reading attention rows summing to 1." },
    ],
    commonMistakes: [
      "Using a rainbow scale with no legend, or one that is not colour-blind safe.",
      "Reading raw confusion-matrix counts without normalising when classes differ in size.",
      "Using a sequential scale for values centred on zero.",
      "Treating a bright attention cell as proof that the token caused the prediction.",
    ],
    data: {
      C: [[8, 2], [3, 7]],
      computed: {
        rowNormalised: "$heat.rowNormalise(C)",
        accuracy: "$heat.confusionStats(C).accuracy",
        recall: "$heat.confusionStats(C).recall",
      },
      expected: { rowNormalised: [[0.8, 0.2], [0.3, 0.7]], accuracy: 0.75, recall: [0.8, 0.7] },
    },
  },
  {
    id: "fq-maps-2",
    topic: "ft-heatmaps",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A transformer layer produces an attention heatmap for three tokens with embeddings x1 = [2, 0], x2 = [0, 1] and x3 = [1, 2]. Take Q = K = V = X and $d_k$ = 2. (a) Explain how to read an attention heatmap (axes, row sums) and what a bright off-diagonal cell means. (b) Compute the 3 x 3 attention weight matrix. (c) For each query token give the key it attends to most, and the strongest attention between two different tokens above the diagonal. (d) Why should a heatmap not be treated as a full explanation of the model's decision?",
    parts: [
      {
        ask: "Explain how to read an attention heatmap.",
        marks: 3,
        modelAnswer:
          "Rows are query tokens (the token that is looking) and columns are key tokens (the tokens it looks at); the cell colour is the attention weight. Each row passes through a softmax, so it sums to 1 and shows how that token spreads its attention. A bright cell on the diagonal means a token attends mostly to itself; a bright off-diagonal cell means the row token draws mainly on a different token (for example a verb on its subject). Causal models show only the lower triangle.",
      },
      {
        ask: "Compute the 3 x 3 attention weight matrix.",
        marks: 4,
        modelAnswer:
          "Scores X $X^T$ = [[4, 0, 2], [0, 1, 2], [2, 2, 5]]. Divide by sqrt(2): [[2.8284, 0, 1.4142], [0, 0.7071, 1.4142], [1.4142, 1.4142, 3.5355]]. Row-wise softmax gives [[0.7679, 0.0454, 0.1867], [0.1400, 0.2840, 0.5760], [0.0967, 0.0967, 0.8066]]. Each row sums to 1.",
      },
      {
        ask: "Give the most attended key for each query and the strongest attention between two different tokens above the diagonal.",
        marks: 2,
        modelAnswer:
          "Token 1 attends most to itself (0.7679). Token 2 attends most to token 3 (0.5760, more than to itself, 0.2840). Token 3 attends mostly to itself (0.8066). Above the diagonal the strongest entry is the weight of token 2 on token 3, 0.5760.",
      },
      {
        ask: "Why is a heatmap not a full explanation of the model's decision?",
        marks: 1,
        modelAnswer:
          "A map shows one head in one layer; the output also depends on the value vectors, the other heads and layers, the residual connections and the feed-forward networks, so a high weight does not prove that the token caused the prediction (attention is not explanation). Check it with perturbation tests.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for rows as queries and columns as keys; 1 for each row summing to 1 (softmax); 1 for the meaning of a bright off-diagonal cell." },
      { part: 1, marks: 4, earns: "1 mark for the scores; 1 for the scaling by sqrt(2); 2 for the softmax rows (1 mark for two correct rows, 2 for all three)." },
      { part: 2, marks: 2, earns: "1 mark for the argmax of each row (1, 3, 3); 1 for the strongest off-diagonal entry 0.5760 at tokens 2 and 3." },
      { part: 3, marks: 1, earns: "1 mark for one valid reason attention alone is not an explanation." },
    ],
    commonMistakes: [
      "Applying the softmax down the columns.",
      "Forgetting the $1/\\sqrt{d_k}$ scaling.",
      "Reading the diagonal as 'self-importance' for the model's decision.",
      "Taking the strongest entry of the whole matrix, including the diagonal, when the question asks for different tokens.",
    ],
    data: {
      X: [[2, 0], [0, 1], [1, 2]],
      computed: {
        scores: "$heat.selfAttentionMap(X).scores",
        weights: "$heat.selfAttentionMap(X).weights",
        argmaxPerRow: "$heat.argmaxRows($heat.selfAttentionMap(X).weights).map((i) => i + 1)",
        strongestAboveDiagonal: "$heat.strongestPair($heat.selfAttentionMap(X).weights).value",
      },
      expected: {
        scores: [[4, 0, 2], [0, 1, 2], [2, 2, 5]],
        weights: [[0.7679, 0.0454, 0.1867], [0.14, 0.284, 0.576], [0.0967, 0.0967, 0.8066]],
        argmaxPerRow: [1, 3, 3],
        strongestAboveDiagonal: 0.576,
      },
    },
  },
  {
    id: "fq-expl-1",
    topic: "ft-explainability",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain why explainability matters for NLP models and describe three explanation methods: attention visualisation, gradient-based or perturbation-based feature attribution, and LIME or SHAP. Discuss whether attention weights are a faithful explanation.",
    parts: [
      {
        ask: "Explain why explainability matters for NLP models.",
        marks: 2,
        modelAnswer:
          "Explanations let users and developers check that a model is right for the right reasons: to build trust, to debug (find spurious cues such as a model that relies on a punctuation mark), to audit fairness and to meet legal or domain requirements in areas such as health and finance, where a decision must be justified.",
      },
      {
        ask: "Describe attention visualisation, feature attribution (gradient-based or perturbation-based) and LIME or SHAP.",
        marks: 5,
        modelAnswer:
          "Attention visualisation shows the attention weights between tokens as a heatmap or as lines between words; it is cheap and built into the model. Feature attribution scores each input token's contribution to the output. Gradient-based methods use the derivative of the output with respect to the input embedding (for example gradient x input, or integrated gradients); perturbation-based methods remove or mask a token (occlusion, leave-one-out) and record how the output changes. LIME explains one prediction by fitting a simple interpretable model, such as a linear model, to the outputs of the black box on many perturbed copies of the input, and reading its weights. SHAP assigns each token a Shapley value, its average marginal contribution over all subsets of tokens, which are additive and sum to the difference from the baseline prediction.",
      },
      {
        ask: "Discuss whether attention weights are a faithful explanation.",
        marks: 3,
        modelAnswer:
          "An explanation is plausible if it looks sensible to people and faithful if it reflects what the model actually used. Attention is not automatically faithful: it is only one step in a computation that also includes value vectors, several heads and layers, residual connections and feed-forward networks, and work such as Jain and Wallace (2019) found that very different attention distributions can give the same prediction and that attention often disagrees with gradient-based importance. Attention can still be a useful hint, but should be confirmed with perturbation tests or attribution methods.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 2, earns: "1 mark for trust or accountability; 1 for debugging or bias detection." },
      { part: 1, marks: 5, earns: "1 mark for attention visualisation; 2 for gradient-based and perturbation-based attribution (1 each); 1 for LIME (local surrogate); 1 for SHAP (Shapley values)." },
      { part: 2, marks: 3, earns: "1 mark for plausibility versus faithfulness; 1 for why attention alone may not be faithful; 1 for the recommendation to verify with other methods." },
    ],
    commonMistakes: [
      "Saying attention weights are the model's explanation without qualification.",
      "Confusing LIME (local surrogate model) with SHAP (Shapley values).",
      "Describing occlusion without saying that the output change is measured.",
      "Treating an explanation as proof of causation.",
    ],
    data: { computed: {}, expected: {} },
  },
  {
    id: "fq-expl-2",
    topic: "ft-explainability",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A bag-of-words sentiment classifier computes logit = b + sum of word weights, with b = 0.2 and the weights great = +1.8, plot = +0.3 and boring = -2.2, and P(positive) = sigmoid(logit). For the review 'great plot boring': (a) Explain the difference between an attention heatmap and a feature-attribution method such as occlusion. (b) Compute the logit and P(positive). (c) Compute the occlusion attribution of each word: P(positive) minus P(positive) with that word removed. (d) Which word matters most, and what does a negative attribution mean?",
    parts: [
      {
        ask: "Explain the difference between an attention heatmap and an occlusion attribution.",
        marks: 3,
        modelAnswer:
          "An attention heatmap reads internal weights of the model: it shows where a token looks, not how much each input changed the output. Occlusion is a perturbation method that measures the effect on the output directly: remove (or mask) one input word, run the model again and take the difference in the prediction. Occlusion tests what the model relies on and is therefore closer to a faithful explanation, but it needs one extra forward pass per word.",
      },
      {
        ask: "Compute the logit and P(positive) for the full review.",
        marks: 2,
        modelAnswer:
          "logit = 0.2 + 1.8 + 0.3 - 2.2 = 0.1, and P(positive) = sigmoid(0.1) = 1 / (1 + $e^{-0.1}$) = 0.5250.",
      },
      {
        ask: "Compute the occlusion attribution of each word.",
        marks: 3,
        modelAnswer:
          "Without 'great': logit = -1.6, P = 0.1545, attribution = 0.5250 - 0.1545 = 0.3705. Without 'plot': logit = -0.2, P = 0.4502, attribution = 0.5250 - 0.4502 = 0.0748. Without 'boring': logit = 2.3, P = 0.9089, attribution = 0.5250 - 0.9089 = -0.3839.",
      },
      {
        ask: "Which word matters most, and what does a negative attribution mean?",
        marks: 2,
        modelAnswer:
          "'boring' has the largest magnitude (0.3839) and 'great' is nearly as strong (0.3705); they pull in opposite directions and almost cancel, which is why the prediction sits near 0.5. A negative attribution means the word lowers P(positive): removing it would raise the probability. Caveat: occlusion assumes the effects of words are separate; with negation or interactions ('not great') removing one word creates unnatural text and the result can mislead.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for attention showing internal weights; 1 for occlusion measuring the change in the output; 1 for faithfulness or cost." },
      { part: 1, marks: 2, earns: "1 mark for the logit 0.1; 1 for P = 0.5250." },
      { part: 2, marks: 3, earns: "1 mark per attribution (0.3705, 0.0748, -0.3839)." },
      { part: 3, marks: 2, earns: "1 mark for naming boring (or great) with the magnitude; 1 for the meaning of a negative attribution." },
    ],
    commonMistakes: [
      "Subtracting in the wrong direction (P without the word minus P with it flips every sign).",
      "Forgetting the bias b when recomputing the logit without a word.",
      "Using the logit change instead of the probability change when the question asks for probabilities.",
      "Reading a large attribution as proof of a causal reason.",
    ],
    data: {
      words: ["great", "plot", "boring"],
      wt: { great: 1.8, plot: 0.3, boring: -2.2 },
      bias: 0.2,
      computed: {
        logit: "words.reduce((t, w) => t + wt[w], bias)",
        probability: "$lstm.sigmoid(words.reduce((t, w) => t + wt[w], bias))",
        probabilityWithout: "words.map((_, i) => $lstm.sigmoid(words.filter((_, j) => j !== i).reduce((t, w) => t + wt[w], bias)))",
        occlusion: "words.map((_, i) => $lstm.sigmoid(words.reduce((t, w) => t + wt[w], bias)) - $lstm.sigmoid(words.filter((_, j) => j !== i).reduce((t, w) => t + wt[w], bias)))",
      },
      expected: { logit: 0.1, probability: 0.525, probabilityWithout: [0.1545, 0.4502, 0.9089], occlusion: [0.3705, 0.0748, -0.3839] },
    },
  },
  {
    id: "fq-bias-1",
    topic: "ft-bias-fairness",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A CV-screening model is evaluated on two groups of 100 applicants each (positive = shortlisted). Group A: TP 40, FP 10, FN 10, TN 40. Group B: TP 20, FP 5, FN 20, TN 55. (a) Define demographic parity, equal opportunity and the four-fifths (disparate impact) rule. (b) Compute each group's selection rate, the demographic-parity gap and the disparate-impact ratio. (c) Compute each group's true-positive rate and the equal-opportunity gap. (d) Which criteria are violated, and why can a model usually not satisfy all fairness criteria at once?",
    parts: [
      {
        ask: "Define demographic parity, equal opportunity and the four-fifths rule.",
        marks: 3,
        modelAnswer:
          "Demographic parity requires the same selection rate (share predicted positive) in every group. Equal opportunity requires the same true-positive rate: qualified people of each group are shortlisted equally often. The four-fifths (disparate impact) rule compares selection rates: the lower rate divided by the higher rate should be at least 0.8.",
      },
      {
        ask: "Compute the selection rates, the demographic-parity gap and the disparate-impact ratio.",
        marks: 3,
        modelAnswer:
          "Selection rate = (TP + FP) / n. Group A: (40 + 10) / 100 = 0.50. Group B: (20 + 5) / 100 = 0.25. Demographic-parity gap = 0.50 - 0.25 = 0.25. Disparate-impact ratio = 0.25 / 0.50 = 0.50, below 0.8.",
      },
      {
        ask: "Compute the true-positive rates and the equal-opportunity gap.",
        marks: 2,
        modelAnswer:
          "TPR = TP / (TP + FN). Group A: 40 / 50 = 0.80. Group B: 20 / 40 = 0.50. Equal-opportunity gap = 0.80 - 0.50 = 0.30.",
      },
      {
        ask: "State which criteria are violated and explain why not all criteria can hold together.",
        marks: 2,
        modelAnswer:
          "Demographic parity (gap 0.25), equal opportunity (gap 0.30) and the four-fifths rule (0.50 < 0.8) are all violated. Predictive parity holds: the precision (PPV) is 40/50 = 0.80 for A and 20/25 = 0.80 for B, a gap of 0. The base rates differ (50% of A and 40% of B are truly qualified), and when base rates differ, results on fairness show that equal precision, equal true-positive rates and equal false-positive rates cannot all hold unless the classifier is perfect, so a choice between criteria must be made for the application.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for each definition (equal selection rate, equal true-positive rate, ratio of at least 0.8)." },
      { part: 1, marks: 3, earns: "1 mark for the two selection rates (0.50, 0.25); 1 for the gap 0.25; 1 for the ratio 0.50." },
      { part: 2, marks: 2, earns: "1 mark for the two TPRs (0.80, 0.50); 1 for the gap 0.30." },
      { part: 3, marks: 2, earns: "1 mark for the violated criteria with the four-fifths comparison; 1 for the incompatibility when base rates differ." },
    ],
    commonMistakes: [
      "Dividing by the group size for the true-positive rate instead of by TP + FN.",
      "Computing the disparate-impact ratio the wrong way round (it should be at most 1).",
      "Confusing selection rate with accuracy.",
      "Claiming one fairness criterion implies the others.",
    ],
    data: {
      A: { tp: 40, fp: 10, fn: 10, tn: 40 },
      B: { tp: 20, fp: 5, fn: 20, tn: 55 },
      computed: {
        selectionA: "$ethics.groupRates(A).selection",
        selectionB: "$ethics.groupRates(B).selection",
        demographicParityGap: "$ethics.fairnessGaps(A, B).demographicParity",
        disparateImpact: "$ethics.fairnessGaps(A, B).disparateImpact",
        tprA: "$ethics.groupRates(A).tpr",
        tprB: "$ethics.groupRates(B).tpr",
        equalOpportunityGap: "$ethics.fairnessGaps(A, B).equalOpportunity",
        predictiveParityGap: "$ethics.fairnessGaps(A, B).predictiveParity",
      },
      expected: { selectionA: 0.5, selectionB: 0.25, demographicParityGap: 0.25, disparateImpact: 0.5, tprA: 0.8, tprB: 0.5, equalOpportunityGap: 0.3, predictiveParityGap: 0 },
    },
  },
  {
    id: "fq-bias-2",
    topic: "ft-bias-fairness",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain where bias in NLP systems comes from and how it can be measured and reduced. Use word embeddings as an example, including the idea of a gender direction and debiasing by projection.",
    parts: [
      {
        ask: "Explain the sources of bias in NLP systems.",
        marks: 3,
        modelAnswer:
          "Data: text written by people reflects social stereotypes and historical inequality (doctors as men, nurses as women), and it over-represents some groups and languages and under-represents others. Labels: annotators bring their own judgements. Model: learning objectives can amplify frequent patterns, and tokenizers and vocabularies favour well-resourced languages. Deployment: a system used in a different setting or population from its training data, or in a feedback loop, can cause harm. Embeddings absorb all of this because they are learned from co-occurrence.",
      },
      {
        ask: "Explain how bias can be measured, using an embedding association test.",
        marks: 3,
        modelAnswer:
          "Analogy and association tests compare distances in the embedding space. A WEAT-style association score is s(w, A, B) = mean cosine of w with the words of set A minus mean cosine with set B. Take he = [1, 0] and she = [0, 1] and a profession word v = [0.6, 0.8]: cos(v, he) = 0.6 and cos(v, she) = 0.8, so s = 0.6 - 0.8 = -0.2, i.e. v is associated more with 'she'. For classifiers one measures group fairness gaps such as selection-rate and true-positive-rate differences.",
      },
      {
        ask: "Describe mitigation, including debiasing by projection and its limits.",
        marks: 4,
        modelAnswer:
          "Debiasing by projection finds a gender direction g, the unit vector along the mean of the male words minus the mean of the female words: here g = [0.7071, -0.7071]. Removing the component of v along g, v' = v - (v.g) g, gives [0.7, 0.7], which is equally close to he and she (the association score becomes 0). Limits: the method removes only the direction that was identified, so bias can remain in other directions (the neighbours of words may still cluster by gender), and a profession word can lose useful information. Other mitigations: balance or augment the data, adversarial training, post-processing the outputs, fairness-aware evaluation by group, and documentation (datasets and model cards) with human review.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for data bias with an example; 1 for labels or the model; 1 for deployment or for embeddings absorbing the bias." },
      { part: 1, marks: 3, earns: "1 mark for the association score formula; 1 for the worked example (-0.2); 1 for a second measure (analogies or group fairness gaps)." },
      { part: 2, marks: 4, earns: "1 mark for the gender direction; 1 for the projection formula and result [0.7, 0.7]; 1 for the limitation; 1 for one further mitigation." },
    ],
    commonMistakes: [
      "Saying bias can be removed completely by deleting the gender direction.",
      "Blaming only the algorithm and not the data.",
      "Confusing the association score with accuracy.",
      "Forgetting to normalise the direction vector before projecting.",
    ],
    data: {
      he: [1, 0],
      she: [0, 1],
      v: [0.6, 0.8],
      computed: {
        cosHe: "$ethics.cosine(v, he)",
        cosShe: "$ethics.cosine(v, she)",
        association: "$ethics.association(v, [he], [she])",
        genderDirection: "$ethics.genderDirection([he], [she])",
        debiased: "$ethics.projectOut(v, $ethics.genderDirection([he], [she]))",
        associationAfter: "$ethics.association($ethics.projectOut(v, $ethics.genderDirection([he], [she])), [he], [she])",
      },
      expected: { cosHe: 0.6, cosShe: 0.8, association: -0.2, genderDirection: [0.7071, -0.7071], debiased: [0.7, 0.7], associationAfter: 0 },
    },
  },
];
