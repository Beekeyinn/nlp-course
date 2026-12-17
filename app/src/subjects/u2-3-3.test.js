// 2.3.3 vector space model: binding values re-derived without js/core, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u2/text/u2-3-3.js";
import { RAW_TEX, EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u2-3-3.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain Math over lower-cased letter runs, no js/core import.
const words = (s) => s.toLowerCase().match(/[a-z]+/g) ?? [];
const VOCAB = ["i", "like", "nlp", "ai", "is", "amazing"];
const DOCS = ["I like NLP", "I like AI", "AI is amazing"];
const N = DOCS.length;
const df = (w) => DOCS.filter((d) => words(d).includes(w)).length;
const idfRef = (w) => Math.log10(N / df(w));
const tfRef = (text, w) => {
  const t = words(text);
  return t.filter((x) => x === w).length / t.length;
};
const tfidfRow = (text) => VOCAB.map((w) => tfRef(text, w) * idfRef(w));
const dotRef = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const normRef = (a) => Math.sqrt(dotRef(a, a));
const cosRef = (a, b) => dotRef(a, b) / (normRef(a) * normRef(b));
const q = tfidfRow("AI amazing");
const d1 = tfidfRow(DOCS[0]);
const d2 = tfidfRow(DOCS[1]);
const d3 = tfidfRow(DOCS[2]);
const cos = [cosRef(q, d1), cosRef(q, d2), cosRef(q, d3)];

// Counts: vocabulary cat, dog, bird over the two slide-style documents, written here by hand.
const cA = [1, 1, 0];
const cB = [1, 0, 1];

// Compute question input (not the worked documents).
const ALT = { documentA: "red blue blue", documentB: "red green" };
const altA = [1, 2, 0];
const altB = [1, 0, 1];

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure notes and the data block are author-only.

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values re-derived from the documents", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves (f, s) are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(50);
  });

  it("counts: docA [1,1,0] and docB [1,0,1] over cat, dog, bird; dot 1; lengths sqrt(2)", () => {
    expect(values.docA).toEqual(cA);
    expect(values.docB).toEqual(cB);
    expect(values.docDot).toBe(dotRef(cA, cB));
    expect(values.docNormA).toBeCloseTo(Math.SQRT2, 12);
    expect(values.docNormB).toBeCloseTo(Math.SQRT2, 12);
  });

  it("cosine 0.5, angle 60 degrees (acos 0.5), and the dot product over one length 0.7071", () => {
    expect(values.docCos).toBeCloseTo(0.5, 12);
    expect(values.docCos).toBeCloseTo(dotRef(cA, cB) / (Math.SQRT2 * Math.SQRT2), 12);
    expect(values.docAngle).toBeCloseTo(60, 9);
    expect(values.docOneLength).toBeCloseTo(1 / Math.SQRT2, 9);
  });

  it("TF-IDF inputs: vocabulary of 6 words, 3 documents, query length 2, TF 0.5, IDF of AI log10(3/2), of amazing log10(3)", () => {
    expect(values.vocabSize).toBe(VOCAB.length);
    expect(values.docsN).toBe(N);
    expect(values.queryLen).toBe(2);
    expect(values.queryTf).toBeCloseTo(0.5, 12);
    expect(values.idfAi).toBeCloseTo(idfRef("ai"), 9);
    expect(values.idfAmazing).toBeCloseTo(idfRef("amazing"), 9);
    expect(values.idfAi).toBeCloseTo(Math.log10(1.5), 9);
    expect(values.idfAmazing).toBeCloseTo(Math.log10(3), 9);
  });

  it("query vector is [0,0,0,0.0880,0,0.2386] (AI and amazing only)", () => {
    expect(values.queryRow).toHaveLength(VOCAB.length);
    values.queryRow.forEach((x, j) => expect(x).toBeCloseTo(q[j], 9));
    expect(values.queryRow.map((x) => x.toFixed(4))).toEqual(["0.0000", "0.0000", "0.0000", "0.0880", "0.0000", "0.2386"]);
    expect(values.qAi).toBeCloseTo(q[3], 9);
    expect(values.qAmazing).toBeCloseTo(q[5], 9);
  });

  it("Doc 3 weights: AI 0.0587, is 0.1590, amazing 0.1590 (exact values, 4 dp)", () => {
    expect(values.d3Ai).toBeCloseTo(d3[3], 9);
    expect(values.d3Is).toBeCloseTo(d3[4], 9);
    expect(values.d3Amazing).toBeCloseTo(d3[5], 9);
    expect([values.d3Ai, values.d3Is, values.d3Amazing].map((x) => x.toFixed(4))).toEqual(["0.0587", "0.1590", "0.1590"]);
  });

  it("hand method: dot 0.0431, query length 0.2543 and Doc 3 length 0.2324, from weights rounded to 4 dp", () => {
    const r4 = (v) => v.map((x) => Math.round(x * 1e4) / 1e4);
    const hq = r4(q);
    const h3 = r4(d3);
    expect(values.dot3).toBeCloseTo(dotRef(hq, h3), 12);
    expect(values.normQ).toBeCloseTo(normRef(hq), 12);
    expect(values.norm3).toBeCloseTo(normRef(h3), 12);
    expect(values.dot3.toFixed(4)).toBe("0.0431");
    expect(values.normQ.toFixed(4)).toBe("0.2543");
    expect(values.norm3.toFixed(4)).toBe("0.2324");
  });

  it("the exact Doc 3 length prints 0.2325, so the printed hand value 0.2324 is a deliberate rounding choice, not the exact length", () => {
    expect(normRef(d3).toFixed(4)).toBe("0.2325");
    expect(values.norm3).not.toBeCloseTo(normRef(d3), 4);
    expect(Math.abs(values.norm3 - normRef(d3))).toBeLessThan(2e-4);
  });

  it("the See-it caption and the exam answer both say |Doc 3| comes from weights rounded to 4 decimals, and the typed 0.2324 is the bound norm3", () => {
    expect(fill(subject.seeIt.steps[2].caption, values)).toBe("Take the length of the query, 0.2543, and of Doc 3, 0.2324 (from weights rounded to 4 decimals).");
    const ans = subject.exam[1].parts[1].answer;
    expect(ans).toContain("|Doc 3| = 0.2324 (from weights rounded to 4 decimals), so cosine");
    expect(values.norm3.toFixed(4)).toBe("0.2324");
    expect(values.f.norm3).toBe("0.2324");
  });

  it("the printed hand arithmetic reproduces: 0.0431 / (0.2543 x 0.2324) = 0.7293", () => {
    expect((0.0431 / (0.2543 * 0.2324)).toFixed(4)).toBe("0.7293");
    expect((0.088 * 0.0587 + 0.2386 * 0.159).toFixed(4)).toBe("0.0431");
  });

  it("ranking: exact cosines [0, 0.1999, 0.7293] for Doc 1, 2, 3, order [2,1,0], places [3,2,1]", () => {
    expect(values.scores).toHaveLength(3);
    values.scores.forEach((s, d) => expect(s).toBeCloseTo(cos[d], 9));
    expect(values.scores[0]).toBeCloseTo(0, 12);
    expect(values.scores[1].toFixed(4)).toBe("0.1999");
    expect(values.cos3).toBeCloseTo(cos[2], 9);
    expect(values.cos3.toFixed(4)).toBe("0.7293");
    expect(values.order).toEqual([2, 1, 0]);
    expect(values.places).toEqual([3, 2, 1]);
  });

  it("counts versus TF-IDF: count dot 6, count length sqrt(8), count cosine 0.75, TF-IDF cosine exactly 0", () => {
    const ca = [2, 1, 1, 1, 1, 0, 0];
    const cb = [2, 0, 1, 1, 0, 1, 1];
    expect(values.countDot).toBe(dotRef(ca, cb));
    expect(values.countNorm).toBeCloseTo(Math.sqrt(8), 12);
    expect(values.countCos).toBeCloseTo(0.75, 12);
    expect(values.countCos).toBeCloseTo(dotRef(ca, cb) / (Math.sqrt(8) * Math.sqrt(8)), 12);
    expect(values.tfidfCos).toBe(0);
  });

  it("ranking exam keys: queryWeights and rankedScores hold the same numbers the exam asks for", () => {
    expect(values.queryWeights[0]).toBeCloseTo(q[3], 9);
    expect(values.queryWeights[1]).toBeCloseTo(q[5], 9);
    expect(values.rankedScores).toEqual([values.scores[2], values.scores[1], values.scores[0]]);
    expect(values.countTfidfCos[0]).toBeCloseTo(0.75, 12);
    expect(values.countTfidfCos[1]).toBe(0);
  });

  it("compute example: vectors [1,2,0] and [1,0,1]; dot 1; lengths sqrt5 and sqrt2; cosine 0.3162; one-length 0.4472; presence 0.5", () => {
    expect(values.alt.A).toEqual(altA);
    expect(values.alt.B).toEqual(altB);
    expect(values.alt.dot).toBe(dotRef(altA, altB));
    expect(values.alt.normA).toBeCloseTo(Math.sqrt(5), 12);
    expect(values.alt.normB).toBeCloseTo(Math.SQRT2, 12);
    expect(values.alt.cos).toBeCloseTo(cosRef(altA, altB), 12);
    expect(values.alt.cos.toFixed(4)).toBe("0.3162");
    expect(values.alt.oneLength.toFixed(4)).toBe("0.4472");
    expect(values.alt.presence).toBeCloseTo(0.5, 12);
  });

  it("shown strings: docWords, queryText, rank order, altWords and the word list", () => {
    expect(values.s.docWords).toBe("cat, dog, bird");
    expect(values.s.queryText).toBe("AI amazing");
    expect(values.s.rank).toBe("Doc 3, Doc 2, Doc 1");
    expect(values.s.altWords).toBe("red, blue, green");
    expect(values.s.words).toEqual(["I", "like", "NLP", "AI", "is", "amazing"]);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the worked numbers and 2-decimal angle", () => {
    expect(values.f.docCos).toBe("0.5000");
    expect(values.f.docAngle).toBe("60.00");
    expect(values.f.qAi).toBe("0.0880");
    expect(values.f.qAmazing).toBe("0.2386");
    expect(values.f.cos3).toBe("0.7293");
    expect(values.f.scores).toEqual(["0.0000", "0.1999", "0.7293"]);
    expect(values.f.alt.cos).toBe("0.3162");
  });

  it("every f leaf is a 4-decimal string except the 2-decimal angle, with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{2,4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative pair of documents and options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, sorted ascending", () => {
    const expected = [values.alt.cos, values.alt.oneLength, values.alt.presence, values.alt.dot].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options).toEqual([...compute.options].sort((a, b) => a - b));
  });

  it("compute options are distinct at 4 dp and the correct cosine (recomputed from the input) appears exactly once, at index answer", () => {
    const tokens = [ALT.documentA, ALT.documentB].map(words);
    const vocab = [...new Set(tokens.flat())];
    const count = (t) => vocab.map((w) => t.filter((x) => x === w).length);
    const want = cosRef(count(tokens[0]), count(tokens[1])).toFixed(4);
    expect(want).toBe("0.3162");
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === want)).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(want);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("intuition text is at most 80 words (78 today) and its figure note is present", () => {
    const body = subject.intuition.text.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean);
    expect(body.length).toBeLessThanOrEqual(80);
    expect(subject.intuition.figure.length).toBeGreaterThan(20);
  });

  it("check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 0]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.documentA\}\}/);
  });

  it("the correct option is at most 1.25 times the mean length of the other three (option-length rule)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len[q.answer], `check ${i} correct option length vs mean ${mean.toFixed(1)}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the compute question's explanations use the alternative pair and its numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[0], vals)).toContain("0.3162");
    expect(fill(subject.check[4].why[0], vals)).toContain("[1, 2, 0]");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.4472");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.5000");
  });

  it("the ranking question's distractor is a real mistake: zebra changes nothing (scores kept)", () => {
    const why = fill(subject.check[2].why[3], values);
    expect(why).toContain(values.f.scores[2]);
    expect(why).toContain(values.f.scores[1]);
    expect(why).toContain(values.f.scores[0]);
  });

  it("workItOut has five calc steps and seeIt has six captions; the workItOut kind is calc", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(79);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^check\.4\./.test(t.path) || /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      // fill() throws on undefined and NaN; prose may legitimately say "undefined" (Check Q2 option).
      expect(out, t.path).not.toMatch(/\{\{|NaN|\[object Object\]/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    // 16 maths pieces in this subject: the two theory formulas, the question, five step formulas and the inline maths of the calc lines.
    expect(maths).toBe(16 + symbolCount(subject));
  });

  it("no filled plain text keeps raw TeX, a lone dollar or a slide or sample-exam reference (RAW_TEX, SLIDE_REF, EXAM_REF)", () => {
    for (const t of texts(subject)) {
      const vals = /check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const filled = fill(t.s, vals);
      const plain = splitMath(filled)
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join(" ");
      expect(plain, t.path).not.toMatch(/\$/);
      expect(filled, t.path).not.toMatch(SLIDE_REF);
      expect(filled, t.path).not.toMatch(EXAM_REF);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("exam checks", () => {
  // Fixed expectations per numeric part: a key pointing at another value fails.
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("four numeric parts carry the expected keys and default tolerance", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.0", "1.0", "1.1"].slice(0, 0).concat(["0.0", "1.0", "2.0"]).length ? ["0.0", "1.0", "1.1", "2.0"] : []);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["docCos", "queryWeights", "rankedScores", "countTfidfCos"]);
    for (const x of checked) expect(x.pt.check.tol ?? 1e-3).toBe(1e-3);
  });

  it("each expected key resolves to finite numbers in the bound values", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(want.length).toBeGreaterThan(0);
      for (const n of want) expect(Number.isFinite(n), x.pt.check.expectedKey).toBe(true);
    }
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed exam answers pass their checkers: docCos 0.5, queryWeights, rankedScores, countTfidfCos", () => {
    const TYPED = {
      docCos: "0.5",
      queryWeights: "0.0880, 0.2386",
      rankedScores: "0.7293, 0.1999, 0",
      countTfidfCos: "0.75, 0",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("a wrong ranking (Doc 1 and Doc 2 swapped) is rejected; one slip in the 4th decimal is accepted at 1e-3", () => {
    expect(checkAnswer("0.1999, 0.7293, 0", flat(values.rankedScores)).ok).toBe(false);
    expect(checkAnswer("0.7294, 0.1999, 0", flat(values.rankedScores)).ok).toBe(true);
  });

  it("a wrong count is named and a cosine with the length left out (0.5 against 1) is rejected", () => {
    expect(checkAnswer("0.0880", flat(values.queryWeights))).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
    expect(checkAnswer("1", flat(values.docCos)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps = subject.exam[0].parts[0].check.steps;
    expect(fill(steps[0], values)).toBe("cat dog is [1, 1, 0] and cat bird is [1, 0, 1].");
    expect(fill(steps[1], values)).toBe("Divide the dot product, 1, by both lengths.");
    const weights = subject.exam[1].parts[0].check.steps;
    expect(fill(weights[0], values)).toBe("TF is 1/2 = 0.5000 for each query word.");
  });
});

// Every decimal typed in prose, with the bound value and digits it must match. The hand value 0.2324 is listed on purpose (see norm3).
const TYPED = [
  ["0.5", ["docCos"], 1],
  ["1.4142", ["docNormA", "docNormB"], 4],
  ["0.0880", ["qAi", "queryWeights.0"], 4],
  ["0.2386", ["qAmazing", "queryWeights.1"], 4],
  ["0.1761", ["idfAi"], 4],
  ["0.4771", ["idfAmazing"], 4],
  ["0.0587", ["d3Ai"], 4],
  ["0.1590", ["d3Is", "d3Amazing"], 4],
  ["0.0431", ["dot3"], 4],
  ["0.2543", ["normQ"], 4],
  ["0.2324", ["norm3"], 4],
  ["0.7293", ["cos3", "scores.2"], 4],
  ["0.1999", ["scores.1"], 4],
  ["0.75", ["countCos"], 2],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose (outside placeholders and TeX sub/superscripts) is in the table", () => {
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

  it("multi-digit integers in prose are words or identities only: 10 (log base), no bound value is typed as an integer", () => {
    const bare = joined.replace(/\$[^$]*\$/g, " ");
    const ints = [...new Set([...bare.matchAll(/(?<![\w.])\d{2,}(?![\d.])/g)].map((m) => m[0]))];
    expect(ints.every((n) => n === "10" || n === "100"), JSON.stringify(ints)).toBe(true);
  });

  it("the writer's ask text keeps the IDF formula with base 10 and the query TF of 1/2", () => {
    expect(joined).toContain("log10(N / DF)");
    expect(values.queryLen).toBe(2);
  });

  it("no sentence claims a tolerance or a rounding gap without a check (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-3-3.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-3-3.js")).not.toMatch(/^import\s/m);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-3-3.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-3-3.js");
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
