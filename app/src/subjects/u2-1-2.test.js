// 2.1.2 corpora, counts and probability: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-1-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF, refHits } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-1-2.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Corpora as the prose states them. Independent reference below: plain JS, not js/core.
const CORPUS3 = ["The cat sat on the mat.", "The dog sat on the floor.", "The cat likes milk."];
const EX1 = "I like NLP I like Python NLP is fun";
const LOVE = ["I love AI", "I love NLP"];
const CDB = "cat dog cat cat bird";
const CAT4 = "cat cat dog bird";
const ALT = "the dog ran the dog sat"; // compute question input, not a worked sentence

const words = (s) => s.toLowerCase().match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) ?? [];
const flatTok = (sents) => sents.flatMap(words);
const distinct = (ts) => [...new Set(ts)];
const countIn = (ts, w) => ts.filter((t) => t === w).length;
const pairsOf = (sents) => sents.flatMap((s) => words(s).slice(1).map((t, i) => [words(s)[i], t]));
const pairCount = (sents, a, b) => pairsOf(sents).filter(([x, y]) => x === a && y === b).length;
const ctxCount = (sents, a) => pairsOf(sents).filter(([x]) => x === a).length;
// Display rule of the site: integers whole, everything else 4 dp.
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));

const texts0 = (v, key = "", path = "s", out = []) => {
  if (typeof v === "string") {
    if (key !== "figure") out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts0(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts0(x, k, `${path}.${k}`, out);
  }
  return out;
};
const texts = (v) => texts0(v);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);

const bound = bind(subject);
const { values, compute } = bound;
const vals = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: compute.input } : values);

// Reference values, computed here from the corpora above.
const r3 = { N: flatTok(CORPUS3).length, V: distinct(flatTok(CORPUS3)).length };
const rEx1Tokens = words(EX1);
const rEx1Counts = distinct(rEx1Tokens).map((w) => countIn(rEx1Tokens, w));
const rLoveN = flatTok(LOVE).length;
const rCdbTokens = words(CDB);
const rAltTokens = words(ALT);

describe("bind(subject): data and raw values", () => {
  it("bind needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("the example sentences the bind reads are the ones the prose states", () => {
    const ex = Object.fromEntries(subject.data.examples.map((e) => [e.id, e]));
    expect(ex["three-sentences"].sentences).toEqual(CORPUS3);
    expect(ex.ex1.docs[0]).toBe(EX1);
    expect(ex["love-corpus"].sentences).toEqual(LOVE);
    expect(ex["cat-dog-bird"].sentences[0]).toBe(CDB);
  });

  it("every raw number is finite and there are more than 30 of them", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("three-sentence corpus: N 16, V 9, cat 2 times, P(cat) 0.125, P(sat | cat) 0.5", () => {
    expect(values.three.N).toBe(r3.N);
    expect(r3.N).toBe(16);
    expect(values.three.V).toBe(r3.V);
    expect(r3.V).toBe(9);
    expect(values.three.count).toBe(countIn(flatTok(CORPUS3), "cat"));
    expect(values.three.p).toBeCloseTo(2 / 16, 12);
    expect(values.three.pNext).toBeCloseTo(pairCount(CORPUS3, "cat", "sat") / ctxCount(CORPUS3, "cat"), 12);
    expect(values.three.pNext).toBeCloseTo(0.5, 12);
  });

  it("ex1 sentence: counts in first-appearance order, N 9, V 6, counts add to N", () => {
    expect(values.ex1.N).toBe(9);
    expect(values.ex1.V).toBe(6);
    expect(values.ex1.counts).toEqual([2, 2, 2, 1, 1, 1]);
    expect(values.ex1.counts).toEqual(rEx1Counts);
    expect(values.ex1.countSum).toBe(9);
    expect(values.ex1.pI).toBeCloseTo(2 / 9, 12);
    expect(values.ex1.pPython).toBeCloseTo(1 / 9, 12);
    expect(values.ex1.pairLikeNlp).toBe(pairCount([EX1], "like", "nlp"));
    expect(values.ex1.contextLike).toBe(ctxCount([EX1], "like"));
    expect(values.ex1.pNlpGivenLike).toBeCloseTo(1 / 2, 12);
  });

  it("love corpus: N 6, V 4, P(AI | love) 0.5; the three mistakes are 1, 1/6 and 1/4", () => {
    expect(values.love.N).toBe(rLoveN);
    expect(values.love.N).toBe(6);
    expect(values.love.V).toBe(4);
    expect(values.love.perSentence).toBe(words(LOVE[0]).length);
    expect(values.love.pairCount).toBe(pairCount(LOVE, "love", "ai"));
    expect(values.love.context).toBe(ctxCount(LOVE, "love"));
    expect(values.love.pAI).toBeCloseTo(1 / 2, 12);
    expect(values.love.byNext).toBeCloseTo(1 / countIn(flatTok(LOVE), "ai"), 12);
    expect(values.love.byTokens).toBeCloseTo(1 / 6, 12);
    expect(values.love.byVocab).toBeCloseTo(1 / 4, 12);
  });

  it("cat dog cat cat bird: N 5, V 3, cat 3 times, 4 word pairs, P(cat) 0.6, the three mistakes", () => {
    expect(values.cdb.N).toBe(rCdbTokens.length);
    expect(values.cdb.N).toBe(5);
    expect(values.cdb.V).toBe(3);
    expect(values.cdb.count).toBe(3);
    expect(values.cdb.pairs).toBe(pairsOf([CDB]).length);
    expect(values.cdb.pairs).toBe(4);
    expect(values.cdb.p).toBeCloseTo(3 / 5, 12);
    expect(values.cdb.byVocab).toBeCloseTo(1 / 3, 12);
    expect(values.cdb.byPairs).toBeCloseTo(3 / 4, 12);
    expect(values.cdb.byVocabCount).toBeCloseTo(1, 12);
  });

  it("cat cat dog bird: N 4, cat 2 times, 50 percent", () => {
    expect(values.catFour.N).toBe(words(CAT4).length);
    expect(values.catFour.N).toBe(4);
    expect(values.catFour.count).toBe(2);
    expect(values.catFour.p).toBeCloseTo(0.5, 12);
    expect(values.catFour.percent).toBeCloseTo(50, 9);
  });

  it("compute example: N 6, V 4, dog 2 times, 5 pairs, P(dog) 1/3, mistakes 0.4, 0.5 and P(dog | the) = 1", () => {
    expect(values.alt.N).toBe(rAltTokens.length);
    expect(values.alt.N).toBe(6);
    expect(values.alt.V).toBe(4);
    expect(values.alt.count).toBe(2);
    expect(values.alt.pairs).toBe(5);
    expect(values.alt.p).toBeCloseTo(2 / 6, 12);
    expect(values.alt.byPairs).toBeCloseTo(2 / 5, 12);
    expect(values.alt.byVocab).toBeCloseTo(2 / 4, 12);
    expect(values.alt.cond).toBeCloseTo(pairCount([ALT], "the", "dog") / ctxCount([ALT], "the"), 12);
    expect(values.alt.cond).toBeCloseTo(1, 12);
  });

  it("exam checker keys: flat expected answers for the four numeric parts", () => {
    expect(values.ex1CountsNV).toEqual([2, 2, 2, 1, 1, 1, 9, 6]);
    expect(values.ex1Probs).toHaveLength(2);
    expect(values.ex1Probs[0]).toBeCloseTo(2 / 9, 12);
    expect(values.ex1Probs[1]).toBeCloseTo(1 / 9, 12);
    expect(values.pAIGivenLove).toBeCloseTo(0.5, 12);
    expect(values.pCatMle).toBeCloseTo(0.6, 12);
  });

  it("s holds only strings: the cat sentence, the ex1 text and its tokens as written and the history word of the compute mistake", () => {
    expect(values.s.cdb).toBe(CDB);
    expect(values.s.ex1Text).toBe("I like NLP I like Python NLP is fun");
    expect(values.s.ex1Tokens).toBe("I, like, NLP, I, like, Python, NLP, is, fun");
    expect(values.s.altPrev).toBe("the");
    expect(strLeaves(values.s)).toHaveLength(4);
  });

  it("check 5 why[3] names the history word from a placeholder, not a typed literal", () => {
    expect(subject.check[4].why[3]).toContain("{{s.altPrev}}");
    expect(subject.check[4].why[3]).not.toMatch(/\| the\)|because the is/);
    const text = fill(subject.check[4].why[3], { ...values, input: compute.input });
    expect(text).toContain("P(dog | the), which is 1 because the is followed by dog both times.");
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f is the display of every raw number: integers whole, the rest 4 dp", () => {
    expect(values.f.three.p).toBe("0.1250");
    expect(values.f.three.pNext).toBe("0.5000");
    expect(values.f.ex1.pI).toBe("0.2222");
    expect(values.f.ex1.pPython).toBe("0.1111");
    expect(values.f.love.byNext).toBe("1");
    expect(values.f.love.byTokens).toBe("0.1667");
    expect(values.f.love.byVocab).toBe("0.2500");
    expect(values.f.cdb.p).toBe("0.6000");
    expect(values.f.cdb.byVocab).toBe("0.3333");
    expect(values.f.cdb.byPairs).toBe("0.7500");
    expect(values.f.cdb.byVocabCount).toBe("1");
    expect(values.f.catFour.p).toBe("0.5000");
    expect(values.f.catFour.percent).toBe("50");
    expect(values.f.alt.p).toBe("0.3333");
    expect(values.f.alt.cond).toBe("1");
    expect(values.f.pCatMle).toBe("0.6000");
  });

  it("every f leaf is a string of the form n or n.dddd, with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(25);
    for (const s of strings) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative sentence and word; options are four finite numbers", () => {
    expect(compute.input).toEqual({ sentence: ALT, word: "dog" });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the correct value and the three named mistakes, sorted ascending", () => {
    const expected = [2 / 6, 2 / 5, 2 / 4, 1].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.3333", "0.4000", "0.5000", "1.0000"]);
  });

  it("compute options are distinct at 4 dp; the correct value appears once, at index 0 = check answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.3333")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.3333");
    expect(compute.options[subject.check[4].answer]).toBeCloseTo(2 / 6, 12);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question at index 4, and the expected answers 2, 1, 3, 0, 0", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 0]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const v = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, v), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, v), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, v), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\./);
  });

  it("each check question has 4 options and 4 why entries, and each option set is not decided by length", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      const v = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, v).length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer], `check ${i} length`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the compute question's explanations use the alternative example numbers, aligned to the options", () => {
    const v = { ...values, input: compute.input };
    const why = subject.check[4].why.map((w) => fill(w, v));
    expect(why[0]).toContain("dog occurs 2 times among 6 tokens");
    expect(why[0]).toContain("2 / 6 = 0.3333");
    expect(why[1]).toContain("5 is the number of word pairs");
    expect(why[2]).toContain("vocabulary size 4");
    expect(why[3]).toContain("P(dog | the)");
    expect(why[3]).toContain("1");
  });

  it("the three check explanations that cite numbers name the bound values (Q1 and Q3)", () => {
    const q1 = subject.check[0].why.map((w) => fill(w, values));
    expect(q1[0]).toContain("occurs 3 times");
    expect(q1[0]).toContain("above 0.3333");
    expect(q1[1]).toContain("4 is the number of word pairs");
    expect(q1[2]).toContain("3 / 5 = 0.6000");
    const q3 = subject.check[2].why.map((w) => fill(w, values));
    expect(q3[3]).toContain("1 / 2 = 0.5000");
    expect(q3[3]).toContain("love starts 2 pairs");
  });

  it("the check's text options fill and show the bound counts (Q2 token and vocabulary numbers)", () => {
    const q2 = subject.check[1].options.map((o) => fill(o, values));
    expect(q2[1]).toBe("6 tokens and 4 vocabulary words");
    expect(q2[0]).toBe("6 tokens and 6 vocabulary words");
    expect(q2[2]).toBe("4 tokens and 4 vocabulary words");
    expect(q2[3]).toBe("4 tokens and 6 vocabulary words");
  });

  it("the calc placeholders fill: work-it-out step 1 and 4 carry the real counts and probabilities", () => {
    const calc0 = fill(subject.workItOut.steps[0].calc, values);
    expect(calc0).toContain("N = 9 tokens");
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("2 / 9 = 0.2222");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("1 / 9 = 0.1111");
    expect(fill(subject.workItOut.steps[5].calc, values)).toContain("= 0.5000");
  });

  it("seeIt has five captions and workItOut has six steps (kind calc)", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("the See-it captions fill to the exact sentences", () => {
    const c = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(c[0]).toBe("Split the sentence at the spaces: 9 tokens, with every repeat counted.");
    expect(c[1]).toBe("Tally each distinct word: I 2, like 2, NLP 2, Python 1, is 1, fun 1.");
    expect(c[2]).toBe("Count the distinct words: V = 6, and the counts add up to N = 9.");
    expect(c[3]).toBe("Divide the count of I by N: 2 / 9 = 0.2222.");
    expect(c[4]).toBe("Divide the count of Python by N: 1 / 9 = 0.1111.");
  });

  it("the intuition text fills to the cat sentence and stays under 80 words", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("“cat dog cat cat bird”");
    expect(out).toContain("the word cat appears 3 times among 5 tokens, so P(cat) = 0.6000");
    expect(out).toContain("only 3 different words");
    expect(out.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).length).toBeLessThanOrEqual(80);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula") continue;
      const out = fill(t.s, vals(t.path));
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, vals(t.path));
      expect(refHits(out), t.path).toEqual([]);
      expect(SLIDE_REF.test(out), t.path).toBe(false);
      expect(EXAM_REF.test(out), t.path).toBe(false);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError; no stray $", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const out = fill(t.s, vals(t.path));
      expect((out.match(/\$/g) ?? []).length % 2, t.path).toBe(0);
      if (t.key === "formula") {
        expect(() => render(out, true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(out)) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThanOrEqual(7); // 4 formulas + 3 inline maths pieces
  });

  it("the Markov theory point says impractical, not impossible (the reworded claim)", () => {
    const point = subject.theory[4].points[0];
    expect(point).toContain("impractical");
    expect(point).not.toMatch(/impossible/);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("four numeric parts carry the expected keys: ex1CountsNV, ex1Probs, pAIGivenLove, pCatMle", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.0", "0.1", "1.0", "1.1"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["ex1CountsNV", "ex1Probs", "pAIGivenLove", "pCatMle"]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key value is accepted at its true numbers and rejects a changed number", () => {
    const want = {
      ex1CountsNV: [2, 2, 2, 1, 1, 1, 9, 6],
      ex1Probs: [2 / 9, 1 / 9],
      pAIGivenLove: [0.5],
      pCatMle: [0.6],
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(flat(at(values, key)), want[key]).ok, key).toBe(true);
      const wrong = want[key].map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want[key]).ok, key).toBe(false);
    }
  });

  it("typed answers at the printed precision pass each numeric part; a wrong digit fails", () => {
    const typed = {
      ex1CountsNV: "2, 2, 2, 1, 1, 1, 9, 6",
      ex1Probs: "0.2222, 0.1111",
      pAIGivenLove: "0.5",
      pCatMle: "0.6",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(typed[key], flat(at(values, key))).ok, key).toBe(true);
    }
    expect(checkAnswer("2, 2, 2, 1, 1, 1, 9, 5", flat(values.ex1CountsNV)).ok).toBe(false);
    expect(checkAnswer("0.2222, 0.1212", flat(values.ex1Probs)).ok).toBe(false);
    expect(checkAnswer("0.6", flat(values.pCatMle)).ok).toBe(true);
    expect(checkAnswer("0.4", flat(values.pCatMle)).ok).toBe(false);
  });

  it("a count error names the count: 7 numbers are rejected with the expected length", () => {
    expect(checkAnswer("2, 2, 2, 1, 1, 1, 9", flat(values.ex1CountsNV))).toMatchObject({ ok: false, error: "Expected 8 numbers, got 7." });
  });

  it("the exam answers state the bound counts and probabilities", () => {
    expect(rEx1Counts.join(", ")).toBe("2, 2, 2, 1, 1, 1");
    expect(subject.exam[0].parts[0].answer).toContain("I 2, like 2, NLP 2, Python 1, is 1, fun 1");
    expect(subject.exam[0].parts[0].answer).toContain(`N = ${values.ex1.N} words and V = ${values.ex1.V} distinct words`);
    expect(subject.exam[0].parts[1].answer).toContain("P(I) = 2/9 = 0.2222");
    expect(subject.exam[0].parts[1].answer).toContain("P(Python) = 1/9 = 0.1111");
    expect(subject.exam[1].parts[0].answer).toContain(`Count(love AI) = ${values.love.pairCount} and Count(love) = ${values.love.context}`);
    expect(subject.exam[1].parts[1].answer).toContain("P(cat) = 3/5 = 0.6");
  });

  it("the exam step text fills with the real numbers", () => {
    const steps = subject.exam[0].parts[0].check.steps.map((s) => fill(s, values));
    expect(steps[1]).toBe(`The counts add up to N, so N = 9; the number of distinct words is V = 6.`);
    const p1 = subject.exam[0].parts[1].check.steps.map((s) => fill(s, values));
    expect(p1[1]).toBe("2 / 9 for I and 1 / 9 for Python.");
  });
});

// Every decimal and two-digit number typed in the prose, with the bound value it must match.
const TYPED = [
  ["0.125", ["three.p"], 3],
  ["0.5", ["three.pNext", "love.pAI", "ex1.pNlpGivenLike", "catFour.p"], 1],
  ["0.6", ["cdb.p"], 1],
  ["0.2222", ["ex1.pI"], 4],
  ["0.1111", ["ex1.pPython"], 4],
];
const TYPED_INTS = [
  ["16", "three.N"],
  ["50", "catFour.percent"],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  // Placeholders removed; TeX sub/superscripts removed so w_1 and i^2 do not read as numbers.
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");

  it("each typed decimal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("each typed two-digit integer equals its bound value", () => {
    for (const [lit, p] of TYPED_INTS) expect(String(at(values, p)), lit).toBe(lit);
  });

  it("every decimal or two-digit number typed in the prose is in the table", () => {
    const known = new Set([...TYPED.map(([l]) => l), ...TYPED_INTS.map(([l]) => l)]);
    const found = new Map();
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])-?\d+(?:\.\d+)?/g)) {
        const lit = m[0];
        if (!/\./.test(lit) && lit.length < 2) continue;
        if (!found.has(lit)) found.set(lit, t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    const joined = prose.map((t) => bare(t.s)).join("\n");
    for (const [lit] of [...TYPED, ...TYPED_INTS]) expect(joined.includes(lit), lit).toBe(true);
  });

  it("single-digit claims in the prose match their bound values (the writer's typed list)", () => {
    expect(subject.theory[0].points[3]).toContain(`${values.love.N} tokens`);
    expect(subject.theory[0].points[3]).toContain(`${values.love.V} vocabulary words`);
    expect(subject.theory[0].pitfalls[0].text).toContain(`${values.love.N} against ${values.love.V}`);
    expect(subject.theory[1].points[1]).toContain("twice out of four words");
    expect(values.catFour.count).toBe(2);
    expect(values.catFour.N).toBe(4);
    expect(subject.theory[2].points[2]).toContain("P(AI | love) = 0.5");
    expect(subject.theory[3].points[2]).toContain(`${values.cdb.count} times in ${values.cdb.N} words`);
    expect(subject.theory[3].points[2]).toContain("3/5 = 0.6");
    expect(subject.theory[5].points[1]).toContain(`${values.three.N} tokens, ${values.three.V} vocabulary words`);
  });

  it("no sentence claims a tolerance or a rounding gap without checking it (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-1-2.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-1-2.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-1-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-1-2");
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-1-2.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-1-2.js");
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
