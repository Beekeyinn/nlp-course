// 4.2.3 multi-head attention: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { softmax } from "../../../js/core/attention.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-2-3.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-2-3.js";
import { texts, rawLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Closed forms computed here (not from js/core), so the golden values are checked independently.
const ALT_W = 1 / (1 + Math.exp(-(4 - 2))); // softmax([4, 2]) first entry = sigmoid(2)
const TWO_W0 = 1 / (1 + Math.exp(4)); // softmax([4, 8]) first entry = 1 / (1 + e^4)
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const intStr = (n) => String(n);
const thousands = (n) => n.toLocaleString("en-US");

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const [H1, H2] = values.q3Heads;
const [T1, T2] = [values.twoHead1, values.twoHead2];
const [V1, V2] = values.var3Heads;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined });
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("matches the Q3 golden values: head1 = 3, head2 = 9, concat [3, 9], and each head's q, k, v, score", () => {
    expect(values.x).toBe(3);
    expect(values.head1).toBe(3);
    expect(values.head2).toBe(9);
    expect(values.concat).toEqual([3, 9]);
    expect(values.q3Heads).toEqual([
      { q: 6, k: 3, v: 3, score: 18, weight: 1, output: 3 },
      { q: 3, k: 6, v: 9, score: 18, weight: 1, output: 9 },
    ]);
    expect(values.heads).toEqual([{ wq: 2, wk: 1, wv: 1 }, { wq: 1, wk: 2, wv: 3 }]);
    expect(values.sumHeads).toBe(12);
    expect(values.maxHeads).toBe(9);
  });

  it("matches the exam checker keys for Q3 and the second and third problems", () => {
    expect(values.q3PerHead).toEqual([[6, 3, 3, 18], [3, 6, 9, 18]]);
    expect(values.var3PerHead).toEqual([[2, 6, 4, 12], [4, 2, 10, 8]]);
    expect(values.var3Concat).toEqual([4, 10]);
    expect(V1.score).toBe(12);
    expect(V2.score).toBe(8);
  });

  it("two-token head 1 and head 2 match the closed forms (scores 4, 8; weights; outputs; concat)", () => {
    expect(values.twoXs).toEqual([1, 2]);
    expect(T1.q).toBe(4);
    expect(T1.k).toEqual([1, 2]);
    expect(T1.v).toEqual([1, 2]);
    expect(T1.scores).toEqual([4, 8]);
    expect(T1.weights[0]).toBeCloseTo(TWO_W0, 12);
    expect(T1.weights[1]).toBeCloseTo(1 - TWO_W0, 12);
    expect(T1.output).toBeCloseTo(TWO_W0 * 1 + (1 - TWO_W0) * 2, 12);
    expect(T2.q).toBe(2);
    expect(T2.k).toEqual([2, 4]);
    expect(T2.v).toEqual([3, 6]);
    expect(T2.output).toBeCloseTo(TWO_W0 * 3 + (1 - TWO_W0) * 6, 12);
    expect(values.twoConcat[0]).toBeCloseTo(1.98201379, 7);
    expect(values.twoConcat[1]).toBeCloseTo(5.94604137, 7);
    expect(values.twoHead1Qkv).toEqual([4, 1, 2, 1, 2]);
    expect(values.twoOutputs[0]).toBeCloseTo(values.twoConcat[0], 12);
    expect(values.twoOutputs[1]).toBeCloseTo(values.twoConcat[1], 12);
  });

  it("the head maps match the closed forms (token 1: 1/(2e+1) and e/(2e+1); head 2 uniform)", () => {
    const a = Math.E / (2 * Math.E + 1);
    const b = 1 / (2 * Math.E + 1);
    expect(values.mapHead1Row[0]).toBeCloseTo(a, 12);
    expect(values.mapHead1Row[1]).toBeCloseTo(b, 12);
    expect(values.mapHead1Row[2]).toBeCloseTo(a, 12);
    expect(values.mapHead2Row).toEqual([1 / 3, 1 / 3, 1 / 3].map((x) => expect.closeTo(x, 12)));
  });

  it("the cost numbers are exact: d_k = 64, 4 · 512 · 512 = 1,048,576, 8 · 512 · 64 = 262,144", () => {
    expect(values.dModel).toBe(512);
    expect(values.h).toBe(8);
    expect(values.dk).toBe(64);
    expect(values.paramsPerMatrix).toBe(262144);
    expect(values.paramsAll).toBe(1048576);
    expect(values.paramsTimesH).toBe(8388608);
    expect(values.threeMatrices).toBe(786432);
  });

  it("compute alternative: scores [4, 2], weights from the closed form, value 5.6424", () => {
    expect(values.alt.scores).toEqual([4, 2]);
    expect(values.alt.weights[0]).toBeCloseTo(ALT_W, 12);
    expect(values.alt.weights[1]).toBeCloseTo(1 - ALT_W, 12);
    expect(values.alt.v).toEqual([6, 3]);
    expect(values.alt.out).toBeCloseTo(ALT_W * 6 + (1 - ALT_W) * 3, 12);
    expect(fmt(values.alt.out)).toBe("5.6424");
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the printed numbers", () => {
    expect(values.f.alt.weights).toEqual(["0.8808", "0.1192"]);
    expect(values.f.mapHead1Row).toEqual(["0.4223", "0.1554", "0.4223"]);
    expect(values.f.mapHead2Row).toEqual(["0.3333", "0.3333", "0.3333"]);
    expect(values.f.twoConcat).toEqual(["1.9820", "5.9460"]);
    expect(values.f.twoHead1.weights).toEqual(["0.0180", "0.9820"]);
  });

  it("every f leaf is a string: integers plain, other numbers 4 decimals, with no NaN, undefined or dash placeholder", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    // Integer-valued raw numbers stay plain, so the text never prints "64.0000" for d_k.
    for (const s of strings) if (/\./.test(s)) expect(Number.isInteger(Number(s))).toBe(false);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the two-token alternative and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ x1: 2, x2: 1, wq: 2, wk: 1, wv: 3 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are distinct at 4 decimals and the correct value appears exactly once, at index 2", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "5.6424")).toHaveLength(1);
    expect(at4[2]).toBe("5.6424");
    expect(subject.check[4].answer).toBe(2);
  });

  it("the three distractors are the named mistakes, sorted ascending", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4).toEqual(["3.0000", "3.3576", "5.6424", "6.0000"]);
  });
});

describe("matrix examples with W_O (O4)", () => {
  // Hand-derived: sigmoid closed forms, no js/core.
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const a = sig(2) * 1 + (1 - sig(2)) * 3; // head 1: scores [4, 2], values [1, 3]
  const b = sig(1) * 2 + (1 - sig(1)) * 1; // head 2: scores [1, 0], values [2, 1]

  it("one token: every weight is 1, each head returns its value, concat [1, 2], output [7, 4]", () => {
    const w = values.wone;
    expect(w.heads.map((h) => h.weights)).toEqual([[1], [1]]);
    expect(w.heads.map((h) => h.scores)).toEqual([[3], [2]]); // decoy scores
    expect(values.woneOutputs).toEqual([1, 2]);
    expect(w.concat).toEqual([1, 2]);
    expect(values.woneOut).toEqual([1 * 1 + 2 * 3, 1 * 2 + 2 * 1]);
    expect(values.woneOut).toEqual([7, 4]);
  });

  it("two tokens, token 2 as query: scores [4, 2] and [1, 0], head outputs, concat and the W_O product match the closed forms", () => {
    const w = values.wo;
    expect(w.heads[0].q).toBe(2);
    expect(w.heads[0].k).toEqual([2, 1]);
    expect(w.heads[0].v).toEqual([1, 3]);
    expect(w.heads[0].scores).toEqual([4, 2]);
    expect(w.heads[0].weights[0]).toBeCloseTo(sig(2), 12);
    expect(w.heads[0].output).toBeCloseTo(a, 12);
    expect(w.heads[1].scores).toEqual([1, 0]);
    expect(w.heads[1].weights[0]).toBeCloseTo(sig(1), 12);
    expect(w.heads[1].output).toBeCloseTo(b, 12);
    expect(w.concat[0]).toBeCloseTo(a, 12);
    expect(w.concat[1]).toBeCloseTo(b, 12);
    // W_O = [[1, 0], [1, 2]]: [a, b] gives [a + b, 2b].
    expect(w.out[0]).toBeCloseTo(a + b, 12);
    expect(w.out[1]).toBeCloseTo(2 * b, 12);
    expect(values.f.wo.out).toEqual(["2.9695", "3.4621"]);
    expect(values.f.wo.concat).toEqual(["1.2384", "1.7311"]);
    expect(values.woHead1Scores).toEqual([[4, 2], w.heads[0].weights]);
  });

  it("the exam checker keys accept the true numbers and reject a swapped or unmixed answer", () => {
    expect(checkAnswer("1, 2", flat(values.woneOutputs)).ok).toBe(true);
    expect(checkAnswer("7, 4", flat(values.woneOut)).ok).toBe(true);
    expect(checkAnswer("1, 2", flat(values.woneOut)).ok).toBe(false); // concat without W_O
    expect(checkAnswer("4, 7", flat(values.woneOut)).ok).toBe(false); // columns swapped
    expect(checkAnswer("1.2384, 1.7311", flat(values.woOutputs)).ok).toBe(true);
    expect(checkAnswer("2.9695, 3.4621", flat(values.woOut)).ok).toBe(true);
    expect(checkAnswer("1.2384, 1.7311", flat(values.woOut)).ok).toBe(false);
  });

  it("the new exam prompts have parts that sum to their stated 10 marks", () => {
    for (const p of subject.exam) {
      const stated = Number(/\((\d+) marks\)/.exec(p.prompt)?.[1]);
      expect(p.parts.reduce((t, x) => t + x.marks, 0), p.prompt).toBe(stated);
    }
  });

  it("the shape and Remember groups exist, Remember last, every item at most 60 words", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels.at(-1)).toBe("Remember");
    expect(labels).toContain("Shapes with matrices and $W_O$");
    const w = (t) => t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
    for (const t of subject.theory) expect(t.points.reduce((n, p) => n + w(p), 0), t.label).toBeLessThanOrEqual(60);
    expect(subject.theory.at(-1).points.length).toBeGreaterThanOrEqual(3);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("workItOut has six steps and seeIt has five captions", () => {
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("check questions fill with the bound values; the compute question needs its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.x1\}\}/);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("the softmax exponent in the workItOut calc fills to e^{18}", () => {
    const calc = subject.workItOut.steps[3].calc;
    expect(fill(calc, values)).toContain("$e^{18}$");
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

  it("no rendered text keeps a brace placeholder or a stray dollar sign after fill", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, "");
      expect(out, t.path).not.toMatch(/\$|\{\{/);
    }
  });
});

describe("exam checks", () => {
  // Expected keys per checked part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "q3PerHead"],
    ["0.2", "concat"],
    ["1.1", "var3PerHead"],
    ["1.2", "var3Concat"],
    ["2.0", "twoHead1Qkv"],
    ["2.1", "twoHead1Scores"],
    ["2.2", "twoOutputs"],
    ["3.0", "dk"],
    ["3.1", "paramsAll"],
    ["4.0", "woneOutputs"],
    ["4.1", "woneOut"],
    ["5.0", "woHead1Scores"],
    ["5.1", "woOutputs"],
    ["5.2", "woOut"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the fourteen checked parts carry the expected keys, and each key exists in values", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => [x.at, x.pt.check.expectedKey])).toEqual(EXPECTED.map(([at, k]) => [at, k]));
    for (const x of checked) expect(values, x.pt.check.expectedKey).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the concatenated Q3 output accepts [3, 9] and rejects the sum 12", () => {
    const want = flat(values.concat);
    expect(checkAnswer("3, 9", want).ok).toBe(true);
    expect(checkAnswer("12", want).ok).toBe(false);
  });

  it("the two-token output accepts 1.982 and 1.9820 for head 1", () => {
    const want = flat(values.twoOutputs);
    expect(checkAnswer("1.982, 5.946", want).ok).toBe(true);
    expect(checkAnswer("1.9820, 5.9460", want).ok).toBe(true);
    expect(checkAnswer("1.9820, 5.9461", want).ok).toBe(true); // within 1e-3
    expect(checkAnswer("1.9820, 5.95", want).ok).toBe(false);
  });

  it("the Q3 per-head answer accepts the typed 8 numbers in order and rejects a swapped head", () => {
    const want = flat(values.q3PerHead);
    expect(checkAnswer("6, 3, 3, 18, 3, 6, 9, 18", want).ok).toBe(true);
    expect(checkAnswer("3, 6, 9, 18, 6, 3, 3, 18", want).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("3, 8", flat(values.concat));
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, false]);
  });
});

// R38: every decimal typed in the prose must equal a bound value at the digits it prints.
const TYPED = [
  ["0.0180", ["twoHead1.weights.0"], 4],
  ["0.9820", ["twoHead1.weights.1"], 4],
  ["1.9820", ["twoConcat.0"], 4],
  ["5.9460", ["twoConcat.1"], 4],
  ["0.4223", ["mapHead1Row.0"], 4],
  ["0.1554", ["mapHead1Row.1"], 4],
  ["0.3333", ["mapHead2Row.0"], 4],
];
const TOLERANCE_LITERALS = new Set(["0.001"]); // the checker tolerance, not a computed value

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => !t.path.startsWith("s.data"));
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed decimal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table (or is the checker tolerance)", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !TOLERANCE_LITERALS.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  // Typed integers and phrases: built from the bound values, so a change to bind or to the prose breaks the guard.
  const TYPED_PROSE = [
    `q = ${H1.q}, k = ${H1.k}, v = ${H1.v}, score ${H1.score}.`, // theory head 1 (typed)
    `q = ${H2.q}, k = ${H2.k}, v = ${H2.v}, score ${H2.score}.`, // theory head 2 (typed)
    `Each head has one token, so its weight is ${H1.weight}.`, // theory
    `So each head returns its own value: head 1 gives ${values.head1} and head 2 gives ${values.head2}.`, // theory trap
    `The scores ${H1.score} and ${H2.score} do not matter. Concatenate: [${values.concat.join(", ")}].`, // theory trap
    `The answer is [${values.concat.join(", ")}], not ${values.sumHeads}.`, // theory pitfall
    `scores [${T1.scores.join(", ")}], weights [${T1.weights.map((w) => fmt(w)).join(", ")}], output ${fmt(T1.output)}.`, // theory two tokens
    `Head 2: scores [${T2.scores.join(", ")}] again, weights [${T2.weights.map((w) => fmt(w)).join(", ")}], output ${fmt(T2.output)}.`,
    `Concatenate: [${fmt(values.twoConcat[0])}, ${fmt(values.twoConcat[1])}].`,
    `For token 1, head 1 weights are [${values.mapHead1Row.map((w) => fmt(w)).join(", ")}].`,
    `Head 2 weights are [${values.mapHead2Row.map((w) => fmt(w)).join(", ")}].`,
    `= ${values.dModel} and h = ${values.h}, each head has`, // theory cost
    `4 · ${values.dModel} · ${values.dModel} = ${thousands(values.paramsAll)} weights`,
    `8 · ${values.dModel} · ${values.dk} = ${thousands(values.paramsPerMatrix)} per matrix`, // exam 3.1
    `total 4 · ${thousands(values.paramsPerMatrix)} = ${thousands(values.paramsAll)}.`,
    `Head 1: q = ${H1.q}, k = ${H1.k}, v = ${H1.v}, score ${H1.score}. Head 2: q = ${H2.q}, k = ${H2.k}, v = ${H2.v}, score ${H2.score}.`, // exam 0.1
    `Head 2: q = ${H2.q}, k = ${H2.k}, v = ${H2.v}, score ${H2.score}, weight ${H2.weight}, output ${H2.output}.`, // worked numeric
    `head 1 output = 1 · ${values.head1} = ${values.head1} and head 2 output = 1 · ${values.head2} = ${values.head2}.`, // exam 0.2
    `Head 1: q = ${V1.q}, k = ${V1.k}, v = ${V1.v}, score ${V1.score}. Head 2: q = ${V2.q}, k = ${V2.k}, v = ${V2.v}, score ${V2.score}.`, // exam 1.1
    `concatenation [${values.var3Concat.join(", ")}].`, // exam 1.2
    `head 1 gives ${values.var3Concat[0]}, head 2 gives ${values.var3Concat[1]}`, // exam 1.2 sentence
    `Keys [1 · 1, 2 · 1] = [${T1.k.join(", ")}]`, // exam 2.0
    `Values [${T1.v.join(", ")}].`,
    `q = 2 · 2 = ${T1.q}.`,
    `Head 2: q = ${T2.q}, keys [${T2.k.join(", ")}], values [${T2.v.join(", ")}]`,
    `${fmt(T1.weights[0])} · ${T1.v[0]} + ${fmt(T1.weights[1])} · ${T1.v[1]} = ${fmt(T1.output)}.`, // exam 2.2
    `${fmt(T2.weights[0])} · ${T2.v[0]} + ${fmt(T2.weights[1])} · ${T2.v[1]} = ${fmt(T2.output)}.`,
    `Scores [4 · 1, 4 · 2] = [4, 8]`, // exam 2.1 (typed literal; the scores come from q times k)
    `x = ${values.x}, with attention dimension 1.`, // theory worked example
    `Take tokens x = [${values.twoXs.join(", ")}]`, // theory two tokens
  ];

  it("each typed integer phrase in the prose matches its bound value", () => {
    for (const frag of TYPED_PROSE) {
      expect(joined.includes(frag), frag).toBe(true);
    }
  });

  it("the trap scores 18, -100 and 1000 each give a softmax weight of exactly 1, and the prose names them", () => {
    for (const s of [18, -100, 1000]) expect(softmax([s])).toEqual([1]);
    expect(joined).toContain("whatever s is: 18, -100 or 1000.");
  });

  it("no sentence claims a difference exceeds a tolerance it does not (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/toleran|off by|more than 0\.\d|by more than|within \d/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    // Any mention of the text path (static, side-effect or dynamic import) fails: bind takes the loaded subject instead.
    const body = src("app/src/subjects/u4-2-3.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("registry loads { subject, bind } for u4-2-3 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-2-3");
  });
});

// Round 2 polish (R47, R49): thousands separators in the parameter question, plain integers in f, check[2] option shape, exam label.
describe("round 2: parameter counts and plain integers", () => {
  it("values.c holds the four parameter counts with thousands separators, and the raw numbers stay numbers", () => {
    expect(values.c.paramsAll).toBe("1,048,576");
    expect(values.c.paramsTimesH).toBe("8,388,608");
    expect(values.c.paramsPerMatrix).toBe("262,144");
    expect(values.c.threeMatrices).toBe("786,432");
    expect(values.paramsAll).toBe(1048576);
    expect(values.paramsTimesH).toBe(8388608);
    expect(values.paramsPerMatrix).toBe(262144);
    expect(values.threeMatrices).toBe(786432);
    expect(values.paramsAll + 0).toBe(1048576);
  });

  it("f prints integer-valued numbers plain: 1048576, 64, 512 (not 4-decimal)", () => {
    expect(values.f.paramsAll).toBe("1048576");
    expect(values.f.dk).toBe("64");
    expect(values.f.dModel).toBe("512");
    expect(values.f.h).toBe("8");
    expect(values.f.head1).toBe("3");
  });

  it("outside the matrix examples the only f uses are the non-integer two-token weights and output, still 4 decimals", () => {
    expect(values.f.alt.weights).toEqual(["0.8808", "0.1192"]);
    expect(values.f.alt.out).toBe("5.6424");
    expect(values.f.alt.weights.every((w) => /^\d\.\d{4}$/.test(w))).toBe(true);
    expect(/^\d\.\d{4}$/.test(values.f.alt.out)).toBe(true);
    const fUses = new Set();
    const scan = (v) => {
      if (typeof v === "string") for (const m of v.matchAll(/\{\{\s*f\.([^}]*?)\s*\}\}/g)) fUses.add(m[1]);
      else if (Array.isArray(v)) v.forEach(scan);
      else if (v && typeof v === "object") Object.values(v).forEach(scan);
    };
    scan(subject);
    // The matrix examples (wo, wone) print through f whatever their type; every other f use is a non-integer.
    expect([...fUses].filter((u) => !/^wo(ne)?\./.test(u)).sort()).toEqual(["alt.out", "alt.weights.0", "alt.weights.1"]);
  });
});

describe("round 2: parameter question (check[3]) rendering", () => {
  const q3 = subject.check[3];
  const rendered = () => [fill(q3.q, values), ...q3.options.map((o) => fill(o, values)), ...q3.why.map((w) => fill(w, values))].join("\n");

  it("the rendered question and its options and reasons use the separators", () => {
    const out = rendered();
    expect(out).toContain("1,048,576");
    expect(out).toContain("8,388,608");
    expect(out).toContain("262,144");
    expect(out).toContain("786,432");
    expect(fill(q3.options[0], values)).toBe("1,048,576, the same as one head of full width");
  });

  it("no bare 7-digit or larger count appears in the rendered parameter question", () => {
    expect(rendered()).not.toMatch(/\b(1048576|8388608|262144|786432)\b/);
  });

  it("the parameter answer is still option 0, the total", () => {
    expect(q3.answer).toBe(0);
    expect(q3.compute).toBeUndefined();
  });
});

describe("round 2: check[2] option shape", () => {
  const q2 = subject.check[2];

  it("the four options have near-equal length (longest within 25% of shortest)", () => {
    const lengths = q2.options.map((o) => fill(o, values).length);
    expect(Math.max(...lengths) / Math.min(...lengths)).toBeLessThanOrEqual(1.25);
  });

  it("the correct option is index 3 and the answer key matches it", () => {
    expect(q2.answer).toBe(3);
    expect(q2.options[3]).toContain("give a different pattern");
  });
});

describe("round 2: exam labels are plain text (R47)", () => {
  const labelled = subject.exam.flatMap((p) => p.parts.filter((pt) => pt.check).map((pt) => pt.check));

  it("exam part 3.0 check label reads Size of each key vector", () => {
    expect(subject.exam[3].parts[0].check.label).toBe("Size of each key vector");
  });

  it("no exam check label is math only: each keeps words outside $...$", () => {
    expect(labelled).toHaveLength(14);
    for (const c of labelled) {
      expect(c.label.replace(/\$[^$]*\$/g, "").trim().length, c.label).toBeGreaterThan(0);
    }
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
