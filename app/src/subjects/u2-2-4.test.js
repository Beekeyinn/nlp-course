// 2.2.4 Perplexity: binding values re-derived by hand, content rules, exam checks, typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u2/text/u2-2-4.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-2-4.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

const { values, compute } = bind(subject);

// Independent reference (plain arithmetic, no js/core): bigram counts over the three training sentences with markers.
const SENTS = [
  ["<s>", "i", "like", "nlp", "</s>"],
  ["<s>", "i", "like", "ai", "</s>"],
  ["<s>", "i", "love", "nlp", "</s>"],
];
const pairCount = (a, b) => SENTS.reduce((n, s) => n + s.slice(0, -1).filter((t, i) => t === a && s[i + 1] === b).length, 0);
const ctx = (a) => SENTS.reduce((n, s) => n + s.slice(0, -1).filter((t) => t === a).length, 0);
const VOCAB = ["i", "like", "nlp", "ai", "love", "</s>"]; // word types after <s>, </s> last: V = 6
const V_REF = VOCAB.length;
const mle = (a, b) => pairCount(a, b) / ctx(a);
const lap = (a, b) => (pairCount(a, b) + 1) / (ctx(a) + V_REF);
const ppOf = (ps) => Math.exp(-ps.reduce((s, p) => s + Math.log(p), 0) / ps.length);
const LIKE = [mle("<s>", "i"), mle("i", "like"), mle("like", "nlp"), mle("nlp", "</s>")];
const LIKE_PROB = LIKE.reduce((a, b) => a * b, 1);
const LOVE_K1 = [lap("<s>", "i"), lap("i", "love"), lap("love", "ai"), lap("ai", "</s>")];
const PROBS = [0.5, 0.25, 0.5];
const ALT = [0.5, 0.25, 0.125];

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

describe("bind(subject): raw values re-derived from the counts", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; no Infinity or NaN is bound (the unseen love-AI MLE is words, not a value)", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(JSON.stringify(values)).not.toMatch(/Infinity|NaN/);
  });

  it("vocabulary, tokens and predicted count: V = 6, five tokens with markers, N = 4 predicted", () => {
    expect(values.V).toBe(V_REF);
    expect(values.tokenCount).toBe(5);
    expect(values.N).toBe(4);
    expect(values.s.tokens).toBe("<s> I like NLP </s>");
  });

  it("pair factors, product and perplexity of I like NLP match the hand counts", () => {
    values.factors.forEach((x, i) => expect(x).toBeCloseTo(LIKE[i], 12));
    expect(values.factors[1]).toBeCloseTo(2 / 3, 12);
    expect(values.prob).toBeCloseTo(LIKE_PROB, 12);
    expect(values.prob).toBeCloseTo(0.3333, 4);
    expect(values.pp).toBeCloseTo(Math.pow(LIKE_PROB, -1 / 4), 12);
    expect(values.pp).toBeCloseTo(1.3161, 4);
  });

  it("pair counts are numerator and context count per pair: [3,3],[2,3],[1,2],[2,2]", () => {
    expect(values.pairCounts).toEqual([
      [pairCount("<s>", "i"), ctx("<s>")],
      [pairCount("i", "like"), ctx("i")],
      [pairCount("like", "nlp"), ctx("like")],
      [pairCount("nlp", "</s>"), ctx("nlp")],
    ]);
    expect(values.pairCounts).toEqual([[3, 3], [2, 3], [1, 2], [2, 2]]);
  });

  it("cross-entropy: nats = -ln(P)/N, bits = nats/ln2, and 2^bits returns the perplexity", () => {
    const nats = -Math.log(LIKE_PROB) / 4;
    expect(values.nats).toBeCloseTo(nats, 12);
    expect(values.bits).toBeCloseTo(nats / Math.LN2, 12);
    expect(values.twoToH).toBeCloseTo(values.pp, 12);
    expect(values.nats).toBeCloseTo(0.2747, 4);
    expect(values.bits).toBeCloseTo(0.3962, 4);
  });

  it("love AI without smoothing: factors 1, 1/3, 0, 1 and a zero product (perplexity is infinite in words only)", () => {
    expect(values.loveFactors[0]).toBeCloseTo(1, 12);
    expect(values.loveFactors[1]).toBeCloseTo(1 / 3, 12);
    expect(values.loveFactors[2]).toBe(0);
    expect(values.loveFactors[3]).toBeCloseTo(1, 12);
    expect(values.loveProb).toBe(0);
    expect(values.unseenCounts).toEqual([0, 1]);
  });

  it("love AI with add-one smoothing (V = 6): factors 4/9, 2/9, 1/7, 2/7; product 0.0040; PP 3.9686", () => {
    values.smoothFactors.forEach((x, i) => expect(x).toBeCloseTo(LOVE_K1[i], 12));
    expect(values.smoothFactors[0]).toBeCloseTo(4 / 9, 12);
    expect(values.smoothFactors[2]).toBeCloseTo(1 / 7, 12);
    const prob = LOVE_K1.reduce((a, b) => a * b, 1);
    expect(values.smoothProb).toBeCloseTo(prob, 12);
    expect(values.smoothProb).toBeCloseTo(0.004, 3);
    expect(values.smoothPp).toBeCloseTo(ppOf(LOVE_K1), 9);
    expect(values.smoothPp).toBeCloseTo(3.9686, 4);
  });

  it("I like NLP under add-one smoothing is 2.913 (the Unit 2 side figure)", () => {
    const k1 = [lap("<s>", "i"), lap("i", "like"), lap("like", "nlp"), lap("nlp", "</s>")];
    expect(values.likeK1Pp).toBeCloseTo(ppOf(k1), 9);
    expect(values.likeK1Pp).toBeCloseTo(2.913, 3);
  });

  it("three-probability problem: product 0.0625, PP 2.5198 = 2^(4/3), bits 4/3", () => {
    expect(values.probs).toEqual(PROBS);
    expect(values.nProbs).toBe(3);
    expect(values.product).toBeCloseTo(0.0625, 12);
    expect(values.pp3).toBeCloseTo(Math.pow(0.0625, -1 / 3), 12);
    expect(values.pp3).toBeCloseTo(2.5198, 4);
    expect(values.bits3).toBeCloseTo(4 / 3, 12);
    expect(values.bits3).toBeCloseTo(1.3333, 4);
  });

  it("four equal probabilities of 0.25 give perplexity 4; the die reading gives 6 and 4.4721", () => {
    expect(values.fourP).toBe(0.25);
    expect(values.four).toBeCloseTo(4, 12);
    expect(values.die.sides).toBe(6);
    expect(values.die.six).toBeCloseTo(6, 9);
    expect(values.die.loadedFirst).toBe(0.5);
    expect(values.die.loaded).toBeCloseTo(4.4721, 4);
    // Hand check: H = 0.5 + 5 * 0.1 * log2(10) = 2.161 bits; 2^H = 4.4721.
    expect(Math.pow(2, 0.5 + 0.5 * Math.log2(10))).toBeCloseTo(4.4721, 4);
  });

  it("intuition choices are 1/p per word: 2, 4, 2; the compare numbers are A 120 and B 85", () => {
    expect(values.choices).toEqual([2, 4, 2]);
    expect(values.ab).toEqual({ A: 120, B: 85 });
    expect(values.eq).toMatchObject({ n: 3, k: 8, p: 0.125, times: 24 });
    expect(values.eq.pp).toBeCloseTo(8, 9); // 7.999999999999998 in float, prints 8.0000
  });

  it("the alternative compute example (0.5, 0.25, 0.125): product 0.015625, right answer 4, two named mistakes", () => {
    expect(values.alt.product).toBeCloseTo(0.015625, 12);
    expect(values.alt.right).toBeCloseTo(4, 9);
    expect(values.alt.meanInverse).toBeCloseTo((2 + 4 + 8) / 3, 9);
    expect(values.alt.invProduct).toBeCloseTo(64, 9);
    expect(values.alt.right).toBeCloseTo(Math.pow(ALT.reduce((a, b) => a * b, 1), -1 / 3), 9);
  });

  it("exam expected-key values: likeChain 6 numbers, threeProductPp 2, four 1 number, bits3 1 number", () => {
    expect(flat(values.likeChain)).toHaveLength(6);
    expect(values.likeChain.slice(0, 4)).toEqual(values.factors);
    expect(flat(values.threeProductPp)).toHaveLength(2);
    expect(flat(values.four)).toHaveLength(1);
    expect(flat(values.bits3)).toHaveLength(1);
    expect(flat(values.smoothPp)).toHaveLength(1);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for every float leaf (integers print plain, see f.choices)", () => {
    // integers print plain (fmtTree), non-integers at 4 dp
    expect(values.f.factors).toEqual(["1", "0.6667", "0.5000", "1"]);
    expect(values.f.prob).toBe("0.3333");
    expect(values.f.pp).toBe("1.3161");
    expect(values.f.nats).toBe("0.2747");
    expect(values.f.bits).toBe("0.3962");
    expect(values.f.smoothPp).toBe("3.9686");
    expect(values.f.pp3).toBe("2.5198");
    expect(values.f.bits3).toBe("1.3333");
  });

  it("values.f prints 0.5 as 0.5000 and the raw probs stay numbers: the typed-literal guard reads the raw value", () => {
    expect(values.f.factors[2]).toBe("0.5000");
    expect(values.probs[0]).toBe(0.5);
    expect(values.probs[1]).toBe(0.25);
  });

  it("every f leaf is a string with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(40);
    for (const s of strings) expect(s).toMatch(/^-?\d+(\.\d+)?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞|Infinity/);
  });

  it("values.s holds the display strings: sentence, token list and pair labels", () => {
    expect(values.s.sentence).toBe("I like NLP");
    expect(values.s.tokens).toBe("<s> I like NLP </s>");
    expect(values.s.predicted).toBe("I, like, NLP and </s>");
    expect(values.s.pair0).toBe("P(I | <s>)");
    expect(values.s.pair3).toBe("P(</s> | NLP)");
    expect(values.s.pairUnseen).toBe("P(AI | love)");
    expect(values.s.loveSentence).toBe("I love AI");
  });

  it("compute input is the alternative set (0.5, 0.25, 0.125) and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ p1: 0.5, p2: 0.25, p3: 0.125 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the four named values sorted ascending, and the correct value 4 is at index 1", () => {
    expect(compute.options[0]).toBeCloseTo(0.015625, 12);
    expect(compute.options[1]).toBeCloseTo(4, 9);
    expect(compute.options[2]).toBeCloseTo((2 + 4 + 8) / 3, 9);
    expect(compute.options[3]).toBeCloseTo(64, 9);
  });

  it("compute options are distinct at 4 decimals and the correct value appears exactly once, at the check answer index", () => {
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    const hits = compute.options.map((n, i) => [n, i]).filter(([n]) => Math.abs(n - 4) < 1e-9);
    expect(hits).toHaveLength(1);
    expect(hits[0][1]).toBe(subject.check[4].answer);
    expect(subject.check[4].answer).toBe(1);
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
    expect(subject.check.map((q) => q.answer)).toEqual([1, 0, 3, 2, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills, with the compute question's input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.p1\}\}/);
  });

  it("each option set has 4 options and 4 why entries, and the correct option is never more than 1.25 times the mean of the other three", () => {
    subject.check.forEach((q, i) => {
      const len = (o) => fill(o, { ...values, input: compute.input }).length;
      const others = q.options.filter((_, j) => j !== q.answer).map(len);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len(q.options[q.answer]), `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
      expect(q.why).toHaveLength(4);
    });
  });

  it("the compute explanation uses the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[1], vals)).toContain("0.0156"); // f.alt.product at 4 dp
    expect(fill(subject.check[4].why[1], vals)).toContain("1/3");
  });

  it("check Q1 wrong-option explanation uses the bound N; Q2 uses the equal-probability values (8, 3, 24, 0.125)", () => {
    expect(fill(subject.check[0].why[2], values)).toContain("4");
    const why2 = subject.check[1].why.map((w) => fill(w, values)).join(" ");
    expect(why2).toContain("1/8");
    expect(why2).toContain("24");
  });

  it("the calc placeholders fill with the bound values (pair counts, factors, logs, H and PP)", () => {
    const calc1 = fill(subject.workItOut.steps[1].calc, values);
    expect(calc1).toContain("P(like | I) = 2 / 3 = 0.6667");
    expect(calc1).toContain("P(NLP | like) = 1 / 2 = 0.5000");
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("= 1.3161");
  });

  it("workItOut has seven steps (calc kind) and seeIt has six captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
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
    expect(maths).toBeGreaterThanOrEqual(20); // 21 maths pieces in this subject
  });

  it("no visible string shows raw TeX outside a $...$ pair (the lint's RAW_TEX rule, on the filled text)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue; // formula fields are TeX by design, rendered whole
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const plain = splitMath(fill(t.s, vals))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(/\\|\$/);
      expect(RAW_TEX.test(plain), t.path).toBe(false);
    }
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string", () => {
    const hits = [];
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      if (SLIDE_REF.test(out) || EXAM_REF.test(out)) hits.push(`${t.path}: ${out.slice(0, 80)}`);
    }
    expect(hits).toEqual([]);
  });
});

describe("exam checks", () => {
  // Each numeric part: expected key and tolerance, fixed here so a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "likeChain", undefined],
    ["0.2", "smoothPp", undefined],
    ["1.0", "threeProductPp", undefined],
    ["1.1", "four", undefined],
    ["1.2", "bits3", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the five numeric parts carry the expected keys; the other parts have no numeric check", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(subject.exam[0].parts[0].check).toBeUndefined();
    expect(subject.exam[2].parts[0].check).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 6, 1, 2, 1, 1", () => {
    expect(flat(values.likeChain)).toHaveLength(6);
    expect(flat(values.smoothPp)).toHaveLength(1);
    expect(flat(values.threeProductPp)).toHaveLength(2);
    expect(flat(values.four)).toHaveLength(1);
    expect(flat(values.bits3)).toHaveLength(1);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass each numeric part", () => {
    const TYPED = {
      likeChain: "1, 0.6667, 0.5, 1, 0.3333, 1.3161",
      smoothPp: "3.9686",
      threeProductPp: "0.0625, 2.5198",
      four: "4",
      bits3: "1.3333",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("a wrong count is named, and a value one digit off is rejected", () => {
    const want = flat(values.likeChain);
    expect(checkAnswer("1, 0.6667", want)).toMatchObject({ ok: false, error: "Expected 6 numbers, got 2." });
    expect(checkAnswer("1, 0.6667, 0.5, 1, 0.3333, 1.3106", want).ok).toBe(false);
  });

  it("the 1/N root trap: the sentence probability 0.3333 typed in place of the perplexity 1.3161 is rejected", () => {
    const r = checkAnswer("1, 0.6667, 0.5, 1, 0.3333, 0.3333", flat(values.likeChain));
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, true, true, true, true, false]);
  });

  it("the smoothing trap: the unsmoothed chain (love AI with 0 factor) is not the smoothPp answer", () => {
    expect(checkAnswer("3.9686", flat(values.loveProb)).ok).toBe(false);
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [
  ["0.5", ["probs.0", "probs.2", "factors.2"], 1],
  ["0.25", ["probs.1", "fourP"], 2],
  ["0.6667", ["factors.1"], 4],
  ["0.3333", ["prob", "loveFactors.1"], 4],
  ["1.3161", ["pp"], 4],
  ["0.4444", ["smoothFactors.0"], 4],
  ["0.2222", ["smoothFactors.1"], 4],
  ["0.1429", ["smoothFactors.2"], 4],
  ["0.2857", ["smoothFactors.3"], 4],
  ["3.9686", ["smoothPp"], 4],
  ["0.0040", ["smoothProb"], 4],
  ["0.0625", ["product"], 4],
  ["2.5198", ["pp3"], 4],
  ["2.52", ["pp3"], 2],
  ["1.333", ["bits3"], 3],
  ["1.3", ["pp"], 1],
];

// Integer literals in the same prose and the bound values they stand for.
const INT_TYPED = [
  ["85", "ab.B"],
  ["120", "ab.A"],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => !t.path.startsWith("s.check") && !/^s\.(intuition|workItOut|seeIt)/.test(t.path));
  const typed = prose.map((t) => ({ ...t, bare: t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ") }));
  const joined = typed.map((t) => t.bare).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the theory, exam and trainer prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of typed) {
      if (/^s\.(intuition|workItOut|seeIt)/.test(t.path)) continue;
      for (const m of t.bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("integer literals match the bound values: 85 and 120 (the two models), N = 4 and V = 6 in the prose", () => {
    for (const [lit, path] of INT_TYPED) {
      expect(at(values, path).toString()).toBe(lit);
      expect(joined).toContain(lit);
    }
    expect(joined).toMatch(/V = 6/);
    expect(joined).toMatch(/N = 4/);
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("reworded claims: new wording present, false old wording absent", () => {
  const all = texts(subject).map((t) => fill(t.s, { ...values, input: compute.input }).replace(/\s+/g, " ")).join("\n");
  it("theory pitfall: 'a longer sentence looks worse' (the old 'always' is gone)", () => {
    expect(all).toContain("Without it a longer sentence looks worse");
    expect(all).not.toMatch(/always looks worse/);
  });
  it("exam 1 part 1: 'choosing between 2.52 equally likely words' (the old die wording is gone)", () => {
    expect(all).toContain("choosing between 2.52 equally likely words at each word");
    expect(all).not.toMatch(/fair die with 2\.52 faces/);
  });
  it("trainer part 2: 'gets a smaller probability' (the old 'always have smaller probabilities' is gone)", () => {
    expect(all).toContain("A longer sentence gets a smaller probability, because every extra word multiplies by a number at most 1");
    expect(all).not.toMatch(/Longer sentences always have smaller probabilities/);
  });
  it("trainer conclusion: 'choosing between 1.3 equally likely words at each step' (the old 1.3-sided die is gone)", () => {
    expect(all).toContain("choosing between 1.3 equally likely words at each step");
    expect(all).not.toMatch(/1\.3-sided die/);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-2-4.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-2-4.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-2-4 and wires its lazy figures, and the id is in the migrated list", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-2-4");
    expect(src("js/units/migrated.js")).toMatch(/"u2-2-4"/);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-2-4.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-2-4.js");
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
