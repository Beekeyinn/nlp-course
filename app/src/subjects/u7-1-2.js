// 7.1.2 binding. Raw numbers top level; f = 4 dp, n = trimmed, m = text. Every number from js/core.
import { answerTokens, bestSpan, clippedPairs, legalSpans, tokenF1 } from "../../../js/core/applications.js";
import { fmtTree } from "./fmt-tree.js";

// Trailing zeros trimmed: 1 and 0 plain, 0.7 as 0.7.
const plain = (x) => String(+x.toFixed(4));
const list = (v) => `[${v.map(plain).join(", ")}]`;

export function bind(subject) {
  const D = subject.data;
  const { passage, starts, ends, question, guessWords, guessStart } = D.qa;
  const n = passage.length;
  if (starts.length !== n || ends.length !== n) throw new Error("u7-1-2: passage, starts and ends need one entry per token");

  // Legal pairs from core. Start after end stays null.
  const legal = legalSpans(starts, ends);
  const best = bestSpan(starts, ends);
  const score = (i, j) => {
    const hit = legal.find((s) => s.i === i && s.j === j);
    if (!hit) throw new Error(`u7-1-2: no legal span ${i} to ${j}`);
    return hit.score;
  };
  const grid = starts.map((_, i) => ends.map((__, j) => (j >= i ? score(i, j) : null)));

  // Text quotes these two scores: fail loud if data drifts.
  if (starts[best.i] !== D.span.startScore || ends[best.j] !== D.span.endScore) {
    throw new Error("u7-1-2: data.span must equal the best span scores in data.qa");
  }

  // a = best start token, b = best end token, ba = reversed pair (not allowed).
  const a = best.i;
  const b = best.j;
  const pair = {
    a: passage[a],
    b: passage[b],
    as: starts[a],
    ae: ends[a],
    bs: starts[b],
    be: ends[b],
    aa: score(a, a),
    ab: score(a, b),
    bb: score(b, b),
    ba: starts[b] + ends[a],
  };

  // Highest single start and end score, whatever the pairing.
  const sMax = starts.indexOf(Math.max(...starts));
  const eMax = ends.indexOf(Math.max(...ends));

  const { pred, gold } = D.answerMatch;
  const match = tokenF1(pred, gold);
  const goldTokens = answerTokens(gold);
  const predTokens = answerTokens(pred);

  // Every subset of guess words scored by core: figure only looks one up.
  const guess = {
    words: guessWords,
    gold,
    start: guessWords.map((w) => guessStart.includes(w)),
    table: Array.from({ length: 2 ** guessWords.length }, (_, mask) => {
      const text = guessWords.filter((_w, k) => (mask >> k) & 1).join(" ");
      const tokens = answerTokens(text);
      return { mask, pred: text, tokens, matches: clippedPairs(tokens, goldTokens, 1), match: tokenF1(text, gold) };
    }),
  };

  // Compute question: each wrong option is a real mistake.
  const alt = tokenF1(D.altMatch.pred, D.altMatch.gold);
  alt.mean = (alt.precision + alt.recall) / 2;
  const keyed = { precisionOnly: alt.precision, recallOnly: alt.recall, plainMean: alt.mean, right: alt.f1 };

  const raw = {
    nTokens: n,
    tokens: passage,
    starts,
    ends,
    best,
    peak: { start: { token: passage[sMax], score: starts[sMax] }, end: { token: passage[eMax], score: ends[eMax] } },
    pair,
    legalCount: legal.length,
    pairCount: n * n,
    illegalCount: n * n - legal.length,
    grid,
    match,
    worked: { pred: predTokens, gold: goldTokens, matches: clippedPairs(predTokens, goldTokens, 1) },
    sumPR: match.precision + match.recall,
    guess,
    alt,
    s: {
      question,
      passage: passage.join(" "),
      bestSpan: passage.slice(a, b + 1).join(" "),
      bestStart: passage[a],
      bestEnd: passage[b],
      pred,
      gold,
      predNorm: predTokens.join(" "),
      goldNorm: goldTokens.join(" "),
    },
  };

  // "n/a" cells: start after end.
  const cells = grid.map((row) => row.map((x) => (x === null ? "n/a" : plain(x))));

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), m: { starts: list(starts), ends: list(ends), grid: cells } },
    compute: {
      input: { pred: D.altMatch.pred, gold: D.altMatch.gold },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { pred: "predicted answer", gold: "gold answer" },
    },
  };
}
