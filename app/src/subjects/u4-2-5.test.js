// 4.2.5 Attention maps and heatmaps: bound values (recomputed independently of js/core), content rules,
// exam checks, KaTeX rendering, typed-literal guard (R38) and wiring. Template: u4.test.js (4.2.2).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-2-5.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-2-5.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent maths: written here, not imported from js/core, so a wrong core would be caught.
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const sum = (v) => v.reduce((t, x) => t + x, 0);
const softmax = (xs) => {
  const m = Math.max(...xs);
  const e = xs.map((x) => Math.exp(x - m));
  const s = sum(e);
  return e.map((x) => x / s);
};
const ROWS_Q = [[1, 0], [0, 1], [2, 0]];
const KEYS = [[1, 0], [0, 1], [0.5, 0.5]];
const MAP = ROWS_Q.map((q) => softmax(KEYS.map((k) => dot(q, k) / Math.sqrt(2))));
const ALT_SCORES = [4, 0, 2];
const ALT_DK = 4;

const bound = bind(subject);
const { values, compute } = bound;

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const close = (a, b, eps = 1e-12) => {
  expect(a.length, "length").toBe(b.length);
  a.forEach((x, i) => expect(Math.abs(x - b[i]), `index ${i}: ${x} vs ${b[i]}`).toBeLessThanOrEqual(eps));
};

// Every string the app fills or renders, with its path. `data` is raw input; `figure` is an author note.
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") out.push({ path, key, s: v });
  else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data" && k !== "figure") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

// Leaves of the raw tree (not f), with the two token-name strings allowed.
function rawLeafs(v, path = "values", out = []) {
  if (typeof v === "number" || typeof v === "string") out.push({ path, v });
  else if (Array.isArray(v)) v.forEach((x, i) => rawLeafs(x, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "f") rawLeafs(x, `${path}.${k}`, out);
  }
  return out;
}

describe("bind(subject): raw values", () => {
  it("bind() without the loaded text subject throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw leaf is finite, except the token names and the matrix texts", () => {
    const leafs = rawLeafs(values);
    expect(leafs.length).toBeGreaterThan(50);
    for (const { path, v } of leafs) {
      if (typeof v === "string") {
        expect(["values.tokens.0", "values.tokens.1", "values.tokens.2", "values.row3Top", "values.m.Q", "values.m.K", "values.m.scoreTable", "values.m.corrRow"], path).toContain(path);
      } else {
        expect(Number.isFinite(v), path).toBe(true);
      }
    }
  });

  it("the token names are dog, barked, it and the top token is dog", () => {
    expect(values.tokens).toEqual(["dog", "barked", "it"]);
    expect(values.row3Top).toBe("dog");
    expect(values.n).toBe(3);
    expect(values.askIndex).toBe(2);
    expect(values.tokens[values.askIndex]).toBe("it");
  });

  it("the typed Q, K, V, d_k of the map match the theory text", () => {
    expect(values.Q).toEqual([[1, 0], [0, 1], [2, 0]]);
    expect(values.K).toEqual([[1, 0], [0, 1], [0.5, 0.5]]);
    expect(values.V).toEqual([[1, 0], [0, 1], [1, 1]]);
    expect(values.dk).toBe(2);
    expect(values.sqrtDk).toBeCloseTo(Math.SQRT2, 12);
  });

  it("row 3 scores, scaled values, weights and sum match the independent maths", () => {
    expect(values.row3Scores).toEqual([2, 0, 1]);
    close(values.row3Scaled, [Math.SQRT2, 0, 1 / Math.SQRT2]);
    close(values.row3Weights, MAP[2]);
    expect(values.row3Weights[0]).toBeCloseTo(0.575975345, 8);
    expect(values.row3Sum).toBeCloseTo(1, 12);
    expect(values.row3TopWeight).toBe(values.row3Weights[0]);
  });

  it("row 3 scores are the dot products of the query it with each key", () => {
    const q = values.Q[2];
    expect(values.K.map((k) => dot(q, k))).toEqual(values.row3Scores);
  });

  it("exponentials and their sum reproduce the softmax of row 3", () => {
    expect(values.exps[0]).toBeCloseTo(Math.exp(Math.SQRT2), 9);
    expect(values.exps[1]).toBeCloseTo(1, 12);
    expect(values.exps[2]).toBeCloseTo(Math.exp(1 / Math.SQRT2), 9);
    expect(values.expSum).toBeCloseTo(sum(values.exps), 12);
  });

  it("the full map, row sums, column sums and total match the independent maths", () => {
    expect(values.mapWeights).toHaveLength(3);
    for (let i = 0; i < 3; i++) close(values.mapWeights[i], MAP[i]);
    close(values.mapRowSums, [1, 1, 1]);
    close(values.mapColSums, [0, 1, 2].map((j) => sum(MAP.map((r) => r[j]))));
    expect(values.mapColSums[0]).toBeCloseTo(1.2561, 4);
    expect(values.mapColSums[1]).toBeCloseTo(0.82017, 4);
    expect(values.mapTotal).toBeCloseTo(3, 12);
  });

  it("the partial map fills a and b so each row adds up to 1, and the column sums are 1.1, 1.3, 0.6", () => {
    expect(values.missingA).toBeCloseTo(0.1, 12);
    expect(values.missingB).toBeCloseTo(0.3, 12);
    expect(values.missingPair).toEqual([values.missingA, values.missingB]);
    close(values.partialFilled[1], [0.1, 0.8, 0.1]);
    close(values.partialFilled[2], [0.3, 0.3, 0.4]);
    close(values.partialColSums, [1.1, 1.3, 0.6]);
    expect(values.partialColSums.reduce((t, x) => t + x, 0)).toBeCloseTo(3, 12);
  });

  it("the compute input is the alternative row, and its weights are the independent softmax of the scaled scores", () => {
    const right = softmax(ALT_SCORES.map((x) => x / Math.sqrt(ALT_DK)));
    expect(values.alt.sqrtDk).toBe(2);
    close(values.alt.scaled, [2, 0, 1]);
    close(values.alt.weights, right);
    expect(compute.input).toEqual({ scores: [4, 0, 2], dk: 4 });
  });
});

describe("bind(subject): display strings and compute options", () => {
  it("f strings are 4-decimal strings, token names, or the top token", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) {
      if (s === "dog" || s === "barked" || s === "it") continue;
      expect(s, s).toMatch(/^-?\d+\.\d{4}$/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the printed values the figures and the prose rely on", () => {
    expect(values.f.row3Weights).toEqual(["0.5760", "0.1400", "0.2840"]);
    expect(values.f.row3Scaled).toEqual(["1.4142", "0.0000", "0.7071"]);
    expect(values.f.sqrtDk).toBe("1.4142");
    expect(values.f.mapColSums).toEqual(["1.2561", "0.8202", "0.9237"]);
    expect(values.f.mapRowSums).toEqual(["1.0000", "1.0000", "1.0000"]);
    expect(values.f.row3TopWeight).toBe("0.5760");
    expect(values.f.row3Sum).toBe("1.0000");
    expect(values.f.partialColSums).toEqual(["1.1000", "1.3000", "0.6000"]);
  });

  it("the compute options are 4 finite numbers, distinct at 4 dp, and the correct value 0.6652 sits once at index 2", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.6652")).toHaveLength(1);
    expect(at4[2]).toBe("0.6652");
    expect(subject.check[4].answer).toBe(2);
  });

  it("the four compute options are the right weight and the three named mistakes, all recomputed here", () => {
    const right = softmax(ALT_SCORES.map((x) => x / Math.sqrt(ALT_DK)));
    const expected = [
      softmax(ALT_SCORES)[0], // unscaled: no division
      softmax(ALT_SCORES.map((x) => x / ALT_DK))[0], // divided by d_k, not its square root
      right[0], // correct: first key, divided by sqrt(d_k)
      right[2], // last key's weight
    ].sort((a, b) => a - b);
    close(compute.options, expected);
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.2447", "0.5065", "0.6652", "0.8668"]);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has five questions, the fifth is the only compute question, and the answers are 1, 3, 0, 2, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 2]);
  });

  it("every check question has four options and four explanations, and no all-of-the-above option", () => {
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      for (const o of q.options) expect(String(o)).not.toMatch(/all of the above/i);
    }
  });

  it("the intuition calls row 3 the row of the token it, which is askIndex + 1", () => {
    expect(values.askIndex + 1).toBe(3);
    expect(subject.intuition.text).toMatch(/Row 3 is the token \{\{tokens\.2\}\}/);
  });

  it("seeIt has five captions and workItOut has six steps", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(6);
  });

  it("the arithmetic written into the prose holds", () => {
    // Check question 1 uses typed numbers, not bound values: assert the arithmetic.
    expect(1 - 0.5 - 0.3).toBeCloseTo(0.2, 12);
    expect(0.5 + 0.3).toBeCloseTo(0.8, 12);
    expect(0.5 + 0.3 + 0.5).toBeCloseTo(1.3, 12);
    // Exam part 2.1 and 2.2 arithmetic.
    expect(1 - 0.1 - 0.8).toBeCloseTo(0.1, 12);
    expect(1 - 0.3 - 0.4).toBeCloseTo(0.3, 12);
    expect((0.7 + 0.1 + 0.3).toFixed(1)).toBe("1.1");
    expect((0.2 + 0.8 + 0.3).toFixed(1)).toBe("1.3");
    expect((0.1 + 0.1 + 0.4).toFixed(1)).toBe("0.6");
    // Exam part 1.0: dot products written out.
    expect(2 * 1 + 0 * 0).toBe(values.row3Scores[0]);
    expect(2 * 0 + 0 * 1).toBe(values.row3Scores[1]);
    expect(2 * 0.5 + 0 * 0.5).toBe(values.row3Scores[2]);
  });

  it("a rounded 4-dp answer is within the checker's tolerance of the exact value", () => {
    for (const x of [...flat(values.row3Weights), ...flat(values.mapColSums), ...flat(values.partialColSums)]) {
      expect(Math.abs(Number(fmt(x)) - x)).toBeLessThanOrEqual(0.00005 + 1e-12);
    }
  });
});

describe("fill and KaTeX", () => {
  it("every prose string fills against the bound values, with no leftover braces (check 5 with its input)", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the compute question cannot be filled without its input (the input is supplied by Check)", () => {
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.scores\.0\}\}/);
  });

  it("each check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(String(w), vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(String(o), vals), `check ${i} option`).not.toThrow();
    });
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
    // This subject has 33 maths segments and formulas; the floor guards against the walk silently finding none.
    expect(maths).toBeGreaterThanOrEqual(30);
  });
});

describe("score table and heatmap colour examples (O4)", () => {
  // Hand-derived: sigmoid closed forms, no js/core.
  const sig = (z) => 1 / (1 + Math.exp(-z));

  it("tab: scaled [[2, 0], [1, 1]], weights sigmoid(2) / row 2 uniform, column sums add up to the token count", () => {
    const t = values.tab;
    expect(t.sqrtDk).toBe(2);
    expect(t.scaled).toEqual([[2, 0], [1, 1]]);
    expect(t.weights[0][0]).toBeCloseTo(sig(2), 12);
    expect(t.weights[0][1]).toBeCloseTo(1 - sig(2), 12);
    expect(t.weights[1]).toEqual([0.5, 0.5]);
    expect(t.colSums[0]).toBeCloseTo(sig(2) + 0.5, 12);
    expect(t.colSums[1]).toBeCloseTo(1 - sig(2) + 0.5, 12);
    expect(t.colSums[0] + t.colSums[1]).toBeCloseTo(2, 12);
    expect(t.topColumn).toBe(1);
    expect(values.f.tab.weights).toEqual([["0.8808", "0.1192"], ["0.5000", "0.5000"]]);
    expect(values.f.tab.colSums).toEqual(["1.3808", "0.6192"]);
    expect(values.tabRow1).toHaveLength(4);
    expect(values.tabRow2Cols).toHaveLength(4);
  });

  it("corr: fixed scale -1 to 1 gives (v + 1) / 2, fitted scale -0.6 to 0.8 gives (v + 0.6) / 1.4", () => {
    expect(values.corrFixed[0]).toBeCloseTo(0.2, 12);
    expect(values.corrFixed[1]).toBeCloseTo(0.6, 12);
    expect(values.corrFixed[2]).toBeCloseTo(0.9, 12);
    expect(values.corrFit[0]).toBeCloseTo(0, 12);
    expect(values.corrFit[1]).toBeCloseTo(0.8 / 1.4, 12);
    expect(values.corrFit[2]).toBeCloseTo(1, 12);
    expect(values.f.corr.fit).toEqual(["0.0000", "0.5714", "1.0000"]);
  });

  it("the worked row on a fitted scale: weight / range from the min", () => {
    const w = values.row3Weights;
    expect(values.fitT[0]).toBeCloseTo(1, 12);
    expect(values.fitT[1]).toBeCloseTo(0, 12);
    expect(values.fitT[2]).toBeCloseTo((w[2] - w[1]) / (w[0] - w[1]), 12);
    expect(values.f.fitT[2]).toBe("0.3302");
  });

  it("the new exam prompts sum to 10 marks, and every prompt states its total", () => {
    for (const p of subject.exam) {
      const stated = Number(/\((\d+) marks\)/.exec(p.prompt)?.[1]);
      expect(p.parts.reduce((t, x) => t + x.marks, 0), p.prompt).toBe(stated);
    }
  });

  it("theory has the fixed-or-fitted group, Remember last with 3 to 5 bullets, every item at most 60 words", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Fixed scale or fitted scale");
    expect(labels.at(-1)).toBe("Remember");
    const w = (t) => t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
    for (const t of subject.theory) expect(t.points.reduce((n, p) => n + w(p), 0), t.label).toBeLessThanOrEqual(60);
    const n = subject.theory.at(-1).points.length;
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(5);
  });
});

describe("exam checks", () => {
  // The four numeric parts that carry a checker, with the key each must point at.
  const EXPECTED = [
    ["0.0", "row3Scores"],
    ["0.1", "row3Weights"],
    ["1.0", "missingPair"],
    ["1.1", "partialColSums"],
    ["3.0", "tabRow1"],
    ["3.1", "tabRow2Cols"],
    ["4.0", "corrFixed"],
    ["4.1", "corrFit"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the eight checked parts carry the expected keys, in order", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed answers at 4 dp pass; the order matters; a wrong length is named", () => {
    const row = flat(values.row3Weights);
    expect(checkAnswer(row.map((n) => fmt(n)).join(", "), row).ok).toBe(true);
    expect(checkAnswer("0.5760, 0.2840, 0.1400", row).ok).toBe(false);
    const r = checkAnswer("0.5760, 0.1400", row);
    expect(r.ok).toBe(false);
    expect(r.error).toBe("Expected 3 numbers, got 2.");
  });

  it("row 3 scores accept [2, 0, 1] and reject a reordered answer", () => {
    expect(checkAnswer("2, 0, 1", [2, 0, 1]).ok).toBe(true);
    expect(checkAnswer("2, 1, 0", [2, 0, 1]).ok).toBe(false);
  });

  it("missingPair accepts a = 0.1, b = 0.3 and rejects [0.2, 0.3]", () => {
    expect(checkAnswer([0.1, 0.3], flat(values.missingPair)).ok).toBe(true);
    expect(checkAnswer("0.1, 0.3", flat(values.missingPair)).ok).toBe(true);
    expect(checkAnswer([0.2, 0.3], flat(values.missingPair)).ok).toBe(false);
  });

  it("partial column sums accept 1.1, 1.3, 0.6 and reject a swapped pair", () => {
    expect(checkAnswer("1.1, 1.3, 0.6", flat(values.partialColSums)).ok).toBe(true);
    expect(checkAnswer("1.3, 1.1, 0.6", flat(values.partialColSums)).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("0.5760, 0.1400, 9.9", flat(values.row3Weights));
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, true, false]);
  });
});

// R38: every decimal typed in the prose must equal a bound value at the digits it prints.
const TYPED = [
  ["0.5760", ["row3Weights.0", "mapWeights.2.0"], 4],
  ["0.1400", ["row3Weights.1", "mapWeights.2.1"], 4],
  ["0.2840", ["row3Weights.2", "mapWeights.2.2"], 4],
  ["0.4555", ["mapWeights.0.0", "mapWeights.1.1"], 4],
  ["0.2246", ["mapWeights.0.1", "mapWeights.1.0"], 4],
  ["0.3199", ["mapWeights.0.2", "mapWeights.1.2"], 4],
  ["1.2561", ["mapColSums.0"], 4],
  ["0.8202", ["mapColSums.1"], 4],
  ["0.9237", ["mapColSums.2"], 4],
  ["1.4142", ["sqrtDk", "row3Scaled.0"], 4],
  ["0.7071", ["row3Scaled.2"], 4],
  ["0.576", ["row3Weights.0"], 3],
  ["0.14", ["row3Weights.1"], 2],
  ["0.7", ["partialFilled.0.0"], 1],
  ["0.2", ["partialFilled.0.1"], 1],
  ["0.1", ["partialFilled.0.2", "missingA"], 1],
  ["0.8", ["partialFilled.1.1"], 1],
  ["0.3", ["partialFilled.2.0", "missingB"], 1],
  ["0.4", ["partialFilled.2.2"], 1],
  ["0.6", ["partialColSums.2"], 1],
  ["1.1", ["partialColSums.0"], 1],
  ["1.3", ["partialColSums.1"], 1],
  ["0.5", ["K.2.0", "K.2.1"], 1],
];
// Illustrative numbers in the heatmap pitfall ("0.5 on one map and 0.05 on another", "-0.2 to +0.2"): not computed.
const ILLUSTRATIVE = new Set(["0.05"]);

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table (or is illustrative)", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !ILLUSTRATIVE.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u4-2-5.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("registry loads { subject, bind } for u4-2-5 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-2-5");
  });
});

describe("R50 check question 4: option lengths", () => {
  const q4 = subject.check[3];
  const lengths = () => q4.options.map((o) => fill(String(o), values).length);

  it("the four options fill to 77 to 79 characters, so length gives no answer away", () => {
    expect(lengths()).toEqual([77, 79, 78, 77]);
    expect(Math.max(...lengths()) - Math.min(...lengths())).toBeLessThanOrEqual(2);
  });

  it("the answer is still option 2, the one that calls the weight a clue", () => {
    expect(q4.answer).toBe(2);
    expect(fill(q4.options[2], values)).toMatch(/a clue about where its weight went/);
  });
});

describe("student-facing wording", () => {
  it("no authored or bound string names the class slides, lectures or class materials (SLIDE_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});
