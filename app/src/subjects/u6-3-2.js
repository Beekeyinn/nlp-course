// 6.3.2 binding (takes the loaded text subject): raw numbers at top level, 4-dp strings under values.f, display strings under values.s. Numbers come from js/core.
import { abstain, citationScores } from "../../../js/core/grounding.js";
import { retrieve } from "../../../js/core/rag.js";
import { fmtTree } from "./fmt-tree.js";
import { ragData } from "./u6-shared.js";

// Compute input: not the worked answer. 4 cited, 5 supporting, 3 correct. Slips: the plain mean, precision alone, recall alone.
const ALT = { cited: ["D1", "D2", "D3", "D4"], supporting: ["D1", "D2", "D3", "D5", "D6"] };

const trim = (x) => String(Number(x.toFixed(4))); // 0.2 -> "0.2"
const list = (ids) => (ids.length ? ids.join(", ") : "none");

// A bad bind fails loud: a NaN score would print blanks.
function must(x, what) {
  if (!Number.isFinite(x)) throw new Error(`u6-3-2: ${what} is not a finite number`);
  return x;
}

// Citation scores and the id lists the prose names.
function citeBlock(cited, supporting) {
  const c = citationScores({ cited, supporting });
  const sup = new Set(supporting);
  const uniq = [...new Set(cited)];
  return {
    citedCount: uniq.length,
    supportCount: new Set(supporting).size,
    correct: c.correct,
    precision: must(c.precision, "precision"),
    recall: must(c.recall, "recall"),
    f1: must(c.f1, "f1"),
    mean: (c.precision + c.recall) / 2,
    ids: {
      cited: uniq,
      supporting: [...sup],
      right: uniq.filter((x) => sup.has(x)),
      wrong: uniq.filter((x) => !sup.has(x)),
      missed: [...sup].filter((x) => !uniq.includes(x)),
    },
  };
}

export function bind(subject) {
  const D = subject.data;
  const threshold = D.abstainThreshold;
  const high = D.strictThreshold;
  if (!(threshold > 0 && threshold < high && high < 1)) throw new Error("u6-3-2: need 0 < threshold < strict threshold < 1");
  const chunks = D.rag.chunks;

  const cb = citeBlock(D.cite.cited, D.cite.supporting);
  const { ids, ...cite } = cb;

  // Pool for the Intuition toggles: every id the example mentions, in first-seen order.
  const pool = [...new Set([...D.cite.cited, ...D.cite.supporting])].map((id) => ({ id, cited: D.cite.cited.includes(id) ? 1 : 0, supports: D.cite.supporting.includes(id) ? 1 : 0 }));

  // Abstain test on retrieval scores of every chunk: answerable question first, then the one the corpus cannot answer.
  const questions = [D.rag.question, D.quiet.question];
  const scoreSets = questions.map((q) => retrieve(chunks, q, { k: chunks.length }));
  const ask = scoreSets.map((r, i) => {
    const a = abstain(r.scores, threshold);
    return {
      question: questions[i],
      best: must(a.best, "best score"),
      bestId: chunks[a.bestIndex].id,
      answer: a.answer ? 1 : 0,
      highAnswer: abstain(r.scores, high).answer ? 1 : 0,
    };
  });
  if (!(ask[0].answer === 1 && ask[0].highAnswer === 0 && ask[1].answer === 0)) throw new Error("u6-3-2: worked questions must answer at the threshold, abstain at the strict one, and abstain for the unanswerable question");

  // See-it: the same two questions through the query lane. Weak retrieval must also make the generator abstain.
  const rag = ragData({ question: D.rag.question, chunks, topK: D.rag.topK });
  const quiet = ragData({ question: D.quiet.question, chunks, topK: D.quiet.topK });
  if (rag.abstain || !quiet.abstain) throw new Error("u6-3-2: the answerable question must not abstain and the quiet one must");

  // Compute question: ids as labels, scores from citationScores.
  const a = citeBlock(ALT.cited, ALT.supporting);
  const alt = { cited: a.citedCount, supporting: a.supportCount, correct: a.correct, precision: a.precision, recall: a.recall, f1: a.f1, mean: a.mean };

  const raw = {
    threshold,
    high,
    cite,
    pool,
    ask,
    alt,
    rag,
    quiet,
  };

  const word = (x) => (x ? "answer" : "abstain");
  const s = {
    theta: trim(threshold),
    high: trim(high),
    cited: list(ids.cited),
    supporting: list(ids.supporting),
    right: list(ids.right),
    wrong: list(ids.wrong),
    missed: list(ids.missed),
    ask: ask.map((x) => ({ question: x.question, bestId: x.bestId, verdict: word(x.answer), highVerdict: word(x.highAnswer) })),
    retrieved0: rag.retrieved.map((t) => `${t.id} ${fmtTree(t.score)}`).join(", "),
    retrieved1: quiet.retrieved.map((t) => `${t.id} ${fmtTree(t.score)}`).join(", "),
    cites0: rag.answer.cites.join(", "),
  };

  const f = fmtTree({ cite: { precision: cite.precision, recall: cite.recall, f1: cite.f1, mean: cite.mean }, ask: ask.map((x) => ({ best: x.best })), alt: { precision: alt.precision, recall: alt.recall, f1: alt.f1, mean: alt.mean } }, { plainIntegers: false });

  return {
    values: { ...raw, f, s },
    compute: {
      input: { cited: alt.cited, supporting: alt.supporting, correct: alt.correct },
      options: [alt.mean, alt.f1, alt.precision, alt.recall],
      labels: { cited: "chunks the answer cites", supporting: "chunks that truly support its claims", correct: "cited chunks that support a claim" },
    },
  };
}
