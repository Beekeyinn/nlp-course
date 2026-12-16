// 4.1.2 subject: binding values, content rules, the compute question and the typed-literal guard (R38, R40). Template: u4.test.js.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-1-2.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-1-2.js";
import { rawLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent golden values: closed forms here, not js/core, so the check does not reuse the code under test.
const sig = (x) => 1 / (1 + Math.exp(-x)); // softmax of [x, 0], first entry
const W = sig(2); // weight on key 1 for scores [2, 0]
const OUT = 10 * W + 20 * (1 - W); // blend of values 10 and 20
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. data is raw input; figure is an author note, never rendered.
function texts(v, key = "", path = "s", out = [], { figures = false } = {}) {
  if (typeof v === "string") {
    if (figures || key !== "figure") out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out, { figures }));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts(x, k, `${path}.${k}`, out, { figures });
  }
  return out;
}

const bound = bind(subject);
const { values, compute } = bound;
// Compute question fills with its input, as Check does.
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: compute.input } : values);

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined });
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the worked example matches the closed forms: exps, sum, weights, output", () => {
    expect(values.scores).toEqual([2, 0]);
    expect(values.vals).toEqual([10, 20]);
    expect(values.gap).toBe(2);
    expect(values.exps[0]).toBeCloseTo(Math.exp(2), 12);
    expect(values.exps[1]).toBeCloseTo(1, 12);
    expect(values.expSum).toBeCloseTo(Math.exp(2) + 1, 12);
    expect(values.weights[0]).toBeCloseTo(W, 12);
    expect(values.weights[1]).toBeCloseTo(1 - W, 12);
    expect(values.weightSum).toBeCloseTo(1, 12);
    expect(values.output).toBeCloseTo(OUT, 12);
    expect(values.output).toBeCloseTo(11.19202922, 7);
  });

  it("the reference cases are right: equal shares, unit gap, hard lookup, the range points", () => {
    expect(values.even).toEqual([0.5, 0.5]);
    expect(values.unitGap[0]).toBeCloseTo(sig(1), 12);
    expect(values.unitGap[1]).toBeCloseTo(1 - sig(1), 12);
    expect(values.hard).toEqual([1, 0]);
    expect(values.mid).toBe(15);
    expect(values.nearHigh).toBe(17.5);
    expect(values.beyond).toBe(25);
  });

  it("the compute example (scores 3 and 2, values 30 and 60) matches the closed forms", () => {
    expect(values.alt.hard).toBe(30);
    expect(values.alt.weights[0]).toBeCloseTo(sig(1), 12);
    expect(values.alt.out).toBeCloseTo(30 * sig(1) + 60 * (1 - sig(1)), 12);
    expect(values.alt.share[0]).toBeCloseTo(0.6, 12);
    expect(values.alt.share[1]).toBeCloseTo(0.4, 12);
    expect(values.alt.mean).toBe(45);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds the 4-decimal strings the text and figures print", () => {
    expect(values.f.exps).toEqual(["7.3891", "1.0000"]);
    expect(values.f.expSum).toBe("8.3891");
    expect(values.f.weights).toEqual(["0.8808", "0.1192"]);
    expect(values.f.output).toBe("11.1920");
    expect(values.f.weightSum).toBe("1.0000");
    expect(values.f.unitGap).toEqual(["0.7311", "0.2689"]);
    expect(values.f.hard).toEqual(["1.0000", "0.0000"]);
    expect(values.f.even).toEqual(["0.5000", "0.5000"]);
    expect(values.f.mid).toBe("15.0000");
    expect(values.f.nearHigh).toBe("17.5000");
    expect(values.f.beyond).toBe("25.0000");
    expect(values.f.alt.hard).toBe("30.0000");
    expect(values.f.alt.out).toBe("38.0682");
    expect(values.f.alt.share).toEqual(["0.6000", "0.4000"]);
    expect(values.f.alt.mean).toBe("45.0000");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined or dash placeholder", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // a number here would print unrounded
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative example, and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ score1: 3, score2: 2, value1: 30, value2: 60 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are distinct at 4 decimals; the right value sits once, at the answer index", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4).toEqual(["30.0000", "38.0682", "42.0000", "45.0000"]);
    const right = subject.check[4].answer;
    expect(at4.filter((s) => s === values.f.alt.out)).toHaveLength(1);
    expect(at4[right]).toBe(values.f.alt.out);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 1, 0, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("the lesson has a calc work-out of five steps, four captions, two exam problems and no trainer block", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(4);
    expect(subject.exam).toHaveLength(2);
    expect(subject.exam.map((p) => p.parts.reduce((n, x) => n + x.marks, 0))).toEqual([10, 10]);
    expect(subject.trainer).toBeUndefined();
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.score1\}\}/);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const out = fill(t.s, valsFor(t.path));
      if (t.key === "formula") continue; // TeX formulas use braces of their own; checked for rendering below
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject, "", "s", [], { figures: false })) {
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
    expect(maths).toBeGreaterThan(10);
  });
});

describe("numeric claims in the text", () => {
  it("the theory weights and output hold at 4 decimals with the rounded weights and with the exact ones", () => {
    expect((0.8808 * 10 + 0.1192 * 20).toFixed(4)).toBe("11.1920");
    expect(fmt(OUT)).toBe("11.1920");
  });

  it("the compute 'exact weights' wording is needed: rounded weights would not give the printed output", () => {
    const roundedBlend = (0.7311 * 30 + 0.2689 * 60).toFixed(4);
    expect(roundedBlend).toBe("38.0670");
    expect(roundedBlend).not.toBe(values.f.alt.out);
    const why = subject.check[4].why[1];
    expect(why).toContain("exact weights");
    expect(why).toContain("{{f.alt.out}}");
  });

  it("softmax weights are strictly between 0 and 1 for the example scores and a wide gap", () => {
    for (const g of [2, 3, -6, 6, 0]) {
      const w = sig(g);
      expect(w).toBeGreaterThan(0);
      expect(w).toBeLessThan(1);
    }
    expect(values.weights.every((x) => x > 0 && x < 1)).toBe(true);
  });

  it("the output stays strictly inside the values, and moves toward value 10 as the first score grows, never reaching it", () => {
    const outAt = (g) => sig(g) * 10 + (1 - sig(g)) * 20;
    let prev = Infinity;
    for (let g = 0; g <= 30; g += 1) { // float output reaches 10 exactly near gap 37
      const o = outAt(g);
      expect(o).toBeGreaterThan(10);
      expect(o).toBeLessThan(20);
      expect(o).toBeLessThan(prev);
      prev = o;
    }
    expect(outAt(0)).toBe(15);
  });

  it("the mid-range point 17.5 is reached by weight 0.75 on the second value, and 25 is outside the range", () => {
    const w2 = 1 - sig(-Math.log(3)); // weight on 20 is 0.75 at a finite score gap
    expect(w2).toBeCloseTo(0.75, 12);
    expect(10 * (1 - w2) + 20 * w2).toBeCloseTo(17.5, 12);
    expect(values.beyond).toBeGreaterThan(values.vals[1]);
  });

  it("the unit-gap distractor is softmax of [1, 0], and gap 2 gives a larger first weight than gap 1", () => {
    expect(sig(2)).toBeGreaterThan(sig(1));
    expect(values.unitGap[0]).toBeCloseTo(sig(1), 12);
  });
});

// R38: every decimal typed anywhere in the text must equal a bound value at the digits it prints.
const TYPED = [
  ["0.8808", ["weights.0"], 4],
  ["0.1192", ["weights.1"], 4],
  ["11.1920", ["output"], 4],
];
const TOLERANCE_LITERALS = new Set(); // no tolerance is stated in this subject's text

describe("typed-literal guard (R38)", () => {
  // Figure notes are included here: the author wrote numbers in them, so they must agree too.
  const everything = texts(subject, "", "s", [], { figures: true });
  const joined = everything.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the text is in the table (or is a stated tolerance)", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of everything) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !TOLERANCE_LITERALS.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the text, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("no sentence states a tolerance or an error size, so none can overstate the rounding (R40)", () => {
    for (const t of everything) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|more than 0\.|within 0\./i);
      }
    }
  });
});

describe("R49 polish: outRounded, Q1 why[3] and compute why[1]", () => {
  it("alt.outRounded blends the 4-dp rounded weights, is finite, and differs from the exact output", () => {
    expect(values.alt.outRounded).toBeCloseTo(0.7311 * 30 + 0.2689 * 60, 9);
    expect(Number.isFinite(values.alt.outRounded)).toBe(true);
    expect(values.f.alt.outRounded).toBe("38.0670");
    expect(values.f.alt.outRounded).not.toBe(values.f.alt.out);
    expect(Math.abs(values.alt.out - values.alt.outRounded)).toBeGreaterThan(1e-3);
  });

  it("Q1 why[3] fills, and its claim holds: dividing the scores by their total gives the hard lookup here", () => {
    const why = subject.check[0].why[3];
    expect(why).toMatch(/^Not correct: all the weight on one key is a hard lookup\. For these scores, dividing each score by the total also gives/);
    expect(() => fill(why, values)).not.toThrow();
    const total = values.scores.reduce((t, x) => t + x, 0);
    expect(values.scores.map((s) => s / total)).toEqual(values.hard);
  });

  it("compute why[1] shows both the exact output 38.0682 and the rounded-weight output 38.0670", () => {
    const why = fill(subject.check[4].why[1], { ...values, input: compute.input });
    expect(why).toContain("38.0682");
    expect(why).toContain("38.0670");
    expect(why).toContain("Rounding the weights to four decimals first gives 38.0670");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u4-1-2.js")).not.toMatch(/units\/u4\/text/);
  });

  it("registry loads { subject, bind } for u4-1-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-1-2");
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

describe("sequence-to-sequence example and exam (optimise batch O3)", () => {
  // Independent closed forms: s = [1, 0], H = [[1,0],[0,1],[2,1]]; tanh constants from tables.
  const E = Math.E;
  const sum = E + 1 + E * E;
  const W = [E / sum, 1 / sum, (E * E) / sum];
  const TANH = [0.7615941559557649, 0.9640275800758169, 0.9950547536867305];
  const ADD = [TANH[1], 2 * TANH[0], TANH[2] + TANH[0]];
  const exs = ADD.map(Math.exp);
  const addSum = exs.reduce((t, x) => t + x, 0);

  it("the dot-product scores, weights and context match the closed forms", () => {
    expect(values.s2sScores).toEqual([1, 0, 2]);
    values.s2sWeights.forEach((w, i) => expect(w).toBeCloseTo(W[i], 12));
    expect(values.s2sContext[0]).toBeCloseTo(W[0] + 2 * W[2], 12);
    expect(values.s2sContext[1]).toBeCloseTo(W[1] + W[2], 12);
  });

  it("the additive scores and weights match the closed forms with identity matrices and v = [1, 1]", () => {
    values.s2sAddScores.forEach((e, i) => expect(e).toBeCloseTo(ADD[i], 12));
    values.s2sAddWeights.forEach((w, i) => expect(w).toBeCloseTo(exs[i] / addSum, 12));
    expect(values.s2s.params).toBe(10);
    expect(values.s2s.paramsBig).toBe(8256);
  });

  it("the printed strings: vectors in m, tanh values at 4 decimals in f", () => {
    expect(values.m.s).toBe("[1, 0]");
    expect(values.m.H).toBe("[[1, 0], [0, 1], [2, 1]]");
    expect(values.m.I).toBe("[[1, 0], [0, 1]]");
    expect(values.m.dotScores).toBe("[1, 0, 2]");
    expect(values.m.dotWeights).toBe("[0.2447, 0.0900, 0.6652]");
    expect(values.m.dotContext).toBe("[1.5752, 0.7553]");
    expect(values.m.addScores).toBe("[0.9640, 1.5232, 1.7566]");
    expect(values.m.addWeights).toBe("[0.2017, 0.3528, 0.4455]");
    expect(values.f.tanh).toEqual(["0.7616", "0.9640", "0.9951"]);
  });

  it("the typed tanh values the exam prompt gives still land the additive scores within the checker tolerance", () => {
    const typed = [0.9640, 0.7616 + 0.7616, 0.9951 + 0.7616];
    expect(checkAnswer(typed, flat(values.s2sAddScores)).ok).toBe(true);
    const w = typed.map(Math.exp);
    const t = w.reduce((a, b) => a + b, 0);
    expect(checkAnswer(w.map((x) => x / t), flat(values.s2sAddWeights)).ok).toBe(true);
  });

  it("the exam has two 10-mark problems and five checked parts with the expected keys", () => {
    const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
    expect(checked.map((x) => [x.at, x.pt.check.expectedKey])).toEqual([
      ["0.1", "s2sScores"],
      ["0.2", "s2sWeights"],
      ["0.3", "s2sContext"],
      ["1.1", "s2sAddScores"],
      ["1.2", "s2sAddWeights"],
    ]);
    for (const x of checked) {
      const want = flat(values[x.pt.check.expectedKey]);
      expect(checkAnswer(want, want).ok, x.at).toBe(true);
      expect(checkAnswer(want.map((n, i) => (i === 0 ? n + 0.01 : n)), want).ok, x.at).toBe(false);
    }
    expect(flat(values.s2sScores)).toHaveLength(3);
    expect(flat(values.s2sContext)).toHaveLength(2);
  });

  it("every exam string fills against the bound values and the answers are marked one mark at a time", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        expect(fill(pt.ask, values)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
        const ans = fill(pt.answer, values);
        expect(ans).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      }
    }
    const marked = subject.exam.flatMap((p) => p.parts).filter((pt) => /^1 mark:/.test(pt.answer));
    expect(marked.length).toBeGreaterThanOrEqual(7);
  });

  it("the filled model answers carry the live numbers", () => {
    const a = (i, j) => fill(subject.exam[i].parts[j].answer, values);
    expect(a(0, 2)).toContain("[0.2447, 0.0900, 0.6652]");
    expect(a(0, 3)).toContain("[1.5752, 0.7553]");
    expect(a(1, 1)).toContain("[0.9640, 1.5232, 1.7566]");
    expect(a(1, 2)).toContain("0.4455");
    expect(a(1, 2)).toContain("0.6652");
  });
});
