// 6.2.2 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level,
// 4-dp strings under values.f, small display strings under values.m. Every number comes from js/core.
import { chunkCount, groundedness, rerank, retrieve } from "../../../js/core/rag.js";
import { chunkSpans } from "../../../js/core/retrieval.js";
import { contextBudget } from "../../../js/core/generation.js";
import { fmtTree } from "./fmt-tree.js";
import { ragData } from "./u6-shared.js";

// Rerank weight in js/core/rag.js: 0.5 x retrieval score + 0.5 x coverage. Checked per chunk below.
const W = 0.5;

// Prompt data with the top k chunks, for the Intuition slider.
function promptAt(D, k) {
  const r = ragData({ ...D, handbook: { ...D.handbook, topK: k } });
  return { k, ids: r.retrieved.map((t) => t.id), total: r.prompt.total, segments: r.prompt.segments };
}

// Chunk count of one document, with the steps the text prints.
function chunksOf({ length, size, overlap }) {
  const stride = size - overlap;
  const ratio = (length - size) / stride;
  return { length, size, overlap, stride, ratio, ceil: Math.ceil(ratio), count: chunkCount(length, size, overlap) };
}

export function bind(subject) {
  const D = subject.data;
  const E = D.examples;
  const C = D.chunking;
  const rag = ragData(D);
  const ch = rag.chunking;
  const last = ch.spans.at(-1);
  const base = chunksOf(C);
  const wide = chunksOf({ ...C, overlap: C.overlapAlt });

  // All four toy chunks, scored: ragData keeps only the top k.
  const chunks = D.handbook.chunks.map(({ id, text }) => ({ id, text }));
  const all = retrieve(chunks, D.handbook.question, { k: chunks.length }).top.map((t) => ({ rank: t.rank, id: t.id, score: t.score }));
  rag.reranked.forEach((x) => {
    if (Math.abs(W * x.score + W * x.coverage - x.rerankScore) > 1e-12) throw new Error("6.2.2: rerank weight no longer 0.5");
  });

  // Words found and words in all behind each support score: the two answer sentences and the closed-book answer.
  const gChunks = rag.chunks.map(({ id, text }) => ({ id, text }));
  const counts = (answer, shown) =>
    groundedness(answer, gChunks, rag.threshold).sentences.map((s, i) => {
      const c = { found: s.tokens.length - s.missing.length, total: s.tokens.length };
      if (Math.abs(c.found / c.total - shown[i].support) > 1e-12) throw new Error("6.2.2: word counts no longer match the groundedness support");
      return c;
    });
  const gr = { answer: counts(rag.answer.text, rag.grounded.sentences), closed: counts(rag.closed.text, rag.closed.grounded.sentences) };

  // The chunks the answer cites, with their texts: step 8 states them as the evidence.
  const ev = rag.answer.cites.map((id) => ({ id, text: gChunks.find((c) => c.id === id).text }));

  // Worked context budget: rule and question tokens come from the toy prompt, chunks are full size.
  const seg = rag.prompt.segments;
  const bw = { ...E.budget, system: seg[0].tokens, query: seg.at(-1).tokens, chunk: C.size };
  const bf = contextBudget(bw);
  const bud = { ...bw, room: bw.window - bw.system - bw.query - bw.reserve, ratio: (bw.window - bw.system - bw.query - bw.reserve) / bw.chunk, fit: bf.fit, chunkTokens: bf.fit * C.size, used: bf.used, spare: bw.window - bf.used };

  // Compute question: other input, and the slip behind each wrong option.
  const A = E.alt;
  const alt = chunksOf({ length: A.words, size: A.size, overlap: A.overlap });
  const keyed = {
    lengthOverSize: A.words / A.size,
    overlapTwice: chunkCount(A.words, A.size, 2 * A.overlap),
    lengthOverOverlap: A.words / A.overlap,
    right: alt.count,
  };
  alt.lengthOverSize = keyed.lengthOverSize;
  alt.overlapTwice = keyed.overlapTwice;
  alt.lengthOverOverlap = keyed.lengthOverOverlap;
  alt.badStride = A.size - 2 * A.overlap;

  // Exam problem 5: pipeline with new numbers.
  const X = E.design;
  const dc = chunksOf(X);
  const dBud = contextBudget({ window: X.window, system: X.system, query: X.query, chunk: X.size, reserve: X.reserve });
  const dRoom = X.window - X.system - X.query - X.reserve;
  const dUsed = X.system + X.k * X.size + X.query;
  const dBudget = X.window - X.reserve;
  const design = {
    ...X,
    ...dc,
    total: X.docs * dc.count,
    totalNoOverlap: X.docs * chunkCount(X.length, X.size, 0),
    room: dRoom,
    fitRatio: dRoom / X.size,
    fit: dBud.fit,
    used: dUsed,
    budget: dBudget,
    free: dBudget - dUsed,
  };

  const raw = {
    question: rag.question,
    topK: rag.topK,
    // Chunking of the worked document.
    length: ch.length,
    size: ch.size,
    overlap: ch.overlap,
    stride: ch.stride,
    count: ch.count,
    docs: C.docs,
    total: ch.total,
    ratio: base.ratio,
    ceilRatio: base.ceil,
    lastStart: last.start,
    lastWords: last.end - last.start,
    overlapAlt: C.overlapAlt,
    strideAlt: wide.stride,
    countAlt: wide.count,
    sizePlusOverlap: ch.size + ch.overlap,
    // Retrieval, rerank, prompt, answer, grounding (ragData rows; `rag` also feeds RagFlow).
    all,
    retrieved: rag.retrieved,
    reranked: rag.reranked,
    rag,
    bud,
    // Intuition: one prompt per k, and the toy window it is drawn in.
    byK: all.map((_, i) => promptAt(D, i + 1)),
    toy: E.toyWindow,
    alt,
    design,
    gr,
    ev,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    exChunks: [ch.stride, ch.count],
    exChunksAlt: wide.count,
    exCollection: [ch.count, ch.total],
    exDesignChunks: [design.count, design.total],
    exDesignFit: design.fit,
    exDesignUsed: [design.used, design.free],
  };

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m: { w: String(W), tau: String(Number(rag.threshold.toFixed(4))) } },
    compute: {
      input: { words: A.words, size: A.size, overlap: A.overlap },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { words: "document length in words", size: "chunk size in words", overlap: "overlap in words" },
    },
  };
}
