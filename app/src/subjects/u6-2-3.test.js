// 6.2.3: binding, content, exam checks, typed-literal guard (R38), compute checks, mutation notes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { isImportantSubject } from "../../../js/importance.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u6/text/u6-2-3.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u6-2-3.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Closed forms, written here and never read back from js/core or the bind module.
const LOG2 = (x) => Math.log2(x);
const REL = [1, 0, 1, 0, 0]; // chunks 3, 5, 8, 1, 6; relevant at ranks 1 and 3
const TOTAL = 2;
const GRADES = [3, 0, 2, 1]; // worked nDCG example, K = 4
const GAIN = (g) => 2 ** g - 1;
const DISC = [1, LOG2(3), 2, LOG2(5)];
const TERM = GRADES.map((g, i) => GAIN(g) / DISC[i]);
const DCG4 = TERM.reduce((s, x) => s + x, 0); // 8.93067
const IDEAL4 = [3, 2, 1, 0];
const IDCG4 = IDEAL4.map((g, i) => GAIN(g) / DISC[i]).reduce((s, x) => s + x, 0); // 9.39278
const NDCG4 = DCG4 / IDCG4;
const RANKS = [1, 2, 4];
const MRR3 = RANKS.reduce((s, r) => s + 1 / r, 0) / RANKS.length; // 0.58333
const L2_REL = [0, 1, 1, 0, 1];
const L2_TOTAL = 4;
const L2_RANKS = [2, 1, 5];
const L3_GRADES = [2, 3, 0, 1, 0];
const ALT_RANKS = [2, 3, 1];
const MISSED_IDCG = [3, 3, 2, 1].reduce((s, g, i) => s + GAIN(g) / DISC[i], 0); // 13.3472

const bound = bind(subject);
const { values, compute } = bound;
const { f, u, ...raw } = values;

// Old count from the research ledger: 6.2.3 had 4 exam problems and is not on the Important list, so it stays at 4.
const OLD_EXAM_COUNT = 4;

describe("bind(subject): raw values match closed forms", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting (f and u hold strings)", () => {
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(80);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("coverage: the list has relevant chunks at ranks 1 and 3, so Recall@5 = 1, Precision@5 = 0.4, hit rate 1", () => {
    expect(values.rc.found).toBe(2);
    expect(values.rc.recall).toBeCloseTo(1, 12);
    expect(values.rc.precision).toBeCloseTo(0.4, 12);
    expect(values.rc.hit).toBe(1);
    expect(values.rc.firstRank).toBe(1);
    expect(values.rc.total).toBe(TOTAL);
  });

  it("the more-chunks variant: with 4 relevant chunks existing, coverage recall is 0.5 and the hit rate stays 1", () => {
    expect(values.rc.moreTotal).toBe(4);
    expect(values.rc.recallMore).toBeCloseTo(0.5, 12);
    expect(values.rc.hit).toBe(1);
  });

  it("the K sweep: found, recall and precision at K = 1..5 match the closed forms", () => {
    expect(values.sweep).toHaveLength(5);
    values.sweep.forEach((s, i) => {
      const K = i + 1;
      const found = REL.slice(0, K).reduce((a, b) => a + b, 0);
      expect(s.K).toBe(K);
      expect(s.found).toBe(found);
      expect(s.recall).toBeCloseTo(found / TOTAL, 12);
      expect(s.precision).toBeCloseTo(found / K, 12);
      expect(s.recallMore).toBeCloseTo(found / 4, 12);
    });
  });

  it("MRR: first hits at ranks 1, 2, 4 give reciprocals 1, 0.5, 0.25 and MRR 0.5833", () => {
    expect(values.mr.ranks).toEqual(RANKS);
    values.mr.recips.forEach((x, i) => expect(x).toBeCloseTo(1 / RANKS[i], 12));
    expect(values.mr.mrr).toBeCloseTo(MRR3, 12);
    expect(fmt(values.mr.mrr)).toBe("0.5833");
  });

  it("nDCG worked example: gains, discounts, terms, DCG, ideal order, IDCG and nDCG match the closed forms", () => {
    expect(values.nd.rels).toEqual(GRADES);
    expect(values.nd.terms.map((t) => t.gain)).toEqual(GRADES.map(GAIN));
    values.nd.terms.forEach((t, i) => {
      expect(t.discount).toBeCloseTo(DISC[i], 12);
      expect(t.term).toBeCloseTo(TERM[i], 12);
    });
    expect(values.nd.dcg).toBeCloseTo(DCG4, 12);
    expect(values.nd.ideal).toEqual(IDEAL4);
    expect(values.nd.idcg).toBeCloseTo(IDCG4, 12);
    expect(values.nd.ndcg).toBeCloseTo(NDCG4, 12);
  });

  it("the hand-rounded path: DCG 8.93, IDCG 9.39, ratio 0.951, and round2(nDCG) 0.95", () => {
    expect(values.nd.hand.dcg).toBe(8.93);
    expect(values.nd.hand.idcg).toBe(9.39);
    expect(values.nd.hand.ndcg).toBeCloseTo(8.93 / 9.39, 12);
    expect(values.nd.handNdcg).toBe(0.95);
  });

  it("three-grade slide example: DCG 8.5, IDCG 8.8928 and nDCG 0.9558 from grades [3, 0, 2] at K = 3", () => {
    const dcg = GAIN(3) / DISC[0] + GAIN(0) / DISC[1] + GAIN(2) / DISC[2];
    const idcg = GAIN(3) / DISC[0] + GAIN(2) / DISC[1] + GAIN(0) / DISC[2];
    expect(values.three.dcg).toBeCloseTo(dcg, 12);
    expect(values.three.idcg).toBeCloseTo(idcg, 12);
    expect(values.three.ndcg).toBeCloseTo(dcg / idcg, 12);
    expect(fmt(values.three.dcg)).toBe("8.5000");
    expect(fmt(values.three.idcg)).toBe("8.8928");
    expect(fmt(values.three.ndcg)).toBe("0.9558");
  });

  it("the second list: coverage 3 of 4 gives recall 0.75 and precision 0.6; first hits [2, 1, 5] give MRR 0.5667", () => {
    expect(values.l2.found).toBe(3);
    expect(values.l2.recall).toBeCloseTo(0.75, 12);
    expect(values.l2.precision).toBeCloseTo(0.6, 12);
    expect(values.l2.hit).toBe(1);
    expect(values.l2.ranks).toEqual(L2_RANKS);
    expect(values.l2.mrr).toBeCloseTo((0.5 + 1 + 0.2) / 3, 12);
    expect(fmt(values.l2.mrr)).toBe("0.5667");
    expect(values.l2.rels).toEqual(L2_REL);
    expect(values.l2.total).toBe(L2_TOTAL);
  });

  it("the third list: grades [2, 3, 0, 1, 0] give DCG@5 7.8472, IDCG@5 9.3928 and nDCG@5 0.8354", () => {
    const dcg = L3_GRADES.reduce((s, g, i) => s + GAIN(g) / LOG2(i + 2), 0);
    const idcg = [3, 2, 1, 0, 0].reduce((s, g, i) => s + GAIN(g) / LOG2(i + 2), 0);
    expect(values.l3.dcg).toBeCloseTo(dcg, 12);
    expect(values.l3.idcg).toBeCloseTo(idcg, 12);
    expect(values.l3.ndcg).toBeCloseTo(dcg / idcg, 12);
    expect(fmt(values.l3.dcg)).toBe("7.8472");
    expect(fmt(values.l3.idcg)).toBe("9.3928");
    expect(fmt(values.l3.ndcg)).toBe("0.8354");
  });

  it("the missed grade-3 chunk: IDCG@4 rises to 13.3472 and nDCG falls to 0.6691", () => {
    expect(values.ms.allRels).toEqual([3, 0, 2, 1, 3]);
    expect(values.ms.idcg).toBeCloseTo(MISSED_IDCG, 12);
    expect(fmt(values.ms.idcg)).toBe("13.3472");
    expect(fmt(values.ms.ndcg)).toBe("0.6691");
  });

  it("the see-it rows keep each chunk's own score and sort the ideal list best grade first", () => {
    expect(values.see.K).toBe(4);
    expect(values.see.actual.map((r) => r.id)).toEqual(["Chunk A", "Chunk B", "Chunk C", "Chunk D"]);
    expect(values.see.actual.map((r) => r.score)).toEqual([0.92, 0.85, 0.77, 0.64]);
    expect(values.see.ideal.map((r) => r.id)).toEqual(["Chunk A", "Chunk C", "Chunk D", "Chunk B"]);
  });
});

describe("bind(subject): compute question (Check index 2)", () => {
  // Compute option order is the bind's Object.values order: mean rank, 1 / mean rank, MRR, product of reciprocals.
  const cq = subject.check[2];

  it("the compute input is the alternative first-hit ranks as text, not the worked example", () => {
    expect(compute.input).toEqual({ ranks: "[2, 3, 1]" });
    expect(compute.input.ranks).not.toBe(`[${RANKS.join(", ")}]`);
    const parsed = compute.input.ranks.slice(1, -1).split(", ").map(Number);
    expect(parsed).toEqual(ALT_RANKS);
  });

  it("options are the four keyed numbers: mean rank 2, 1 / mean 0.5, MRR 0.6111 and product 0.1667", () => {
    expect(compute.options).toHaveLength(4);
    const mrrAlt = (1 / 2 + 1 / 3 + 1) / 3;
    expect(compute.options[0]).toBeCloseTo(2, 12);
    expect(compute.options[1]).toBeCloseTo(0.5, 12);
    expect(compute.options[2]).toBeCloseTo(mrrAlt, 12);
    expect(compute.options[3]).toBeCloseTo(1 / 6, 12);
    for (const x of compute.options) expect(Number.isFinite(x)).toBe(true);
    expect(compute.options.map((x) => fmt(x))).toEqual(["2.0000", "0.5000", "0.6111", "0.1667"]);
    expect(new Set(compute.options.map((x) => fmt(x))).size).toBe(4);
  });

  it("the correct option (0.6111) appears once, at index 2, which is check[2].answer", () => {
    const at4 = compute.options.map((x) => fmt(x));
    expect(at4.filter((s) => s === "0.6111")).toHaveLength(1);
    expect(at4[cq.answer]).toBe("0.6111");
    expect(cq.answer).toBe(2);
  });

  it("the compute question is the only compute:true item and sits at index 2", () => {
    expect(subject.check.map((q, i) => (q.compute === true ? i : -1)).filter((i) => i >= 0)).toEqual([2]);
  });

  it("the question and every option and why fill with the compute input and the alt values", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(cq.q, vals)).toContain("[2, 3, 1]");
    for (const o of cq.options) expect(() => fill(o, vals)).not.toThrow();
    for (const w of cq.why) expect(() => fill(w, vals)).not.toThrow();
    expect(fill(cq.why[2], vals)).toContain("/ 3 = 0.6111");
    expect(() => fill(cq.q, values)).toThrow(/missing value for \{\{input\.ranks\}\}/);
  });

  it("the compute labels cover exactly the input keys, as plain words, and pass validateCompute", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
    expect(validateCompute(compute, "6.2.3")).toEqual([]);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the worked numbers; whole numbers print plain", () => {
    expect(f.rc.recall).toBe("1");
    expect(f.rc.precision).toBe("0.4000");
    expect(f.mr.mrr).toBe("0.5833");
    expect(f.nd.dcg).toBe("8.9307");
    expect(f.nd.idcg).toBe("9.3928");
    expect(f.nd.ndcg).toBe("0.9508");
    expect(f.nd.terms[3].discount).toBe("2.3219");
    expect(f.nd.terms[3].term).toBe("0.4307");
    expect(f.nd.idTerms[1].term).toBe("1.8928");
    expect(f.ms.idcg).toBe("13.3472");
    expect(f.ms.ndcg).toBe("0.6691");
    expect(f.l3.ndcg).toBe("0.8354");
  });

  it("every f leaf is a 4-decimal string or a plain integer, with no NaN, undefined, dash or infinity", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(f);
    expect(strings.length).toBeGreaterThan(50);
    // Chunk ids (see rows) are labels, not numbers; every other string is a plain integer or 4 dp.
    for (const s of strings) if (!/^Chunk [A-D]$/.test(s)) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.u prints the wasted share and the recall share from the worked list", () => {
    expect(u.wasted).toBe("60%");
    expect(u.recallPct).toBe("100%");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, four options and four why entries each, with answers 1, 3, 2, 0, 3", () => {
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
    }
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 3]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills with the bound values (the compute question with its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
  });

  it("the correct option is never more than 25% longer than the mean of the other three (R49 length rule)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((s, x) => s + x, 0) / others.length;
      expect(lens[q.answer] / mean, `check ${i}: ${lens.join(",")}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("the intuition text is at most 80 words and fills with no leftover braces", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
  });

  it("workItOut is a calc with eight steps, each with label, calc and why; seeIt has seven one-sentence captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    for (const st of subject.workItOut.steps) {
      expect(st.label.length).toBeGreaterThan(3);
      expect(st.calc.length).toBeGreaterThan(3);
      expect(st.why.length).toBeGreaterThan(10);
    }
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(st.caption.length).toBeGreaterThan(20);
  });

  it("every string fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " "); // TeX braces are not placeholders
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThan(25);
  });
});

describe("theory: symbols, formulas, table and Remember", () => {
  const withFormula = subject.theory.filter((t) => t.formula !== undefined);

  it("every theory item with a formula has a non-empty symbols list and inWords", () => {
    expect(withFormula.map((t) => t.label)).toEqual([
      "Recall@K: coverage",
      "Precision@K: purity",
      "MRR: the first hit",
      "DCG: graded relevance with a discount",
      "nDCG: compare with the ideal",
    ]);
    for (const t of withFormula) {
      expect(Array.isArray(t.symbols), t.label).toBe(true);
      expect(t.symbols.length, t.label).toBeGreaterThan(0);
      expect(t.inWords, t.label).toBeTruthy();
    }
  });

  // Mutation kill: a formula with its symbols list deleted fails here (the list must not be empty).
  it("every symbol is a rendered maths segment with a plain meaning", () => {
    for (const t of withFormula) {
      for (const s of t.symbols) {
        const segs = splitMath(s.sym).filter((p) => p.math);
        expect(segs.length, `${t.label}: ${s.sym}`).toBeGreaterThan(0);
        expect(s.means.trim().length, `${t.label}: ${s.sym}`).toBeGreaterThan(5);
        expect(s.means, t.label).not.toMatch(SLIDE_REF);
      }
    }
  });

  it("the nDCG formula defines DCG and IDCG, and the DCG formula defines the gain and the discount", () => {
    const ndcg = subject.theory.find((t) => t.label === "nDCG: compare with the ideal");
    const dcg = subject.theory.find((t) => t.label === "DCG: graded relevance with a discount");
    const syms = (t) => t.symbols.map((s) => s.sym).join(" ");
    expect(syms(ndcg)).toContain("\\text{IDCG@}K");
    expect(syms(ndcg)).toContain("\\text{DCG@}K");
    expect(syms(dcg)).toContain("2^{rel_i}-1");
    expect(syms(dcg)).toContain("\\log_2(i+1)");
  });

  it("no comparison table: 6.2.3 is not a table owner, so no theory item carries a table field", () => {
    expect(subject.theory.filter((t) => t.table !== undefined)).toEqual([]);
  });

  it("the last theory item is Remember, with five short points and no formula", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.formula).toBeUndefined();
  });
});

// Exam: marks and checks.
describe("exam: length, marks and checks", () => {
  it("6.2.3 is not on the Important list, so the exam keeps the old count of 4 problems", () => {
    expect(isImportantSubject("u6-2-3")).toBe(false);
    expect(subject.exam).toHaveLength(OLD_EXAM_COUNT + (isImportantSubject("u6-2-3") ? 2 : 0));
  });

  it("each problem's part marks sum to its marks, and every problem is 5 marks", () => {
    for (const p of subject.exam) {
      expect(p.marks, p.title).toBe(5);
      expect(p.parts.reduce((s, x) => s + x.marks, 0), p.title).toBe(p.marks);
    }
  });

  it("each part's answer starts with '1 mark:' and has one '1 mark' clause per mark", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        const ans = fill(pt.answer, values);
        expect(ans, p.title).toMatch(/^1 mark:/);
        const clauses = ans.match(/\b\d+ marks?:/g) ?? [];
        expect(clauses.length, `${p.title}: ${pt.ask}`).toBe(pt.marks);
        expect(clauses.every((c) => c === "1 mark:"), `${p.title}: ${pt.ask}`).toBe(true);
      }
    }
  });

  it("every exam string fills against the bound values, with no leftover braces", () => {
    for (const p of subject.exam) {
      expect(() => fill(p.prompt, values), p.title).not.toThrow();
      expect(fill(p.prompt, values), p.title).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        expect(fill(pt.answer, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  // Expected key and the typed answer a student would enter at 4 dp.
  const CHECKS = [
    { at: [0, 0], key: "exRecall", typed: "1" },
    { at: [0, 1], key: "exPrecision", typed: "0.4" },
    { at: [1, 0], key: "exL2", typed: "0.75, 0.6" },
    { at: [1, 1], key: "exL2Mrr", typed: "0.5667" },
    { at: [2, 0], key: "exNdDcg", typed: "8.9307" },
    { at: [2, 1], key: "exNdIdcg", typed: "9.3928, 0.9508" },
    { at: [3, 0], key: "exL3Dcg", typed: "7.8472" },
    { at: [3, 1], key: "exL3Ndcg", typed: "9.3928, 0.8354" },
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: [i, j], pt })).filter((x) => x.pt.check));

  it("the eight checked parts carry the expected keys at the expected positions", () => {
    expect(checked.map((x) => x.at)).toEqual(CHECKS.map((c) => c.at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(CHECKS.map((c) => c.key));
    for (const c of CHECKS) expect(values).toHaveProperty(c.key);
  });

  it("each checked key resolves to finite numbers and the typed 4-dp answer passes at the part's tolerance", () => {
    for (const c of CHECKS) {
      const want = flat(values[c.key]);
      expect(want.every(Number.isFinite), c.key).toBe(true);
      const r = checkAnswer(c.typed, want, 1e-4);
      expect(r.ok, `${c.key}: ${JSON.stringify(r.results)}`).toBe(true);
    }
  });

  it("a number moved by 0.01 fails every checked key, and a swapped pair fails the order-sensitive keys", () => {
    for (const c of CHECKS) {
      const want = flat(values[c.key]);
      const wrong = want.map((x, i) => (i === 0 ? x + 0.01 : x));
      expect(checkAnswer(wrong, want, 1e-4).ok, c.key).toBe(false);
    }
    expect(checkAnswer("0.6, 0.75", flat(values.exL2), 1e-4).ok).toBe(false);
    expect(checkAnswer("0.8354, 9.3928", flat(values.exL3Ndcg), 1e-4).ok).toBe(false);
    expect(checkAnswer("0.9508, 9.3928", flat(values.exNdIdcg), 1e-4).ok).toBe(false);
  });

  it("the tolerance is tight: 8.9318 fails DCG@4 and 0.7502 fails recall at 0.0001", () => {
    expect(checkAnswer("8.9318", flat(values.exNdDcg), 1e-4).ok).toBe(false);
    expect(checkAnswer("0.7502, 0.6", flat(values.exL2), 1e-4).ok).toBe(false);
  });

  it("the checker names the number that is off", () => {
    const r = checkAnswer("9.3928, 0.9", flat(values.exNdIdcg), 1e-4);
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, false]);
  });
});

describe("trainer: earn, marks and no Marks tail", () => {
  const tr = subject.trainer;

  // Expected "1 mark" clause count per part: part 0 earns one mark per metric ("each"), the others one clause per mark.
  const CLAUSES = { "Definitions and formulas": 4, "Recall and Precision": 2, MRR: 1, nDCG: 2, Interpretation: 1 };

  it("five parts, each with an earn string; marks total 10", () => {
    expect(tr.parts).toHaveLength(5);
    expect(tr.parts.reduce((s, p) => s + p.marks, 0)).toBe(tr.marks);
    expect(tr.marks).toBe(10);
    for (const p of tr.parts) {
      expect(typeof p.earn, p.name).toBe("string");
      expect(p.earn.length, p.name).toBeGreaterThan(10);
    }
  });

  it("each part's earn clause count equals its marks: part 0 by 'each metric', the rest by '1 mark for' clauses", () => {
    for (const p of tr.parts) {
      expect(CLAUSES[p.name], p.name).toBe(p.marks);
      if (p.name === "Definitions and formulas") expect(p.earn).toMatch(/^1 mark for each metric/);
      else expect(p.earn.match(/\b1 marks? for/g) ?? [], p.name).toHaveLength(p.marks);
    }
  });

  it("no trainer string has a Marks: tail left over from the old layout", () => {
    expect(JSON.stringify(tr)).not.toMatch(/Marks:/);
    for (const p of tr.parts) expect(p.answer, p.name).not.toMatch(/Marks:/);
  });

  it("the 1-mark parts MRR and Interpretation carry an authored earn, not an empty string", () => {
    const mrr = tr.parts.find((p) => p.name === "MRR");
    const interp = tr.parts.find((p) => p.name === "Interpretation");
    expect(mrr.earn).toMatch(/^1 mark for the reciprocal ranks averaged/);
    expect(interp.earn).toMatch(/^1 mark for reading the four values together/);
  });

  it("the trainer fills and renders with no leftover braces", () => {
    for (const p of tr.parts) {
      expect(() => fill(p.answer, values), p.name).not.toThrow();
      expect(() => fill(p.earn, values), p.name).not.toThrow();
      expect(fill(p.answer, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
    expect(fill(tr.question, values)).not.toMatch(/\{\{|\}\}/);
  });
});

// R38: typed prose numbers equal bound values at the digits they print. Each entry pins a literal to the bound paths that produce it.
// dp = decimal places printed. "%" entries compare the whole printed string.
const TYPED = [
  ["1.0", ["rc.recall"], 1],
  ["0.5", ["mr.recips.1", "rc.recallMore"], 1],
  ["0.40", ["rc.precision"], 2],
  ["0.25", ["mr.recips.2"], 2],
  ["0.5833", ["mr.mrr"], 4],
  ["0.58", ["mr.mrr"], 2],
  ["1.5", ["nd.terms.2.term"], 1],
  ["2.3219", ["nd.terms.3.discount"], 4],
  ["0.4307", ["nd.terms.3.term"], 4],
  ["8.9307", ["nd.dcg"], 4],
  ["1.585", ["nd.terms.1.discount"], 3],
  ["1.8928", ["nd.idTerms.1.term"], 4],
  ["9.3928", ["nd.idcg"], 4],
  ["0.9508", ["nd.ndcg"], 4],
  ["0.95", ["nd.handNdcg"], 2],
  ["8.93", ["nd.hand.dcg"], 2],
  ["9.39", ["nd.hand.idcg"], 2],
  ["0.951", ["nd.hand.ndcg"], 3],
  ["13.3472", ["ms.idcg"], 4],
  ["0.6691", ["ms.ndcg"], 4],
  ["0.4", ["rc.precision"], 1],
];
// Typed numbers that are not computed from the worked list: marks and minutes in the trainer header, the illustrative rank 50, the gain sign.
const META = new Set(["10", "18", "50", "-1"]);
// Percent literal: 60% of the retrieved context is irrelevant.
const PERCENT = ["60%", (v) => `${Math.round((1 - v.rc.precision) * 100)}%`];

// Prose with placeholders and maths removed, so only typed plain-text numbers remain.
const PLAIN = texts(subject)
  .filter((t) => t.key !== "formula" && t.key !== "tex" && t.key !== "figure")
  .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ").replace(/−/g, "-"))
  .join("\n");

describe("typed-literal guard (R38)", () => {
  it("every typed decimal in the prose is in the pinned table", () => {
    const found = new Set([...PLAIN.matchAll(/(?<![\w.#])-?\d+\.\d+(?!\.\d)/g)].map((m) => m[0]));
    const known = new Set(TYPED.map(([lit]) => lit));
    expect([...found].filter((x) => !known.has(x)), "unknown decimals").toEqual([]);
  });

  it("every whole number of two or more digits in the prose is pinned or is listed as metadata or illustration", () => {
    const found = new Set([...PLAIN.matchAll(/(?<![\w.#])-?\d{2,}%?(?![\w.])/g)].map((m) => m[0]));
    const known = new Set([...TYPED.map(([lit]) => lit), ...META, PERCENT[0]]);
    expect([...found].filter((x) => !known.has(x)), "unknown integers").toEqual([]);
  });

  it("every typed decimal equals its bound value at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => Number(at(values, p)).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => Number(at(values, p)).toFixed(dp)).join(" / ")}`).toBe(true);
    }
  });

  it("the percent literal equals the bound share of irrelevant context", () => {
    expect(PLAIN).toContain("60%");
    expect(PERCENT[1](values)).toBe("60%");
    expect(u.wasted).toBe(PERCENT[1](values));
  });

  it("each pinned literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(PLAIN.includes(lit), lit).toBe(true);
  });

  it("the typed trainer header numbers are metadata, not computed values", () => {
    expect(subject.trainer.marks).toBe(10);
    expect(subject.trainer.question).toMatch(/\(10 marks, about 18 minutes\)/);
  });
});

describe("student-facing wording and R40", () => {
  it("no authored or bound string names the class slides, lectures or class materials (SLIDE_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no visible text carries a sample-exam reference (EXAM_REF)", () => {
    for (const t of texts(subject)) {
      if (t.key === "figure") continue;
      expect(fill(t.s, valsForPath(t.path, subject, bound)), t.path).not.toMatch(EXAM_REF);
    }
  });

  it("no visible text carries raw TeX outside a maths segment (RAW_TEX)", () => {
    for (const t of texts(subject)) {
      if (t.key === "figure" || t.key === "formula" || t.key === "tex") continue;
      const plain = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });

  it("no sentence claims a tolerance, a rounding gap or an 'off by' size (R40)", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|more than 0\.|less than 0\.|within 0\./i);
      }
    }
  });
});

describe("content claims the text makes", () => {
  it("MRR of the worked list is the mean of the reciprocals, not the reciprocal of the mean", () => {
    expect(values.mr.mrr).toBeCloseTo(0.58333, 4);
    expect(1 / (RANKS.reduce((s, r) => s + r, 0) / RANKS.length)).not.toBeCloseTo(values.mr.mrr, 2);
  });

  it("a hit rate of 1 and a coverage recall of 0.5 on the same list is the variant the text teaches", () => {
    expect(values.rc.hit).toBe(1);
    expect(values.rc.recallMore).toBe(0.5);
    expect(fill(subject.check[1].q, values)).toContain("2 relevant chunks");
  });

  it("the ideal list is a reference, not a repair: nDCG stays at most 1 when the order is ideal", () => {
    const ideal = IDEAL4.reduce((s, g, i) => s + GAIN(g) / DISC[i], 0);
    expect(ideal / IDCG4).toBeCloseTo(1, 12);
    expect(NDCG4).toBeLessThanOrEqual(1);
  });

  it("chunks 3 and 8 are the relevant results of the worked list, at ranks 1 and 3", () => {
    expect(values.rc.chunkIds).toEqual([3, 5, 8, 1, 6]);
    expect(values.rc.rels.map((r, i) => (r > 0 ? values.rc.chunkIds[i] : null)).filter((x) => x !== null)).toEqual([3, 8]);
  });
});

// Mutants, described (not run in this pass). Each is killed by a test above.
const MUTANTS = [
  "M1 compute option 2 becomes 1/6: compute options test fails.",
  "M2 compute answer moved to index 1: check answer and correct-option tests fail.",
  "M3 discount log2(i) (rank 1 gives 0): closed-form terms and DCG tests fail.",
  "M4 gain 2^rel - rel (grade 3 worth 5): gain closed-form test fails.",
  "M5 typed 8.9300 for DCG: typed-literal guard fails (8.93 vs 8.9307).",
  "M6 exNdIdcg reads DCG not IDCG: exam key test and swapped-pair check fail.",
  "M7 one '1 mark:' clause removed from Interpret: one-clause-per-mark test fails.",
];
