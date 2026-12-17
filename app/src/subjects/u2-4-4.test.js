// 2.4.4 GloVe: binding values (independent recompute), compute question, content rules, typed-literal guard, forbidden wording.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { cooccurrence, tokenize } from "../../../js/core/embeddings.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u2/text/u2-4-4.js";
import { RAW_TEX, EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u2-4-4.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain JS, not js/core): GloVe counts, distance d adds 1/d (or 1 with no decay), both directions.
const tok = (t) => t.toLowerCase().split(/\s+/).filter(Boolean);
function refCounts(sents, window, decay = true) {
  const X = new Map();
  const add = (a, b, v) => X.set(`${a}|${b}`, (X.get(`${a}|${b}`) ?? 0) + v);
  for (const s of sents) {
    for (let i = 0; i < s.length; i++)
      for (let j = i + 1; j < s.length && j - i <= window; j++) {
        const v = decay ? 1 / (j - i) : 1;
        add(s[i], s[j], v);
        add(s[j], s[i], v);
      }
  }
  return (a, b) => X.get(`${a}|${b}`) ?? 0;
}
const SENTS = ["It is a nice evening", "Good Evening", "Is it a nice evening"].map(tok);
const refX = refCounts(SENTS, 4);
const ALT_SENTS = ["We drank hot green tea", "We drank tea"].map(tok);
const refAlt = refCounts(ALT_SENTS, 4);
const refShare = (sent, a, b) => {
  const i = sent.indexOf(a);
  const j = sent.indexOf(b);
  return i < 0 || j < 0 ? 0 : 1 / Math.abs(i - j);
};
const refF = (x) => (x <= 0 ? 0 : x < 100 ? (x / 100) ** 0.75 : 1);

// Every string the app fills or renders, with its path. "figure" and "data" are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const ALT = { sentence1: "We drank hot green tea", sentence2: "We drank tea", window: 4, word1: "we", word2: "tea" };

describe("bind(subject): values re-derived from the reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are not counted as numbers", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(15);
  });

  it("the matrix row for it at window 4 matches the reference: is 2, a 1.5, nice 5/6, evening 7/12", () => {
    expect(values.window).toBe(4);
    expect(values.nSent).toBe(3);
    expect(values.isIt).toBeCloseTo(refX("is", "it"), 12);
    expect(values.aIt).toBeCloseTo(refX("a", "it"), 12);
    expect(values.niceIt).toBeCloseTo(refX("nice", "it"), 12);
    expect(values.eveningIt).toBeCloseTo(refX("evening", "it"), 12);
    expect(values.isIt).toBe(2);
    expect(values.aIt).toBe(1.5);
    expect(values.niceIt).toBeCloseTo(5 / 6, 12);
    expect(values.eveningIt).toBeCloseTo(7 / 12, 12);
    expect(values.itRow).toHaveLength(4);
  });

  it("the co-occurrence matrix is symmetric and matches the reference cell by cell", () => {
    const words = values.words;
    expect(words).toEqual(["it", "is", "a", "nice", "evening", "good"]);
    for (const a of words) for (const b of words) {
      expect(values.X[words.indexOf(a)][words.indexOf(b)], `${a},${b}`).toBeCloseTo(refX(a, b), 9);
      expect(values.X[words.indexOf(a)][words.indexOf(b)]).toBeCloseTo(values.X[words.indexOf(b)][words.indexOf(a)], 12);
    }
  });

  it("worked cell evening and it: places, gaps 4, none, 3; shares 1/4, 0, 1/3; X 7/12; f = (X/100)^0.75", () => {
    expect(values.wa).toBe("evening");
    expect(values.wb).toBe("it");
    expect(values.spots).toEqual([
      { a: 5, b: 1 },
      { a: 2, b: 0 },
      { a: 5, b: 2 },
    ]);
    expect(values.gap).toEqual([4, 0, 3]);
    values.part.forEach((p, i) => expect(p).toBeCloseTo(refShare(SENTS[i], "evening", "it"), 12));
    expect(values.part[0]).toBeCloseTo(0.25, 12);
    expect(values.part[1]).toBe(0);
    expect(values.part[2]).toBeCloseTo(1 / 3, 12);
    expect(values.xCell).toBeCloseTo(refX("evening", "it"), 12);
    expect(values.xCell).toBeCloseTo(7 / 12, 12);
    expect(values.xMax).toBe(100);
    expect(values.alpha).toBe(0.75);
    expect(values.fCell).toBeCloseTo(refF(values.xCell), 9);
    expect(values.fCell).toBeCloseTo((7 / 12 / 100) ** 0.75, 9);
  });

  it("'a and it' question: gaps 2, none, 1; shares 1/2, 0, 1; plain count 2; closest-only 1; 1/(d+1) total 5/6", () => {
    expect(values.aGap).toEqual([2, 0, 1]);
    expect(values.aParts).toEqual([0.5, 0, 1]);
    expect(values.aItPlain).toBe(refCounts(SENTS, 4, false)("a", "it"));
    expect(values.aItPlain).toBe(2);
    expect(values.aItMax).toBe(1);
    expect(values.aItOffset).toBeCloseTo(1 / 3 + 1 / 2, 12);
  });

  it("compute example (we, tea, window 4, two sentences): shares 1/4 and 1/2, X 3/4, plain 2, average 3/8, 1/(d+1) total 8/15", () => {
    expect(values.alt.gap).toEqual([4, 2]);
    expect(values.alt.part[0]).toBeCloseTo(0.25, 12);
    expect(values.alt.part[1]).toBeCloseTo(0.5, 12);
    expect(values.alt.x).toBeCloseTo(refAlt("we", "tea"), 12);
    expect(values.alt.x).toBeCloseTo(0.75, 12);
    expect(values.alt.noDecay).toBe(2);
    expect(values.alt.average).toBeCloseTo(0.375, 12);
    expect(values.alt.offset).toBeCloseTo(1 / 5 + 1 / 3, 12);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the worked numbers", () => {
    expect(values.f.aIt).toBe("1.5000");
    expect(values.f.part).toEqual(["0.2500", "0.0000", "0.3333"]);
    expect(values.f.xCell).toBe("0.5833");
    expect(values.f.fCell).toBe("0.0211");
    expect(values.f.alt.x).toBe("0.7500");
    expect(values.f.alt.average).toBe("0.3750");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    // Documented raw strings (words, sentences, wa, wb) pass through fmtTree unchanged: skipped here.
    const { sentences, words, wa, wb, ...numeric } = values.f;
    const strings = strLeaves(numeric);
    expect(strings.length).toBeGreaterThan(15);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|∞/);
  });

  it("values.s holds the joined sentences, the gap list and the share list as display strings", () => {
    expect(values.s.sent).toEqual(["it is a nice evening", "good evening", "is it a nice evening"]);
    expect(values.s.gaps).toBe("4, none, 3");
    expect(values.s.parts).toBe("0.2500, 0.0000, 0.3333"); // every share at 4 dp, the empty sentence too
  });

  it("compute input is the alternative example and options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options: the reference right value 3/4 and three named mistakes, sorted ascending", () => {
    const expected = [
      refAlt("we", "tea"), // right: shares added
      1 / 5 + 1 / 3, // 1/(d+1)
      0.375, // average
      refCounts(ALT_SENTS, 4, false)("we", "tea"), // no decay
    ].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options).toEqual([0.375, expect.closeTo(8 / 15, 9), 0.75, 2]);
  });

  it("compute options are distinct at 4 decimals and the right value 0.7500 appears exactly once, at the check's answer index", () => {
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.7500")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.7500");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answer indices", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 0, 3, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each correct option carries the right content (checked by meaning, not position)", () => {
    expect(subject.check[0].options[1]).toMatch(/counts every word pair/);
    expect(subject.check[1].options[2]).toMatch(/1\/2 for a pair two apart/);
    expect(subject.check[2].options[0]).toMatch(/Rare counts are noisy/);
    expect(subject.check[3].options[3]).toMatch(/natural log of the count/);
    expect(subject.check[4].options[2]).toMatch(/shares 1\/d added/);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.sentence1\}\}/);
  });

  it("option lengths: the correct option is at most 1.25 times the mean length of the other three", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, k) => k !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len[q.answer] / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("each distractor's number differs from the right value (no two options print the same number)", () => {
    const lead = (s) => {
      const m = /^(-?\d+\.\d{4})/.exec(s);
      return m ? m[1] : null;
    };
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const nums = q.options.map((o) => lead(fill(o, vals))).filter(Boolean);
      expect(new Set(nums).size, `check ${i} ${nums}`).toBe(nums.length);
    });
  });

  it("the compute question's explanations use the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[2], vals)).toContain("0.7500");
    expect(fill(subject.check[4].why[2], vals)).toContain("the distances are 4 and 2");
    expect(fill(subject.check[4].why[0], vals)).toContain("0.3750");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.5333");
    expect(fill(subject.check[4].why[3], vals)).toContain("2");
  });

  it("workItOut has five steps and seeIt has eight captions (cell build, then the objective term); the calc fills the worked numbers", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(8);
    const calc1 = fill(subject.workItOut.steps[1].calc, values);
    expect(calc1).toContain("add 1/4 = 0.2500");
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("0.2500 + 0.3333 = 0.5833");
    const calc4 = fill(subject.workItOut.steps[4].calc, values);
    expect(calc4).toContain("= 0.0211");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    // Two theory formulas plus the one $...$ in check question 3, then the Work it out additions:
    // four step formulas, four $...$ in the question and two in the first step's calc.
    expect(maths).toBe(3 + symbolCount(subject) + 4 + 4 + 2);
  });

  it("the theory formula for X_ij keeps the 1/d weight and the objective keeps the 100 cutoff and power 0.75", () => {
    const f1 = subject.theory[1].formula;
    const f3 = subject.theory[3].formula;
    expect(f1).toContain("\\dfrac{1}{d}");
    expect(f3).toContain("(x/100)^{0.75}");
    expect(f3).toContain("1\\bigr)");
  });
});

// Every decimal typed in the prose, with the bound value and digits it must match. Sign is part of the literal.
const TYPED = [
  ["0.8333", ["niceIt"], 4],
  ["0.5833", ["eveningIt"], 4],
  ["1.5", ["aIt"], 1],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => !t.path.startsWith("s.check"));
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => values[p].toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => values[p].toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("integer and fraction literals in the prose match their bound values: window 4, cutoff 100, 1 + 1 = 2, 1/2 and 1/3", () => {
    expect(values.window).toBe(4);
    expect(joined).toContain("window 4");
    expect(joined).toContain("1 + 1 = 2");
    expect(values.isIt).toBe(2);
    expect(joined).toContain("such as 100");
    expect(values.xMax).toBe(100);
    expect(joined).toContain("1/2");
    expect(joined).toContain("1/3");
    expect(values.gap).toContain(3);
    expect(values.aGap).toContain(2);
  });

  it("the worked-row sentence 'one or two' and 'three or four' match the distances a and evening sit at", () => {
    const aDist = values.aGap.filter((g) => g > 0);
    expect(aDist.every((g) => g === 1 || g === 2)).toBe(true);
    const evDist = values.gap.filter((g) => g > 0);
    expect(evDist.every((g) => g === 3 || g === 4)).toBe(true);
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("Check Q2 options print the raw whole numbers", () => {
  it("the first two options start with the integers 2 and 1, not 2.0000 and 1.0000", () => {
    const opts = subject.check[1].options.map((o) => fill(o, values));
    expect(opts[0]).toBe("2: each sentence adds 1, whatever the distance is");
    expect(opts[1]).toBe("1: only the closest pair counts, and it adds just 1");
    expect(opts[2]).toBe("1.5000: 1/2 for a pair two apart, plus 1 when adjacent");
  });
});

describe("corrected claims (R40): new wording present, false wording absent", () => {
  it("theory[1] pitfall 0 says a whole-number matrix can come from no decay, a window of 1 or short sentences", () => {
    const text = subject.theory[1].pitfalls[0].text;
    expect(text).toContain("A matrix of whole numbers can come from no decay (every pair adds 1), from a window of 1, or from short sentences.");
    expect(text).not.toMatch(/whole numbers means/);
    expect(text).not.toContain("uses window 1 with no decay");
  });

  it("theory[4] point 1 no longer says FastText is partly global", () => {
    expect(subject.theory[4].points[1]).toBe("Only GloVe is built on global counts; Word2Vec and FastText learn from local windows.");
    expect(JSON.stringify(subject)).not.toContain("FastText partly");
  });

  it("both sources of a whole-number matrix are real: no decay gives whole cells, window 1 gives whole cells, decay at window 4 does not", () => {
    const cells = (sents, window, decay) => {
      const out = [];
      const words = [...new Set(sents.flat())];
      const f = refCounts(sents, window, decay);
      for (const a of words) for (const b of words) out.push(f(a, b));
      return out;
    };
    expect(cells(SENTS, 4, false).every(Number.isInteger)).toBe(true);
    expect(cells(SENTS, 1, true).every(Number.isInteger)).toBe(true);
    expect(cells(SENTS, 4, true).every(Number.isInteger)).toBe(false);
  });

  it("a two-word sentence at window 4 with decay is also all whole, which is why the pitfall says 'can come from'", () => {
    expect(refCounts([["a", "b"]], 4, true)("a", "b")).toBe(1);
  });
});

describe("forbidden wording (tests/lib/patterns.js)", () => {
  it("no visible subject string matches SLIDE_REF, EXAM_REF or RAW_TEX once filled", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
      // Rendered $...$ pairs are valid; only a lone $ touching \ _ or ^ (unrendered TeX) is a leak.
      if (t.key !== "formula" && t.key !== "tex") expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(RAW_TEX);
    }
  });

  it("the bind display strings and the figure sources carry no SLIDE_REF wording", () => {
    for (const s of [...strLeaves(values.f), ...strLeaves(values.s)]) expect(s).not.toMatch(SLIDE_REF);
    for (const rel of ["app/src/figures/u2/u2-4-4-intuition.jsx", "app/src/figures/u2/u2-4-4-see.jsx"]) {
      expect(src(rel)).not.toMatch(SLIDE_REF);
    }
  });
});

// Exam (restored): 10 marks, one numeric check (itRow). Expected values recomputed here (plain JS + js/core cooccurrence), not read from bind.
describe("exam (restored): GloVe co-occurrence weights", () => {
  const exam = subject.exam;
  const parts = exam[0].parts;
  const checked = parts.filter((p) => p.check);
  const examTexts = () => texts(subject).filter((t) => t.path.startsWith("s.exam"));
  const cells = subject.data.cells;
  const sentences = subject.data.text.map((t) => tok(t));
  // Plain reference: 1/d for each sentence holding both words, d = position gap, pairs within window 4.
  const share = (s, a, b) => {
    const i = s.indexOf(a);
    const j = s.indexOf(b);
    if (i < 0 || j < 0) return 0;
    const d = Math.abs(i - j);
    return d <= 4 ? 1 / d : 0;
  };
  const refRow = cells.map(([a, b]) => sentences.reduce((t, s) => t + share(s, a, b), 0));
  const core = cooccurrence(subject.data.text.map((t) => tokenize(t)[0]), 4);
  const coreRow = cells.map(([a, b]) => core.X[core.words.indexOf(a)][core.words.indexOf(b)]);
  const typedDigits = (s) =>
    s
      .replace(/\{\{[^}]*\}\}/g, " ")
      .replace(/\$[^$]*\$/g, " ")
      .replace(/\(\d+ marks?\)/g, " ")
      .replace(/\(\d+ numbers?\)/g, " ");

  it("marks: prompt says 10 and the one part carries 10 (the old total)", () => {
    expect(exam[0].prompt).toMatch(/\(10 marks\)/);
    expect(parts.map((p) => p.marks)).toEqual([10]);
  });

  it("every exam string fills with bind values: no throw, no NaN, undefined or leftover braces", () => {
    const all = examTexts();
    expect(all.length).toBeGreaterThan(5);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/NaN|undefined|\{\{/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("independent recompute: it row is [2, 1.5, 0.8333, 0.5833] by plain reference and by js/core cooccurrence at window 4", () => {
    expect(refRow).toHaveLength(4);
    refRow.forEach((x, i) => expect(x).toBeCloseTo([2, 1.5, 0.8333, 0.5833][i], 4));
    refRow.forEach((x, i) => expect(coreRow[i]).toBeCloseTo(x, 9));
  });

  it("the check expectedKey itRow is finite, equals the independent recompute, and checkAnswer accepts it and rejects a changed value", () => {
    expect(checked.map((p) => p.check.expectedKey)).toEqual(["itRow"]);
    const got = [].concat(values.itRow).flat();
    expect(got.every(Number.isFinite)).toBe(true);
    got.forEach((x, i) => expect(x).toBeCloseTo(refRow[i], 9));
    expect(checkAnswer(refRow.join(", "), refRow).ok).toBe(true);
    expect(checkAnswer("2, 1.5, 0.8333, 0.6", refRow).ok).toBe(false);
  });

  it("multi-value checker: 4 numbers in order are accepted, 3 numbers are rejected by count", () => {
    expect(checkAnswer("2, 1.5, 0.8333, 0.5833", refRow).ok).toBe(true);
    expect(checkAnswer("2, 1.5, 0.8333", refRow).ok).toBe(false);
  });

  it("typed-literal guard: filled answer quotes the per-sentence sums and the bound totals", () => {
    const a = fill(parts[0].answer, values);
    expect(a).toContain("(is, it): 1/1 + 1/1 = 2.");
    expect(a).toContain("(a, it): 1/2 + 1/1 = 1.5.");
    expect(a).toContain("(nice, it): 1/3 + 1/2 = 0.8333.");
    expect(a).toContain("(evening, it): 1/4 + 1/3 = 0.5833.");
    expect(fill(parts[0].ask, values)).toContain("With a window of 4, compute X for the pairs (is, it), (a, it), (nice, it), (evening, it).");
  });

  it("typed digits are placeholders; the literals left are the index base 0 and the 1 of 1/d", () => {
    const hits = [];
    for (const t of examTexts()) for (const m of typedDigits(t.s).matchAll(/\d+(?:\.\d+)?/g)) hits.push(`${t.path}: ${m[0]}`);
    expect(hits.filter((h) => !/: (0|1)$/.test(h))).toEqual([]);
  });

  it("part labels and check steps are plain words and fill cleanly", () => {
    for (const p of checked) {
      expect(p.check.label).not.toMatch(/[{}$\\_^]/);
      for (const st of p.check.steps) expect(fill(st, values)).not.toMatch(/\{\{|NaN|undefined/);
    }
  });

  it("exam text carries no slide, lecture, class-material or sample-exam wording", () => {
    const hits = examTexts().filter((t) => SLIDE_REF.test(fill(t.s, values)) || EXAM_REF.test(fill(t.s, values)));
    expect(hits.map((t) => t.path)).toEqual([]);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-4-4.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-4-4.js");
    const { computeLabelErrors, labelOf } = await import("../../../js/shared/compute-labels.js");
    const { compute: c } = bindLabels(subj);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    expect(computeLabelErrors(c)).toEqual([]);
    for (const k of Object.keys(c.input)) {
      expect(labelOf(c, k)).toBe(c.labels[k]);
      expect(c.labels[k]).toMatch(/^[A-Za-z0-9, -]+$/);
    }
  });
});

describe("bind(subject): the worked objective term (See-it)", () => {
  // Independent recompute with plain arithmetic, not js/core.
  const g = values.glove;
  const refDot = g.wi[0] * g.wj[0] + g.wi[1] * g.wj[1];
  const refPred = refDot + g.bi + g.bj;
  const logX = Math.log(refX("evening", "it"));

  it("the prediction is the dot product plus the two biases, the target is ln X of the worked cell", () => {
    expect(g.dot).toBeCloseTo(refDot, 12);
    expect(g.pred).toBeCloseTo(refPred, 12);
    expect(g.logX).toBeCloseTo(logX, 12);
    expect(g.logX).toBeCloseTo(Math.log(7 / 12), 12);
  });

  it("error, square and pair loss follow the formula, and the loss matches the core gloveTerm", () => {
    expect(g.err).toBeCloseTo(refPred - logX, 12);
    expect(g.sq).toBeCloseTo((refPred - logX) ** 2, 12);
    expect(g.f).toBeCloseTo(refF(7 / 12), 12);
    expect(g.term).toBeCloseTo(refF(7 / 12) * (refPred - logX) ** 2, 12);
  });

  it("every objective number is finite and has a 4-dp display string", () => {
    for (const k of ["dot", "pred", "logX", "err", "sq", "f", "term", "bi", "bj"]) {
      expect(Number.isFinite(g[k]), k).toBe(true);
      expect(values.f.glove[k], k).toMatch(/^-?\d+\.\d{4}$/);
    }
    expect(values.f.glove.wi).toHaveLength(2);
    expect(values.f.glove.wj).toHaveLength(2);
  });
});
