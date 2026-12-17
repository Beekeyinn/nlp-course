// 7.1.4 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level,
// display strings under values.f (4 dp) and values.t (word lists). Every number comes from js/core.
import { evalTokens } from "../../../js/core/evaluation.js";
import { clippedPairs, frequencyScores, rougeOf, sum } from "../../../js/core/applications.js";
import { fmtTree } from "./fmt-tree.js";

// Plain number: trailing zeros trimmed, so 1.75 and 1 print as typed and 1.4286 at 4 dp.
const plain = (x) => String(+x.toFixed(4));
const sentencesOf = (text) => text.split(/(?<=\.)\s+/);

// Words of `list` with their counts, "nepal 2, many 2": first-appearance order.
const withCounts = (list) => list.map((x) => `${x.word} ${x.n}`).join(", ");

// One scoring pass: content words per sentence, their counts, sums, scores, best sentence.
function pass(doc, stop) {
  const f = frequencyScores(doc, stop);
  const rows = f.content.map((words, i) => {
    const counted = words.map((word) => ({ word, n: f.counts.get(word) }));
    return { text: doc[i], words, counted, sum: sum(counted.map((c) => c.n)), n: words.length, score: f.scores[i] };
  });
  const repeated = [...f.counts].filter(([, n]) => n > 1).map(([word, n]) => ({ word, n }));
  return { rows, repeated, scores: f.scores, best: f.best, counts: f.counts };
}

export function bind(subject) {
  const D = subject.data;
  const doc = D.document;
  const on = pass(doc, D.stopWords);
  const off = pass(doc, []);
  const pick = doc[on.best];

  const rouge = rougeOf(pick, D.reference, 1);
  const candTokens = evalTokens(pick);
  const refTokens = evalTokens(D.reference);
  const matches = clippedPairs(candTokens, refTokens, 1);
  if (matches.length !== rouge.match) throw new Error(`u7-1-4: ${matches.length} drawn matches but ROUGE-1 counts ${rouge.match}`);

  // Compute question: score of sentence 1 of the alternative text, and the mistake behind each wrong option.
  const altDoc = sentencesOf(D.altDocument);
  // Stop words shown to the student: those of the shared list that occur in the document, in order of appearance.
  const altWords = [...new Set(altDoc.flatMap((s) => s.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []))];
  const altInput = { document: D.altDocument, stopWords: altWords.filter((w) => D.stopWords.includes(w)).join(", ") };
  const alt = pass(altDoc, D.stopWords);
  const altAll = pass(altDoc, []);
  const altLocal = frequencyScores([altDoc[0]], D.stopWords).scores[0];
  const altRow = alt.rows[0];
  const keyed = { sum: altRow.sum, wide: altRow.sum / altAll.rows[0].n, right: altRow.score, local: altLocal };

  const raw = {
    doc,
    count: doc.length,
    words: off.rows.map((r) => r.n),
    lens: on.rows.map((r) => r.n),
    sums: on.rows.map((r) => r.sum),
    scores: on.scores,
    best: on.best,
    bestNo: on.best + 1,
    bestScore: on.scores[on.best],
    once: Math.min(...on.counts.values()),
    maxCount: Math.max(...on.counts.values()),
    pick,
    reference: D.reference,
    rouge: { match: rouge.match, candLen: rouge.candTotal, refLen: rouge.refTotal, precision: rouge.precision, recall: rouge.recall, f: rouge.f },
    // Both passes for the Intuition toggle: stop words dropped (on) and kept (off).
    on: { rows: on.rows, scores: on.scores, best: on.best, repeated: on.repeated },
    off: { rows: off.rows, scores: off.scores, best: off.best, repeated: off.repeated, the: off.counts.get("the") },
    // TokenMatch props for the See-it ROUGE stage.
    match: {
      rows: [
        { role: "summary", tokens: candTokens },
        { role: "reference", tokens: refTokens },
      ],
      matches,
      counts: { matched: rouge.match, top: rouge.candTotal, bottom: rouge.refTotal },
      ratios: [
        { label: "Precision", value: plain(rouge.precision) },
        { label: "Recall", value: plain(rouge.recall) },
        { label: "F", value: plain(rouge.f) },
      ],
    },
    alt: { sum: altRow.sum, n: altRow.n, words: altAll.rows[0].n, counts: altRow.counted.map((c) => c.n), score: altRow.score, wide: keyed.wide, local: keyed.local },
  };

  const t = {
    kept: on.rows.map((r) => r.words.join(" ")),
    sum: on.rows.map((r) => r.counted.map((c) => c.n).join(" + ")),
    repeated: withCounts(on.repeated),
    shared: matches.map(([i]) => candTokens[i]).join(", "),
    // Stop words that occur in the document, in order of first appearance.
    stops: [...new Set(doc.flatMap((x) => x.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []))].filter((w) => D.stopWords.includes(w)).join(", "),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), t },
    compute: {
      input: { ...altInput },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { document: "document", stopWords: "stop words" },
    },
  };
}
