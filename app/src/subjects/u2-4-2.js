// 2.4.2 binding: subject.data + js/core/embeddings.js only (its tokenize, not tfidf's). Raw numbers top level; f = 4-dp strings, c = thousands strings.
// values.s = display strings (words, pair lists): the only string values; tests skip them.
import { meanVec, skipgramPairs, sgnsUpdate, tableEntries, tokenize, windowSize } from "../../../js/core/embeddings.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const thousands = (n) => n.toLocaleString("en-US");

// Compute-question input: not the worked sentence, and the target sits next to the sentence start.
const ALT = { sentence: "i read a good book", target: "read", window: 2 };

// See-it toy tables: the sentence's own words, 2 numbers each. Row sat of E and the U rows of the true and random word come from data.sgns; the rest are made-up round numbers.
const TOY_E = { the: [0.2, 0.6], cat: [0.8, 0.4], on: [0.4, -0.2], mat: [0.1, 0.3] };
const TOY_U_SAT = [1, 0.5]; // CBOW's true word is the target itself
const TRUE_WORD = "cat"; // skip-gram's true context word for the target
const RANDOM_WORD = "mat"; // random word outside the window

// Pairs by word POSITION: ids 0..n-1 keep the repeated "the" as two separate targets.
const posPairs = (tokens, window) => skipgramPairs([tokens.map((_, i) => i)], window);
const contextOf = (tokens, window, i) => posPairs(tokens, window).filter(([c]) => c === i).map(([, x]) => x);
const perTarget = (tokens, window) => {
  const n = tokens.map(() => 0);
  posPairs(tokens, window).forEach(([c]) => n[c]++);
  return n;
};
const pairText = (tokens, i, window) =>
  contextOf(tokens, window, i)
    .map((x) => `(${tokens[i]}, ${tokens[x]})`)
    .join(", ");

export function bind(subject) {
  const D = subject.data;
  const [w1, w2] = D.windows;
  const { M, N, C } = D.tables;
  const sat = tokenize(D.targets.sat)[0];
  const fox = tokenize(D.targets.fox)[0];
  const si = sat.indexOf("sat");
  const fi = fox.indexOf("fox");
  const satCtx = contextOf(sat, C, si).map((x) => sat[x]);
  const foxCtx = contextOf(fox, C, fi).map((x) => fox[x]);
  const one = tableEntries(M, N);
  const r = sgnsUpdate(D.sgns.e, D.sgns.uPos, [D.sgns.uNeg], D.sgns.lr);

  // See-it: table E (one row per distinct word), one skip-gram pair, one CBOW example, both scored against the same random word.
  const vocab = [...new Set(sat)];
  const satIdx = vocab.indexOf("sat");
  const E = vocab.map((w) => (w === "sat" ? D.sgns.e : TOY_E[w]));
  const ctxSlots = satCtx.map((w) => vocab.indexOf(w));
  const avg = meanVec(ctxSlots.map((k) => E[k]));
  const cb = sgnsUpdate(avg, TOY_U_SAT, [D.sgns.uNeg], D.sgns.lr);

  const altTokens = tokenize(ALT.sentence)[0];
  const ai = altTokens.indexOf(ALT.target);
  const alt = {
    right: contextOf(altTokens, ALT.window, ai).length, // edge stops the window: only "i" before "read"
    one: contextOf(altTokens, 1, ai).length, // mistake: window of one on each side
    noEdge: 2 * ALT.window, // mistake: assume full C words on both sides
    full: windowSize(ALT.window), // mistake: count the whole window, target included
  };

  const raw = {
    C,
    windowLen: windowSize(C),
    cbow: sat.length, // one CBOW example per target = word count
    satPos: si + 1,
    satCount: satCtx.length,
    satUnique: new Set(satCtx).size, // distractor: repeated "the" counted once
    sat1: contextOf(sat, w1, si).length, // distractor: window of one
    pairs1: posPairs(sat, w1).length,
    window2: w2, // the wider window the intuition text quotes
    pairs2: posPairs(sat, w2).length,
    perTarget1: perTarget(sat, w1),
    perTarget2: perTarget(sat, w2),
    foxCount: foxCtx.length,
    M,
    N,
    one,
    both: 2 * one,
    sumMN: M + N, // distractor: rows plus columns
    e: D.sgns.e,
    uPos: D.sgns.uPos,
    uNeg: D.sgns.uNeg,
    lr: D.sgns.lr,
    scores: r.scores,
    probs: r.probs,
    g: r.probs.map((p, i) => p - r.labels[i]),
    loss: r.loss,
    gE: r.gE,
    newE: r.e,
    toy: {
      V: vocab.length,
      d: D.sgns.e.length,
      satIdx,
      satSlot: satIdx + 1,
      E,
      ctxSlots,
      ctxN: ctxSlots.length,
      avg,
      uSat: TOY_U_SAT,
      cbScores: cb.scores,
      cbProbs: cb.probs,
      cbLoss: cb.loss,
    },
    // Exam checker keys, in the order each part asks.
    pairsCbow: [posPairs(sat, w2).length, sat.length],
    entries: [one, 2 * one],
    alt,
  };

  const values = {
    ...raw,
    f: fmtTree(raw, { plainIntegers: false }),
    c: { M: thousands(M), one: thousands(one), both: thousands(2 * one), sumMN: thousands(M + N) },
    s: {
      // exp(-score) of the true pair at five decimals: four decimals would make 1 / (1 + it) print 0.7310.
      expNeg: fmt(Math.exp(-r.scores[0]), 5),
      expNeg4: fmt(Math.exp(-r.scores[0])),
      sigmaFromExp4: fmt(1 / (1 + Number(fmt(Math.exp(-r.scores[0]))))),
      sentence: D.targets.sat,
      target: "sat",
      window: sat.slice(Math.max(0, si - C), si + C + 1).join(" "),
      satContext: satCtx.join(", "),
      vocab,
      ctx: satCtx,
      truePos: TRUE_WORD,
      neg: RANDOM_WORD,
      satPairs: pairText(sat, si, C),
      foxSentence: D.targets.fox,
      foxContext: foxCtx.join(", "),
      altPairs: pairText(altTokens, ai, ALT.window),
    },
  };

  // Ascending: the correct value sits at index 1 (text answer: 1) for this input.
  const options = [alt.one, alt.right, alt.noEdge, alt.full].sort((a, b) => a - b);

  return { values, compute: { input: { ...ALT }, labels: { sentence: "sentence", target: "target word", window: "window size" }, options } };
}
