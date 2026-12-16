// 2.2.2 MLE bigrams: binding values re-derived by plain counting, content rules, exam checks, typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-2-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-2-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain loops over the corpus sentences, no js/core.
const corp = Object.fromEntries(subject.data.corpora.map((c) => [c.id, c]));
const toks = (s, boundary) => {
  const w = s.toLowerCase().split(/\s+/);
  return boundary ? ["<s>", ...w, "</s>"] : w;
};
function count(sents, boundary) {
  const bi = new Map();
  const ctx = new Map(); // pairs starting with w
  const uni = new Map();
  let n = 0;
  for (const s of sents) {
    const t = toks(s, boundary);
    n += t.length;
    for (const w of t) uni.set(w, (uni.get(w) ?? 0) + 1);
    for (let i = 0; i + 1 < t.length; i += 1) {
      const k = `${t[i]} ${t[i + 1]}`;
      bi.set(k, (bi.get(k) ?? 0) + 1);
      ctx.set(t[i], (ctx.get(t[i]) ?? 0) + 1);
    }
  }
  return { bi, ctx, uni, n };
}
const g = (m, k) => m.get(k) ?? 0;
const L = (x) => x.toLowerCase();
const DISPLAY = { i: "I", nlp: "NLP", python: "Python", you: "You", ai: "AI" };
const disp = (w) => DISPLAY[w] ?? w;

const E1 = count(corp.ex11.sentences, false);
const EX = count(corp.exam.sentences, true);
const TG = count(corp.trigram.sentences, false);
const ALT_IN = { corpus: ["the cat sat", "the cat ran", "the dog sat", "a cat sat"], history: "cat", next: "sat" };

const bound = bind(subject);
const { values, compute } = bound;
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.
// Fill with the compute input for check 4, as Check does.
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: compute.input } : values);

describe("bind(subject): raw values re-derived by counting", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves (f, g, s) are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(150);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(20);
  });

  it("worked example 1: sentences, words, vocabulary, like totals and shares", () => {
    expect(values.sentenceCount).toBe(corp.ex11.sentences.length);
    expect(values.sentenceCount).toBe(5);
    expect(values.wordTotal).toBe(E1.n);
    expect(values.wordTotal).toBe(15);
    expect(values.vocabSize).toBe(E1.uni.size);
    expect(values.vocabSize).toBe(7);
    expect(values.likeTotal).toBe(g(E1.ctx, "like"));
    expect(values.likeTotal).toBe(4);
    expect(values.likeCounts).toEqual(["nlp", "python", "coffee"].map((w) => g(E1.bi, `like ${w}`)));
    expect(values.likeCounts).toEqual([1, 1, 2]);
    const likeProbs = values.likeCounts.map((c) => c / 4);
    values.likeProbs.forEach((p, i) => expect(p).toBeCloseTo(likeProbs[i], 12));
    expect(values.likeSum).toBeCloseTo(1, 12);
    // Exam order: coffee, Python, NLP.
    [0.5, 0.25, 0.25].forEach((x, i) => expect(values.likeAsked[i]).toBeCloseTo(x, 12));
    expect(values.coffeeTotal).toBe(g(E1.uni, "coffee"));
    expect(values.coffeeOverWords).toBeCloseTo(2 / 15, 12);
  });

  it("worked example 1: I row, reverse probability, follower counts and start index", () => {
    expect(values.iRow[0]).toBeCloseTo(g(E1.bi, "i like") / g(E1.ctx, "i"), 12);
    expect(values.iRow[1]).toBeCloseTo(g(E1.bi, "i love") / g(E1.ctx, "i"), 12);
    expect(values.iRow).toEqual([0.75, 0.25].map((x) => expect.closeTo(x, 12)));
    expect(values.iLike).toBe(3);
    expect(values.iTotal).toBe(4);
    expect(values.reverseProb).toBe(0); // P(I | like): like I never occurs
    expect(values.likeFollowers).toBe([...E1.uni.keys()].filter((w) => g(E1.bi, `like ${w}`) > 0).length);
    expect(values.likeFollowers).toBe(3);
    expect(values.iFollowers).toBe(2);
    expect(values.startIdx).toBe(1);
  });

  it("the vocabulary order and display casing match the corpus (first-seen order)", () => {
    const vocab = [...E1.uni.keys()];
    expect(values.s.vocab).toEqual(vocab.map(disp));
    expect(values.s.vocab).toEqual(["I", "like", "NLP", "Python", "coffee", "love", "You"]);
    expect(values.vocabSize).toBe(values.s.vocab.length);
  });

  it("table: context counts and count / probability rows, in vocabulary order; zero-context rows are all zeros", () => {
    const V = values.s.vocab.map(L);
    expect(values.tableCtx).toEqual(V.map((w) => g(E1.ctx, w)));
    expect(values.tableCtx).toEqual([4, 4, 0, 0, 0, 1, 1]);
    V.forEach((h, r) => {
      V.forEach((w, c) => {
        expect(values.tableCounts[r][c]).toBe(g(E1.bi, `${h} ${w}`));
        const want = E1.ctx.get(h) ? g(E1.bi, `${h} ${w}`) / E1.ctx.get(h) : 0;
        expect(values.tableProbs[r][c]).toBeCloseTo(want, 12);
        expect(Number.isFinite(values.tableProbs[r][c])).toBe(true);
      });
      if (!E1.ctx.get(h)) expect(values.tableProbs[r].every((p) => p === 0)).toBe(true);
    });
  });

  it("exam corpus (markers on): pair and first-word totals, context counts and the 6x6 table, matched by name", () => {
    expect(values.exSentences).toBe(3);
    expect(values.exTokens).toBe(EX.n);
    expect(values.exTokens).toBe(15);
    expect(values.exPairKinds).toBe(EX.bi.size);
    expect(values.exPairKinds).toBe(8);
    expect(values.exPairTotal).toBe([...EX.bi.values()].reduce((a, b) => a + b, 0));
    expect(values.exPairTotal).toBe(12);
    expect(values.exHistKinds).toBe(6);
    const H = values.s.exHist;
    const C = values.s.exVocab;
    expect(H.map(L)).toEqual(["<s>", "i", "like", "nlp", "ai", "love"]);
    expect([...C].map(L).sort()).toEqual(["</s>", "ai", "i", "like", "love", "nlp"].sort());
    expect(values.exCtx).toEqual(H.map((h) => g(EX.ctx, L(h))));
    expect(values.exCtx).toEqual([3, 3, 2, 2, 1, 1]);
    H.forEach((h, r) => {
      C.forEach((w, c) => {
        expect(values.exCounts[r][c], `${h} ${w}`).toBe(g(EX.bi, `${L(h)} ${L(w)}`));
        const ctx = g(EX.ctx, L(h));
        expect(values.exProbs[r][c]).toBeCloseTo(ctx ? g(EX.bi, `${L(h)} ${L(w)}`) / ctx : 0, 12);
      });
      expect(values.exRowSums[r]).toBeCloseTo(1, 12);
    });
  });

  it("exam pairs: every pair name carries its count, first-word count and share", () => {
    const names = values.s.exPairs;
    expect(names).toHaveLength(8);
    const expectedNames = [...EX.bi.keys()].map((k) => k.split(" ").map((w) => disp(w)).join(" "));
    expect([...names].sort()).toEqual([...expectedNames].sort());
    names.forEach((name, i) => {
      const [a, b] = [...EX.bi.keys()][expectedNames.indexOf(name)].split(" ");
      expect(values.exPairC[i], name).toBe(g(EX.bi, `${a} ${b}`));
      expect(values.exPairH[i], name).toBe(g(EX.ctx, a));
      expect(values.exPairP[i], name).toBeCloseTo(g(EX.bi, `${a} ${b}`) / g(EX.ctx, a), 12);
    });
    expect(values.exMark).toEqual([values.s.exHist.indexOf("I"), values.s.exVocab.indexOf("like")]);
    expect(values.exMark).toEqual([1, 1]);
  });

  it("exam sentence I like NLP: pair counts, history counts, shares and product 1/3", () => {
    expect(values.sentPair).toEqual([g(EX.bi, "<s> i"), g(EX.bi, "i like"), g(EX.bi, "like nlp"), g(EX.bi, "nlp </s>")]);
    expect(values.sentPair).toEqual([3, 2, 1, 2]);
    expect(values.sentHist).toEqual([g(EX.ctx, "<s>"), g(EX.ctx, "i"), g(EX.ctx, "like"), g(EX.ctx, "nlp")]);
    expect(values.sentHist).toEqual([3, 3, 2, 2]);
    values.sentP.forEach((p, i) => expect(p).toBeCloseTo(values.sentPair[i] / values.sentHist[i], 12));
    expect(values.sentProb).toBeCloseTo(1 / 3, 12);
    expect(values.examCounts).toEqual(["<s> i", "i like", "i love", "like nlp", "like ai", "love nlp", "nlp </s>", "ai </s>"].map((k) => g(EX.bi, k)));
    expect(values.examCounts).toEqual([3, 2, 1, 1, 1, 1, 2, 1]);
    expect(values.iRowExam[0]).toBeCloseTo(g(EX.bi, "i like") / g(EX.ctx, "i"), 12);
    expect(values.iRowExam[1]).toBeCloseTo(g(EX.bi, "i love") / g(EX.ctx, "i"), 12);
  });

  it("zero sentence I love AI: the unseen pair love AI has count 0 and the product is exactly 0", () => {
    expect(values.zeroPair).toEqual([g(EX.bi, "<s> i"), g(EX.bi, "i love"), g(EX.bi, "love ai"), g(EX.bi, "ai </s>")]);
    expect(values.zeroPair).toEqual([3, 1, 0, 1]);
    expect(values.zeroHist).toEqual([3, 3, 1, 1]);
    expect(values.zeroP[2]).toBe(0);
    expect(values.zeroProb).toBe(0);
    expect(Number.isFinite(values.zeroProb)).toBe(true);
  });

  it("trigram corpus: Count(I love), P(AI | love) and P(AI | I love)", () => {
    expect(values.iLove).toBe(g(TG.bi, "i love"));
    expect(values.iLove).toBe(2);
    expect(values.pAIBi).toBeCloseTo(g(TG.bi, "love ai") / g(TG.ctx, "love"), 12);
    expect(values.pAITri).toBeCloseTo(1 / 2, 12); // "i love ai" occurs once in the two sentences
    expect(values.trigramAnswer).toEqual([2, 0.5, 0.5]);
  });

  it("compute example: its pair, history and sentence counts, and the three mistakes, all from plain counts", () => {
    const A = count(ALT_IN.corpus, false);
    expect(values.alt.pair).toBe(g(A.bi, "cat sat"));
    expect(values.alt.hist).toBe(g(A.ctx, "cat"));
    expect(values.alt.words).toBe(A.n);
    expect(values.alt.sentences).toBe(4);
    expect(values.alt.right).toBeCloseTo(2 / 3, 12);
    expect(values.alt.byWords).toBeCloseTo(2 / 12, 12);
    expect(values.alt.bySentences).toBeCloseTo(2 / 4, 12);
    expect(values.alt.other).toBeCloseTo(1 / 3, 12);
  });
});

describe("bind(subject): display strings, compute question", () => {
  it("values.f holds 4-decimal strings for the worked example numbers", () => {
    expect(values.f.likeProbs).toEqual(["0.2500", "0.2500", "0.5000"]);
    expect(values.f.likeAsked).toEqual(["0.5000", "0.2500", "0.2500"]);
    expect(values.f.iRow).toEqual(["0.7500", "0.2500"]);
    expect(values.f.coffeeOverWords).toBe("0.1333");
    expect(values.f.sentProb).toBe("0.3333");
    expect(values.f.sentP).toEqual(["1.0000", "0.6667", "0.5000", "1.0000"]);
    expect(values.f.iRowExam).toEqual(["0.6667", "0.3333"]);
    expect(values.f.alt.right).toBe("0.6667");
    expect(values.f.alt.byWords).toBe("0.1667");
    expect(values.f.alt.other).toBe("0.3333");
    expect(values.f.alt.bySentences).toBe("0.5000");
    expect(values.f.likeSum).toBe("1.0000");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the f tree has the same shape as the raw values (every raw number formatted, nothing dropped)", () => {
    // Replace each leaf by its kind: numbers and their 4-dp strings both map to "n".
    const kinds = (v) => (typeof v === "number" || typeof v === "string" ? "n" : Array.isArray(v) ? v.map(kinds) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kinds(x)])) : typeof v);
    const { s, f, ...raw } = values;
    expect(kinds(values.f)).toEqual(kinds(raw));
  });

  it("the compute question input is the alternative corpus, and options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT_IN);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options: right value and three named mistakes, each recomputed from the input, sorted ascending", () => {
    const A = count(compute.input.corpus, false);
    const pair = g(A.bi, `${compute.input.history} ${compute.input.next}`);
    const hist = g(A.ctx, compute.input.history);
    const want = [pair / A.n, g(A.bi, `${compute.input.history} ran`) / hist, pair / compute.input.corpus.length, pair / hist].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(want[i], 12));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.1667", "0.3333", "0.5000", "0.6667"]);
  });

  it("compute options are distinct at 4 decimals; the correct value appears once and its index is the check answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    const A = count(compute.input.corpus, false);
    const right = fmt(g(A.bi, `${compute.input.history} ${compute.input.next}`) / g(A.ctx, compute.input.history));
    expect(at4.filter((s) => s === right)).toHaveLength(1);
    expect(at4.indexOf(right)).toBe(subject.check[4].answer);
    expect(at4[3]).toBe("0.6667");
  });

  it("every exam expectedKey points at a finite number array", () => {
    for (const k of ["likeAsked", "iRow", "examCounts", "sentProb", "zeroProb", "trigramAnswer"]) {
      expect(values).toHaveProperty(k);
      for (const n of flat(values[k])) expect(Number.isFinite(n), k).toBe(true);
    }
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions: one compute question at index 4, answers 2, 0, 3, 1, 3", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 3]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("Check Q0 options are the typed set 0.25, 0.40, 0.50, 0.67, and the correct one is 0.50 (P(coffee | like))", () => {
    const q = subject.check[0];
    expect(q.options).toEqual(["0.25", "0.40", "0.50", "0.67"]);
    expect(q.options[q.answer]).toBe("0.50");
    expect(values.likeProbs[2]).toBeCloseTo(Number(q.options[q.answer]), 12);
    expect(q.options.map(Number).filter((x) => Math.abs(x - values.likeProbs[2]) < 1e-9)).toHaveLength(1);
  });

  it("the correct option is never the strictly longest by more than 25 percent of the other three (check)", () => {
    for (const [i, q] of subject.check.entries()) {
      const correct = q.options[q.answer].length;
      const others = q.options.filter((_, j) => j !== q.answer).map((o) => o.length);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(correct / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.corpus\.0\}\}/);
  });

  it("the compute question's text and explanation use the alternative corpus numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].q, vals)).toContain("“the cat sat”");
    expect(fill(subject.check[4].q, vals)).toContain("P(sat | cat)");
    const why3 = fill(subject.check[4].why[3], vals);
    expect(why3).toContain("cat starts 3 pairs");
    expect(why3).toContain("is 0.6667");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.3333");
  });

  it("the calc steps fill with the live numbers: 4 pairs, 0.2500 shares and the row sum 1.0000", () => {
    const steps = subject.workItOut.steps;
    expect(steps).toHaveLength(7);
    expect(subject.workItOut.kind).toBe("calc");
    expect(fill(steps[0].calc, values)).toContain("pairs that start with like: 1 + 1 + 2 = 4");
    expect(fill(steps[1].calc, values)).toContain("P(NLP | like) = 1 / 4 = 0.2500");
    expect(fill(steps[1].calc, values)).toContain("P(coffee | like) = 2 / 4 = 0.5000");
    expect(fill(steps[2].calc, values)).toContain("= 1.0000");
    expect(fill(steps[4].calc, values)).toContain("P(</s> | NLP) = 2 / 2 = 1.0000");
    expect(fill(steps[5].calc, values)).toContain("= 0.3333");
    expect(fill(steps[6].calc, values)).toContain("I love AI gets probability 0");
  });

  it("seeIt has six captions; the intuition text stays short (about 64 words, cap 80)", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    expect(subject.intuition.text.split(/\s+/).length).toBeLessThanOrEqual(80);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(120);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN|Infinity/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("no raw float leaks into visible text (a number with 5+ decimals or in exponent form)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(/\d\.\d{5,}|\d e-\d/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsFor(t.path);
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
    expect(maths).toBeGreaterThanOrEqual(4); // only the two formulas, trainer tex and check Q0 maths in this subject
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string (R58 lint)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
      const prose = splitMath(out)
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join(" ");
      expect(prose, t.path).not.toMatch(RAW_TEX);
    }
  });

  it("the Theory pitfall reword: the 'too large' claim is gone and the exact 'not smaller' claim is present (R40)", () => {
    const text = subject.theory[3].pitfalls[0].text;
    expect(text).toContain("drops a factor of at most 1, so the number is not smaller (equal only when that factor is exactly 1)");
    expect(text).toContain("cannot be compared with other sentences");
    expect(text).not.toMatch(/too large/);
    expect(text).not.toMatch(/gives a number that is too large/);
  });
});

describe("exam checks", () => {
  // Numeric parts in exam order: part key, expected key, and the typed answer that a student would write.
  const CHECKS = [
    ["0.0", "likeAsked", "0.5, 0.25, 0.25"],
    ["0.1", "iRow", "0.75, 0.25"],
    ["1.0", "examCounts", "3, 2, 1, 1, 1, 1, 2, 1"],
    ["1.1", "sentProb", "0.3333"],
    ["1.2", "zeroProb", "0"],
    ["2.0", "trigramAnswer", "2, 0.5, 0.5"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("six numeric parts carry the expected keys; the answers and the counts match the check labels", () => {
    expect(checked.map((x) => x.at)).toEqual(CHECKS.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(CHECKS.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(values[x.pt.check.expectedKey]);
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed answers pass their parts, and a wrong value is rejected", () => {
    for (const [, key, typed] of CHECKS) {
      expect(checkAnswer(typed, flat(values[key])).ok, key).toBe(true);
    }
    expect(checkAnswer("0.5, 0.25, 0.5", flat(values.likeAsked)).ok).toBe(false);
    expect(checkAnswer("0.75, 0.25", flat(values.iRow)).ok).toBe(true);
    expect(checkAnswer("0.25, 0.75", flat(values.iRow)).ok).toBe(false);
    expect(checkAnswer("0", flat(values.sentProb)).ok).toBe(false);
  });

  it("exam step text fills with the real numbers", () => {
    const steps = subject.exam[0].parts[0].check.steps;
    expect(fill(steps[0], values)).toBe("Count the pairs that start with like: 1 + 1 + 2 = 4.");
    expect(fill(steps[1], values)).toBe("Divide the count of each pair by 4.");
    const zero = subject.exam[1].parts[2].check.steps;
    expect(fill(zero[0], values)).toContain("its count is 0.");
  });
});

// Every decimal typed in the prose, with the bound values it may match. A literal passes when any candidate matches at its digits.
const LITERALS = [
  ["0.1333", [(v) => v.coffeeOverWords], 4],
  ["0.25", [(v) => v.likeProbs[1], (v) => v.likeProbs[0]], 2],
  ["0.5", [(v) => v.likeProbs[2], (v) => v.sentP[2], (v) => v.trigramAnswer[1]], 1],
  ["0.50", [(v) => v.likeProbs[2]], 2],
  ["0.40", [(v) => v.likeCounts[2] / v.sentenceCount], 2], // Check Q0 option: 2 / 5 sentences
  ["0.67", [(v) => v.likeCounts[2] / v.iLike], 2], // Check Q0 option: 2 / 3 (I like)
  ["0.75", [(v) => v.iRow[0]], 2],
  ["0.6667", [(v) => v.sentP[1], (v) => v.iRowExam[0], (v) => v.alt.right], 4],
  ["0.3333", [(v) => v.sentProb, (v) => v.zeroP[1], (v) => v.iRowExam[1]], 4],
];
// Generic arithmetic in the prose (0.4 + 0.3 + 0.2 = 0.9 illustrates a bad row). Not bound values, allowed in theory[2] only.
const GENERIC = new Set(["0.2", "0.3", "0.4", "0.9"]);

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
  const bareOf = (t) => t.s.replace(/\{\{[^}]*\}\}/g, " ");

  it("each typed literal equals a bound value formatted at the digits it prints", () => {
    for (const [lit, cands, dp] of LITERALS) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = cands.some((fn) => fn(values).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${cands.map((fn) => fn(values).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table, or the generic arithmetic set", () => {
    const known = new Set(LITERALS.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      for (const m of bareOf(t).matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !GENERIC.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("generic decimals appear only where the arithmetic is illustrative (theory pitfall about a bad row)", () => {
    const where = prose.filter((t) => /\b0\.[2349]\b/.test(bareOf(t))).map((t) => t.path);
    expect(where.length).toBeGreaterThan(0);
    for (const p of where) expect(p).toMatch(/^s\.theory\.2\.pitfalls\.0\.text$/);
  });

  it("every table literal still appears in the prose, so the table is not stale (the decimals of the table must be typed)", () => {
    const joined = prose.map((t) => bareOf(t)).join("\n");
    for (const [lit] of LITERALS) {
      if (lit === "0.50" || lit === "0.40" || lit === "0.67") continue; // Check options, checked below
      expect(joined.includes(lit), lit).toBe(true);
    }
    expect(subject.check[0].options.join(" ")).toContain("0.50");
  });

  it("2+ digit integers in the prose: only 15 (the word total), matching values.wordTotal; mark counts are not values", () => {
    const hits = new Set();
    for (const t of prose) {
      // "(10 marks)" and "marks: 10" are exam marks, not computed values.
      const body = bareOf(t).replace(/\(\d+ marks\)|marks: \d+/g, " ");
      for (const m of body.matchAll(/(?<![\d.])\d{2,}(?![\d.])/g)) hits.add(m[0]);
    }
    expect([...hits].sort()).toEqual(["15"]);
    expect(values.wordTotal).toBe(15);
  });

  it("no sentence claims a tolerance, rounding gap or off-by claim (R40)", () => {
    for (const t of prose) {
      for (const sentence of bareOf(t).split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-2-2.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-2-2.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-2-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-2-2");
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-2-2.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-2-2.js");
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
