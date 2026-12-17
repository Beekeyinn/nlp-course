// 3.4.2 binding: raw numbers at top level, 4-dp strings under values.f. Recomputed from subject.data with js/core only:
// Never imports unit text: that would pull every Unit 3 text file into this chunk.
import { beamSearch, greedyDecode } from "../../../js/core/decoding.js";
import { lstmScalarRun, roundTo } from "../../../js/core/lstm.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. Integers stay plain. fill() prints numbers raw, so display needs this.
// Compute-question input: one encoder step from zero state, not the worked inputs [1, -1, 0.5].
const ALT = { x: 0.5 };

// Gate row kept for display: the fields the text and figures quote.
const gates = (s) => ({
  x: s.x,
  hPrev: s.hPrev,
  cPrev: s.cPrev,
  pre: s.pre,
  f: s.f,
  i: s.i,
  cand: s.cand,
  o: s.o,
  fc: s.fc,
  ic: s.ic,
  c: s.c,
  tanhC: s.tanhC,
  h: s.h,
});

export function bind(subject) {
  const { encoder, decoder, context, decode } = subject.data;
  const run = lstmScalarRun(encoder.p, encoder.xs, encoder.h0, encoder.c0);
  const last = run.at(-1);
  // Decoder reuses the encoder weights (toy only); step 1 feeds the text, step 2 the See-it feedback loop.
  const first = lstmScalarRun(encoder.p, decoder.xs.slice(0, 1), last.h, last.c)[0];
  // Step 2 reads the next decoder input (the token fed back) from the state step 1 left.
  const second = lstmScalarRun(encoder.p, decoder.xs, last.h, last.c)[1];
  const { nh, shortInput, longInput } = context;

  // Decoding: greedy path and a beam, both from the same table of next-token probabilities.
  const greedy = greedyDecode(decode.table, decode.maxLen);
  const beam = beamSearch(decode.table, decode.k, decode.maxLen);
  const beamEnd = beam.steps.at(-1);
  const [best, runnerUp, third] = beamEnd.candidates;
  const beamFirst = beam.steps[0].kept;
  // Words stay out of raw: values.f holds numbers only.
  const bw = { t1: beamFirst.map((h) => h.tokens[0]), greedyTokens: greedy.tokens, best: best.tokens, second: runnerUp.tokens };
  const bm = {
    k: decode.k,
    p1: beamFirst.map((h) => h.prob),
    greedyP2: greedy.steps[1].p,
    greedyProb: greedy.prob,
    bestProb: best.prob,
    secondProb: runnerUp.prob,
    thirdProb: third.prob,
    eosProb: beamEnd.candidates.find((h) => h.done).prob,
    ratio: best.prob / greedy.prob,
  };
  const ctxSize = 2 * nh; // hidden + cell, whatever the input length

  const alt = lstmScalarRun(encoder.p, [ALT.x], 0, 0)[0];

  // Hand route: round each printed factor to 4 dp before multiplying (step 2's cell; the decoder step from the printed context).
  const e2 = run[1];
  const printedCtx = lstmScalarRun(encoder.p, decoder.xs.slice(0, 1), roundTo(last.h, 4), roundTo(last.c, 4))[0];
  const hand = {
    c2: roundTo(roundTo(e2.f, 4) * roundTo(e2.cPrev, 4) + roundTo(e2.i, 4) * roundTo(e2.cand, 4), 4),
    decH: printedCtx.h,
    decC: printedCtx.c,
  };

  const raw = {
    p: encoder.p,
    xs: encoder.xs,
    h0: encoder.h0,
    c0: encoder.c0,
    decX: decoder.xs[0],
    enc: run.map(gates),
    ctxH: last.h,
    ctxC: last.c,
    hand,
    dec: gates(first),
    decX2: decoder.xs[1],
    dec2: gates(second),
    nh,
    shortInput,
    longInput,
    ctxSize,
    bm,
    // The table itself and its length, for the beam figure.
    decodeTable: decode.table,
    decodeLen: decode.maxLen,
    // The probabilities typed in the exam prompt, by step.
    bmp: { first: [decode.table[""].I, decode.table[""].We], afterI: Object.values(decode.table.I), afterWe: Object.values(decode.table.We) },
    greedyProb: greedy.prob,
    beamTwo: [best.prob, runnerUp.prob],
    beamRatio: bm.ratio,
    // Wrong context sizes for the check question: one state per token, and both states per token.
    lenTimesNh: longInput * nh,
    lenTimesCtx: longInput * ctxSize,
    // Exam checker keys, in the order each part asks: h then C per step; context h, C then decoder h', C'.
    encStates: run.flatMap((s) => [s.h, s.c]),
    ctxDec: [last.h, last.c, first.h, first.c],
    // Compute-question explanations.
    alt: { ...gates(alt), oTimesC: alt.o * alt.c },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why:
  // o*C (tanh skipped), C (cell state read as hidden), candidate alone.
  const keyed = {
    right: alt.h,
    oTimesC: alt.o * alt.c,
    c: alt.c,
    cand: alt.cand,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, bw, f: fmtTree(raw) }, compute: { input: { ...ALT }, options, optionKeys, labels: { x: "input" } } };
}
