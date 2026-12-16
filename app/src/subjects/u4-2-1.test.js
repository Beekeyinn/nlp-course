// 4.2.1: binding, content, exam checks, typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { attention, matmul } from "../../../js/core/attention.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-2-1.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-2-1.js";
import { texts, rawLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Fillable/rendered strings with paths. Skip figure (note) and data (raw).

// Closed-form values, not from js/core: independent check.
const SQ2 = Math.SQRT2;
const softmax2 = (a, b) => {
  const ea = Math.exp(a);
  const eb = Math.exp(b);
  return [ea / (ea + eb), eb / (ea + eb)];
};
const SCALED = [
  [1 / SQ2, SQ2],
  [1 / SQ2, 3 / SQ2],
];
const WEIGHTS = [softmax2(SCALED[0][0], SCALED[0][1]), softmax2(SCALED[1][0], SCALED[1][1])];
const V = [
  [1, 0],
  [2, 1],
];
const OUTPUT = WEIGHTS.map(([w0, w1]) => [w0 * V[0][0] + w1 * V[1][0], w0 * V[0][1] + w1 * V[1][1]]);

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting (f and m are strings and are skipped)", () => {
    const { f, m, ...raw } = values;
    expect(typeof f).toBe("object");
    expect(typeof m).toBe("object");
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("matches the closed-form values: Q, K, V, scores, scaled, weights and output", () => {
    expect(values.Q).toEqual([
      [1, 1],
      [1, 2],
    ]);
    expect(values.K).toEqual([
      [1, 0],
      [1, 1],
    ]);
    expect(values.V).toEqual([
      [1, 0],
      [2, 1],
    ]);
    expect(values.scores).toEqual([
      [1, 2],
      [1, 3],
    ]);
    for (let i = 0; i < 2; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        expect(values.scaled[i][j]).toBeCloseTo(SCALED[i][j], 12);
        expect(values.weights[i][j]).toBeCloseTo(WEIGHTS[i][j], 12);
        expect(values.output[i][j]).toBeCloseTo(OUTPUT[i][j], 12);
      }
    }
    expect(values.dk).toBe(2);
    expect(values.n).toBe(2);
    expect(values.sqrtDk).toBeCloseTo(SQ2, 12);
  });

  it("the weight rows sum to one and the output is the typed hand value to 4 dp", () => {
    expect(values.weightSums).toHaveLength(2);
    for (const s of values.weightSums) expect(s).toBeCloseTo(1, 12);
    expect(fmt(values.output[0][0])).toBe("1.6698");
    expect(fmt(values.output[0][1])).toBe("0.6698");
    expect(fmt(values.output[1][0])).toBe("1.8044");
    expect(fmt(values.output[1][1])).toBe("0.8044");
  });

  it("exps and expSums of row 2 are the softmax parts, and exps / sum gives the weight", () => {
    expect(values.exps[1][0]).toBeCloseTo(Math.exp(1 / SQ2), 12);
    expect(values.exps[1][1]).toBeCloseTo(Math.exp(3 / SQ2), 12);
    expect(values.expSums[1]).toBeCloseTo(Math.exp(1 / SQ2) + Math.exp(3 / SQ2), 12);
    expect(values.exps[1][0] / values.expSums[1]).toBeCloseTo(values.weights[1][0], 9);
    expect(values.exps[1][1] / values.expSums[1]).toBeCloseTo(values.weights[1][1], 9);
  });

  it("exam checker keys: qkvAll has 12 numbers, weightsRow2 is row 2 of the weights, scoreCount is 16", () => {
    expect(flat(values.qkvAll)).toHaveLength(12);
    expect(values.qkvAll).toEqual([values.Q, values.K, values.V]);
    expect(values.weightsRow2).toHaveLength(2);
    expect(values.weightsRow2[0]).toBeCloseTo(WEIGHTS[1][0], 12);
    expect(values.weightsRow2[1]).toBeCloseTo(WEIGHTS[1][1], 12);
    expect(values.scoreCount).toBe(16);
  });

  it("the compute alternative: scores [2, 0], scaled [1.4142, 0] and weights [0.8044, 0.1956] for token 1", () => {
    expect(values.alt.scores).toEqual([2, 0]);
    expect(values.alt.sqrtDk).toBeCloseTo(SQ2, 12);
    expect(values.alt.scaled[0]).toBeCloseTo(2 / SQ2, 12);
    expect(values.alt.scaled[1]).toBeCloseTo(0, 12);
    expect(values.alt.weights[0]).toBeCloseTo(softmax2(2 / SQ2, 0)[0], 12);
    expect(values.alt.weights[1]).toBeCloseTo(softmax2(2 / SQ2, 0)[1], 12);
    expect(fmt(values.alt.weights[0])).toBe("0.8044");
    expect(fmt(values.alt.weights[1])).toBe("0.1956");
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the worked numbers", () => {
    expect(values.f.weights[1]).toEqual(["0.1956", "0.8044"]);
    expect(values.f.weights[0]).toEqual(["0.3302", "0.6698"]);
    expect(values.f.output[0]).toEqual(["1.6698", "0.6698"]);
    expect(values.f.output[1]).toEqual(["1.8044", "0.8044"]);
    expect(values.f.sqrtDk).toBe("1.4142");
    expect(values.f.scaled[1]).toEqual(["0.7071", "2.1213"]);
    expect(values.f.weightSums).toEqual(["1.0000", "1.0000"]);
    expect(values.f.exps[1][0]).toBe(fmt(Math.exp(1 / SQ2)));
    expect(values.f.exps[1][1]).toBe(fmt(Math.exp(3 / SQ2)));
    expect(Number(values.f.expSums[1])).toBeCloseTo(10.37, 2);
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.m holds the whole matrices as text: integers plain, otherwise 4 dp", () => {
    expect(values.m.Q).toBe("[[1, 1], [1, 2]]");
    expect(values.m.K).toBe("[[1, 0], [1, 1]]");
    expect(values.m.V).toBe("[[1, 0], [2, 1]]");
    expect(values.m.X).toBe("[[1, 0], [1, 1]]");
    expect(values.m.Wq).toBe("[[1, 1], [0, 1]]");
    expect(values.m.Wk).toBe("[[1, 0], [0, 1]]");
    expect(values.m.Wv).toBe("[[1, 0], [1, 1]]");
    expect(values.m.scores).toBe("[[1, 2], [1, 3]]");
    expect(values.m.scaled).toBe("[[0.7071, 1.4142], [0.7071, 2.1213]]");
    expect(values.m.weights).toBe("[[0.3302, 0.6698], [0.1956, 0.8044]]");
    expect(values.m.output).toBe("[[1.6698, 0.6698], [1.8044, 0.8044]]");
  });

  it("compute input carries the matrices as text, and the options are 4 finite distinct numbers", () => {
    expect(compute.input).toEqual({
      X: "[[1, 0], [0, 1]]",
      Wq: "[[2, 0], [0, 1]]",
      Wk: "[[1, 1], [0, 1]]",
      dk: 2,
    });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
  });

  it("the four options are the named results: no transpose 0.5000, divided by d_k 0.7311, correct 0.8044, unscaled 0.8808", () => {
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.5000", "0.7311", "0.8044", "0.8808"]);
  });

  it("the correct compute option (0.8044) appears exactly once, at index 2 = check[4].answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4.filter((s) => s === "0.8044")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.8044");
    expect(subject.check[4].answer).toBe(2);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([3, 1, 2, 0, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.X\}\}/);
  });

  it("seeIt has five captions and workItOut has six steps", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(6);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, " "); // TeX braces are not placeholders
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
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
    expect(maths).toBeGreaterThan(50);
  });

  it("the intuition text is at most 80 words and has no leftover braces once filled", () => {
    const words = fill(subject.intuition.text, values).split(/\s+/).filter(Boolean).length;
    expect(words).toBeLessThanOrEqual(80);
    expect(fill(subject.intuition.text, values)).not.toMatch(/\{\{|\}\}/);
  });
});

describe("exam checks", () => {
  // Expected key per checked part; a wrong key fails.
  const EXPECTED = [
    ["0.1", "qkvAll"],
    ["0.2", "weightsRow2"],
    ["1.1", "scoreCount"],
    ["2.0", "ex3QKV"],
    ["2.1", "ex3ScoresScaled"],
    ["2.2", "ex3Weights"],
    ["2.3", "ex3Out"],
    ["3.0", "ex4V"],
    ["3.1", "ex4Scores1"],
    ["3.2", "ex4Weights1"],
    ["3.3", "ex4Out1"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the eleven checked parts carry the expected keys", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    const keys = checked.map((x) => x.pt.check.expectedKey);
    expect(keys).toEqual(EXPECTED.map(([, k]) => k));
    for (const k of keys) expect(values).toHaveProperty(k);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("qkvAll accepts the 12 numbers typed at 4 dp in row order and rejects a swapped pair", () => {
    const want = flat(values.qkvAll);
    expect(checkAnswer("1, 1, 1, 2, 1, 0, 1, 1, 1, 0, 2, 1", want).ok).toBe(true);
    expect(checkAnswer("1, 1, 1, 2, 0, 1, 1, 1, 1, 0, 2, 1", want).ok).toBe(false);
  });

  it("weightsRow2 accepts the typed row and rejects its reverse (order matters)", () => {
    const want = flat(values.weightsRow2);
    expect(checkAnswer("0.1956, 0.8044", want).ok).toBe(true);
    expect(checkAnswer("0.8044, 0.1956", want).ok).toBe(false);
  });

  it("scoreCount accepts 16 and rejects 15", () => {
    expect(checkAnswer("16", flat(values.scoreCount)).ok).toBe(true);
    expect(checkAnswer("15", flat(values.scoreCount)).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("1, 1, 1, 2, 1, 0, 1, 9, 1, 0, 2, 1", flat(values.qkvAll));
    expect(r.ok).toBe(false);
    expect(r.results[7].ok).toBe(false);
    expect(r.results.filter((x) => x.ok)).toHaveLength(11);
  });
});

describe("content claims the text makes", () => {
  it("token 2's query [1,2] matches its own key [1,1] better than key 1: the score is 3 against 1", () => {
    expect(values.Q[1]).toEqual([1, 2]);
    expect(values.K[1]).toEqual([1, 1]);
    expect(values.scores[1][1]).toBeGreaterThan(values.scores[1][0]);
    expect(values.scores[1]).toEqual([1, 3]);
    expect(fill(subject.check[1].options[1], values)).toContain("the score is 3 against 1 for token 1");
  });

  it("the output is built from the weights and the values: Z = A V reproduces the bound output", () => {
    const Z = matmul(values.weights, values.V);
    for (let i = 0; i < 2; i += 1) for (let j = 0; j < 2; j += 1) expect(Z[i][j]).toBeCloseTo(values.output[i][j], 12);
  });

  it("swapping two rows of X swaps the two output rows and nothing else (permutation equivariance)", () => {
    const { X, Wq, Wk, Wv } = subject.data.examples.qkv;
    const swapped = [X[1], X[0]];
    const a = attention(matmul(swapped, Wq), matmul(swapped, Wk), matmul(swapped, Wv));
    expect(a.output[0][0]).toBeCloseTo(values.output[1][0], 12);
    expect(a.output[0][1]).toBeCloseTo(values.output[1][1], 12);
    expect(a.output[1][0]).toBeCloseTo(values.output[0][0], 12);
    expect(a.output[1][1]).toBeCloseTo(values.output[0][1], 12);
  });

  it("no sentence claims a tolerance, a rounding gap or an 'off by' size (R40)", () => {
    const prose = texts(subject).filter((t) => !t.path.startsWith("s.data"));
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|more than 0\.|less than 0\.|within 0\./i);
      }
    }
  });
});

// R38: typed prose literals equal bound values at printed digits. Brackets matched whole; bare decimals listed.
const ALL_PROSE = texts(subject).filter((t) => !t.path.startsWith("s.data"));
const PROSE = ALL_PROSE.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#")).join("\n");

// Array as text at dp digits, no spaces.
const asText = (v, dp) => (Array.isArray(v) ? `[${v.map((x) => asText(x, dp)).join(",")}]` : Number(v).toFixed(dp));

const MATRIX_LITERALS = [
  ["[[1,0],[1,1]]", ["X", "Wv", "K"], 0],
  ["[[1,1],[0,1]]", ["Wq"], 0],
  ["[[1,0],[0,1]]", ["Wk"], 0],
  ["[[1,1],[1,2]]", ["Q"], 0],
  ["[[1,0],[2,1]]", ["V"], 0],
  ["[[1,2],[1,3]]", ["scores"], 0],
  ["[[0.7071,1.4142],[0.7071,2.1213]]", ["scaled"], 4],
  ["[[0.3302,0.6698],[0.1956,0.8044]]", ["weights"], 4],
  ["[[1.6698,0.6698],[1.8044,0.8044]]", ["output"], 4],
];
const VECTOR_LITERALS = [
  ["[1,2]", ["Q.1"], 0],
  ["[1,1]", ["K.1", "Q.0"], 0],
  ["[1,3]", ["scores.1"], 0],
  ["[0.7071,2.1213]", ["scaled.1"], 4],
  ["[0.1956,0.8044]", ["weights.1"], 4],
];
// Bare prose decimals -> bound path, dp.
const BARE_DECIMALS = [["0.8044", ["weights.1.1"], 4]];

describe("typed-literal guard (R38)", () => {
  // Bracketed numbers: matrices first, then rows.
  const bracketed = (s) => {
    const mats = [...s.matchAll(/\[(?:\s*\[[-\d.,\s]+\]\s*,?)+\s*\]/g)].map((m) => m[0].replace(/\s/g, ""));
    const noMats = s.replace(/\[(?:\s*\[[-\d.,\s]+\]\s*,?)+\s*\]/g, " ");
    const vecs = [...noMats.matchAll(/\[[-\d.,\s]+\]/g)].map((m) => m[0].replace(/\s/g, ""));
    const rest = noMats.replace(/\[[-\d.,\s]+\]/g, " ");
    return { mats, vecs, rest };
  };
  const { mats, vecs, rest } = bracketed(PROSE);

  it("every typed matrix equals a bound matrix at the digits it prints", () => {
    expect(mats.length).toBeGreaterThan(5);
    for (const lit of mats) {
      const hit = MATRIX_LITERALS.find(([l]) => l === lit);
      expect(hit, `unknown matrix ${lit}`).toBeDefined();
      const [, paths, dp] = hit;
      const ok = paths.some((p) => asText(at(values, p), dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => asText(at(values, p), dp)).join(" / ")}`).toBe(true);
    }
  });

  it("every typed vector equals a bound row at the digits it prints", () => {
    expect(vecs.length).toBeGreaterThan(3);
    for (const lit of vecs) {
      const hit = VECTOR_LITERALS.find(([l]) => l === lit);
      expect(hit, `unknown vector ${lit}`).toBeDefined();
      const [, paths, dp] = hit;
      const ok = paths.some((p) => asText(at(values, p), dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => asText(at(values, p), dp)).join(" / ")}`).toBe(true);
    }
  });

  it("each bare decimal in the prose equals the bound value it stands for", () => {
    for (const [lit, paths, dp] of BARE_DECIMALS) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      expect(paths.some((p) => at(values, p).toFixed(dp) === lit), lit).toBe(true);
    }
  });

  it("every decimal outside brackets in the prose is in the bare table, and each table entry still appears", () => {
    const bare = rest.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
    const found = new Set([...bare.matchAll(/(?<![\w.])\d+\.\d+(?!\.\d)/g)].map((m) => m[0]));
    const known = new Set(BARE_DECIMALS.map(([lit]) => lit));
    expect([...found].filter((x) => !known.has(x)), "unknown decimals").toEqual([]);
    for (const [lit] of BARE_DECIMALS) expect(PROSE.includes(lit), lit).toBe(true);
  });

  it("every matrix and vector in the table still appears in the prose, so the table is not stale", () => {
    for (const [lit] of MATRIX_LITERALS) expect(mats.includes(lit), lit).toBe(true);
    for (const [lit] of VECTOR_LITERALS) expect(vecs.includes(lit), lit).toBe(true);
  });

  it("the square of the typed root is d_k = 2, so the sqrt written as root-2 is the bound sqrtDk", () => {
    expect(values.dk).toBe(2);
    expect(values.sqrtDk ** 2).toBeCloseTo(2, 12);
    expect(PROSE).toContain("√2");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u4-2-1.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("registry loads { subject, bind } for u4-2-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-2-1");
  });
});

describe("R49 polish", () => {
  const NOT_CORRECT_WORDS = /^Not correct/;

  it("check[0]: the correct option is index 3, and every option is within 25% of its length", () => {
    const q = subject.check[0];
    expect(q.answer).toBe(3);
    const correct = q.options[3].length;
    expect(q.options[3]).toMatch(/^The query asks what the token needs, the key labels it for matching/);
    q.options.forEach((o, j) => {
      const dev = Math.abs(o.length - correct) / correct;
      expect(dev, `option ${j} is ${o.length} chars against ${correct}`).toBeLessThanOrEqual(0.25);
    });
  });

  it("check[2]: option 0 and its why[0] carry the R49 wording, and the answer stays at index 2", () => {
    const q = subject.check[2];
    expect(q.answer).toBe(2);
    expect(q.options[0]).toBe("Every output row turns into a new vector, because the model reads the first token before the second.");
    expect(q.why[0]).toBe(
      "Not correct: the reason is wrong. Self-attention does not read left to right; each row is built from all tokens at once, so a swap cannot create new vectors, it only moves the rows.",
    );
    expect(q.why[0]).toMatch(NOT_CORRECT_WORDS);
  });

  it("check[4] why[0] names the wrong entries and keeps the transpose", () => {
    const why = subject.check[4].why[0];
    expect(why).toContain("which pairs the wrong entries: the rows of K meet the columns of Q.");
    expect(why).toContain("The scores must be $QK^\\top$.");
    expect(subject.check[4].answer).toBe(2);
  });

  it("the SHAPE constant keeps its comment tying n = 4 to exam part 2.1 wording", () => {
    const body = src("app/src/subjects/u4-2-1.js");
    expect(body).toMatch(/\/\/ Must match exam\[1\]\.parts\[0\]\.ask "n = 4 tokens"; no data example holds it\.\nconst SHAPE = \{ n: 4 \};/);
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

describe("extra exam problems (optimise batch O3)", () => {
  // Closed forms, not js/core. Example 3: X = [[2,0],[1,1]], Wq = I, Wk = swap, Wv = [[1,1],[0,1]].
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const w13 = sig(2 / SQ2); // weight on key 2 for token 1: scores [0, 2] over sqrt 2
  // Example 4: X = [[1],[2],[3]], Wv = 2, d_k = 1, so scores of token 1 are [1, 2, 3].
  const e = [Math.exp(1), Math.exp(2), Math.exp(3)];
  const esum = e[0] + e[1] + e[2];
  const w4 = e.map((x) => x / esum);

  it("example 3: Q, K, V, scores, scaled scores, weights and output match the closed forms", () => {
    expect(values.ex3.Q).toEqual([[2, 0], [1, 1]]);
    expect(values.ex3.K).toEqual([[0, 2], [1, 1]]);
    expect(values.ex3.V).toEqual([[2, 2], [1, 2]]);
    expect(values.ex3.scores).toEqual([[0, 2], [2, 2]]);
    expect(values.ex3.scaled[0][1]).toBeCloseTo(2 / SQ2, 12);
    expect(values.ex3.weights[0][1]).toBeCloseTo(w13, 12);
    expect(values.ex3.weights[1]).toEqual([0.5, 0.5]);
    expect(values.ex3.output[0][0]).toBeCloseTo((1 - w13) * 2 + w13 * 1, 12);
    expect(values.ex3.output[0][1]).toBeCloseTo(2, 12);
    expect(values.ex3.output[1]).toEqual([1.5, 2]);
  });

  it("example 4: V, scores, weights and output of token 1 match the closed forms", () => {
    expect(values.ex4V).toEqual([[2], [4], [6]]);
    expect(values.ex4Scores1).toEqual([1, 2, 3]);
    values.ex4Weights1.forEach((w, i) => expect(w).toBeCloseTo(w4[i], 12));
    expect(values.ex4Out1[0]).toBeCloseTo(2 * w4[0] + 4 * w4[1] + 6 * w4[2], 12);
    expect(values.ex4.dk).toBe(1);
    expect(values.ex4.sqrtDk).toBe(1);
  });

  it("the printed strings use plain integers or 4 decimals and carry the matrices", () => {
    expect(values.m.ex3.X).toBe("[[2, 0], [1, 1]]");
    expect(values.m.ex3.Wk).toBe("[[0, 1], [1, 0]]");
    expect(values.m.ex3.weights).toBe("[[0.1956, 0.8044], [0.5000, 0.5000]]");
    expect(values.m.ex3.output).toBe("[[1.1956, 2.0000], [1.5000, 2.0000]]");
    expect(values.m.ex4.X).toBe("[[1], [2], [3]]");
    expect(values.m.ex4.V).toBe("[[2], [4], [6]]");
    expect(values.m.ex4.scores1).toBe("[1, 2, 3]");
    expect(values.m.ex4.weights1).toBe("[0.0900, 0.2447, 0.6652]");
    expect(values.m.ex4.out1).toBe("[5.1504]");
  });

  it("each new checker accepts the typed 4-decimal answer and rejects a swapped pair", () => {
    expect(checkAnswer("2, 0, 1, 1, 0, 2, 1, 1, 2, 2, 1, 2", flat(values.ex3QKV)).ok).toBe(true);
    expect(checkAnswer("0.1956, 0.8044, 0.5, 0.5", flat(values.ex3Weights)).ok).toBe(true);
    expect(checkAnswer("0.8044, 0.1956, 0.5, 0.5", flat(values.ex3Weights)).ok).toBe(false);
    expect(checkAnswer("1.1956, 2, 1.5, 2", flat(values.ex3Out)).ok).toBe(true);
    expect(checkAnswer("2, 4, 6", flat(values.ex4V)).ok).toBe(true);
    expect(checkAnswer("0.0900, 0.2447, 0.6652", flat(values.ex4Weights1)).ok).toBe(true);
    expect(checkAnswer("5.1504", flat(values.ex4Out1)).ok).toBe(true);
    expect(checkAnswer("5.1", flat(values.ex4Out1)).ok).toBe(false);
  });

  it("every exam string fills, every part of the new problems is marked one mark at a time and the marks add to ten", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0)).toBe(10);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        const ans = fill(pt.answer, values);
        expect(ans).not.toMatch(/\{\{|undefined|NaN/);
        expect(ans).toMatch(/^1 mark:/);
        expect(ans.match(/\d mark:/g).length).toBeGreaterThanOrEqual(2);
      }
    }
    expect(subject.exam).toHaveLength(4);
  });

  it("the Remember group is last with five bullets", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
  });
});
