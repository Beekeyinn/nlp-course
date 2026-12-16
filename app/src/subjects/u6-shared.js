// Shared bind helpers for Unit 6 subjects. Pure; imports only js/core. Used by figures/u6/rag-flow.jsx via bind modules.
import { buildRagPrompt, chunkCount, chunkDocs, closedBookAnswer, groundedAnswer, groundedness, parseDocs, rerank, retrieve } from "../../../js/core/rag.js";
import { chunkSpans } from "../../../js/core/retrieval.js";

const words = (t) => String(t).trim().split(/\s+/).filter(Boolean).length; // toy token = one word
const finite = (x) => (Number.isFinite(x) ? x : 0); // groundedness gives NaN for a sentence with no content words

// Sentence rows of a groundedness() result, NaN-free. noContent rows keep support 0 and the flag.
const sentenceRows = (g) => g.sentences.map((s) => ({ sentence: s.sentence, support: finite(s.support), chunk: s.chunk, supported: s.supported === true, noContent: s.noContent }));
const groundRows = (g) => ({ fraction: finite(g.fraction), supportedCount: g.supportedCount, scoredCount: g.scoredCount, threshold: g.threshold, sentences: sentenceRows(g) });

// ragData: finite raw numbers for RagFlow. Typed chunk `score` ignored, retrieve/rerank recompute.
// Throws on missing question, empty corpus or size < 1: bad bind fails loud, never prints blanks.
export function ragData(data) {
  // Input: {question, docs|corpus, size, overlap} chunked here, or {question, chunks:[{id,text}], chunking?}; subject.data `handbook` merged in.
  const src = { ...data, ...(data?.handbook ?? {}) };
  const question = src.question;
  if (typeof question !== "string" || !question.trim()) throw new Error("ragData: question must be a non-empty string");
  const topK = src.topK ?? 3;
  const threshold = src.threshold ?? 0.6;
  const base = src.chunking ?? {};
  const size = src.size ?? base.size;
  const overlap = src.overlap ?? base.overlap ?? 0;

  let docs = [];
  let chunks;
  if (Array.isArray(src.docs) && src.docs.length) {
    if (!(size >= 1)) throw new Error("ragData: docs need a chunk size >= 1");
    const parsed = src.docs.map((d, i) => (typeof d === "string" ? { id: `D${i + 1}`, text: d } : d));
    docs = parsed.map((d) => ({ id: d.id, words: words(d.text) }));
    chunks = chunkDocs(parsed, size, overlap);
  } else if (Array.isArray(src.chunks) && src.chunks.length) {
    chunks = src.chunks.map((c) => ({ id: c.id, text: c.text }));
  } else if (typeof src.corpus === "string") {
    const parsed = parseDocs(src.corpus);
    if (!(size >= 1)) throw new Error("ragData: corpus needs a chunk size >= 1");
    docs = parsed.map((d) => ({ id: d.id, words: words(d.text) }));
    chunks = chunkDocs(parsed, size, overlap);
  } else {
    throw new Error("ragData: give docs, corpus or chunks");
  }
  if (!chunks.length) throw new Error("ragData: no chunks");

  // Chunk windows of one document: from docs[0] when chunked here, else from the typed corpus size in `chunking`.
  const length = docs[0]?.words ?? base.length;
  const spans = size >= 1 && length >= 1 ? chunkSpans(length, size, overlap) : null;
  const chunking = {
    size: size >= 1 ? size : null,
    overlap: size >= 1 ? overlap : null,
    stride: size >= 1 ? Math.max(1, Math.floor(size) - Math.min(Math.max(0, Math.floor(overlap)), Math.floor(size) - 1)) : null,
    length: length ?? null,
    count: spans ? chunkCount(length, size, overlap) : chunks.length,
    spans,
    // Per document, each with its own count: documents of different length give different counts (null when documents are not given here).
    perDoc: docs.length && size >= 1 ? docs.map((d) => ({ id: d.id, words: d.words, count: chunkCount(d.words, size, overlap) })) : null,
    docCount: docs.length || base.docs || null,
    total: docs.length ? chunks.length : base.docs && spans ? base.docs * chunkCount(length, size, overlap) : chunks.length,
  };

  const k = Math.min(topK, chunks.length);
  const r = retrieve(chunks, question, { k });
  const ranked = rerank(chunks, r, question);
  const answer = groundedAnswer(chunks, ranked, question);
  const promptText = buildRagPrompt(question, chunks, ranked);
  const lines = promptText.split("\n");
  const segments = [
    { role: "instruction", label: "Instruction", text: lines[0] },
    ...ranked.map((x) => ({ role: "context", label: chunks[x.index].id, text: `[${chunks[x.index].id}] ${chunks[x.index].text}` })),
    { role: "query", label: "Question", text: lines.at(-1) },
  ].map((s) => ({ ...s, tokens: words(s.text) }));
  const closed = closedBookAnswer(question);

  return {
    question,
    topK: k,
    threshold,
    docs,
    chunking,
    chunks: chunks.map((c) => ({ id: c.id, doc: c.doc ?? null, start: c.start ?? null, end: c.end ?? null, words: words(c.text), text: c.text })),
    retrieved: r.top.map((t) => ({ rank: t.rank, id: t.id, score: finite(t.score) })),
    reranked: ranked.map((x) => ({ id: x.id, score: finite(x.score), coverage: finite(x.coverage), rerankScore: finite(x.rerankScore), newRank: x.newRank })),
    anyHit: r.anyHit,
    prompt: { text: promptText, segments, total: segments.reduce((a, s) => a + s.tokens, 0) },
    answer: { text: answer.text, abstain: answer.abstain, cites: answer.cites, sentences: answer.sentences.map((s) => ({ text: s.text, cite: s.cite })) },
    grounded: groundRows(groundedness(answer.text, chunks, threshold)),
    closed: { text: closed.text, overlap: closed.overlap, grounded: groundRows(groundedness(closed.text, chunks, threshold)) },
    abstain: answer.abstain || !r.anyHit,
  };
}
