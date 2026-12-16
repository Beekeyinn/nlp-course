// 6.2.1: binding, content, exam checks, typed-literal guard (R38, R40), compute checks, mutation notes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { isImportantSubject } from "../../../js/importance.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath, speakTex } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u6/text/u6-2-1.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject, validateCompute } from "../../../tests/content/validate.js";
import { bind } from "./u6-2-1.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Closed forms, written here and never read back from js/core or the bind module.
const SQ2 = Math.SQRT2;
const SQ5 = Math.sqrt(5);
const dotp = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const len = (a) => Math.sqrt(dotp(a, a));
const cosF = (a, b) => dotp(a, b) / (len(a) * len(b));
const Q = [1, 1];
const C = [
  [2, 1],
  [0, 3],
  [-1, 1],
];
const DOTS = C.map((c) => dotp(Q, c)); // [3, 3, 0]
const NORMS = C.map(len); // [sqrt 5, 3, sqrt 2]
const QNORM = len(Q); // sqrt 2
const COS = C.map((c) => dotp(Q, c) / (QNORM * len(c))); // [0.9487, 0.7071, 0]
const A = [0.12, -0.44, 0.08, 0.31];
const B = [0.1, -0.39, 0.11, 0.29];
const CV = [-0.53, 0.18, -0.21, 0.05];
const ALT_Q = [1, 2];
const ALT_C = [2, 1];
// Toy index probe levels (60 points, 6 cells, k = 5): scanned counts and recall from the research ledger, not from core.
const TOY_SCANNED = [9, 20, 29, 38, 49, 60];
const TOY_RECALL = [0.6, 1, 1, 1, 1, 1];
const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const bound = bind(subject);
const { values, compute } = bound;
const { f, n, g, u, m, ...raw } = values;

describe("bind(subject): raw values match closed forms", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting (f, n, g, u and m hold strings)", () => {
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(80);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("dense retrieval: dots [3, 3, 0], norms [sqrt 5, 3, sqrt 2], query length sqrt 2, cosines [0.9487, 0.7071, 0]", () => {
    expect(values.dots).toEqual(DOTS);
    values.norms.forEach((x, i) => expect(x).toBeCloseTo(NORMS[i], 12));
    expect(values.qNorm).toBeCloseTo(QNORM, 12);
    values.cosines.forEach((x, i) => expect(x).toBeCloseTo(COS[i], 12));
    expect(values.order).toEqual([0, 1, 2]);
    expect(values.top).toEqual([0, 1]);
    expect(values.topIds).toEqual([1, 2]);
    expect(values.k).toBe(2);
  });

  it("slide vectors: a.b = 0.2823 and a.c = -0.1441, cosines 0.9968 and -0.4311, lengths 0.5572, 0.5082, 0.5999", () => {
    expect(values.ab.dot).toBeCloseTo(dotp(A, B), 12);
    expect(values.ac.dot).toBeCloseTo(dotp(A, CV), 12);
    expect(values.ab.cos).toBeCloseTo(cosF(A, B), 12);
    expect(values.ac.cos).toBeCloseTo(cosF(A, CV), 12);
    expect(values.norms4[0]).toBeCloseTo(len(A), 12);
    expect(values.norms4[1]).toBeCloseTo(len(B), 12);
    expect(values.norms4[2]).toBeCloseTo(len(CV), 12);
    expect(values.abTerms).toHaveLength(4);
    expect(values.abTerms.reduce((s, x) => s + x, 0)).toBeCloseTo(0.2823, 12);
    expect(values.acTerms.reduce((s, x) => s + x, 0)).toBeCloseTo(-0.1441, 12);
  });

  it("toy IVF index: probe levels scan 9, 20, 29, 38, 49, 60 points with recall 0.6 then 1; 60 points and k = 5", () => {
    expect(values.toy.n).toBe(60);
    expect(values.toy.k).toBe(5);
    expect(values.toy.curve.map((c) => c.scanned)).toEqual(TOY_SCANNED);
    values.toy.curve.forEach((c, i) => expect(c.recall).toBeCloseTo(TOY_RECALL[i], 12));
    expect(values.toy.one.found).toBe(3);
    expect(values.toy.two.found).toBe(5);
    expect(values.toy.one.share).toBeCloseTo(9 / 60, 12);
  });

  it("scale: 1,000,000 vectors, 100 cells, nprobe 5 give 50,100 comparisons (5 x 10,000 + 100) and about 20 times fewer than 1,000,000", () => {
    const N = 1e6;
    const work = 5 * (N / 100) + 100;
    expect(values.scale.work).toBe(work);
    expect(values.scale.exactCost).toBe(N * 384);
    expect(values.scale.speedup).toBe(Math.round(N / work));
    expect(values.scale.speedup).toBe(20);
  });

  it("memory: 10,000,000 x 768 float32 = 30,720,000,000 bytes flat, 640,000,000 bytes PQ at 64 bytes, ratio 48", () => {
    const N = 1e7;
    expect(values.memory.flat).toBe(N * 768 * 4);
    expect(values.memory.pq).toBe(N * 64);
    expect(values.memory.ratio).toBe((4 * 768) / 64);
    expect(values.memory.ratio).toBe(48);
  });

  it("exam scale: 1,000 vectors of dimension 4, 10 cells, nprobe 2 give 210 comparisons, 16,000 flat bytes, 2,000 PQ bytes, ratio 8", () => {
    expect(values.exWork).toBe(2 * (1000 / 10) + 10);
    expect(values.exs.work).toBe(210);
    expect(values.exMem).toEqual([1000 * 4 * 4, 1000 * 2, 8]);
  });

  it("hybrid: RRF with k = 60 and ranks semantic [1, 2, 3], keyword [3, 1, 2]; blend 0.7 x dense + 0.3 x sparse", () => {
    const rrf = [1 / (60 + 1) + 1 / (60 + 3), 1 / (60 + 2) + 1 / (60 + 1), 1 / (60 + 3) + 1 / (60 + 2)];
    const blend = COS.map((d, i) => 0.7 * d + 0.3 * [0.2, 0.9, 0.5][i]);
    expect(values.hyb.semRanks).toEqual([1, 2, 3]);
    expect(values.hyb.kwRanks).toEqual([3, 1, 2]);
    rrf.forEach((x, i) => expect(values.hyb.rrf[i]).toBeCloseTo(x, 12));
    blend.forEach((x, i) => expect(values.hyb.blend[i]).toBeCloseTo(x, 12));
    expect(values.hyb.beta).toBeCloseTo(0.3, 12);
    expect(values.hyb.firstRrf).toBe("c2");
    expect(values.hyb.firstBlend).toBe("c2");
  });

  it("compute alternative pair: dot 4, both lengths sqrt 5, cosine 0.8, Euclidean distance sqrt 2, dot over squared lengths 0.4", () => {
    expect(values.alt.dot).toBe(dotp(ALT_Q, ALT_C));
    expect(values.alt.lenQ).toBeCloseTo(SQ5, 12);
    expect(values.alt.lenC).toBeCloseTo(SQ5, 12);
    expect(values.alt.cos).toBeCloseTo(0.8, 12);
    expect(values.alt.distance).toBeCloseTo(SQ2, 12);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the worked numbers, integers plain", () => {
    expect(f.dots).toEqual(["3", "3", "0"]);
    expect(f.norms).toEqual(["2.2361", "3", "1.4142"]);
    expect(f.cosines).toEqual(["0.9487", "0.7071", "0"]);
    expect(f.qNorm).toBe("1.4142");
    expect(f.ab.dot).toBe("0.2823");
    expect(f.ac.dot).toBe("-0.1441");
    expect(f.ab.cos).toBe("0.9968");
    expect(f.ac.cos).toBe("-0.4311");
    expect(f.norms4).toEqual(["0.5572", "0.5082", "0.5999"]);
    expect(f.abTerms).toEqual(["0.0120", "0.1716", "0.0088", "0.0899"]);
    expect(f.acTerms).toEqual(["-0.0636", "-0.0792", "-0.0168", "0.0155"]);
    expect(f.alt.cos).toBe("0.8000");
    expect(f.alt.distance).toBe("1.4142");
  });

  it("every f leaf is a string with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(f)).toHaveLength(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(f);
    expect(strings.length).toBeGreaterThan(60);
    expect(JSON.stringify(f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the grouped counts and the units are printed as the page reads them", () => {
    expect(g.scale.work).toBe("50,100");
    expect(g.scale.exactCost).toBe("384,000,000");
    expect(g.scale.n).toBe("1,000,000");
    expect(g.memory.flat).toBe("30,720,000,000");
    expect(g.memory.pq).toBe("640,000,000");
    expect(g.exs.flat).toBe("16,000");
    expect(g.exs.pq).toBe("2,000");
    expect(u.flatGiB).toBe("28.6");
    expect(u.pqMiB).toBe("610");
    expect(u.oneShare).toBe("15%");
    expect(u.twoShare).toBe("33%");
    expect(u.flatGiB).toBe((1e7 * 768 * 4 / 2 ** 30).toFixed(1));
    expect(u.pqMiB).toBe(Math.round(640e6 / 2 ** 20).toString());
  });

  it("values.m holds the matrices and vectors as text: integers plain, otherwise 4 dp", () => {
    expect(m.q).toBe("[1, 1]");
    expect(m.C).toEqual(["[2, 1]", "[0, 3]", "[-1, 1]"]);
    expect(m.cosines).toBe("[0.9487, 0.7071, 0]");
    expect(m.hybSparse).toBe("[0.2000, 0.9000, 0.5000]");
  });

  it("the hybrid fusion strings are 4 dp and the blend's beta prints as 0.3", () => {
    expect(f.hyb.rrf).toEqual(["0.0323", "0.0325", "0.0320"]);
    expect(f.hyb.blend).toEqual(["0.7241", "0.7650", "0.1500"]);
    expect(n.hyb.beta).toBe("0.3");
    expect(n.hyb.alpha).toBe("0.7");
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("the compute input is the alternative pair as text, not the worked example", () => {
    expect(compute.input).toEqual({ q: "[1, 2]", c: "[2, 1]" });
    expect(compute.input.q).not.toBe(m.q);
    // parse the typed input back and check it is the pair the bind uses
    const parse = (s) => s.slice(1, -1).split(",").map((x) => Number(x));
    expect(parse(compute.input.q)).toEqual(ALT_Q);
    expect(parse(compute.input.c)).toEqual(ALT_C);
  });

  it("options are the four keyed numbers: dot 4, cosine 0.8, distance sqrt 2, dot over squared lengths 0.4", () => {
    expect(compute.options).toHaveLength(4);
    expect(compute.options[0]).toBe(4);
    expect(compute.options[1]).toBeCloseTo(cosF(ALT_Q, ALT_C), 12);
    expect(compute.options[2]).toBeCloseTo(SQ2, 12);
    expect(compute.options[3]).toBeCloseTo(4 / 10, 12);
    for (const x of compute.options) expect(Number.isFinite(x)).toBe(true);
    expect(new Set(compute.options.map((x) => x.toFixed(4))).size).toBe(4);
  });

  it("the correct option (cosine 0.8000) appears once, at index 1, which is check[2].answer", () => {
    const at4 = compute.options.map((x) => x.toFixed(4));
    expect(at4.filter((s) => s === "0.8000")).toHaveLength(1);
    expect(at4[cq.answer]).toBe("0.8000");
    expect(cq.answer).toBe(1);
  });

  it("the compute question is the only compute:true item and sits at index 2", () => {
    expect(subject.check.map((q, i) => (q.compute === true ? i : -1)).filter((i) => i >= 0)).toEqual([2]);
  });

  it("the question and every option and why fill with the compute input and the alt values", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(cq.q, vals)).toContain("[1, 2]");
    expect(fill(cq.q, vals)).toContain("[2, 1]");
    for (const o of cq.options) expect(() => fill(o, vals)).not.toThrow();
    expect(fill(cq.why[1], vals)).toContain("4 / (2.2361 × 2.2361) = 0.8000");
    expect(fill(cq.why[0], vals)).toContain("4");
    expect(fill(cq.why[2], vals)).toContain("1.4142");
    expect(() => fill(cq.q, values)).toThrow(/missing value for \{\{input\.q\}\}/);
  });

  it("the compute labels cover exactly the input keys, as plain words", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
    expect(validateCompute(compute, "6.2.1")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, four options and four why entries each, with answers 2, 0, 1, 3, 2", () => {
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
    }
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 1, 3, 2]);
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

  it("workItOut is a calc with six steps, each with label, calc and why; seeIt has six one-sentence captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    for (const st of subject.workItOut.steps) {
      expect(st.label.length).toBeGreaterThan(3);
      expect(st.calc.length).toBeGreaterThan(3);
      expect(st.why.length).toBeGreaterThan(3);
    }
    expect(subject.seeIt.steps).toHaveLength(6);
    // one sentence: ends with a full stop and has no second sentence (decimals like 1.4142 are not stops)
    for (const st of subject.seeIt.steps) {
      const cap = fill(st.caption, values);
      expect(cap, cap).toMatch(/\.$/);
      expect(cap, cap).not.toMatch(/\.\s+[A-Z]/);
    }
  });

  it("every string field fills against the bound values, with no leftover braces or NaN", () => {
    const all = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
    expect(all.length).toBeGreaterThan(120);
    for (const t of all) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every display formula renders through KaTeX with throwOnError", () => {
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
        expect(speakTex(p.text).length, `${t.path} spoken`).toBeGreaterThan(0);
        expect(speakTex(p.text), `${t.path} spoken`).not.toMatch(/\\/);
      }
    }
    expect(maths).toBeGreaterThan(20);
  });

  it("the non-maths text carries no raw TeX: no backslash, no lone dollar sign", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const plain = splitMath(fill(t.s, valsForPath(t.path, subject, bound)))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(/\\|\$/);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("theory: symbols, formulas, table and Remember", () => {
  const withFormula = subject.theory.filter((t) => t.formula !== undefined);

  it("every theory item with a formula has a non-empty symbols list and inWords", () => {
    expect(withFormula.length).toBeGreaterThan(2);
    for (const t of withFormula) {
      expect(Array.isArray(t.symbols), t.label).toBe(true);
      expect(t.symbols.length, t.label).toBeGreaterThan(0);
      expect(t.inWords, t.label).toBeTruthy();
    }
  });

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

  it("the cosine formula defines q and c, the dot product and both lengths", () => {
    const cos = subject.theory.find((t) => t.label === "Cosine similarity");
    const syms = cos.symbols.map((s) => s.sym).join(" ");
    for (const token of ["q", "c", "q\\cdot c", "\\lVert q\\rVert"]) expect(syms, token).toContain(token);
  });

  it("exactly one table, on the keyword, semantic and hybrid item, with 4 columns, 5 rows and no empty cell", () => {
    const tables = subject.theory.filter((t) => t.table !== undefined);
    expect(tables.map((t) => t.label)).toEqual(["Keyword, semantic and hybrid compared"]);
    const tb = tables[0].table;
    expect(tb.caption.trim().length).toBeGreaterThan(5);
    expect(tb.cols).toHaveLength(4);
    expect(tb.rows).toHaveLength(5);
    for (const row of tb.rows) {
      expect(row).toHaveLength(tb.cols.length);
      for (const cell of row) expect(cell.trim().length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(tb)).not.toMatch(SLIDE_REF);
  });

  it("the last theory item is Remember, with five short points", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.formula).toBeUndefined();
  });
});

// Exam: marks and checks.
describe("exam: length, marks and checks", () => {
  // Old count from the research ledger: 6.2.1 had 3 problems; Important subjects add 2 (plan Task 5, 8, 10).
  const OLD_EXAM_COUNT = 3;

  it("6.2.1 is on the Important list, so the exam is the old count plus 2", () => {
    expect(isImportantSubject("u6-2-1")).toBe(true);
    expect(subject.exam).toHaveLength(OLD_EXAM_COUNT + 2);
  });

  it("each problem's part marks sum to its marks", () => {
    for (const p of subject.exam) {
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
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        expect(fill(pt.answer, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  // Expected keys and the typed answers a student would enter at 4 dp.
  const CHECKS = [
    { at: [0, 1], key: "exDots", typed: "3, 3, 0" },
    { at: [0, 2], key: "exCosines", typed: "0.9487, 0.7071, 0" },
    { at: [1, 0], key: "exAbDots", typed: "0.2823, -0.1441" },
    { at: [1, 1], key: "exAbCos", typed: "0.9968, -0.4311" },
    { at: [2, 1], key: "exWork", typed: "210" },
    { at: [2, 3], key: "exMem", typed: "16000, 2000, 8" },
    { at: [3, 1], key: "exRrf", typed: "0.0323, 0.0325, 0.0320", tol: 0.0001 },
    { at: [3, 2], key: "exBlend", typed: "0.7241, 0.7650, 0.1500", tol: 0.0001 },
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
      const tol = c.tol ?? 1e-3;
      const r = checkAnswer(c.typed, want, tol);
      expect(r.ok, `${c.key}: ${JSON.stringify(r.results)}`).toBe(true);
    }
  });

  it("a number moved by 0.01 fails every checked key, and a swapped pair fails the order-sensitive keys", () => {
    for (const c of CHECKS) {
      const want = flat(values[c.key]);
      const wrong = want.map((x, i) => (i === 0 ? x + 0.01 : x));
      expect(checkAnswer(wrong, want, c.tol ?? 1e-3).ok, c.key).toBe(false);
    }
    expect(checkAnswer("0.9487, 0.7071, 0", flat(values.exDots)).ok).toBe(false);
    expect(checkAnswer("0.7071, 0.9487, 0", flat(values.exCosines)).ok).toBe(false);
    expect(checkAnswer("-0.1441, 0.2823", flat(values.exAbDots)).ok).toBe(false);
    expect(checkAnswer("0.0325, 0.0323, 0.0320", flat(values.exRrf), 0.0001).ok).toBe(false);
  });

  it("the tolerance is tight on the RRF and blend keys: 0.0326 fails at 0.0001", () => {
    expect(checkAnswer("0.0326, 0.0325, 0.0320", flat(values.exRrf), 0.0001).ok).toBe(false);
    expect(checkAnswer("0.7242, 0.7650, 0.1500", flat(values.exBlend), 0.0001).ok).toBe(false);
  });

  it("the checker names the number that is off", () => {
    const r = checkAnswer("3, 3, 0.5", flat(values.exDots), 1e-3);
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, true, false]);
  });
});

describe("trainer: earn, marks and no Marks tail", () => {
  const tr = subject.trainer;

  it("five parts, each with an earn list whose '1 mark' clauses equal the part marks; marks total 10", () => {
    expect(tr.parts).toHaveLength(5);
    expect(tr.parts.reduce((s, p) => s + p.marks, 0)).toBe(tr.marks);
    expect(tr.marks).toBe(10);
    for (const p of tr.parts) {
      expect(typeof p.earn, p.name).toBe("string");
      const clauses = p.earn.match(/\b\d+ marks? for/g) ?? [];
      expect(clauses.length, p.name).toBe(p.marks);
    }
  });

  it("no trainer string has a Marks: tail left over from the old layout", () => {
    expect(JSON.stringify(tr)).not.toMatch(/Marks:/);
    for (const p of tr.parts) expect(p.answer, p.name).not.toMatch(/Marks:/);
  });

  it("the 1-mark parts Remember and Limits carry an authored earn (not an empty string)", () => {
    const keyword = tr.parts.find((p) => p.name === "Keyword, semantic and hybrid");
    const limits = tr.parts.find((p) => p.name === "Limits");
    expect(keyword.earn).toMatch(/^1 mark for keyword, semantic and hybrid/);
    expect(limits.earn).toMatch(/^1 mark for one limit/);
  });

  it("the trainer fills and renders with no leftover braces", () => {
    for (const p of tr.parts) {
      expect(() => fill(p.answer, values), p.name).not.toThrow();
      expect(() => fill(p.earn, values), p.name).not.toThrow();
    }
  });
});

describe("typed-literal guard (R38)", () => {
  // Every typed number of two or more digits, or with a decimal point, in theory, exam and trainer prose.
  // Minus sign normalised; {{placeholders}} removed. Single digits and marks/minutes are outside the rule.
  const PROSE = texts(subject)
    .filter((t) => t.key !== "formula" && t.key !== "tex" && t.key !== "figure")
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/−/g, "-"))
    .join("\n");

  // Expected printed form of each typed number, from closed forms.
  const fixed = (x, dp) => x.toFixed(dp);
  const EXPECT = {
    768: "768",
    "0.9968": fixed(cosF(A, B), 4),
    "-0.4311": fixed(cosF(A, CV), 4),
    "1.4142": fixed(SQ2, 4),
    "2.2361": fixed(SQ5, 4),
    "0.9487": fixed(COS[0], 4),
    "0.7071": fixed(COS[1], 4),
    60: "60",
    "15%": `${Math.round((TOY_SCANNED[0] / 60) * 100)}%`,
    "0.6": fixed(TOY_RECALL[0], 1),
    20: "20",
    "33%": `${Math.round((TOY_SCANNED[1] / 60) * 100)}%`,
    "1.0": fixed(TOY_RECALL[1], 1),
    "1,000,000": group(1e6),
    100: "100",
    "50,100": group(5 * (1e6 / 100) + 100),
    10: "10",
    "10,000,000": group(1e7),
    "30,720,000,000": group(1e7 * 768 * 4),
    "28.6": fixed(1e7 * 768 * 4 / 2 ** 30, 1),
    64: "64",
    "640,000,000": group(1e7 * 64),
    610: fixed(Math.round(640e6 / 2 ** 20), 0),
    48: String((4 * 768) / 64),
    // exam slide-vector prompt (typed at 2 dp)
    "0.12": fixed(0.12, 2),
    "-0.44": fixed(-0.44, 2),
    "0.08": fixed(0.08, 2),
    "0.31": fixed(0.31, 2),
    "0.10": fixed(0.1, 2),
    "-0.39": fixed(-0.39, 2),
    "0.11": fixed(0.11, 2),
    "0.29": fixed(0.29, 2),
    "-0.53": fixed(-0.53, 2),
    "0.18": fixed(0.18, 2),
    "-0.21": fixed(-0.21, 2),
    "0.05": fixed(0.05, 2),
  };
  // Metadata: marks and minutes on the exam and trainer headers, not computed values.
  const METADATA = new Set(["10", "18"]);

  const numbers = [...PROSE.matchAll(/(?<![\w.])-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?(?![\w])/g)]
    .map((x) => x[0])
    .filter((t) => t.includes(",") || t.includes(".") || t.includes("%") || t.replace("-", "").length >= 2);

  it("every typed number in the prose is in the closed-form table or is marks/minutes metadata", () => {
    expect(numbers.length).toBeGreaterThan(40);
    const unknown = [...new Set(numbers)].filter((x) => !(x in EXPECT) && !METADATA.has(x));
    expect(unknown, "typed numbers not in the table").toEqual([]);
  });

  it("every table entry equals the closed form at the digits it prints", () => {
    for (const [lit, want] of Object.entries(EXPECT)) expect(lit, lit).toBe(want);
  });

  it("every table entry still appears in the prose, so the table is not stale", () => {
    const found = new Set(numbers);
    for (const lit of Object.keys(EXPECT)) expect(found.has(lit), lit).toBe(true);
  });

  it("typed vectors and matrices in the prose equal the closed forms", () => {
    const vecs = [...PROSE.matchAll(/\[-?[\d.]+(?:, ?-?[\d.]+)*\]/g)].map((x) => x[0].replace(/ /g, ""));
    const VEC = {
      "[1,1]": "[1,1]",
      "[2,2]": "[2,2]",
      "[2,1]": "[2,1]",
      "[0,3]": "[0,3]",
      "[-1,1]": "[-1,1]",
      "[0.12,-0.44,0.08,0.31]": `[${A.map((x) => x.toFixed(2)).join(",")}]`,
      "[0.10,-0.39,0.11,0.29]": `[${B.map((x) => x.toFixed(2)).join(",")}]`,
      "[-0.53,0.18,-0.21,0.05]": `[${CV.map((x) => x.toFixed(2)).join(",")}]`,
      "[0.9487,0.7071,0]": `[${COS.map((x) => (x === 0 ? "0" : x.toFixed(4))).join(",")}]`,
      "[2.2361,3,1.4142]": `[${NORMS.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4))).join(",")}]`,
    };
    expect(vecs.length).toBeGreaterThan(5);
    for (const v of vecs) {
      expect(v in VEC, `unknown vector ${v}`).toBe(true);
      expect(VEC[v], v).toBe(v);
    }
  });

  it("the two retired wordings are gone: 1.43 GiB and 46 MiB are not printed", () => {
    expect(PROSE).not.toContain("1.43 GiB");
    expect(PROSE).not.toContain("46 MiB");
  });

  it("the R38 claims that the text does print are present: 0.9968 and -0.4311, 3 of the 5, 9 points (15%), 20 points (33%)", () => {
    expect(PROSE).toContain("0.9968");
    expect(PROSE).toContain("-0.4311");
    expect(PROSE).toContain("3 of the 5");
    expect(PROSE).toMatch(/9 points \(15%\)/);
    expect(PROSE).toMatch(/20 points \(33%\)/);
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

  it("no sentence claims a tolerance, a rounding gap or an 'off by' size (R40)", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|more than 0\.|less than 0\.|within 0\./i);
      }
    }
  });

  it("the Check and the exam never call the dot product a cosine", () => {
    const all = texts(subject).map((t) => t.s).join("\n");
    expect(all).not.toMatch(/dot product (is|gives) (the )?cosine/i);
  });
});

describe("content claims the text makes", () => {
  it("the output of the cosine is built from the lengths: the cosine divides the dot product by both lengths", () => {
    expect(fill(subject.check[2].why[1], { ...values, input: compute.input })).toContain("cosine = 4 / (2.2361 × 2.2361) = 0.8000");
  });

  it("chunks 1 and 2 have the same dot product 3 and different cosines 0.9487 and 0.7071", () => {
    expect(values.dots[0]).toBe(values.dots[1]);
    expect(values.cosines[0]).toBeGreaterThan(values.cosines[1]);
    expect(fill(subject.check[1].q, values)).toContain("the same dot product with the query (3)");
  });

  it("the worked-example distance and dot product are not confused: distance sqrt 2, dot 4", () => {
    expect(values.alt.distance).toBeCloseTo(SQ2, 12);
    expect(values.alt.dot).toBe(4);
  });
});

// Fixed: rounded lengths 0.5572 and 0.5082 give 0.9969, exact is 0.9968, so the answer does not print the rounded division.
describe("exam 1.1 printed cosine working", () => {
  it("the answer shows the exact cosine and never divides by the rounded lengths", () => {
    const ans = fill(subject.exam[1].parts[1].answer, values);
    expect(ans).toContain("= 0.9968");
    expect(ans).not.toContain("0.5572 × 0.5082");
  });

  it("the exact cosine is 0.9968 at 4 dp (the exact value the bind uses)", () => {
    expect(values.ab.cos.toFixed(4)).toBe("0.9968");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-2-1.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });

  it("registry loads { subject, bind } for u6-2-1 and wires its lazy figures", async () => {
    await expectRegistryWired("u6-2-1");
  });
});

// Mutants, hand-run on /tmp copies (each killed by a test above).
// M1 compute right option = dot / lenQ: compute option test.

// M2 compute options reversed: correct-index test.

// M3 rrf k 60 to 10: hybrid closed-form and exRrf.

// M4 placeholder {{f.hyb.rrf.0}} to literal 0.0323: typed-literal guard.

// M5 flatGiB toFixed(0): grouped counts and units test.

// M6 exMem reads PQ bytes: exam key test.

// M7 extra "1 mark:" clause in an exam answer: marks clause test.
