// 8.1.1 binding (takes the loaded text subject): raw numbers at top level, 4 dp strings in f, trimmed in n, words in t.
// Every number comes from js/core.
import { arithmeticMean, confusionStats, fBeta, prf } from "../../../js/core/evaluation.js";
import { tableAtThreshold } from "../../../js/core/ethics.js";
import { fmtTree } from "./fmt-tree.js";
import { must as finite, trim4 } from "./u8-shared.js";

const must = (x, what) => finite(x, what, "u8-1-1");

// Outcome word of one item at one threshold, from the same core rule as the counts.
function outcome(score, spam, thr) {
  const t = tableAtThreshold([score], [spam], thr);
  return t.tp ? "TP" : t.fp ? "FP" : t.fn ? "FN" : "TN";
}

// One threshold: counts, rates, accuracy and the outcome of each item.
function row(items, t) {
  const c = tableAtThreshold(items.map((x) => x.score), items.map((x) => x.spam), t);
  const r = prf(c.tp, c.fp, c.fn);
  const accuracy = confusionStats([[c.tp, c.fn], [c.fp, c.tn]]).accuracy;
  const out = items.map((x) => outcome(x.score, x.spam, t));
  return { t, ...c, flagged: c.tp + c.fp, precision: must(r.precision, "precision"), recall: must(r.recall, "recall"), f: must(r.f, "F1"), accuracy, outcomes: out };
}

export function bind(subject) {
  const D = subject.data;

  // Worked tagger: 8 returned, 6 correct, 4 missed.
  const { found, correct, missed } = D.entity;
  const [tp, fp, fn] = [correct, found - correct, missed];
  const e = prf(tp, fp, fn);
  const ent = { tp, fp, fn, returned: tp + fp, real: tp + fn, ...e, twoPR: 2 * e.precision * e.recall, sumPR: e.precision + e.recall };

  // Spam filter that flags nothing: every spam message is a miss.
  const im = D.imbalance;
  const spam = prf(0, 0, im.positives);
  const imb = { n: im.n, positives: im.positives, tn: im.n - im.positives, accuracy: confusionStats([[0, im.positives], [0, im.n - im.positives]]).accuracy, precision: spam.precision, recall: spam.recall };

  const harmonic = { ...D.harmonic, f: fBeta(D.harmonic.p, D.harmonic.r), mean: arithmeticMean([D.harmonic.p, D.harmonic.r]) };

  // Three-class matrix, class by class.
  const M = D.confusion.matrix;
  const S = confusionStats(M);
  const cls = S.classes.map((c, i) => ({ name: D.confusion.classes[i], tp: c.tp, fp: c.fp, fn: c.fn, predicted: c.tp + c.fp, support: c.support, precision: c.precision, recall: c.recall, f: c.f }));
  const weak = cls.reduce((a, b) => (b.f < a.f ? b : a));
  const conf = {
    k: cls.length,
    total: S.total,
    trace: M.reduce((s, r, i) => s + r[i], 0),
    matrix: M,
    accuracy: S.accuracy,
    micro: S.micro,
    macro: S.macro,
    cls,
    weak: weak.name,
    weakF: weak.f,
    gap: S.accuracy - S.macro.f,
  };

  // Threshold slider: one row per step, the start and the two prose thresholds, and the best F1.
  const sc = D.scored;
  const count = Math.round((sc.max - sc.min) / sc.step);
  const rows = Array.from({ length: count + 1 }, (_, i) => row(sc.items, +(sc.min + i * sc.step).toFixed(2)));
  const at = (t) => {
    const hit = rows.find((r) => r.t === t);
    if (!hit) throw new Error(`u8-1-1: threshold ${t} is not a slider step`);
    return hit;
  };
  const best = rows.reduce((a, b) => (b.f > a.f ? b : a));
  const thr = { min: sc.min, max: sc.max, step: sc.step, items: sc.items, rows, start: rows.indexOf(at(sc.start)), lo: at(sc.lo), hi: at(sc.hi), best };

  // Compute question: an alternative tagger and the mistake behind each wrong option.
  const A = D.alt;
  const a = prf(A.correct, A.returned - A.correct, A.missed);
  const alt = {
    tp: A.correct,
    fp: A.returned - A.correct,
    fn: A.missed,
    p: a.precision,
    r: a.recall,
    f: a.f,
    mean: arithmeticMean([a.precision, a.recall]),
    jaccard: A.correct / (A.returned + A.missed),
  };
  const keyed = { mean: alt.mean, jaccard: alt.jaccard, right: alt.f, precision: alt.p };

  const raw = {
    entity: { ...D.entity },
    ent,
    imb,
    harmonic,
    conf,
    thr,
    alt,
    // Exam checkers: the numbers the answer boxes expect, in the order each label names them.
    exEntityCounts: [tp, fp, fn],
    exEntityPR: [e.precision, e.recall],
    exEntityF1: e.f,
    exConfAccMicro: [S.accuracy, S.micro.f],
    exConfClassA: [cls[0].precision, cls[0].recall],
    exConfMacro: S.macro.f,
  };

  const col = (j) => M.map((r) => r[j]).filter((_, i) => i !== j);
  const rowOf = (i) => M[i].filter((_, j) => j !== i);
  const t = {
    conf: {
      matrix: `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
      diag: M.map((r, i) => r[i]).join(" + "),
      fpA: col(0).join(" + "),
      fnA: rowOf(0).join(" + "),
      // the same sums for every class, in class order
      fps: M.map((_, j) => col(j).join(" + ")),
      fns: M.map((_, i) => rowOf(i).join(" + ")),
      f1s: cls.map((c) => `${trim4(c.f)} (${c.name})`).join(", "),
      f1sum: cls.map((c) => trim4(c.f)).join(" + "),
    },
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { returned: A.returned, correct: A.correct, missed: A.missed },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { returned: "entities returned", correct: "returned entities that are correct", missed: "real entities missed" },
    },
  };
}
