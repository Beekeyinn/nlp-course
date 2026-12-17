// 8.1.2 binding. Takes loaded text subject. Raw numbers top level, 4 dp strings in f, trimmed in n, words in t. All maths from js/core.
import { clippedPairs } from "../../../js/core/applications.js";
import { arithmeticMean, evalTokens, naivePrecision } from "../../../js/core/evaluation.js";
import { fmtTree } from "./fmt-tree.js";
import { bleuRun, grams, must as finite, refTokens, trim4 } from "./u8-shared.js";

// Trailing zeros trimmed: 1 and 0 as typed, 0.75 as 0.75.
const plain2 = (x) => String(+x.toFixed(2));

const must = (x, what) => finite(x, what, "u8-1-2");

// Words as typed. Throws when the BLEU tokenizer would change any, so drawn words equal scored tokens.
function words(sentence) {
  const ws = sentence.trim().split(/\s+/);
  if (evalTokens(sentence).join(" ") !== ws.join(" ").toLowerCase()) throw new Error(`u8-1-2: "${sentence}" has punctuation the BLEU tokenizer would change`);
  return ws;
}

const lower = (ws) => ws.map((w) => w.toLowerCase());
const order = (o) => ({ clipped: o.clipped, total: o.total, p: must(o.p, "precision") });

// One scored pair: lengths, first two orders, mean, penalty, score.
function summary(r) {
  const [o1, o2] = r.orders;
  return { c: r.c, r: r.r, p1: order(o1), p2: order(o2), geo: must(r.geoMean, "geometric mean"), bp: r.bp, bleu: must(r.bleu, "bleu") };
}

export function bind(subject) {
  const D = subject.data;
  const ex = (id) => D.examples.find((e) => e.id === id);
  const run = (id, smooth) => bleuRun(ex(id), smooth);
  const I = D.intuition;

  // Worked example (worked2) with the words behind each drawn pair.
  const w = ex("worked2");
  const wr = run("worked2");
  const candW = words(w.cand);
  const refW = words(w.refs[0]);
  const [candL, refL] = [lower(candW), lower(refW)];
  const pairs1 = clippedPairs(candL, refL, 1);
  const pairs2 = clippedPairs(candL, refL, 2);
  const g1 = grams(candW, 1);
  const g2 = grams(candW, 2);
  const refG = [grams(refW, 1), grams(refW, 2)];
  const wk = { ...summary(wr), mean: arithmeticMean([wr.orders[0].p, wr.orders[1].p]), words: { cand: candW, ref: refW }, grams: { cand: [g1, g2], ref: refG }, pairs1, pairs2 };

  // Clip example: the repeated word against the reference.
  const ce = ex("clip");
  const cr = run("clip");
  const clipRow = cr.orders[0].rows[0];
  const naiveOf = (cand) => naivePrecision(evalTokens(cand), refTokens(ce.refs), 1);
  const clip = {
    total: cr.orders[0].total,
    cap: clipRow.maxRef,
    clipped: cr.orders[0].clipped,
    naive: naiveOf(ce.cand),
    naiveMatches: Math.round(naiveOf(ce.cand) * cr.orders[0].total),
    p1: cr.orders[0].p,
    c: cr.c,
    r: cr.r,
    bp: cr.bp,
    bleu1: cr.bleu,
  };

  // Intuition: copies of the word, one row per count.
  const copyRows = Array.from({ length: I.max }, (_, i) => {
    const cand = Array(i + 1).fill(I.word).join(" ");
    const o = bleuRun({ cand, refs: ce.refs, N: 1 }).orders[0];
    const naive = naiveOf(cand);
    return { k: i + 1, clipped: o.clipped, total: o.total, naive, naiveMatches: Math.round(naive * o.total), p: o.p };
  });
  const copies = { word: I.word, max: I.max, rows: copyRows, last: copyRows[copyRows.length - 1] };
  if (!(I.start >= 1 && I.start <= I.max && I.lengthStart >= 1 && I.lengthStart <= candW.length)) throw new Error("u8-1-2: Intuition start values are out of range");
  const ctl = { copies: I.start, length: I.lengthStart };

  // Intuition: first c words of the worked candidate, one row per length.
  const lens = candW.map((_, i) => {
    const prefix = candW.slice(0, i + 1);
    return { text: prefix.join(" "), ...summary(bleuRun({ cand: prefix.join(" "), refs: w.refs, N: 2 })) };
  });
  if (Math.abs(lens[lens.length - 1].bleu - wk.bleu) > 1e-12) throw new Error("u8-1-2: the full-length row must equal the worked example");

  // Limits and add-one: BLEU-4 of the lot pair.
  const lr = run("lot");
  const la = run("lot", "add1");
  const lot = {
    c: lr.c,
    r: lr.r,
    orders: lr.orders.map(order),
    bp: lr.bp,
    bleu4: lr.bleu,
    add1: {
      num: la.orders.map((o, k) => (k === 0 ? o.clipped : o.clipped + 1)),
      den: la.orders.map((o, k) => (k === 0 ? o.total : o.total + 1)),
      pUsed: la.orders.map((o) => o.pUsed),
      prod: la.orders.reduce((a, o) => a * o.pUsed, 1),
      geo: la.geoMean,
      bleu: la.bleu,
    },
  };

  // Short candidate and two references.
  const sh = summary(run("short"));
  const mr = run("multi");
  const mu = { ...summary(mr), refLens: mr.refLens };

  // New exam problem: same words, another order. BLEU-1 to BLEU-4 of one pair.
  const x = D.exam2;
  const xRun = (N) => bleuRun({ cand: x.cand, refs: [x.ref], N });
  const xr = xRun(2);
  const xc = lower(words(x.cand));
  const xrW = lower(words(x.ref));
  const xg = grams(words(x.cand), 2);
  const xPairs = clippedPairs(xc, xrW, 2);
  const hit = new Set(xPairs.map(([i]) => i));
  const exam = {
    ref: x.ref,
    cand: x.cand,
    ...summary(xr),
    p: xr.orders.map(order),
    b: [1, 2, 3, 4].map((N) => must(xRun(N).bleu, "BLEU-N")),
  };

  // Check Q1: the word repeated, clipped.
  const q1c = Array(D.checkClip.copies).fill(ce.cand.split(" ")[0]).join(" ");
  const q1o = bleuRun({ cand: q1c, refs: ce.refs, N: 1 }).orders[0];
  const q1 = { total: q1o.total, cap: clipRow.maxRef, clipped: q1o.clipped, naive: naiveOf(q1c), quarter: 1 / q1o.total, p: q1o.p, six: clip.p1 };

  // Check Q3: bigram count and the slips.
  const L = wk.c;
  const q3 = { words: L, pairs: (L * (L - 1)) / 2, short: L - 2, bigrams: wk.p2.total };

  // Check Q5: surface overlap against meaning.
  const L5 = D.limits;
  const ls = (cand) => bleuRun({ cand, refs: [L5.ref], N: 1 });
  const [lp, lv] = [ls(L5.paraphrase), ls(L5.reversed)];
  const lim = { paraMatches: lp.orders[0].clipped, paraTotal: lp.orders[0].total, revMatches: lv.orders[0].clipped, revTotal: lv.orders[0].total, para: lp.bleu, rev: lv.bleu };

  // Compute question: BLEU-2 of the alternative pair, and the slip behind each wrong option.
  const ar = bleuRun({ cand: D.alt.cand, refs: [D.alt.ref], N: 2 });
  const keyed = { right: ar.bleu, noBp: ar.geoMean, ratio: ar.geoMean * (ar.c / ar.r), dropped: ar.geoMean * Math.exp(-ar.r / ar.c) };
  const alt = { ...summary(ar), ...keyed };

  const raw = { ctl, wk, clip, copies, lens, lot, sh, mu, ex: exam, q1, q3, lim, alt };

  // Answers for the exam checkers, in the order the model answers give them.
  const keys = {
    e1P: [wk.p1.p, wk.p2.p],
    e1Bp: wk.bp,
    e1Bleu: wk.bleu,
    e2P: lot.orders.map((o) => o.p),
    e2Bleu4: lot.bleu4,
    e2Add1: lot.add1.bleu,
    e3Naive: [clip.naive, clip.p1],
    e3Bleu1: clip.bleu1,
    e4P: [sh.p1.p, sh.p2.p],
    e4Bp: sh.bp,
    e4Bleu: sh.bleu,
    e5RBp: [mu.r, mu.bp],
    e5Bleu: mu.bleu,
    e6All: [exam.p[0].p, exam.p[1].p, exam.bp, exam.bleu],
  };

  const t = {
    wk: { cand: w.cand, ref: w.refs[0], g1: g1.join(", "), g2: g2.join(", "), m1: pairs1.map(([i]) => g1[i]).join(", "), m2: pairs2.map(([i]) => g2[i]).join(", "), exp: plain2(1 - wk.r / wk.c) },
    lot: { cand: ex("lot").cand, ref: ex("lot").refs[0], p: lot.orders.map((o) => trim4(o.p)).join(", ") },
    sh: { exp: plain2(1 - sh.r / sh.c) },
    ex: { m2: xg.filter((_, i) => hit.has(i)).join(", "), u2: xg.filter((_, i) => !hit.has(i)).join(", ") },
    q1: { cand: q1c, ref: ce.refs[0] },
    lim: { ref: L5.ref, para: L5.paraphrase, rev: L5.reversed },
  };

  return {
    values: { ...raw, ...keys, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { candidate: D.alt.cand, reference: D.alt.ref },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { candidate: "candidate translation", reference: "reference translation" },
    },
  };
}
