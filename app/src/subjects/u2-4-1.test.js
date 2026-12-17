// 2.4.1 from sparse to dense vectors: binding values, content rules, check and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { buildVocab, cosine, oneHot, tokenize } from "../../../js/core/embeddings.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-4-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { refHits } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-4-1.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference in plain Math (not js/core).
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const len = (a) => Math.sqrt(dot(a, a));
const cosRef = (a, b) => dot(a, b) / (len(a) * len(b));
const distRef = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0));
const MAN = [1, 7];
const WOMAN = [9, 7];
const ALT_A = [2, 5];
const ALT_B = [6, 8];

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const INPUT = { a1: 2, a2: 5, b1: 6, b2: 8 };
const WORDS = ["cat", "in", "the", "hat", "dog", "on", "mat", "bird", "tree"];

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite and there are plenty of them", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("counts: 12 tokens and 9 distinct words, in order of first appearance", () => {
    expect(values.tokens).toBe(12);
    expect(values.vocabSize).toBe(9);
    expect(values.words).toEqual(WORDS);
  });

  it("one-hot matrix is the 9 by 9 identity; cosine 0, distance sqrt 2, dot 0, norm 1", () => {
    expect(values.oneHots).toHaveLength(9);
    values.oneHots.forEach((row, i) => {
      expect(row).toHaveLength(9);
      row.forEach((x, j) => expect(x).toBe(i === j ? 1 : 0));
    });
    expect(values.oneHotDot).toBe(0);
    expect(values.oneHotNorm).toBe(1);
    expect(values.oneHotCos).toBe(0);
    expect(values.oneHotDist).toBeCloseTo(Math.SQRT2, 12);
  });

  it("man and woman: gaps [-8, 0], squares [64, 0], distance 8, dot 58, lengths sqrt 50 and sqrt 130", () => {
    expect(values.names).toEqual(["Gender", "Age"]);
    expect(values.man).toEqual(MAN);
    expect(values.woman).toEqual(WOMAN);
    expect(values.diff).toEqual([-8, 0]);
    expect(values.sq).toEqual([64, 0]);
    expect(values.sqSum).toBe(64);
    expect(values.dist).toBeCloseTo(distRef(MAN, WOMAN), 12);
    expect(values.dist).toBe(8);
    expect(values.prod).toEqual([9, 49]);
    expect(values.dotMW).toBe(58);
    expect(values.normMan).toBeCloseTo(Math.sqrt(50), 12);
    expect(values.normWoman).toBeCloseTo(Math.sqrt(130), 12);
  });

  it("man and woman cosine matches the independent reference (0.7194)", () => {
    expect(values.cos).toBeCloseTo(cosRef(MAN, WOMAN), 12);
    expect(values.cos).toBeCloseTo(0.7194, 4);
  });

  it("compute example [2, 5] and [6, 8]: abs gaps [4, 3], squares 25, distance 5, Manhattan 7, cosine 52 / (sqrt 29 * 10)", () => {
    expect(values.alt.abs).toEqual([4, 3]);
    expect(values.alt.sqSum).toBe(25);
    expect(values.alt.dist).toBe(5);
    expect(values.alt.dist).toBeCloseTo(distRef(ALT_A, ALT_B), 12);
    expect(values.alt.manhattan).toBe(7);
    expect(values.alt.cos).toBeCloseTo(cosRef(ALT_A, ALT_B), 12);
    expect(values.alt.cos).toBeCloseTo(52 / (Math.sqrt(29) * 10), 12);
  });

  it("table sizes: 50,000 by 300 is 15,000,000; one-hot 50,000 by 50,000; M plus N is 50,300", () => {
    expect(values.c).toEqual({
      M: "50,000",
      N: "300",
      entries: "15,000,000",
      oneHotEntries: "2,500,000,000",
      mPlusN: "50,300",
    });
    expect(50000 * 300).toBe(15000000);
    expect(50000 * 50000).toBe(2500000000);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the numeric results", () => {
    expect(values.f.oneHotCos).toBe("0.0000");
    expect(values.f.oneHotDist).toBe("1.4142");
    expect(values.f.dist).toBe("8.0000");
    expect(values.f.cos).toBe("0.7194");
    expect(values.f.normMan).toBe("7.0711");
    expect(values.f.normWoman).toBe("11.4018");
    expect(values.f.alt.cos).toBe("0.9656");
    expect(values.f.alt.dist).toBe("5.0000");
  });

  it("every numeric f leaf is a 4-decimal string; words and names are the only other strings", () => {
    const numeric = { ...values.f };
    delete numeric.words;
    delete numeric.names;
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    for (const s of strLeaves(numeric)) {
      expect(s).toMatch(/^-?\d+\.\d{4}$/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative pair [2, 5] and [6, 8]; options are 4 finite numbers", () => {
    expect(compute.input).toEqual(INPUT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the cosine, the distance, the Manhattan sum and the squared sum, sorted ascending", () => {
    const expected = [cosRef(ALT_A, ALT_B), distRef(ALT_A, ALT_B), 7, 25].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.9656", "5.0000", "7.0000", "25.0000"]);
  });

  it("compute options are distinct at 4 decimals and the correct distance appears exactly once, at the check answer index", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "5.0000")).toHaveLength(1);
    expect(subject.check[4].answer).toBe(1);
    expect(at4[subject.check[4].answer]).toBe("5.0000");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("exam is restored (one problem, 5 marks) and no trainer is written", () => {
    expect(subject.exam).toHaveLength(1);
    expect(subject.trainer ?? null).toBeNull();
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers 1, 1, 0, 2, 1", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 1, 0, 2, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each correct option is at most 1.25 times the mean length of the other three (no giveaway by length)", () => {
    subject.check.forEach((q, i) => {
      const lens = q.options.map((o) => o.length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer], `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the correct option of each question says what the core computes (content check)", () => {
    expect(subject.check[0].options[1]).toMatch(/equally far apart/);
    expect(subject.check[1].options[1]).toMatch(/entries, \{\{c\.N\}\} for each/);
    expect(subject.check[2].options[0]).toMatch(/learned list of real numbers/);
    expect(subject.check[3].options[2]).toMatch(/Dense vectors keep what the words share/);
    expect(subject.check[4].options[1]).toMatch(/square root of the summed squared/);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.a1\}\}/);
  });

  it("the compute question's explanation uses the alternative numbers: gaps 4 and 3, squares 25, root 5, Manhattan 7", () => {
    const vals = { ...values, input: compute.input };
    const why1 = fill(subject.check[4].why[1], vals);
    expect(why1).toContain("4 and 3");
    expect(why1).toContain("25");
    expect(why1).toContain("5");
    expect(fill(subject.check[4].why[2], vals)).toContain("7");
    expect(fill(subject.check[4].why[0], vals)).toContain("0.9656");
  });

  it("the Check pins the one-hot facts: a 9-long vector, dot 0, cosine 0 and distance 1.4142", () => {
    const why1 = fill(subject.check[0].why[1], values);
    expect(why1).toContain("dot product is 0");
    expect(why1).toContain("cosine is 0");
    expect(why1).toContain("distance is 1.4142");
    expect(fill(subject.check[0].why[0], values)).toContain("9 entries");
  });

  it("workItOut is a calc with seven steps that fill with the real numbers", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(fill(subject.workItOut.steps[0].calc, values)).toContain("tokens = 12, distinct words V = 9");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("= 8");
    expect(fill(subject.workItOut.steps[5].calc, values)).toContain("lengths = 7.0711 and 11.4018");
    expect(fill(subject.workItOut.steps[6].calc, values)).toContain("50,000 words × 300 numbers = 15,000,000 entries");
  });

  it("seeIt has six captions, one per table step", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("the intuition text fills and carries the bound numbers", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("cosine 0 and distance 1.4142");
    expect(out).toContain("[1, 7]");
    expect(out).toContain("[9, 7]");
    expect(out).toContain("8 apart with cosine 0.7194");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = [...texts(subject), { path: "intuition.text", key: "text", s: subject.intuition.text }];
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      // "}}" is legal inside $...$; braces are checked outside maths.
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
        if (!p.math) {
          expect(p.text, t.path).not.toMatch(/\\[A-Za-z]+/); // raw TeX must not leak into prose
          continue;
        }
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    // 9 pieces: three Theory formulas, four Work it out step formulas and the inline $M$ and $N$ of the last calc.
    expect(maths).toBe(9 + symbolCount(subject));
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string", () => {
    const hits = [];
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      hits.push(...refHits(fill(t.s, vals)).map((h) => `${t.path}: ${h}`));
    }
    for (const v of [values.f.oneHotDist, values.c.entries]) hits.push(...refHits(String(v)));
    expect(hits).toEqual([]);
  });

  it("theory item 3 pitfall carries the corrected claim and not the old universal one", () => {
    const body = JSON.stringify(subject.theory);
    expect(body).toContain("a single dimension usually does not mean gender or age");
    expect(body).not.toContain("no single dimension means gender or age");
  });

  it("theory is bulleted (points arrays) and every item has at least two points", () => {
    for (const item of subject.theory) {
      expect(Array.isArray(item.points), item.label).toBe(true);
      expect(item.points.length, item.label).toBeGreaterThanOrEqual(2);
    }
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [["0.7194", ["cos"], 4]];
// Illustrative vectors in theory ("King might be ..."): typed, not computed, so the guard skips them but pins where they sit.
const ILLUSTRATIVE = ["0.21", "-0.34", "0.89", "0.19", "-0.31", "0.86"];
// Two-plus-digit integers in prose: each is a bound value, or the illustrative "50 to 300" range.
const INTEGERS = { 12: "tokens", "50,000": "c.M", 300: "c.N", "15,000,000": "c.entries", 50: "range, illustrative" };

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ");
  const joined = prose.map((t) => bare(t.s)).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table or the illustrative king/queen vectors, and those sit only in the king sentence", () => {
    const known = new Set([...TYPED.map(([lit]) => lit), ...ILLUSTRATIVE]);
    const found = new Map();
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
    for (const t of prose) {
      for (const sentence of bare(t.s).split(/(?<=[.!?])\s+/)) {
        for (const lit of ILLUSTRATIVE) {
          if (new RegExp(`(?<![\\w.])${lit.replace(".", "\\.")}(?!\\d)`).test(sentence)) {
            expect(sentence, t.path).toMatch(/King|queen/);
          }
        }
      }
    }
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("every two-plus-digit integer in the prose is a bound value or the illustrative 50 to 300 range", () => {
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])\d{2,}(?:,\d{3})*(?![\w.\d])/g)) {
        expect(Object.keys(INTEGERS), `${t.path}: ${m[0]}`).toContain(m[0]);
      }
    }
    expect(values.tokens).toBe(12);
    expect(values.c.M).toBe("50,000");
    expect(values.c.N).toBe("300");
    expect(values.c.entries).toBe("15,000,000");
    expect(joined).toContain("12 tokens");
    expect(joined).toContain("50,000 words");
    expect(joined).toContain("15,000,000 entries");
  });

  it("the illustrative king and queen vectors are not computed and must not be read as results", () => {
    const king = prose.find((t) => /King might be/.test(t.s));
    expect(king, "king sentence").toBeDefined();
    expect(king.s).toContain("[0.21, -0.34, 0.89, ...]");
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-4-1.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-4-1.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-4-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-4-1");
  });
});

// Exam (restored): 5 marks as 3 + 2, two numeric checks. Expected values recomputed from js/core here, not read from bind.
describe("exam (restored): one-hot encoding", () => {
  const exam = subject.exam;
  const parts = exam[0].parts;
  const examTexts = () => texts(subject).filter((t) => t.path.startsWith("s.exam"));
  const checked = parts.filter((p) => p.check);
  const text = subject.data.onehotText;
  const refTokens = tokenize(text)[0];
  const refV = buildVocab([refTokens]).words.length;
  const independent = {
    tokensVocab: [refTokens.length, refV],
    oneHotCos: cosine(oneHot(0, refV), oneHot(1, refV)),
  };
  // Typed digits left after placeholders, maths and the "(n marks)" / "(n numbers)" counts.
  const typedDigits = (s) =>
    s
      .replace(/\{\{[^}]*\}\}/g, " ")
      .replace(/\$[^$]*\$/g, " ")
      .replace(/\(\d+ marks?\)/g, " ")
      .replace(/\(\d+ numbers?\)/g, " ");

  it("marks: prompt says 5, parts are 3 + 2, total 5 (the old total)", () => {
    expect(exam[0].prompt).toMatch(/\(5 marks\)/);
    expect(parts.map((p) => p.marks)).toEqual([3, 2]);
    expect(parts.reduce((t, p) => t + p.marks, 0)).toBe(5);
  });

  it("every exam string fills with bind values: no throw, no NaN, undefined or leftover braces", () => {
    const all = examTexts();
    expect(all.length).toBeGreaterThan(8);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/NaN|undefined|\{\{/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("independent recompute from js/core: 12 tokens, 9 distinct words, one-hot cosine 0", () => {
    expect(independent.tokensVocab).toEqual([12, 9]);
    expect(independent.oneHotCos).toBe(0);
    expect(independent.oneHotCos).toBeCloseTo(cosRef(oneHot(0, 9), oneHot(1, 9)), 12);
  });

  it("each expectedKey is finite, equals its independent recompute, and checkAnswer accepts it and rejects a changed value", () => {
    expect(checked.map((p) => p.check.expectedKey)).toEqual(["tokensVocab", "oneHotCos"]);
    for (const p of checked) {
      const key = p.check.expectedKey;
      const want = [].concat(independent[key]).flat();
      expect(want.every(Number.isFinite), key).toBe(true);
      expect([].concat(values[key]).flat(), key).toEqual(want);
      expect(checkAnswer(want.join(", "), want).ok, key).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong.join(", "), want).ok, key).toBe(false);
    }
  });

  it("multi-value checker: '12, 9' is accepted, a missing count is rejected", () => {
    expect(checkAnswer("12, 9", independent.tokensVocab).ok).toBe(true);
    expect(checkAnswer("12", independent.tokensVocab).ok).toBe(false);
  });

  it("typed-literal guard: filled answers quote the bound numbers", () => {
    const a0 = fill(parts[0].answer, values);
    expect(a0).toContain("Split on spaces: 12 tokens.");
    expect(a0).toContain("V = 9 (cat, in, the, hat, dog, on, mat, bird, tree).");
    const a1 = fill(parts[1].answer, values);
    expect(a1).toContain("dot product is 0");
    expect(a1).toContain("Cosine = 0 / (1 × 1) = 0.");
    expect(fill(parts[0].ask, values)).toContain(`the text “${text}”.`);
    expect(fill(parts[1].ask, values)).toContain("words, cat and in.");
  });

  it("typed digits are placeholders; the only literal digit is the structural 1 of a one-hot entry", () => {
    const hits = [];
    for (const t of examTexts()) for (const m of typedDigits(t.s).matchAll(/\d+(?:\.\d+)?/g)) hits.push(`${t.path}: ${m[0]}`);
    expect(hits.filter((h) => !/: 1$/.test(h))).toEqual([]);
  });

  it("part labels and check steps are plain words (no TeX, braces, underscores) and fill cleanly", () => {
    for (const p of checked) {
      expect(p.check.label).not.toMatch(/[{}$\\_^]/);
      for (const st of p.check.steps) expect(fill(st, values)).not.toMatch(/\{\{|NaN|undefined/);
    }
  });

  it("exam text carries no slide, lecture, class-material or sample-exam wording", () => {
    const hits = examTexts().flatMap((t) => refHits(fill(t.s, values)).map((h) => `${t.path}: ${h}`));
    expect(hits).toEqual([]);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-4-1.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-4-1.js");
    const { computeLabelErrors, labelOf } = await import("../../../js/shared/compute-labels.js");
    const { compute: c } = bindLabels(subj);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    expect(computeLabelErrors(c)).toEqual([]);
    for (const k of Object.keys(c.input)) {
      expect(labelOf(c, k)).toBe(c.labels[k]);
      expect(c.labels[k]).toMatch(/^[A-Za-z0-9 -]+$/);
    }
  });
});
