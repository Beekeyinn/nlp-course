// 4.2.4 sinusoidal positional encoding: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-2-4.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-2-4.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core): PE(p, d) = sin/cos of p / 10000^(2i/d), interleaved.
const omega = (i, d) => 1 / 10000 ** ((2 * i) / d);
const pe = (p, d) =>
  Array.from({ length: d }, (_, k) => {
    const a = p / 10000 ** ((2 * Math.floor(k / 2)) / d);
    return k % 2 === 0 ? Math.sin(a) : Math.cos(a);
  });
const deg = (x) => (x * Math.PI) / 180;
const GOLDEN_PE2 = [0.9093, -0.4161, 0.02, 0.9998]; // Q2, to 4 decimals

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const ALT = { pos: 5, d: 4 }; // compute question input: not the worked example

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves (f, g) are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(50);
  });

  it("pair layout: d = 4 gives two pairs, base 10000, exponents 0 and 0.5, divisors 1 and 100", () => {
    expect(values.pos).toBe(2);
    expect(values.d).toBe(4);
    expect(values.pairs).toBe(2);
    expect(values.base).toBe(10000);
    expect(values.exps).toEqual([0, 0.5]);
    expect(values.divisors[0]).toBeCloseTo(1, 12);
    expect(values.divisors[1]).toBeCloseTo(100, 9);
  });

  it("golden Q2: angles 2 and 0.02, wavelengths 2pi and 2pi*100, PE(2) matches the independent reference", () => {
    expect(values.angles[0]).toBeCloseTo(2, 12);
    expect(values.angles[1]).toBeCloseTo(0.02, 12);
    expect(values.wavelengths[0]).toBeCloseTo(2 * Math.PI, 9);
    expect(values.wavelengths[1]).toBeCloseTo((2 * Math.PI) / omega(1, 4), 9);
    expect(values.pe).toHaveLength(4);
    values.pe.forEach((x, k) => expect(x).toBeCloseTo(pe(2, 4)[k], 9));
    values.pe.forEach((x, k) => expect(x).toBeCloseTo(GOLDEN_PE2[k], 4));
  });

  it("PE at positions 0, 1 and 3 (d = 4) and the one-step shift of PE(2) are exact", () => {
    expect(values.pos0Pe).toEqual([0, 1, 0, 1]);
    values.pos1Pe.forEach((x, k) => expect(x).toBeCloseTo(pe(1, 4)[k], 9));
    values.pos3Pe.forEach((x, k) => expect(x).toBeCloseTo(pe(3, 4)[k], 9));
    values.shifted.forEach((x, k) => expect(x).toBeCloseTo(pe(3, 4)[k], 9));
  });

  it("sinDeg2 is the sine of 2 degrees (the degrees trap), not 2 radians", () => {
    expect(values.sinDeg2).toBeCloseTo(Math.sin(deg(2)), 12);
    expect(values.sinDeg2).not.toBeCloseTo(Math.sin(2), 2);
  });

  it("dConcat is twice d; the intuition widths are 4, 6 and 8", () => {
    expect(values.dConcat).toBe(8);
    expect(values.dims).toEqual([4, 6, 8]);
  });

  it("6-dimension vectors match the independent reference (divisors, angles at pos 1, PE(1))", () => {
    values.d6Divisors.forEach((x, i) => expect(x).toBeCloseTo(1 / omega(i, 6), 9));
    values.d6Angles.forEach((x, i) => expect(x).toBeCloseTo(1 * omega(i, 6), 12));
    values.d6Pe.forEach((x, k) => expect(x).toBeCloseTo(pe(1, 6)[k], 9));
    expect(values.d6Divisors).toHaveLength(3);
    expect(values.d6Pe).toHaveLength(6);
  });

  it("8-dimension vectors match the independent reference (divisors, angles at pos 3, PE(3))", () => {
    values.d8Divisors.forEach((x, i) => expect(x).toBeCloseTo(1 / omega(i, 8), 9));
    expect(values.d8Divisors).toEqual([1, 10, 100, 1000].map((x) => expect.closeTo(x, 9)));
    values.d8Angles.forEach((x, i) => expect(x).toBeCloseTo(3 * omega(i, 8), 12));
    expect(values.d8Angles).toEqual([3, 0.3, 0.03, 0.003].map((x) => expect.closeTo(x, 12)));
    values.d8Pe.forEach((x, k) => expect(x).toBeCloseTo(pe(3, 8)[k], 9));
    expect(values.d8Pe).toHaveLength(8);
  });

  it("learned table: 512 positions at width 512 is 262,144 parameters", () => {
    expect(values.maxLen).toBe(512);
    expect(values.learnedParams).toBe(262144);
  });

  it("compute example (pos 5, d 4): alt pe, angle, divisors and sin 5 degrees", () => {
    expect(values.alt.divisors[0]).toBeCloseTo(1, 12);
    expect(values.alt.divisors[1]).toBeCloseTo(100, 9);
    expect(values.alt.angle[0]).toBeCloseTo(5, 12);
    expect(values.alt.angle[1]).toBeCloseTo(0.05, 12);
    values.alt.pe.forEach((x, k) => expect(x).toBeCloseTo(pe(ALT.pos, ALT.d)[k], 9));
    expect(values.alt.sinDeg).toBeCloseTo(Math.sin(deg(5)), 12);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the golden numbers", () => {
    expect(values.f.pe).toEqual(["0.9093", "-0.4161", "0.0200", "0.9998"]);
    expect(values.f.pos0Pe).toEqual(["0.0000", "1.0000", "0.0000", "1.0000"]);
    expect(values.f.pos1Pe).toEqual(["0.8415", "0.5403", "0.0100", "1.0000"]);
    expect(values.f.sinDeg2).toBe("0.0349");
    expect(values.f.wavelengths).toEqual(["6.2832", "628.3185"]);
  });

  it("values.f.alt holds the compute example strings (f.alt.pe.0 -0.9589, sin 5 degrees 0.0872)", () => {
    expect(values.f.alt.pe.slice(0, 3)).toEqual(["-0.9589", "0.2837", "0.0500"]);
    expect(values.f.alt.sinDeg).toBe("0.0872");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.g holds trimmed strings: divisors, angles and wavelengths read as 100, 0.02, 628.3185", () => {
    expect(values.g.divisors).toEqual(["1", "100"]);
    expect(values.g.angles).toEqual(["2", "0.02"]);
    expect(values.g.wavelengths).toEqual(["6.2832", "628.3185"]);
    expect(values.g.pe).toEqual(["0.9093", "-0.4161", "0.02", "0.9998"]);
    expect(values.g.d6Divisors).toEqual(["1", "21.5443", "464.1589"]);
    expect(values.g.d6Angles).toEqual(["1", "0.0464", "0.0022"]);
    expect(values.g.d8Angles).toEqual(["3", "0.3", "0.03", "0.003"]);
    expect(values.g.alt.angle).toEqual(["5", "0.05"]);
    expect(values.g.alt.divisors).toEqual(["1", "100"]);
  });

  it("every g leaf is a string with no trailing zeros, no NaN, and the same shape as f", () => {
    const strings = strLeaves(values.g);
    expect(strings.length).toBe(strLeaves(values.f).length);
    for (const s of strings) {
      expect(s).toMatch(/^-?\d+(\.\d+)?$/);
      expect(s, s).not.toMatch(/\.\d*0$/);
    }
    const shape = (v) => (typeof v === "string" ? "s" : Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v);
    expect(shape(values.g)).toEqual(shape(values.f));
  });

  it("compute input is the alternative example (pos 5, d 4) and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ pos: 5, d: 4 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, sorted ascending, each matching the reference", () => {
    const expected = [Math.sin(5), Math.sin(0.05), Math.sin(deg(5)), Math.cos(5)].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["-0.9589", "0.0500", "0.0872", "0.2837"]);
  });

  it("compute options are distinct at 4 decimals and the correct value appears exactly once, at index 0", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "-0.9589")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("-0.9589");
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 1, 2, 0]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.pos\}\}/);
  });

  it("the compute question's explanation uses the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    const why0 = fill(subject.check[4].why[0], vals);
    expect(why0).toContain("5 / 1 = 5 radians");
    expect(why0).toContain("-0.9589");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.0872");
  });

  it("the calc placeholders fill through the superscript pieces: 10000^{0} and 10000^{0.5}", () => {
    const calc0 = fill(subject.workItOut.steps[0].calc, values);
    expect(calc0).toContain("10000^{0}$ = 1");
    expect(calc0).toContain("10000^{0.5}$ = 100");
  });

  it("seeIt has six captions (the last adds the position code to the embedding) and workItOut has five steps", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      // "}}" is legal inside $...$ (for example \mathrm{model}}); braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      // The compute question is filled with its input, as Check does.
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
    expect(maths).toBeGreaterThanOrEqual(40); // 44 maths pieces in this subject
  });
});

describe("position vector and rotary examples (O4)", () => {
  // Hand-derived constants (tables), not js/core.
  const SIN1 = 0.8414709848078965;
  const COS1 = 0.5403023058681398;
  const COS2 = -0.4161468365471424;

  it("add1: PE(1) for four dimensions is [sin 1, cos 1, sin 0.01, cos 0.01] and z is the embedding plus it", () => {
    const pe = values.add1.pe;
    expect(pe[0]).toBeCloseTo(SIN1, 12);
    expect(pe[1]).toBeCloseTo(COS1, 12);
    expect(pe[2]).toBeCloseTo(Math.sin(0.01), 12);
    expect(pe[3]).toBeCloseTo(Math.cos(0.01), 12);
    const emb = [0.5, -1, 2, 0.25];
    values.add1.z.forEach((z, i) => expect(z).toBeCloseTo(emb[i] + pe[i], 12));
    expect(values.f.add1.z).toEqual(["1.3415", "-0.4597", "2.0100", "1.2500"]);
    expect(values.add1.dConcat).toBe(8);
    expect(values.g.add1.angle).toEqual(["1", "0.01"]);
  });

  it("rope: turned q and k, the dot product cos(3 - 1) and the same value for positions 5 and 3", () => {
    const r = values.rope;
    expect(r.q[0]).toBeCloseTo(-0.9899924966004454, 12); // cos 3
    expect(r.q[1]).toBeCloseTo(0.1411200080598672, 12); // sin 3
    expect(r.k[0]).toBeCloseTo(COS1, 12);
    expect(r.k[1]).toBeCloseTo(SIN1, 12);
    expect(r.dot).toBeCloseTo(COS2, 12);
    expect(r.dotShifted).toBeCloseTo(COS2, 12);
    expect(values.ropeRot).toHaveLength(4);
    expect(values.f.rope.dot).toBe("-0.4161");
  });

  it("the new exam prompts sum to 10 marks, and every prompt states its total", () => {
    for (const p of subject.exam) {
      const stated = Number(/\((\d+) marks\)/.exec(p.prompt)?.[1]);
      expect(p.parts.reduce((t, x) => t + x.marks, 0), p.prompt).toBe(stated);
    }
  });

  it("theory has the comparison and RoPE groups, Remember last, and every item is at most 60 words", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Three ways to give position");
    expect(labels).toContain("Rotary encoding (RoPE) in one line");
    expect(labels.at(-1)).toBe("Remember");
    const w = (t) => t.replace(/\$[^$]*\$/g, " ").replace(/\{\{[^}]*\}\}/g, "x").trim().split(/\s+/).filter(Boolean).length;
    for (const t of subject.theory) expect(t.points.reduce((n, p) => n + w(p), 0), t.label).toBeLessThanOrEqual(60);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
  });

  it("the golden PE(2, 4) stays", () => {
    expect(values.f.pe).toEqual(["0.9093", "-0.4161", "0.0200", "0.9998"]);
  });
});

describe("exam checks", () => {
  // Expected keys and tolerances per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.2", "pe", undefined],
    ["1.0", "d6Divisors", 0.01],
    ["1.1", "d6Angles", undefined],
    ["1.2", "d6Pe", undefined],
    ["2.0", "d8Divisors", undefined],
    ["2.1", "d8Pe", undefined],
    ["3.0", "add1Pe", undefined],
    ["3.1", "add1Z", undefined],
    ["4.0", "ropeRot", undefined],
    ["4.1", "ropeDot", undefined],
    ["4.2", "ropeDotShifted", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the eleven numeric parts carry the expected keys and tolerances; item 2 part 3 has no numeric check", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
    expect(subject.exam[2].parts[2].check).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 4, 3, 3, 6, 4, 8", () => {
    expect(flat(values.pe)).toHaveLength(4);
    expect(flat(values.d6Divisors)).toHaveLength(3);
    expect(flat(values.d6Angles)).toHaveLength(3);
    expect(flat(values.d6Pe)).toHaveLength(6);
    expect(flat(values.d8Divisors)).toHaveLength(4);
    expect(flat(values.d8Pe)).toHaveLength(8);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every numeric part", () => {
    const TYPED = {
      pe: "0.9093, -0.4161, 0.0200, 0.9998",
      d6Divisors: "1, 21.5443, 464.1589",
      d6Angles: "1, 0.0464, 0.0022",
      d6Pe: "0.8415, 0.5403, 0.0464, 0.9989, 0.0022, 1.0000",
      d8Divisors: "1, 10, 100, 1000",
      d8Pe: "0.1411, -0.9900, 0.2955, 0.9553, 0.0300, 0.9996, 0.0030, 1.0000",
      add1Pe: "0.8415, 0.5403, 0.0100, 1.0000",
      add1Z: "1.3415, -0.4597, 2.0100, 1.2500",
      ropeRot: "-0.9900, 0.1411, 0.5403, 0.8415",
      ropeDot: "-0.4161",
      ropeDotShifted: "-0.4161",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("the d6 divisors need their 0.01 tolerance: 464.16 passes at 0.01 and fails at the default 1e-3", () => {
    const want = flat(values.d6Divisors);
    expect(checkAnswer("1, 21.5443, 464.16", want, 0.01).ok).toBe(true);
    expect(checkAnswer("1, 21.5443, 464.16", want, 1e-3).ok).toBe(false);
  });

  it("the degrees trap: PE(2) with sin 2 degrees (0.0349) in place of 0.9093 is rejected, and only that entry fails", () => {
    const r = checkAnswer("0.0349, -0.4161, 0.0200, 0.9998", flat(values.pe));
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([false, true, true, true]);
  });

  it("a wrong count is named, and a value one digit off is rejected", () => {
    expect(checkAnswer("0.9093, -0.4161", flat(values.pe))).toMatchObject({ ok: false, error: "Expected 4 numbers, got 2." });
    expect(checkAnswer("0.9193, -0.4161, 0.0200, 0.9998", flat(values.pe)).ok).toBe(false);
    // A slip in the fourth decimal is inside the stated +-0.001 and is accepted: 0.9094 vs 0.909297.
    expect(checkAnswer("0.9094, -0.4161, 0.0200, 0.9998", flat(values.pe)).ok).toBe(true);
  });

  it("the Checker reads answers in order: sine and cosine swapped in pair 0 are rejected", () => {
    expect(checkAnswer("-0.4161, 0.9093, 0.0200, 0.9998", flat(values.pe)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps0 = subject.exam[0].parts[2].check.steps;
    expect(fill(steps0[0], values)).toBe("Divide the position 2 by the divisors 1 and 100: the angles are 2 and 0.02 radians.");
    const steps1 = subject.exam[1].parts[2].check.steps;
    expect(fill(steps1[0], values)).toBe("The angles are 1, 0.0464 and 0.0022 radians: take the sine then the cosine of each, in that order.");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [
  ["0.9093", ["pe.0"], 4],
  ["-0.4161", ["pe.1"], 4],
  ["0.0200", ["pe.2"], 4],
  ["0.9998", ["pe.3"], 4],
  ["0.0349", ["sinDeg2"], 4],
  ["0.02", ["angles.1"], 2],
  ["0.8415", ["pos1Pe.0"], 4],
  ["0.5403", ["pos1Pe.1"], 4],
  ["0.0100", ["pos1Pe.2"], 4],
  ["1.0000", ["pos1Pe.3", "d6Pe.5", "d8Pe.7"], 4],
  ["6.2832", ["wavelengths.0"], 4],
  ["628.3185", ["wavelengths.1"], 4],
  ["0.1411", ["pos3Pe.0", "d8Pe.0"], 4],
  ["-0.9900", ["pos3Pe.1", "d8Pe.1"], 4],
  ["0.0300", ["pos3Pe.2", "d8Pe.4"], 4],
  ["0.9996", ["pos3Pe.3", "d8Pe.5"], 4],
  ["21.5443", ["d6Divisors.1"], 4],
  ["464.1589", ["d6Divisors.2"], 4],
  ["0.0464", ["d6Angles.1", "d6Pe.2"], 4],
  ["0.0022", ["d6Angles.2", "d6Pe.4"], 4],
  ["0.9989", ["d6Pe.3"], 4],
  ["0.3", ["d8Angles.1"], 1],
  ["0.03", ["d8Angles.2"], 2],
  ["0.003", ["d8Angles.3"], 3],
  ["0.2955", ["d8Pe.2"], 4],
  ["0.9553", ["d8Pe.3"], 4],
  ["0.0030", ["d8Pe.6"], 4],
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

  it("integer literals in the prose match their bound values: 10000 base, 512 positions, 262,144 parameters", () => {
    expect(values.base).toBe(10000);
    expect(joined).toContain("10000");
    // The learned-table numbers come from placeholders, so check the filled text.
    const filled = prose.map((t) => fill(t.s, { ...values, input: bound.compute.input })).join("\n");
    expect(filled).toContain("512");
    expect(filled).toContain("262,144");
    expect(values.learnedParams.toLocaleString("en-US")).toBe("262,144");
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
    const body = src("app/src/subjects/u4-2-4.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u4/text/u4-2-4.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u4-2-4 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-2-4");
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
