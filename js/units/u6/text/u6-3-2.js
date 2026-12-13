// 6.3.2 Grounding and knowledge-intensive tasks. Plain data, no DOM. Theory, pitfalls and one exam item.
export const subject = {
  id: "u6-3-2",
  title: "Grounding and knowledge-intensive tasks",
  theory: [
    {
      label: "Grounding",
      points: [
        "A grounded answer is one whose factual claims are supported by the evidence supplied to the model.",
        "Good systems also make provenance visible so a user can open the source.",
        "Grounded generation reduces one failure mode, but it cannot guarantee truth if retrieval returns poor or incorrect sources.",
      ],
      figure: "Answer sentences each tied by a thread to a source card; an ungrounded sentence has no thread and is flagged.",
    },
    {
      label: "The grounding checklist",
      points: [
        "Does the context actually contain the answer?",
        "Does each claim agree with the cited passage? Are citations attached to the right claim?",
        "If sources conflict, does the answer say so? If no source supports the answer, does the system abstain?",
        "Failing any of these means the answer is not grounded.",
      ],
      figure: "Five question rows with tick and cross icons; an example answer is marked against each row.",
    },
    {
      label: "Citations and abstention",
      points: [
        "Use stable ids such as [C17] and keep evidence separate from instructions.",
        "Citation correctness asks whether the cited chunk supports the claim; citation coverage asks whether the important claims are cited.",
        "When nothing relevant is retrieved, the right behaviour is to say the context is insufficient, not to guess.",
      ],
      figure: "Two answers to the same question: one cites [C17; C08]; one for an unanswerable question that shows the message context insufficient instead of text.",
      pitfalls: [
        {
          lead: "A citation is not proof",
          text: "A cited chunk may not support the claim, or may be outdated. Check that the cited text agrees with the sentence.",
        },
        {
          lead: "Abstain when the evidence is missing",
          text: "A system that always answers will hallucinate. Include the rule and test it with a question the documents cannot answer.",
        },
      ],
    },
    {
      label: "Knowledge-intensive tasks",
      points: [
        "These tasks need facts beyond what a model reliably holds in its weights.",
        "Examples: open-domain question answering, fact checking, company policy or manual lookup, legal and medical reference, and customer support.",
        "RAG suits them because evidence is fetched at question time, can be updated, and can be cited.",
      ],
      figure: "Five task chips (open-domain QA, fact checking, policy lookup, reference lookup, customer support) all drawing arrows from an external knowledge store.",
    },
    {
      label: "Failure modes and where to fix them",
      points: [
        "Bad chunking: fix chunking and overlap. Embedding mismatch: change the embedding model.",
        "Low recall: hybrid search, larger k, query rewriting. Noisy retrieval: reranking, filters, lower k.",
        "Stale content: refresh and version metadata. Unsupported answer: abstention and grounding checks.",
        "Prompt injection from retrieved text: sanitise and isolate.",
      ],
      figure: "Seven-row table: failure, symptom, fix, each row pointing to the pipeline stage where it occurs on a miniature RAG diagram.",
      pitfalls: [
        {
          lead: "Retrieved text is untrusted",
          text: "A document can contain instructions aimed at the model, a prompt injection. Keep instructions separate and sanitise the content.",
        },
      ],
    },
    {
      label: "Debug in order",
      points: [
        "Inspect the retrieved chunks by hand. Check the correct source is in the corpus and index.",
        "Verify filters and permissions. Measure retrieval recall before changing the generator.",
        "Inspect the final prompt exactly as the model receives it. Only then tune model settings or prompting.",
        "Retrieved text must never bypass access control.",
      ],
      figure: "Six numbered steps going left to right through the pipeline, from chunks to prompt to generator, a magnifier on each in turn.",
      pitfalls: [
        {
          lead: "Fix the right stage",
          text: "A missing chunk is a retrieval problem; a wrong answer from the right chunk is a prompt or generation problem. Measure before you change anything.",
        },
      ],
    },
    {
      label: "Beyond documents: tools",
      points: [
        "Agents extend grounding from documents to tools: a database query, an API or a calculator can return the fact or do the arithmetic.",
        "The application, not the model, executes privileged actions, and a person should approve irreversible steps.",
        "Agents are covered in Unit 9.",
      ],
      figure: "Model box with three tool arrows (search, database, calculator) returning small result packets, and an approval gate on a send-email action.",
    },
  ],
  exam: [
    {
      title: "A RAG assistant that cites an outdated policy",
      marks: 5,
      prompt: "A course assistant quotes last year's review deadline and cites chunk C17 from the 2025 policy; the 2026 policy has changed. Diagnose the failure, say how you would find it, and give two fixes and a prompt rule.",
      parts: [
        {
          ask: "Diagnose the failure.",
          marks: 1,
          answer: "A stale index: the old chunk is still stored and ranked first, and the generator faithfully answers from it. The answer is grounded in the evidence but the evidence is outdated.",
        },
        {
          ask: "How would you find it?",
          marks: 1,
          answer: "Inspect the retrieved chunks and their dates or versions, and check the cited chunk against the current document.",
        },
        {
          ask: "Give two fixes.",
          marks: 2,
          answer: "Store version and date metadata and filter to the current version; refresh the index and delete old vectors when documents change. Also surface conflicting sources instead of choosing silently.",
        },
        {
          ask: "Give a prompt rule.",
          marks: 1,
          answer: "Answer only from the supplied context, cite chunk ids with their dates, say when sources conflict, and say that the context is insufficient if the answer is not supported.",
        },
      ],
    },
  ],
  data: {
    checklist: [
      "Does the context contain the answer?",
      "Does each claim agree with the cited passage?",
      "Are citations attached to the right claim?",
      "If sources conflict, does the answer say so?",
      "If no source supports the answer, does the system abstain?",
    ],
    failures: [
      { failure: "Bad chunking", symptom: "relevant fact split across chunks", fix: "chunking, overlap, structure" },
      { failure: "Embedding mismatch", symptom: "paraphrases retrieve the wrong topic", fix: "embedding model, domain adaptation" },
      { failure: "Low recall", symptom: "correct passage absent from top-k", fix: "hybrid search, larger k, query rewriting" },
      { failure: "Noisy retrieval", symptom: "weak chunks distract the model", fix: "reranking, filters, lower k" },
      { failure: "Stale content", symptom: "answer cites outdated policy", fix: "index refresh, version metadata" },
      { failure: "Prompt injection", symptom: "retrieved text tells the model to ignore rules", fix: "sanitise, isolate, instruction hierarchy" },
      { failure: "Unsupported answer", symptom: "fluent claim not in the evidence", fix: "abstention, grounding checks, evaluation" },
    ],
    computed: {},
  },
};
