// 4.3.3 cross-attention: binding values, content rules, exam checks, typed-literal guard and forbidden wording.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-3-3.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u4-3-3.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

// Independent reference (plain Math, not js/core): scaled dot-product attention for one query.
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const softmax = (z) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const K = [[0, 1], [2, 0], [0.5, 0.5]];
const V = [[0, 1], [2, 0], [0, 2]];
const ref = (q, dk, scale = true) => {
  const scores = K.map((k) => dot(q, k));
  const scaled = scores.map((s) => (scale ? s / Math.sqrt(dk) : s));
  const weights = softmax(scaled);
  const context = [0, 1].map((j) => weights.reduce((t, w, i) => t + w * V[i][j], 0));
  return { scores, scaled, weights, context };
};
const CHAT = ref([2, 0], 2);
const DORT = ref([0, 2], 2);
const DORT_ROUNDED_W = DORT.weights.map((w) => Math.round(w * 1e4) / 1e4);
const DORT_CTX_HAND = [0, 1].map((j) => DORT_ROUNDED_W.reduce((t, w, i) => t + w * V[i][j], 0));
const ALT_Q = [2, 3];
const ALT_K = [[1, 0], [0, 1], [1, 1]];
const ALT_SCORES = ALT_K.map((k) => dot(ALT_Q, k));
const ALT_RIGHT = softmax(ALT_SCORES.map((s) => s / Math.SQRT2));
const ALT_BY_DK = softmax(ALT_SCORES.map((s) => s / 2));
const ALT_RAW = softmax(ALT_SCORES);

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const CHECK_INPUT = { ...values, input: compute.input };
// Compute question (check 5) fills with its input; every other path fills with the bound values.
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? CHECK_INPUT : values);

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves (decoder, source, chatTop, dortTop) are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(40);
  });

  it("names: two decoder words, three source words, and the top words of each row", () => {
    expect(values.decoder).toEqual(["chat", "dort"]);
    expect(values.source).toEqual(["The", "cat", "sleeps"]);
    expect(values.chatTop).toBe("cat");
    expect(values.dortTop).toBe("The");
    expect(values.rows).toBe(2);
    expect(values.cols).toBe(3);
  });

  it("chat scores, scaled scores, weights and context match the independent reference", () => {
    CHAT.scores.forEach((x, i) => expect(values.chatScores[i]).toBeCloseTo(x, 12));
    CHAT.scaled.forEach((x, i) => expect(values.chatScaled[i]).toBeCloseTo(x, 12));
    CHAT.weights.forEach((x, i) => expect(values.chatWeights[i]).toBeCloseTo(x, 12));
    CHAT.context.forEach((x, i) => expect(values.chatContext[i]).toBeCloseTo(x, 12));
    expect(values.chatSum).toBeCloseTo(1, 12);
  });

  it("dort scores, scaled scores, weights and exact context match the independent reference", () => {
    DORT.scores.forEach((x, i) => expect(values.dortScores[i]).toBeCloseTo(x, 12));
    DORT.scaled.forEach((x, i) => expect(values.dortScaled[i]).toBeCloseTo(x, 12));
    DORT.weights.forEach((x, i) => expect(values.dortWeights[i]).toBeCloseTo(x, 12));
    DORT.context.forEach((x, i) => expect(values.dortContext[i]).toBeCloseTo(x, 12));
  });

  it("the hand context (weights rounded to 4 dp first) matches the independent reference", () => {
    expect(DORT_ROUNDED_W).toEqual([0.576, 0.14, 0.284]);
    DORT_CTX_HAND.forEach((x, i) => expect(values.dortContextHand[i]).toBeCloseTo(x, 12));
  });

  it("top weights: chat's largest is 0.8482 on cat; dort's largest is 0.5760 on The", () => {
    expect(values.chatTopWeight).toBeCloseTo(CHAT.weights[1], 12);
    expect(values.chatTopValue).toEqual([2, 0]);
    expect(values.dortTopWeight).toBeCloseTo(DORT.weights[0], 12);
  });

  it("the softmax parts: exps are e to each chat scaled score, and their sum is the denominator", () => {
    CHAT.scaled.forEach((x, i) => expect(values.exps[i]).toBeCloseTo(Math.exp(x), 9));
    expect(values.expSum).toBeCloseTo(CHAT.scaled.reduce((t, x) => t + Math.exp(x), 0), 9);
  });

  it("the sqrt of d_k, d_k, d_v and the 5 by 7 by 64 shape", () => {
    expect(values.dk).toBe(2);
    expect(values.dv).toBe(2);
    expect(values.sqrtDk).toBeCloseTo(Math.SQRT2, 12);
    expect(values.wide).toEqual({ nq: 5, nk: 7, dk: 64 });
    expect(values.weightCount).toBe(35);
  });

  it("map rows sum to 1 each; column sums match the independent reference (total 2)", () => {
    expect(values.mapWeights[0]).toEqual(values.chatWeights);
    expect(values.mapWeights[1]).toEqual(values.dortWeights);
    values.mapRowSums.forEach((s) => expect(s).toBeCloseTo(1, 12));
    const cols = [0, 1, 2].map((j) => CHAT.weights[j] + DORT.weights[j]);
    cols.forEach((c, j) => expect(values.mapColSums[j]).toBeCloseTo(c, 12));
    expect(values.mapColSums.reduce((t, x) => t + x, 0)).toBeCloseTo(2, 12);
    expect(values.mapContext[0]).toEqual(values.chatContext);
    expect(values.mapContext[1]).toEqual(values.dortContext);
  });

  it("the chained checker keys hold the same numbers, in order", () => {
    expect(values.chatScoresScaled).toEqual([...values.chatScores, ...values.chatScaled]);
    expect(values.chatWeightsContext).toEqual([...values.chatWeights, ...values.chatContext]);
  });

  it("the compute example (q = [2, 3] over three keys): scaled, right, divide-by-d_k and unscaled weights", () => {
    ALT_SCORES.map((s) => s / Math.SQRT2).forEach((x, i) => expect(values.alt.scaled[i]).toBeCloseTo(x, 12));
    ALT_RIGHT.forEach((x, i) => expect(values.alt.weights[i]).toBeCloseTo(x, 12));
    ALT_BY_DK.forEach((x, i) => expect(values.alt.byDk[i]).toBeCloseTo(x, 12));
    ALT_RAW.forEach((x, i) => expect(values.alt.raw[i]).toBeCloseTo(x, 12));
    expect(values.alt.sqrtDk).toBeCloseTo(Math.SQRT2, 12);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the printed numbers", () => {
    expect(values.f.chatScores).toEqual(["0.0000", "4.0000", "1.0000"]);
    expect(values.f.chatScaled).toEqual(["0.0000", "2.8284", "0.7071"]);
    expect(values.f.chatWeights).toEqual(["0.0501", "0.8482", "0.1017"]);
    expect(values.f.chatContext).toEqual(["1.6964", "0.2535"]);
    expect(values.f.dortWeights).toEqual(["0.5760", "0.1400", "0.2840"]);
    expect(values.f.dortContext).toEqual(["0.2801", "1.1440"]);
    expect(values.f.dortContextHand).toEqual(["0.2800", "1.1440"]);
    expect(values.f.sqrtDk).toBe("1.4142");
    expect(values.f.chatSum).toBe("1.0000");
    expect(values.f.mapRowSums).toEqual(["1.0000", "1.0000"]);
  });

  it("every f leaf is a 4-decimal string (no NaN, undefined, dash or infinity) except the named string fields", () => {
    const named = new Set([...values.decoder, ...values.source, values.chatTop, values.dortTop]);
    const fLeaves = strLeaves(values.f);
    const numericLike = fLeaves.filter((s) => !named.has(s));
    expect(numericLike.length).toBeGreaterThan(40);
    for (const s of numericLike) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the compute question input is the alternative example (q, K arrays and d_k), not the worked example", () => {
    expect(compute.input).toEqual({ q: [2, 3], K: [[1, 0], [0, 1], [1, 1]], dk: 2 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options: sorted ascending = first key, divide by d_k, correct, unscaled (index 2 is correct)", () => {
    const named = [ALT_RIGHT[0], ALT_BY_DK[2], ALT_RIGHT[2], ALT_RAW[2]].sort((a, b) => a - b);
    expect(named.indexOf(ALT_RIGHT[2])).toBe(2);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(named[i], 12));
    // Named by position: 0 first key's weight, 1 divide by d_k, 2 correct (sqrt d_k), 3 unscaled.
    expect(compute.options[0]).toBeCloseTo(ALT_RIGHT[0], 12);
    expect(compute.options[1]).toBeCloseTo(ALT_BY_DK[2], 12);
    expect(compute.options[2]).toBeCloseTo(ALT_RIGHT[2], 12);
    expect(compute.options[3]).toBeCloseTo(ALT_RAW[2], 12);
  });

  it("compute options print at 4 dp as 0.0879, 0.6285, 0.7337, 0.8438, distinct, with the correct 0.7337 once at index 2", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4).toEqual(["0.0879", "0.6285", "0.7337", "0.8438"]);
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.7337")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.7337");
    expect(subject.check[4].answer).toBe(2);
  });

  it("the compute example scores are [2, 3, 5] by the plain dot products", () => {
    expect(ALT_SCORES).toEqual([2, 3, 5]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions; only question 5 is compute; answers 0, 3, 1, 2, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([0, 3, 1, 2, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question fills with the bound values (compute question also gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? CHECK_INPUT : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.q\.0\}\}/);
  });

  it("the compute question text shows the array input as numbers: q = [2, 3] and K's first key [1, 0]", () => {
    const text = fill(subject.check[4].q, CHECK_INPUT);
    expect(text).toContain("[2, 3]");
    expect(text).toContain("[1, 0]");
    expect(text).toContain("[1, 1]");
    expect(text).toContain("$d_k$ = 2");
  });

  it("correct options are not much longer than their distractors (the correct option is at most 1.25 times the mean of the other three)", () => {
    // Compute question prints the four numbers from compute.options, so its authored options are not displayed.
    subject.check.forEach((q, i) => {
      if (q.compute) return;
      const opts = q.options.map((o) => fill(o, values));
      const others = opts.filter((_, j) => j !== q.answer);
      const mean = others.reduce((t, s) => t + s.length, 0) / others.length;
      expect(opts[q.answer].length, `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the check's shape question uses the 5 by 7 shape in its correct option and in its weight count", () => {
    const why0 = fill(subject.check[0].why[0], values);
    expect(why0).toContain("5 by 7");
    expect(why0).toContain("35 weights");
    expect(fill(subject.check[0].options[0], values)).toBe("5 by 7");
  });

  it("the second check names the decoder asking and the encoder memory answering", () => {
    expect(subject.check[1].options[3]).toMatch(/Queries from the decoder, keys and values from the encoder/);
    expect(subject.check[1].answer).toBe(3);
  });

  it("the compute question's explanations use the alternative example numbers", () => {
    expect(fill(subject.check[4].why[0], CHECK_INPUT)).toContain("0.0879");
    expect(fill(subject.check[4].why[1], CHECK_INPUT)).toContain("0.6285");
    expect(fill(subject.check[4].why[2], CHECK_INPUT)).toContain("1.4142");
    expect(fill(subject.check[4].why[2], CHECK_INPUT)).toContain("0.7337");
    expect(fill(subject.check[4].why[3], CHECK_INPUT)).toContain("0.8438");
  });

  it("the calc steps fill with the real numbers", () => {
    const calc0 = fill(subject.workItOut.steps[0].calc, values);
    expect(calc0).toContain("[2, 0]");
    expect(calc0).toContain("(The)");
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("0.8482");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("seeIt has six captions (wiring first, then five stages) and the intuition is filled", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    expect(fill(subject.intuition.text, values)).toContain("chat");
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

  it("every check question fills with no leftover braces and the compute question uses its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? CHECK_INPUT : values;
      const pieces = [q.q, ...q.why, ...q.options];
      for (const s of pieces) {
        const out = fill(s, vals);
        expect(out, `check ${i}`).not.toMatch(/\{\{|undefined|NaN/);
      }
    });
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? CHECK_INPUT : values;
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
    expect(maths).toBeGreaterThanOrEqual(40);
  });

  it("the visible plain text of every string has no raw TeX leftovers outside the maths", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const plain = splitMath(fill(t.s, valsFor(t.path)))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(/\\[a-zA-Z]+|\$/);
    }
  });
});

describe("padded source and shape examples (O4)", () => {
  // Hand-derived: softmax over two scores is a sigmoid of their gap; no js/core.
  const sig = (z) => 1 / (1 + Math.exp(-z));

  it("padded: the third key is blocked, so softmax([0, 2.8284]) = [1 - sigmoid(2.8284), sigmoid(2.8284), 0]", () => {
    const p = values.padded;
    const w1 = sig(2 * Math.SQRT2);
    expect(p.weights[2]).toBe(0);
    expect(p.weights[1]).toBeCloseTo(w1, 12);
    expect(p.weights[0]).toBeCloseTo(1 - w1, 12);
    // context = w0 [0, 1] + w1 [2, 0]
    expect(p.context[0]).toBeCloseTo(2 * w1, 12);
    expect(p.context[1]).toBeCloseTo(1 - w1, 12);
    expect(values.f.padded.weights).toEqual(["0.0558", "0.9442", "0.0000"]);
    expect(values.f.padded.context).toEqual(["1.8884", "0.0558"]);
  });

  it("shape3: Q 3 by 2, K 4 by 2, V 4 by 3 give a 3 by 4 table, a 3 by 3 output, 24 and 36 multiply-adds, 4 and 2 keys read", () => {
    const s = values.shape3;
    expect([s.nq, s.nk, s.dk, s.dv]).toEqual([3, 4, 2, 3]);
    expect(values.shapeDims).toEqual([3, 4, 3, 3]);
    expect(s.macScores).toBe(3 * 4 * 2);
    expect(s.macBlend).toBe(3 * 3 * 4);
    expect(values.shapeReads).toEqual([4, 2]);
  });

  it("cmp: for the 5-token decoder and 7-token source, causal opens 15 of 25 pairs and cross opens all 35", () => {
    expect(values.cmp).toEqual({ causalOpen: 15, causalTotal: 25, crossOpen: 35 });
  });

  it("every exam prompt sums to its stated marks", () => {
    for (const p of subject.exam) {
      const stated = Number(/\((\d+) marks\)/.exec(p.prompt)?.[1]);
      expect(p.parts.reduce((t, x) => t + x.marks, 0), p.prompt).toBe(stated);
    }
  });

  it("theory has the comparison group, Remember last with 3 to 5 bullets, every item at most 60 words", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Masked, causal and cross attention");
    expect(labels.at(-1)).toBe("Remember");
    const w = (t) => t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
    for (const t of subject.theory) expect(t.points.reduce((n, p) => n + w(p), 0), t.label).toBeLessThanOrEqual(60);
    const n = subject.theory.at(-1).points.length;
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(5);
  });
});

describe("exam checks", () => {
  // Expected keys per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "chatScoresScaled", 6],
    ["0.2", "chatWeightsContext", 5],
    ["1.0", "dortScores", 3],
    ["1.1", "dortWeights", 3],
    ["1.2", "dortContext", 2],
    ["3.0", "paddedWeights", 3],
    ["3.1", "paddedContext", 2],
    ["4.0", "shapeDims", 4],
    ["4.1", "shapeMacs", 2],
    ["4.2", "shapeReads", 2],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the ten numeric parts carry the expected keys; the shape item (2) has no numeric check", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
    expect(subject.exam[2].parts.every((pt) => pt.check === undefined)).toBe(true);
  });

  it("each expected key is a finite list with the right count of numbers", () => {
    for (const [at, key, n] of EXPECTED) {
      const v = flat(values[key]);
      expect(v, key).toHaveLength(n);
      for (const x of v) expect(Number.isFinite(x), `${at} ${key}`).toBe(true);
    }
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(values[x.pt.check.expectedKey]);
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every numeric part", () => {
    const TYPED = {
      chatScoresScaled: "0, 4, 1, 0, 2.8284, 0.7071",
      chatWeightsContext: "0.0501, 0.8482, 0.1017, 1.6964, 0.2535",
      dortScores: "2, 0, 1",
      dortWeights: "0.5760, 0.1400, 0.2840",
      dortContext: "0.2801, 1.1440",
      paddedWeights: "0.0558, 0.9442, 0",
      paddedContext: "1.8884, 0.0558",
      shapeDims: "3, 4, 3, 3",
      shapeMacs: "24, 36",
      shapeReads: "4, 2",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(values[key]), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("the hand context 0.2800 (weights rounded first) passes the dort context part at the default tolerance", () => {
    expect(checkAnswer("0.2800, 1.1440", flat(values.dortContext)).ok).toBe(true);
  });

  it("a wrong count is named, and a value one digit off is rejected", () => {
    expect(checkAnswer("0, 4, 1", flat(values.chatScoresScaled))).toMatchObject({ ok: false, error: "Expected 6 numbers, got 3." });
    expect(checkAnswer("0, 4, 1, 0, 2.8284, 0.7171", flat(values.chatScoresScaled)).ok).toBe(false);
  });

  it("the scores in the wrong order (cat before The) are rejected by the ordered checker", () => {
    expect(checkAnswer("4, 0, 1, 0, 2.8284, 0.7071", flat(values.chatScoresScaled)).ok).toBe(false);
  });

  it("the exam steps fill with the real numbers", () => {
    const steps = subject.exam[0].parts[1].check.steps;
    expect(fill(steps[0], values)).toBe("Dot the query [2, 0] with each key: multiply the first entries, multiply the second entries, add.");
    expect(fill(steps[1], values)).toContain("1.4142");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match.
const TYPED = [
  ["0.5", ["K.2.0", "K.2.1"], 1],
  ["0.0501", ["chatWeights.0"], 4],
  ["0.8482", ["chatWeights.1"], 4],
  ["0.1017", ["chatWeights.2"], 4],
  ["1.6964", ["chatContext.0"], 4],
  ["0.2535", ["chatContext.1"], 4],
  ["2.8284", ["chatScaled.1"], 4],
  ["0.7071", ["chatScaled.2", "dortScaled.2"], 4],
  ["1.4142", ["sqrtDk", "dortScaled.0"], 4],
  ["0.5760", ["dortWeights.0"], 4],
  ["0.1400", ["dortWeights.1"], 4],
  ["0.2840", ["dortWeights.2"], 4],
  ["0.2801", ["dortContext.0"], 4],
  ["1.1440", ["dortContext.1"], 4],
  ["0.2800", ["dortContextHand.0"], 4],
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

  it("integer literals in the prose match their bound values: shapes 5 by 7 by 64 and 35 weights", () => {
    expect(values.wide).toEqual({ nq: 5, nk: 7, dk: 64 });
    expect(values.weightCount).toBe(35);
    expect(joined).toContain("5 by 7");
    expect(joined).toContain("35 weights");
    expect(joined).toContain("$d_k$ = 64");
  });

  it("the typed worked numbers in the trainer and in the exam answers are the same as the bound values", () => {
    expect(joined).toContain("[0, 4, 1]");
    expect(joined).toContain("[0, 2.8284, 0.7071]");
    expect(joined).toContain("[1.6964, 0.2535]");
    expect(joined).toContain("[2, 0, 1]");
  });

  it("the old wording is absent: no claim that dort is most on cat, and no square table for two decoder words", () => {
    expect(joined).not.toMatch(/dort[^.]*most on cat/i);
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        // The exam answer's "(0.2800 with weights rounded first)" is checked above; it is not a tolerance claim.
        expect(sentence, t.path).not.toMatch(/tolerance|off by|±/i);
      }
    }
  });
});

describe("forbidden wording (tests/lib/patterns.js)", () => {
  it("no visible string says slide, lecture, class material, or names the sample exam", () => {
    for (const t of texts(subject)) {
      const shown = fill(t.s, valsFor(t.path));
      expect(shown, t.path).not.toMatch(SLIDE_REF);
      expect(shown, t.path).not.toMatch(EXAM_REF);
    }
    for (const x of [values.decoder, values.source].flat()) expect(x).not.toMatch(SLIDE_REF);
  });

  it("the compute options and check text carry no forbidden wording either", () => {
    for (const q of subject.check) {
      for (const s of [q.q, ...q.options, ...q.why]) {
        expect(fill(s, CHECK_INPUT), s).not.toMatch(SLIDE_REF);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u4-3-3.js"), "utf8");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("the text module is plain data with no imports", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    expect(readFileSync(join(process.cwd(), "js/units/u4/text/u4-3-3.js"), "utf8")).not.toMatch(/^import\s/m);
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});
