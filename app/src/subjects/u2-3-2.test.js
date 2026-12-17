// 2.3.2 TF-IDF: binding values re-derived from js/core/tfidf.js, content rules, exam checks, typed-literal guard, forbidden wording.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { idf, tfidf, tokenize } from "../../../js/core/tfidf.js";
import { subject } from "../../../js/units/u2/text/u2-3-2.js";
import { validateSubject, validateLegacy } from "../../../tests/content/validate.js";
import { SLIDE_REF, EXAM_REF, RAW_TEX } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-3-2.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const ix = (model, w) => model.vocab.indexOf(w);
const r4 = (x) => Math.round(x * 1e4) / 1e4;

// Visible prose: every string field except author notes (figure, data) and raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const ALT = { N: 5, DF: 2, count: 3, words: 12 }; // compute input: not the worked example

// Independent recomputation from the core, not from bind().
const worked = tfidf(["I like NLP", "I like AI", "AI is amazing"]);
const lecM = tfidf(["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."]);
const lecSk = tfidf(["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."], { variant: "sklearn" });
const varM = tfidf(["a b b", "a c", "a b c d"]);

describe("bind(subject): raw values re-derived from the core", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite and the bind output is non-trivial", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(120);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("worked example: N 3, vocab size 6, NLP column 2, df and idf rows", () => {
    expect(values.N).toBe(3);
    expect(values.V).toBe(6);
    expect(values.nlpCol).toBe(2);
    expect(values.df).toEqual([2, 2, 1, 2, 1, 1]);
    values.idf.forEach((x, j) => expect(x).toBeCloseTo(worked.idf[j], 9));
    expect(values.idf[2]).toBeCloseTo(Math.log10(3), 9);
    expect(values.idf[1]).toBeCloseTo(Math.log10(1.5), 9);
  });

  it("NLP in Doc 1: count 1, length 3, TF 1/3, DF 1, IDF log10(3), TF-IDF 0.1590", () => {
    expect(values.nlp).toMatchObject({ count: 1, len: 3, df: 1 });
    expect(values.nlp.tf).toBeCloseTo(1 / 3, 12);
    expect(values.nlp.idf).toBeCloseTo(Math.log10(3), 9);
    expect(values.nlp.w).toBeCloseTo((1 / 3) * Math.log10(3), 9);
    expect(r4(values.nlp.w)).toBe(0.159);
  });

  it("AI in Doc 3: DF 2, IDF log10(1.5), TF-IDF 0.0587; I and like in Doc 1 score 0.0587", () => {
    expect(values.ai3).toMatchObject({ count: 1, len: 3, df: 2 });
    expect(values.ai3.idf).toBeCloseTo(Math.log10(1.5), 9);
    expect(values.ai3.w).toBeCloseTo((1 / 3) * Math.log10(1.5), 9);
    expect(values.i1.w).toBeCloseTo(0.0587, 3);
    expect(values.amazing3.w).toBeCloseTo(0.159, 3);
  });

  it("intuition: changing has TF 0.2 and IDF log10(10)-free value from N = 3 docs (DF 1); AI in all 3 docs scores 0; slider N is 10", () => {
    expect(values.chg).toMatchObject({ count: 1, len: 5, df: 1 });
    expect(values.chg.tf).toBeCloseTo(0.2, 12);
    expect(values.chg.idf).toBeCloseTo(Math.log10(3), 9);
    expect(values.aiAll).toMatchObject({ len: 5, df: 3 });
    expect(values.aiAll.idf).toBe(0);
    expect(values.aiAll.w).toBe(0);
    expect(values.slider.N).toBe(10);
  });

  it("the slider the Intuition figure draws: N 10, starts at DF 1, IDF log10(10) = 1, TF-IDF 0.2 (one N on the page)", () => {
    expect(values.slider).toEqual({ N: 10, df: 1, idf: expect.closeTo(1, 12), w: expect.closeTo(0.2, 12) });
    expect(values.slider.idf).toBeCloseTo(Math.log10(values.slider.N / values.slider.df), 12);
    expect(values.slider.w).toBeCloseTo(values.chg.tf * values.slider.idf, 12);
  });

  it("the intuition text is written for the slider's N = 10, from bound values only: no three-document figures are left", () => {
    const text = subject.intuition.text;
    expect(text).toContain("{{slider.N}}");
    expect(text).toContain("{{f.slider.idf}}");
    expect(text).toContain("{{f.slider.w}}");
    expect(text).not.toMatch(/three short|second of three|aiAll|chg\.idf|chg\.w|chg\.df/);
    const out = fill(text, values);
    expect(out).toContain("a word that occurs 1 time in a 5-word document, so its TF is 0.2000.");
    expect(out).toContain("In a collection of 10 documents where only 1 contains it, its IDF is 1.0000 and its TF-IDF is 0.2000.");
    expect(out).not.toMatch(/0\.4771|0\.0954|\{\{|undefined|NaN/);
  });

  it("variation documents a b b / a c / a b c d: N 3, DF per word, IDF, and the three named TF-IDF cells", () => {
    expect(values.varN).toBe(3);
    expect(values.varDf).toEqual([3, 2, 2, 1]);
    values.varIdf.forEach((x, j) => expect(x).toBeCloseTo(varM.idf[j], 9));
    expect(values.varTf).toBeCloseTo(0.25, 12);
    expect(values.varB1.w).toBeCloseTo((2 / 3) * Math.log10(1.5), 9);
    expect(values.varB1.w).toBeCloseTo(0.1174, 4);
    expect(values.varD3Cell.w).toBeCloseTo(0.25 * Math.log10(3), 9);
    expect(values.varD3Cell.w).toBeCloseTo(0.1193, 4);
    expect(values.varA1.w).toBe(0);
    values.varD3.forEach((x, j) => expect(x).toBeCloseTo(varM.tfidf[2][j], 9));
  });

  it("five documents: IDF(cat) 0.2218 and IDF(the) 0.0969 in base 10; natural log 0.5108 and 0.2231", () => {
    expect(values.lec.N).toBe(5);
    expect(values.lec.catDf).toBe(3);
    expect(values.lec.theDf).toBe(4);
    expect(values.lec.cat).toBeCloseTo(Math.log10(5 / 3), 9);
    expect(values.lec.the).toBeCloseTo(Math.log10(5 / 4), 9);
    expect(values.lec.cat).toBeCloseTo(lecM.idf[ix(lecM, "cat")], 9);
    expect(values.lec.the).toBeCloseTo(lecM.idf[ix(lecM, "the")], 9);
    expect(values.lec.catLn).toBeCloseTo(Math.log(5 / 3), 9);
    expect(values.lec.theLn).toBeCloseTo(Math.log(5 / 4), 9);
    expect(r4(values.lec.cat)).toBe(0.2218);
    expect(r4(values.lec.the)).toBe(0.0969);
    expect(r4(values.lec.catLn)).toBe(0.5108);
    expect(r4(values.lec.theLn)).toBe(0.2231);
  });

  it("scikit-learn variant on the same corpus: IDF(the) 1.1823; first document sat 0.7525, cat 0.5040, the 0.4240; row length 1", () => {
    expect(values.lec.skThe).toBeCloseTo(lecSk.idf[ix(lecSk, "the")], 9);
    expect(r4(values.lec.skThe)).toBe(1.1823);
    expect(r4(values.lec.skSat)).toBe(0.7525);
    expect(r4(values.lec.skCat)).toBe(0.504);
    expect(r4(values.lec.skThe1)).toBe(0.424);
    expect(values.lec.skSat).toBeCloseTo(lecSk.tfidf[0][ix(lecSk, "sat")], 9);
    expect(values.lec.skLength).toBeCloseTo(1, 9);
  });

  it("old Check numbers: cat in 1 of 4 documents, count 2 in 10 words; big N 1000 DF 10", () => {
    expect(values.catQ).toMatchObject({ N: 4, df: 1, count: 2, len: 10 });
    expect(values.catQ.tf).toBeCloseTo(0.2, 12);
    expect(values.catQ.idf).toBeCloseTo(Math.log10(4), 9);
    expect(values.catQ.w).toBeCloseTo(0.2 * Math.log10(4), 9);
    expect(values.catQ.wOnce).toBeCloseTo(0.1 * Math.log10(4), 9);
    expect(values.big).toMatchObject({ N: 1000, df: 10 });
    expect(values.big.idf).toBeCloseTo(2, 9);
    expect(values.big.ratio).toBe(100);
    expect(values.big.logDf).toBeCloseTo(1, 9);
    expect(values.big.invRatio).toBeCloseTo(0.01, 12);
  });

  it("compute input is N 5, DF 2, count 3, words 12; right value 0.0995 is at index 1 of the options", () => {
    expect(compute.input).toEqual(ALT);
    const right = (ALT.count / ALT.words) * Math.log10(ALT.N / ALT.DF);
    expect(right).toBeCloseTo(0.0995, 4);
    expect(compute.options).toHaveLength(4);
    compute.options.forEach((n) => expect(Number.isFinite(n)).toBe(true));
    const expected = [
      (1 / ALT.words) * Math.log10(ALT.N / ALT.DF),
      right,
      (ALT.count / ALT.words) * Math.log(ALT.N / ALT.DF),
      (ALT.count / ALT.words) * (ALT.N / ALT.DF),
    ].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.0332", "0.0995", "0.2291", "0.6250"]);
    expect(subject.check[4].answer).toBe(1);
    expect(fmt(compute.options[subject.check[4].answer])).toBe("0.0995");
  });

  it("values.f holds 4-decimal strings for the printed numbers", () => {
    expect(values.f.nlp.tf).toBe("0.3333");
    expect(values.f.nlp.idf).toBe("0.4771");
    expect(values.f.nlp.w).toBe("0.1590");
    expect(values.f.ai3.idf).toBe("0.1761");
    expect(values.f.ai3.w).toBe("0.0587");
    expect(values.f.lec.skThe).toBe("1.1823");
    expect(values.f.lec.skSat).toBe("0.7525");
    expect(values.f.alt.tf).toBe("0.2500");
    expect(values.f.alt.w).toBe("0.0995");
  });

  it("every f leaf that is a number is a 4-decimal string (text arrays excluded)", () => {
    const { docs, vocab, varDocs, ...numeric } = values.f;
    expect(rawLeaves(numeric)).toHaveLength(0);
    const strings = strLeaves(numeric);
    expect(strings.length).toBeGreaterThan(60);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
    expect(docs).toHaveLength(3);
    expect(vocab).toHaveLength(6);
    expect(varDocs).toHaveLength(3);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is not much longer than the other three (at most 1.25 times their mean, filled)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const opts = q.options.map((o) => fill(o, vals).length);
      const others = opts.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(opts[q.answer] / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.N\}\}/);
  });

  it("the compute question's explanations use the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[1], vals)).toContain("3 / 12 = 0.2500");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.0995");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.2291");
    expect(fill(subject.check[4].why[0], vals)).toContain("0.0332");
  });

  it("the worked-example calc fills: NLP TF 1 / 3, IDF log10 of 3 over 1, TF-IDF 0.1590", () => {
    const calc = (k) => fill(subject.workItOut.steps[k].calc, values);
    expect(calc(1)).toContain("= 0.3333");
    expect(calc(3)).toContain("= 0.4771");
    expect(calc(4)).toContain("0.3333 × 0.4771 = 0.1590");
    expect(calc(5)).toContain("= 0.0587");
  });

  it("seeIt has six captions and workItOut has six calc steps", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("the intuition text fills with the live numbers of the slider's collection (N = 10, DF 1)", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("its TF is 0.2000");
    expect(out).toContain("its IDF is 1.0000 and its TF-IDF is 0.2000");
    expect(out).toContain("only 1 contains it");
    expect(out).toContain("If all 10 contain it");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(80);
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
    expect(maths).toBe(32 + symbolCount(subject)); // maths pieces in this subject (24 + question 4 + step formulas 4); a count change means prose moved, so re-check it
  });

  it("the intuition note and checks do not use a raw TeX leak or the forbidden class-material wording (SLIDE_REF, EXAM_REF, RAW_TEX)", () => {
    const visible = [];
    for (const t of texts(subject)) visible.push(fill(t.s, t.path.startsWith("s.check.4.") ? { ...values, input: compute.input } : values));
    for (const s of visible) {
      expect(s, s).not.toMatch(SLIDE_REF);
      expect(s, s).not.toMatch(EXAM_REF);
    }
    for (const s of visible) {
      if (!/\$[^$]*\$/.test(s)) expect(s, s).not.toMatch(RAW_TEX);
    }
  });
});

describe("exam checks", () => {
  // Expected key per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "nlp1Chain"],
    ["0.2", "ai3Chain"],
    ["1.0", "varIdf"],
    ["1.1", "varCells"],
    ["2.0", "catThe"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the five numeric parts carry the expected keys and their answer counts", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
    expect(flat(values.nlp1Chain)).toHaveLength(3);
    expect(flat(values.ai3Chain)).toHaveLength(3);
    expect(flat(values.varIdf)).toHaveLength(4);
    expect(flat(values.varCells)).toHaveLength(3);
    expect(flat(values.catThe)).toHaveLength(2);
  });

  it("each expected key matches the independent core recomputation", () => {
    expect(values.nlp1Chain[0]).toBeCloseTo(1 / 3, 9);
    expect(values.nlp1Chain[1]).toBeCloseTo(Math.log10(3), 9);
    expect(values.nlp1Chain[2]).toBeCloseTo((1 / 3) * Math.log10(3), 9);
    expect(values.ai3Chain[1]).toBeCloseTo(Math.log10(1.5), 9);
    expect(values.varIdf[0]).toBeCloseTo(0, 12);
    expect(values.varIdf[1]).toBeCloseTo(Math.log10(1.5), 9);
    expect(values.varIdf[3]).toBeCloseTo(Math.log10(3), 9);
    expect(values.varCells[0]).toBeCloseTo((2 / 3) * Math.log10(1.5), 9);
    expect(values.varCells[1]).toBeCloseTo(0.25 * Math.log10(3), 9);
    expect(values.varCells[2]).toBe(0);
    expect(values.catThe[0]).toBeCloseTo(Math.log10(5 / 3), 9);
    expect(values.catThe[1]).toBeCloseTo(Math.log10(5 / 4), 9);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every numeric part; one wrong value fails each", () => {
    const TYPED = {
      nlp1Chain: "0.3333, 0.4771, 0.1590",
      ai3Chain: "0.3333, 0.1761, 0.0587",
      varIdf: "0, 0.1761, 0.1761, 0.4771",
      varCells: "0.1174, 0.1193, 0",
      catThe: "0.2218, 0.0969",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
      const bad = TYPED[key].replace(/^[^,]+/, "9.9999");
      expect(checkAnswer(bad, flat(at(values, key)), tolOf(x)).ok, key).toBe(false);
    }
  });

  it("the ai3 TF-IDF typed as 0.0587 passes and 0.0597 (a one-digit slip) fails at the default tolerance", () => {
    const want = flat(values.ai3Chain);
    expect(checkAnswer("0.3333, 0.1761, 0.0587", want).ok).toBe(true);
    expect(checkAnswer("0.3333, 0.1761, 0.0597", want).ok).toBe(false);
  });

  it("a wrong count is named, and a wrong IDF order is rejected", () => {
    expect(checkAnswer("0.3333, 0.4771", flat(values.nlp1Chain))).toMatchObject({ ok: false, error: "Expected 3 numbers, got 2." });
    expect(checkAnswer("0.4771, 0.3333, 0.1590", flat(values.nlp1Chain)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const s = subject.exam[0].parts[1].check.steps;
    expect(fill(s[0], values)).toBe("TF = 1 / 3 = 0.3333.");
    expect(fill(s[1], values)).toBe("NLP is in 1 of 3 documents, so IDF = log10(3 / 1) = 0.4771.");
    expect(fill(s[2], values)).toBe("Multiply: 0.3333 × 0.4771 = 0.1590.");
  });
});

// Every decimal typed in the prose, with the value it must match at the digits it prints.
// Bound values (paths) or computed values (value) from the core; dp = digits after the point.
const TYPED = [
  ["0.3333", ["nlp.tf", "ai3.tf"], 4],
  ["0.4771", ["nlp.idf"], 4],
  ["0.1590", ["nlp.w", "amazing3.w"], 4],
  ["0.0587", ["ai3.w", "i1.w"], 4],
  ["0.1761", ["ai3.idf", "varIdf.1", "varIdf.2"], 4],
  ["0.2218", ["lec.cat"], 4],
  ["0.0969", ["lec.the"], 4],
  ["0.5108", ["lec.catLn"], 4],
  ["0.2231", ["lec.theLn"], 4],
  ["1.1823", ["lec.skThe"], 4],
  ["0.7525", ["lec.skSat"], 4],
  ["0.5040", ["lec.skCat"], 4],
  ["0.4240", ["lec.skThe1"], 4],
  ["0.1174", ["varB1.w"], 4],
  ["0.1193", ["varD3Cell.w"], 4],
  ["0.6667", ["__two_thirds"], 4],
  ["0.25", ["varTf"], 2],
  ["1.5", ["__n_over_ai3df"], 1],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const computed = { __two_thirds: 2 / 3, __n_over_ai3df: values.N / values.ai3.df };
  const lookup = (p) => (p in computed ? computed[p] : at(values, p));
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound or core value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.includes(".") ? lit.split(".")[1].length : 0;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => lookup(p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => lookup(p).toFixed(dp)).join("/")}`).toBe(true);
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

  it("the reworded claims: the new pitfall sentence is present; the false 0.3015 / 0.6030 claim and the 0.4240 misattribution are absent from it", () => {
    const all = prose.map((t) => t.s).join("\n");
    expect(all).toContain("For the first document of that corpus, The cat sat., its defaults give sat 0.7525, cat 0.5040 and the 0.4240.");
    expect(all).not.toContain("0.3015 for most words");
    expect(all).not.toContain("0.6030 for the");
    expect(all).not.toMatch(/0\.6030/);
  });

  it("the reworded IDF point (theory[1] points[2]) says N over DF; the vague 'how many times fewer' wording is absent", () => {
    const p = subject.theory[1].points[2];
    expect(p).toContain("the log of N over DF");
    expect(p).toContain("grows as fewer documents contain the word");
    expect(p).not.toContain("how many times fewer");
  });

  it("the named sentence in theory[1] pitfall 1 counts the full stop: TF(the) 2/6 becomes 2/7", () => {
    const text = subject.theory[1].pitfalls[1].text;
    expect(text).toContain('"the cat sat on the mat."');
    expect(text).toContain("from 2/6 to 2/7");
    expect(tokenize("the cat sat on the mat.")).toHaveLength(6);
    expect(tokenize("the cat sat on the mat.", { punct: true })).toHaveLength(7);
    expect(2 / 6).not.toBeCloseTo(2 / 7, 3);
  });

  it("integer literals in the prose: N = 3 documents and the 5-document corpus, IDF of the single-document word", () => {
    expect(joined).toContain("N = 3");
    expect(values.lec.N).toBe(5);
    expect(idf([1], 3)[0]).toBeCloseTo(Math.log10(3), 9);
  });

  it("no sentence claims a tolerance or a rounding gap", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-3-2.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-3-2.js");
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
