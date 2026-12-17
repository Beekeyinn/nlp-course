// 8.1.3 binding (takes loaded text subject): raw numbers top level, display strings under values.f (4 dp),
// values.n (trimmed) and values.t (word lists). Every number comes from js/core.
import { clippedPairs } from "../../../js/core/applications.js";
import { evalTokens, lcsSteps, lcsTable } from "../../../js/core/evaluation.js";
import { fmtTree } from "./fmt-tree.js";
import { bleuRun, grams, rougeRun, trim4 } from "./u8-shared.js";

const pick = (r) => ({ match: r.match, candTotal: r.candTotal, refTotal: r.refTotal, recall: r.recall, precision: r.precision, f: r.f });
const list = (a) => a.join(", ");

// One pair: ROUGE-1, ROUGE-2, ROUGE-L (core), LCS table and the texts the prose quotes.
function run({ ref, cand }) {
  const [rt, ct] = [evalTokens(ref), evalTokens(cand)];
  const r = rougeRun({ ref, cand });
  const lcs = lcsTable(rt, ct);
  const raw = { ref: rt.join(" "), cand: ct.join(" "), r1: pick(r.r1), r2: pick(r.r2), l: { lcs: r.l.lcs, m: r.l.m, n: r.l.n, recall: r.l.recall, precision: r.l.precision, f: r.l.f } };
  const pairs = (n) => clippedPairs(ct, rt, n);
  const text = {
    ref: raw.ref,
    cand: raw.cand,
    shared1: list(pairs(1).map(([i]) => ct[i])),
    refBi: list(grams(rt, 2)),
    shared2: list(pairs(2).map(([i]) => grams(ct, 2)[i])),
    lcsWords: lcs.lcs.join(" "),
  };
  return { raw, text, lcs, rt, ct };
}

// "word 1 and word 4": candidate positions (1-based) of the matches in one table row.
const positions = (a) => a.map((j) => `word ${j}`).join(" and ");

// One sentence per reference word: which candidate words it matches and where the row ends.
function rowText(rt, ct) {
  const steps = lcsSteps(rt, ct);
  return rt.map((word, k) => {
    const row = steps.filter((s) => s.i === k + 1);
    const hits = row.filter((s) => s.match).map((s) => s.j);
    const how = hits.length ? `matches candidate ${positions(hits)}` : "no candidate match";
    return `Row ${k + 1}, ${word}: ${how}, and the row ends at ${row[row.length - 1].value}.`;
  });
}

// Mono grid for Work it out: candidate words across, one line per reference word, cells padded to the word width.
function grid(rt, ct, table) {
  const w = Math.max(...ct.map((x) => x.length), 1);
  const lead = Math.max(...rt.map((x) => x.length), 5);
  const cell = (s) => String(s).padEnd(w + 1);
  const head = `${"".padEnd(lead + 1)}${ct.map(cell).join("")}`;
  const rows = rt.map((word, i) => `${word.padEnd(lead + 1)}${table[i + 1].slice(1).map(cell).join("")}`.trimEnd());
  return [head.trimEnd(), ...rows].join("\n");
}

export function bind(subject) {
  const D = subject.data;
  const byId = Object.fromEntries(D.examples.map((e) => [e.id, run(e)]));
  const { was, short, swap, police } = byId;
  const flood = run(D.exam2.flood);

  // BLEU line for the short pair, from the shared helper.
  const b = bleuRun({ cand: short.raw.cand, refs: [short.raw.ref], N: 2 });
  const [o1, o2] = b.orders;
  const bleu = { c: b.c, r: b.r, bp: b.bp, p1: o1.p, p2: o2.p, c1: o1.clipped, t1: o1.total, c2: o2.clipped, t2: o2.total, geo: b.geoMean, bleu2: b.bleu };

  // LCS table of the step-through pair: values, steps, path.
  const L = D.lcsStep;
  const rt = evalTokens(L.reference);
  const ct = evalTokens(L.candidate);
  if (rt.join(" ") !== short.raw.ref || ct.join(" ") !== short.raw.cand) throw new Error("u8-1-3: data.lcsStep must be the short example pair");
  const tab = lcsTable(rt, ct);
  const lcs = {
    ref: rt,
    cand: ct,
    m: rt.length,
    n: ct.length,
    length: tab.length,
    table: tab.table,
    path: tab.path,
    matches: tab.matches,
  };

  // Compute question: the alternative pair and the mistake behind each wrong option.
  const alt = run({ ref: D.alt.reference, cand: D.alt.candidate });
  // Trap divisor: LCS over both lengths added together.
  const sumDiv = alt.raw.l.lcs / (alt.raw.l.m + alt.raw.l.n);
  const keyed = { precision: alt.raw.l.precision, sumDiv, f: alt.raw.l.f, right: alt.raw.l.recall };

  const build = { words: evalTokens(D.build.reference), swap: D.build.swap, off: D.build.off };

  const raw = {
    was: was.raw,
    short: short.raw,
    swap: swap.raw,
    police: police.raw,
    flood: flood.raw,
    alt: { ...alt.raw, sumDiv },
    bleu,
    lcs,
    build,
    // Exam checkers: the numbers the answer boxes expect, in the order each label names them.
    exSwapR: [swap.raw.r1.recall, swap.raw.r2.recall],
    exSwapL: [swap.raw.l.lcs, swap.raw.l.f],
    exPoliceR1: [police.raw.r1.recall, police.raw.r1.precision, police.raw.r1.f],
    exPoliceR2: police.raw.r2.recall,
    exPoliceL: [police.raw.l.recall, police.raw.l.precision, police.raw.l.f],
    exShortR: [short.raw.r1.recall, short.raw.r1.precision, short.raw.r2.recall],
    exShortBleu: bleu.bleu2,
    exFloodR1: [flood.raw.r1.recall, flood.raw.r1.precision, flood.raw.r1.f],
    exFloodR2: flood.raw.r2.recall,
    exFloodL: [flood.raw.l.lcs, flood.raw.l.recall, flood.raw.l.precision, flood.raw.l.f],
  };

  const t = {
    was: was.text,
    short: short.text,
    swap: swap.text,
    police: police.text,
    flood: flood.text,
    lcs: { head: ct.join(" "), grid: grid(rt, ct, tab.table), words: tab.lcs.join(" "), row: rowText(rt, ct) },
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { candidate: D.alt.candidate, reference: D.alt.reference },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { candidate: "candidate summary", reference: "reference summary" },
    },
  };
}
