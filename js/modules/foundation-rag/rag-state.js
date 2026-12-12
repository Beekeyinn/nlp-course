// Shared RAG toy state: one store feeds the lab, the data-flow, the grounding lab and the stepper. Numbers: js/core/rag.js.
import { buildRagPrompt, chunkDocs, closedBookAnswer, groundedAnswer, parseDocs, rerank, retrieve } from "../../core/rag.js";
import { store } from "../../ui/dom.js";

// Plain sentences, no titles: a title line would match the query and be quoted as the answer.
export const DEFAULT_DOCS = [
  "Students may request a review within 10 working days of the result being released. A request must include the assessment identifier and a written rationale.",
  "A review request should be submitted using the official form. The school will acknowledge receipt within 3 working days.",
  "Assessment results are published in the student portal after approval by the exam board.",
  "Parking permits must be renewed annually at the campus office. Car permit fees are listed on the portal.",
].join("\n\n");
export const DEFAULT_QUERY = "How long do I have to request an assessment review?";

export const createRag = () => store({ docs: DEFAULT_DOCS, query: DEFAULT_QUERY, size: 20, overlap: 5, k: 3, rerank: true, variant: "lecturer" });

let memo = { key: "", val: null };

/** Everything downstream of the editable inputs (memoised). */
export function derive(s) {
  const key = JSON.stringify(s);
  if (memo.key === key) return memo.val;
  const docs = parseDocs(s.docs);
  const chunks = chunkDocs(docs, s.size, s.overlap);
  const r = retrieve(chunks, s.query, { k: s.k, variant: s.variant });
  const rr = r.top.length ? rerank(chunks, r, s.query) : [];
  const ranked = s.rerank ? rr : r.top;
  const val = {
    docs,
    chunks,
    r,
    rr,
    ranked,
    answer: groundedAnswer(chunks, ranked, s.query),
    closed: closedBookAnswer(s.query),
    evidence: ranked.map((x) => chunks[x.index]),
    prompt: buildRagPrompt(s.query, chunks, ranked),
    moved: rr.some((x) => x.newRank !== x.rank),
  };
  memo = { key, val };
  return val;
}
