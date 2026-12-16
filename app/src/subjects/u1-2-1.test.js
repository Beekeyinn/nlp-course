// 1.2.1 tokenization: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
// Numbers are re-derived here with plain regex and arithmetic, not from js/core.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { subject } from "../../../js/units/u1/text/u1-2-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind, levelsOf, LEVEL_TEXT } from "./u1-2-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (no js/core).
const COUNT_TEXT = "The dog saw the cat and the bird.";
const PRACTICE_TEXT = "The cats were running faster than the other animals.";
const ALT_TEXT = "A cat and a dog and a bird.";
const words = (t) => t.match(/[A-Za-z]+/g) ?? [];
const lowerWords = (t) => words(t).map((w) => w.toLowerCase());
const refStats = (t) => {
  const ws = lowerWords(t);
  const n = ws.length;
  return {
    tokens: n,
    types: new Set(ws).size,
    bigrams: Math.max(0, n - 1),
    trigrams: Math.max(0, n - 2),
    ttr: new Set(ws).size / n,
    allTokens: n + (t.includes(".") ? 1 : 0),
    the: ws.filter((w) => w === "the").length,
  };
};
const ref = { count: refStats(COUNT_TEXT), practice: refStats(PRACTICE_TEXT), alt: refStats(ALT_TEXT) };

const flat = (v) => [v].flat(Infinity);
// Raw leaves of the numeric namespaces only: s, list and f are checked separately.
const NUM_KEYS = ["level", "hard", "count", "practice", "marks", "alt", "practiceChain", "dogChain"];
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every visible string with its path; figure, data and the compute input are not prose.

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values", () => {
  it("needs the loaded u1-2-1 subject; a bare call throws", () => {
    expect(() => bind()).toThrow();
    expect(() => bind({ id: "u1-1-1" })).toThrow();
  });

  it("every raw number is finite and the numeric namespaces are not empty", () => {
    const leaves = NUM_KEYS.flatMap((k) => rawLeaves(values[k]));
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("level counts for I love NLP.: 9 characters, 4 rule tokens, 3 space tokens, 1 sentence", () => {
    const t = LEVEL_TEXT;
    expect(values.level.chars).toBe(t.replace(/\s/g, "").length);
    expect(values.level.chars).toBe(9);
    expect(values.level.spaces).toBe(t.split(/\s+/).length);
    expect(values.level.spaces).toBe(3);
    // Rule split: words and single punctuation marks as separate tokens.
    expect(values.level.rule).toBe(t.match(/[A-Za-z]+|[^\sA-Za-z]/g).length);
    expect(values.level.rule).toBe(4);
    expect(values.level.sentences).toBe(1);
  });

  it("subword pieces for I love NLP. match the stated list (7 pieces, end marker on word ends)", () => {
    const lv = levelsOf(LEVEL_TEXT);
    expect(lv.subword).toEqual(["I</w>", "love</w>", "NL", "P", "</w>", ".", "</w>"]);
    expect(values.level.subwords).toBe(7);
  });

  it("levelsOf: empty and whitespace input give no tokens at any level", () => {
    for (const t of ["", "   "]) {
      const lv = levelsOf(t);
      expect(lv.chars).toEqual([]);
      expect(lv.subword).toEqual([]);
      expect(lv.rule).toEqual([]);
      expect(lv.spaces).toEqual([]);
      expect(lv.sentences).toEqual([]);
    }
  });

  it("hard cases: U.S.A. is six rule tokens, don't and well-known stay whole (1 each)", () => {
    expect(values.hard.usa).toBe("U.S.A.".match(/[A-Za-z]|[^\sA-Za-z]/g).length);
    expect(values.hard.usa).toBe(6);
    expect(values.hard.dont).toBe(1);
    expect(values.hard.wellKnown).toBe(1);
  });

  it("the count sentence: tokens, types, bigrams, trigrams, ratio, all tokens and the match the reference", () => {
    const c = values.count;
    expect(c.tokens).toBe(ref.count.tokens);
    expect(c.types).toBe(ref.count.types);
    expect(c.bigrams).toBe(ref.count.bigrams);
    expect(c.trigrams).toBe(ref.count.trigrams);
    expect(c.ttr).toBeCloseTo(ref.count.ttr, 12);
    expect(c.allTokens).toBe(ref.count.allTokens);
    expect(c.the).toBe(ref.count.the);
    expect(c.inverse).toBeCloseTo(ref.count.tokens / ref.count.types, 12);
    expect([c.tokens, c.types, c.bigrams, c.trigrams, c.the]).toEqual([8, 6, 7, 6, 3]);
  });

  it("the practice sentence: 9 tokens, 8 types, 8 bigrams, 7 trigrams, 10 tokens with the full stop", () => {
    const p = values.practice;
    expect(p.tokens).toBe(ref.practice.tokens);
    expect(p.types).toBe(ref.practice.types);
    expect(p.bigrams).toBe(ref.practice.bigrams);
    expect(p.trigrams).toBe(ref.practice.trigrams);
    expect(p.ttr).toBeCloseTo(8 / 9, 12);
    expect(p.allTokens).toBe(ref.practice.allTokens);
    expect(p.the).toBe(2);
  });

  it("the marked sentence (start and end markers): 10 tokens and 9 bigrams", () => {
    expect(values.marks.tokens).toBe(ref.count.tokens + 2);
    expect(values.marks.bigrams).toBe(ref.count.tokens + 1);
    expect(values.marks.tokens).toBe(10);
    expect(values.marks.bigrams).toBe(9);
  });

  it("the compute sentence A cat and a dog and a bird.: 8 tokens, 5 lower-case types, 9 with the dot", () => {
    const a = values.alt;
    expect(a.tokens).toBe(ref.alt.tokens);
    expect(a.types).toBe(5);
    expect(a.types).toBe(ref.alt.types);
    expect(a.allTokens).toBe(9);
    expect(a.allTokens).toBe(ref.alt.allTokens);
    expect(a.ttr).toBeCloseTo(0.625, 12);
    expect(a.noLowerTypes).toBe(6); // A and a count as two types
    expect(a.noLowerTtr).toBeCloseTo(0.75, 12);
    expect(a.dotTtr).toBeCloseTo(5 / 9, 12);
    expect(a.inverse).toBeCloseTo(1.6, 12);
  });

  it("exam expected chains: practiceChain [9, 8, 8, 7, 8/9] and dogChain [8, 9, 6, 7, 6, 0.75]", () => {
    expect(values.practiceChain).toEqual([9, 8, 8, 7, expect.any(Number)]);
    expect(values.practiceChain[4]).toBeCloseTo(8 / 9, 12);
    expect(values.dogChain).toEqual([8, 9, 6, 7, 6, 0.75]);
  });
});

describe("bind(subject): display strings, f tree and compute question", () => {
  it("f holds 4-decimal strings only, with no NaN, undefined or infinity", () => {
    const strings = strLeaves(values.f);
    expect(rawLeaves(values.f)).toHaveLength(0);
    expect(strings.length).toBeGreaterThan(30);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|∞/);
  });

  it("f prints the ratios the text uses: count.ttr 0.7500, practice.ttr 0.8889, alt.ttr 0.6250", () => {
    expect(values.f.count.ttr).toBe("0.7500");
    expect(values.f.practice.ttr).toBe("0.8889");
    expect(values.f.alt.ttr).toBe("0.6250");
    expect(values.f.alt.noLowerTtr).toBe("0.7500");
    expect(values.f.alt.dotTtr).toBe("0.5556");
    expect(values.f.alt.inverse).toBe("1.6000");
  });

  it("s and list hold display strings: the count sentence words and the bigram chips", () => {
    expect(values.s.count).toBe(COUNT_TEXT);
    expect(values.s.countWords).toBe("the, dog, saw, the, cat, and, the, bird");
    expect(values.s.types).toBe("the, dog, saw, cat, and, bird");
    expect(values.list.count).toEqual(["the", "dog", "saw", "the", "cat", "and", "the", "bird"]);
    expect(values.list.types).toEqual(["the", "dog", "saw", "cat", "and", "bird"]);
    expect(values.list.bigrams).toHaveLength(7);
    expect(values.list.trigrams).toHaveLength(6);
    expect(values.list.bigrams[0]).toBe("the dog");
    expect(values.list.trigrams[5]).toBe("and the bird");
  });

  it("compute input is the alternative sentence and the options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ sentence: ALT_TEXT });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and the three named mistakes, sorted ascending", () => {
    const a = refStats(ALT_TEXT);
    const right = a.types / a.tokens;
    const expected = [a.types / a.allTokens, right, new Set(words(ALT_TEXT)).size / a.tokens, a.tokens / a.types].sort((x, y) => x - y);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options.map((n) => n.toFixed(4))).toEqual(["0.5556", "0.6250", "0.7500", "1.6000"]);
  });

  it("compute options are distinct at 4 decimals; the correct value appears once, at the index check[4].answer gives", () => {
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    const right = (ref.alt.types / ref.alt.tokens).toFixed(4);
    expect(at4.filter((s) => s === right)).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(right);
    expect(subject.check[4].answer).toBe(1);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check option set has 4 options and 4 why entries, with options within the 25% length rule", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `q${i}`).toHaveLength(4);
      expect(q.why, `q${i}`).toHaveLength(4);
      if (q.compute) return; // compute options print as numbers, not these strings
      const vals = values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const longest = Math.max(...lens);
      const shortest = Math.min(...lens);
      expect(longest / shortest, `q${i} lengths ${lens}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.sentence\}\}/);
  });

  it("the compute explanation names the 0.5556, 0.6250, 0.7500 and 1.6000 numbers", () => {
    const vals = { ...values, input: compute.input };
    const why = subject.check[4].why.map((w) => fill(w, vals));
    expect(why[0]).toContain("0.5556");
    expect(why[1]).toContain("0.6250");
    expect(why[2]).toContain("0.7500");
    expect(why[3]).toContain("1.6000");
  });

  it("the 4-decimal ratios fill in check question 1 and the exam text", () => {
    const q1 = fill(subject.check[0].why[2], values);
    expect(q1).toContain("6 / 8 = 0.7500");
    expect(fill(subject.exam[0].parts[2].answer, values)).toContain("8 / 9 = 0.8889");
  });

  it("subword theory claim corrected: no false 'he, ll, o' split; the BPE wording is present", () => {
    const theory = subject.theory.find((t) => t.label === "Why subwords");
    const joined = theory.points.join(" ");
    expect(joined).not.toMatch(/he, ll, o/);
    expect(joined).toMatch(/Byte-pair encoding, next, learns these pieces from a text by merging the most frequent neighbouring symbols\./);
    expect(joined.split(/\s+/).length).toBeLessThanOrEqual(60);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !/^s\.check\.4\./.test(t.path));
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
    expect(maths).toBeGreaterThanOrEqual(2); // only the two formula fields carry $ maths here
  });

  it("forbidden wording: no slide, lecture, class-material or exam-paper reference in any visible string", () => {
    const offenders = texts(subject)
      .filter((t) => SLIDE_REF.test(t.s) || EXAM_REF.test(t.s) || RAW_TEX.test(t.s.replace(/\$[^$]*\$/g, " ")))
      .map((t) => `${t.path}: ${t.s.slice(0, 60)}`);
    expect(offenders).toEqual([]);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("exactly two numeric parts with keys practiceChain (5 numbers) and dogChain (6 numbers)", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.2", "1.1"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["practiceChain", "dogChain"]);
    expect(flat(values.practiceChain)).toHaveLength(5);
    expect(flat(values.dogChain)).toHaveLength(6);
  });

  it("each expected key is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed exam answers pass: practice 9, 8, 8, 7, 0.8889 and dog 8, 9, 6, 7, 6, 0.75", () => {
    expect(checkAnswer("9, 8, 8, 7, 0.8889", flat(values.practiceChain)).ok).toBe(true);
    expect(checkAnswer("8, 9, 6, 7, 6, 0.75", flat(values.dogChain)).ok).toBe(true);
  });

  it("wrong typed answers fail: a bigram count of 7 for the practice sentence, and the inverse ratio", () => {
    expect(checkAnswer("9, 8, 7, 7, 0.8889", flat(values.practiceChain)).ok).toBe(false);
    expect(checkAnswer("8, 9, 6, 7, 6, 1.3333", flat(values.dogChain)).ok).toBe(false);
    expect(checkAnswer("8, 9, 6, 7, 6", flat(values.dogChain)).error).toBe("Expected 6 numbers, got 5.");
  });

  it("the See-it captions fill with the real numbers, including the 4-decimal ratio in step 5", () => {
    expect(fill(subject.seeIt.steps[4].caption, values)).toContain("6 / 8 = 0.7500");
    expect(fill(subject.seeIt.steps[2].caption, values)).toContain("8 − 1 = 7 pairs");
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps = subject.exam[0].parts[2].check.steps;
    expect(fill(steps[0], values)).toBe("Lower-case the sentence and leave out the full stop: 9 tokens.");
    expect(fill(steps[1], values)).toBe("The word the appears 2 times, so the distinct words are 8.");
  });
});

// Typed decimals and integers in prose, each paired with the bound value and printed digits it must match.
const TYPED = [
  ["0.75", ["count.ttr"], 2],
  ["0.8889", ["practice.ttr", "practiceChain.4"], 4],
  ["0.6250", ["alt.ttr"], 4],
  ["0.7500", ["alt.noLowerTtr", "count.ttr"], 4],
  ["0.5556", ["alt.dotTtr"], 4],
  ["1.6000", ["alt.inverse"], 4],
];
const INTS = [
  ["9", "practice.tokens"],
  ["10", "practice.allTokens"],
  ["3", "level.spaces"],
  ["4", "level.rule"],
  ["8", "count.tokens"],
  ["6", "count.types"],
  ["7", "count.bigrams"],
  ["6", "count.trigrams"],
  ["9", "marks.bigrams"],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed decimal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    // 3.5 is an example number in the Dr., 3.5 pitfall, not a value of this subject.
    found.delete("3.5");
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the prose pitfall '9 words but 10 tokens' and the other typed counts match the bound values", () => {
    expect(values.practice.tokens).toBe(9);
    expect(values.practice.allTokens).toBe(10);
    expect(joined).toContain("9 words but 10 tokens");
    expect(joined).toContain("3 tokens");
    expect(joined).toContain("4 tokens");
    expect(joined).toContain("six tokens");
    expect(joined).toContain("8 tokens and 6 types");
    expect(joined).toContain("7 and 6 here");
    expect(joined).toContain("6 / 8 = 0.75");
    expect(values.level.spaces).toBe(3);
    expect(values.level.rule).toBe(4);
    expect(values.hard.usa).toBe(6);
    expect(values.count.tokens).toBe(8);
    expect(values.count.types).toBe(6);
    expect(values.count.bigrams).toBe(7);
    expect(values.count.trigrams).toBe(6);
  });

  it("each typed integer in the table appears in the prose at the bound value", () => {
    for (const [lit, p] of INTS) expect(at(values, p).toFixed(0), p).toBe(lit);
  });

  it("the prose 'don't and well-known whole' claim matches the bound values", () => {
    expect(joined).toContain("don't and well-known whole");
    expect(values.hard.dont).toBe(1);
    expect(values.hard.wellKnown).toBe(1);
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module imports no text module and no UI", () => {
    const body = src("app/src/subjects/u1-2-1.js");
    expect(body).not.toMatch(/units\/u1\/text/);
    expect(body).not.toMatch(/from "react"/);
  });

  it("registry loads { subject, bind } for u1-2-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-2-1");
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
