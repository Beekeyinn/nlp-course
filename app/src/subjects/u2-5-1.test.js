// 2.5.1 cosine similarity: binding values (re-derived with plain Math), content rules, exam checks, typed-literal guard (R38, R40).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-5-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-5-1.js";
import { texts, rawLeaves } from "../test/subjectContract.js";

// Independent reference (plain Math, not js/core).
const dotR = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const normR = (a) => Math.sqrt(dotR(a, a));
const cosR = (a, b) => dotR(a, b) / (normR(a) * normR(b));
const degR = (c) => (Math.acos(c) * 180) / Math.PI;

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const D = subject.data;
const cat = D.pets.cat;
const dog = D.pets.dog;
const car = D.pets.car;
const lion = D.pets.lion;
const ints = [D.ints.a, D.ints.b];

describe("bind(subject): raw values re-derived independently", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; the zero-vector cosine is never a raw number", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
    expect(values.s.zeroCos).toBe("no value");
  });

  it("cat and dog: dot 0.78, lengths 0.9165 and 0.8660, cosine 0.9827, angle 10.67 degrees", () => {
    expect(values.cd.dot).toBeCloseTo(dotR(cat, dog), 12);
    expect(values.cd.na).toBeCloseTo(Math.sqrt(0.84), 12);
    expect(values.cd.nb).toBeCloseTo(Math.sqrt(0.75), 12);
    expect(values.cd.cos).toBeCloseTo(cosR(cat, dog), 12);
    expect(values.cd.angle).toBeCloseTo(degR(cosR(cat, dog)), 9);
    expect(values.cd.angle2).toBe(10.67);
    expect(values.cd.dot).toBeCloseTo(0.78, 12);
    expect(values.cd.terms).toEqual([expect.any(Number), expect.any(Number), expect.any(Number)]);
    expect(values.cd.terms.map((x) => x.toFixed(2))).toEqual(["0.20", "0.02", "0.56"]);
    expect(values.cd.sumsqa.toFixed(2)).toBe("0.84");
    expect(values.cd.sumsqb.toFixed(2)).toBe("0.75");
  });

  it("cat and car: dot -0.28, length of car 1.0817, cosine -0.2824, angle 106.41 degrees", () => {
    expect(values.cc.dot).toBeCloseTo(dotR(cat, car), 12);
    expect(values.cc.nb).toBeCloseTo(Math.sqrt(1.17), 12);
    expect(values.cc.cos).toBeCloseTo(cosR(cat, car), 12);
    expect(values.cc.cos.toFixed(4)).toBe("-0.2824");
    expect(values.cc.angle2).toBe(106.41);
  });

  it("cat and lion: cosine 0.9985, and the gap to 1.00 at 2 decimals is 0.0015 (above the 0.001 checker tolerance)", () => {
    expect(values.cl).toBeCloseTo(cosR(cat, lion), 12);
    expect(values.cl.toFixed(4)).toBe("0.9985");
    expect(values.s.lion2dp).toBe("1.00");
    expect(Number(values.s.lion2dp)).toBeCloseTo(values.cl, 2);
    expect(values.lionGap).toBeCloseTo(Math.abs(1 - cosR(cat, lion)), 12);
    expect(values.lionGap.toFixed(4)).toBe("0.0015");
    expect(values.tol).toBe(0.001);
    expect(values.lionGap).toBeGreaterThan(values.tol);
  });

  it("ints a = [1, 2, 3], b = [2, 0, 1]: dot 5, cosine 0.5976", () => {
    expect(values.ii.dot).toBe(dotR(ints[0], ints[1]));
    expect(values.ii.dot).toBe(5);
    expect(values.ii.cos).toBeCloseTo(cosR(ints[0], ints[1]), 12);
    expect(values.ii.na.toFixed(4)).toBe("3.7417");
    expect(values.ii.nb.toFixed(4)).toBe("2.2361");
    expect(values.ii.cos.toFixed(4)).toBe("0.5976");
    expect(values.ii.sumsqa).toBe(14);
  });

  it("p = [3, 0], q = [4, 4]: dot 12, lengths 3 and 5.6569, cosine 0.7071, angle 45 degrees", () => {
    const p = D.small.p;
    const q = D.small.q;
    expect(values.pq.dot).toBe(dotR(p, q));
    expect(values.pq.na).toBe(3);
    expect(values.pq.nb.toFixed(4)).toBe("5.6569");
    expect(values.pq.cos.toFixed(4)).toBe("0.7071");
    expect(values.pq.angle2).toBe(45);
  });

  it("stretch: cos([1, 2], [3, 6]) = 1, dot 5 with itself and 15 with its stretched copy, cube case cos(a, 3a) = 1", () => {
    expect(values.ab.cos).toBeCloseTo(1, 12);
    expect(values.aa.dot).toBe(5);
    expect(values.ab.dot).toBe(15);
    expect(values.triple).toBeCloseTo(cosR(ints[0], [3, 6, 9]), 12);
    expect(values.triple).toBeCloseTo(1, 12);
  });

  it("wrong options of q: 0.5 (sums of entries), 0.8 (length cut to 5), 1 (first entry as length)", () => {
    const p = D.small.p;
    const q = D.small.q;
    expect(values.pqL1).toBeCloseTo(12 / ((3) * (4 + 4)), 12);
    expect(values.pqL1).toBeCloseTo(0.5, 12);
    expect(values.pqFloor).toBe(5);
    expect(values.pqRound).toBeCloseTo(12 / (3 * 5), 12);
    expect(values.pqRound.toFixed(4)).toBe("0.8000");
    expect(values.pqFirst).toBeCloseTo(12 / (3 * q[0]), 12);
    expect(values.pqFirst).toBeCloseTo(1, 12);
    expect(p.length).toBe(2);
  });

  it("compute example p = [2, 0], q = [1, 2]: dot 2, cosine 0.4472, only-q 0.8944, squared-lengths 0.1", () => {
    const p = [2, 0];
    const q = [1, 2];
    expect(values.alt.dot).toBe(dotR(p, q));
    expect(values.alt.cos).toBeCloseTo(cosR(p, q), 12);
    expect(values.alt.onlyQ).toBeCloseTo(dotR(p, q) / normR(q), 12);
    expect(values.alt.squared).toBeCloseTo(dotR(p, q) / (dotR(p, p) * dotR(q, q)), 12);
    expect(values.alt.cos.toFixed(4)).toBe("0.4472");
    expect(values.alt.onlyQ.toFixed(4)).toBe("0.8944");
    expect(values.alt.squared.toFixed(4)).toBe("0.1000");
  });

  it("zero vector cosine is NaN in the core, so it is bound only as the words no value", () => {
    expect(Number.isNaN(cosR([0, 0, 0], cat))).toBe(true);
    expect(typeof values.s.zeroCos).toBe("string");
    expect(values.s.zeroCos).toBe("no value");
  });

  it("values.f holds 4-decimal strings for the floats, and values.f.cd.cos is 0.9827", () => {
    expect(values.f.cd.cos).toBe("0.9827");
    expect(values.f.cc.cos).toBe("-0.2824");
    expect(values.f.cl).toBe("0.9985");
    expect(values.f.ii.cos).toBe("0.5976");
    for (const s of flat(values.f)) if (typeof s === "string") expect(s).toMatch(/^-?\d+\.\d{4}$/);
  });
});

describe("compute question", () => {
  it("exactly one check question is compute, and it is the last", () => {
    const flags = subject.check.map((q) => q.compute === true);
    expect(flags.filter(Boolean)).toHaveLength(1);
    expect(flags[4]).toBe(true);
  });

  it("compute input is the alternative example and its options are 4 distinct numbers at 4 decimals", () => {
    expect(compute.input).toEqual({ p: [2, 0], q: [1, 2] });
    expect(compute.options).toHaveLength(4);
    for (const x of compute.options) expect(Number.isFinite(x)).toBe(true);
    expect(new Set(compute.options.map((x) => x.toFixed(4))).size).toBe(4);
  });

  it("the correct value, recomputed from the input, appears once and sits at the check answer index", () => {
    const correct = dotR(compute.input.p, compute.input.q) / (normR(compute.input.p) * normR(compute.input.q));
    const hits = compute.options.map((x, i) => [x, i]).filter(([x]) => Math.abs(x - correct) < 1e-9);
    expect(hits).toHaveLength(1);
    expect(hits[0][1]).toBe(subject.check[4].answer);
    expect(subject.check[4].answer).toBe(1);
    expect(compute.options[subject.check[4].answer].toFixed(4)).toBe("0.4472");
  });

  it("every other option is a named mistake: squared lengths 0.1, only-q 0.8944, dot 2", () => {
    expect(compute.options).toEqual([values.alt.squared, values.alt.cos, values.alt.onlyQ, values.alt.dot].sort((x, y) => x - y));
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute at index 4, and the expected answers 2, 1, 3, 0, 1", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check option set has 4 options and 4 why lines; the correct why starts Correct and the others Not correct", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} correct`).toMatch(/^Correct:/);
        else expect(w, `check ${i} wrong ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("the correct option is never the strictly longest by more than the 25% rule (length against the mean of the other three)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, j) => j !== q.answer);
      const mean = others.reduce((s, x) => s + x, 0) / others.length;
      expect(len[q.answer], `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.p\.0\}\}/);
  });

  it("the compute question explanation uses the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    const why1 = fill(subject.check[4].why[1], vals);
    expect(why1).toContain("the dot product is 2");
    expect(why1).toContain("2 / (2 × 2.2361) = 0.4472");
  });

  it("workItOut has six calc steps and seeIt has five captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|NaN/);
      expect(out, t.path).not.toMatch(/undefined/); // the zero-vector question says "has no value"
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
    expect(maths).toBeGreaterThanOrEqual(3); // only 3 maths pieces in this subject (calc steps are plain text)
  });

  it("forbidden wording: no visible string matches the slide, lecture or class-material pattern (kept failing until reworded)", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(SLIDE_REF);
    }
  });

  it("no visible string matches the sample-exam reference pattern or stray raw TeX", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(EXAM_REF);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(RAW_TEX);
    }
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match (sign is part of the literal).
const TYPED = [
  ["5.6569", (v) => v.pq.nb, 4],
  ["0.7071", (v) => v.pq.cos, 4],
  ["0.9985", (v) => v.cl, 4],
  ["1.00", (v) => v.cl, 2],
  ["0.0015", (v) => v.lionGap, 4],
  ["0.001", (v) => v.tol, 3],
  ["0.9165", (v) => v.cd.na, 4],
  ["0.8660", (v) => v.cd.nb, 4],
  ["0.78", (v) => v.cd.dot, 2],
  ["0.9827", (v) => v.cd.cos, 4],
  ["10.67", (v) => v.cd.angle2, 2],
  ["-0.28", (v) => v.cc.dot, 2],
  ["-0.2824", (v) => v.cc.cos, 4],
  ["1.0817", (v) => v.cc.nb, 4],
  ["0.20", (v) => v.cd.terms[0], 2],
  ["0.02", (v) => v.cd.terms[1], 2],
  ["0.56", (v) => v.cd.terms[2], 2],
  ["0.16", (v) => v.cc.terms[1], 2],
  ["0.84", (v) => v.cd.sumsqa, 2],
  ["0.75", (v) => v.cd.sumsqb, 2],
  ["3.7417", (v) => v.ii.na, 4],
  ["2.2361", (v) => v.ii.nb, 4],
  ["0.5976", (v) => v.ii.cos, 4],
  ["0.4", (v) => v.pets.cat[0], 1],
  ["0.2", (v) => v.pets.cat[1], 1],
  ["0.8", (v) => v.pets.cat[2], 1],
  ["0.5", (v) => v.pets.dog[0], 1],
  ["0.1", (v) => v.pets.dog[1], 1],
  ["0.7", (v) => v.pets.dog[2], 1],
  ["-0.7", (v) => v.pets.car[0], 1],
  ["-0.2", (v) => v.pets.car[2], 1],
  ["0.45", (v) => v.pets.lion[0], 2],
  ["0.25", (v) => v.pets.lion[1], 2],
  ["0.82", (v) => v.pets.lion[2], 2],
];

// Whole numbers (2+ digits) typed in the prose and the bound value each one stands for.
const INTS = [
  ["12", (v) => v.pq.dot],
  ["45", (v) => v.pq.angle2],
  ["15", (v) => v.ab.dot],
  ["14", (v) => v.ii.sumsqa],
  ["10", () => subject.exam[0].prompt.match(/\((\d+) marks\)/)[1] * 1],
  ["50", () => 50], // embedding size, a general fact (not bound)
  ["300", () => 300], // embedding size, a general fact (not bound)
];

describe("typed-literal guard (R38, R40)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed decimal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, get, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      expect(get(values).toFixed(dp), lit).toBe(lit);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every whole number of two or more digits in the prose matches its bound value", () => {
    const found = new Set();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of bare.matchAll(/(?<![\w.,])\d{2,}(?![\w]|\.\d)/g)) found.add(m[0]);
    }
    const known = new Map(INTS.map(([lit, get]) => [lit, get]));
    const unknown = [...found].filter((lit) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
    expect(known.get("12")(values)).toBe(12);
    expect(known.get("45")(values)).toBe(45);
    expect(known.get("15")(values)).toBe(15);
    expect(known.get("14")(values)).toBe(14);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the old false claim is gone and its replacement is present (R40): 0.99 for cat and lion is never printed", () => {
    expect(joined).not.toMatch(/\b0\.99\b/);
    expect(joined).not.toMatch(/exam's tolerance/);
    expect(joined).not.toMatch(/reads 0\.99/);
    const pitfall = subject.theory[3].pitfalls[0].text;
    expect(pitfall).toContain("At 2 decimals it reads 1.00, which is 0.0015 away and outside the 0.001 that the site's checker accepts.");
    expect(subject.exam[1].parts[0].answer).toContain("Lion rounds to 1.00 at 2 decimals, but the exact value is 0.9985, so give 4 decimals.");
    expect(subject.trainer.mistakes[5]).toContain("cat and lion read 1.00 against 0.9985");
  });

  it("no sentence claims a tolerance or a rounding gap except the checked 0.001 statement (R40)", () => {
    const allowed = /0\.0015 away and outside the 0\.001 that the site's checker accepts/;
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        if (allowed.test(sentence)) continue;
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("exam checks", () => {
  // Expected keys and parts, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.2", "catDogCar", 2],
    ["1.0", "catAll", 3],
    ["2.0", "intsDotCos", 2],
    ["2.1", "triple", 1],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the four numeric parts carry the expected keys and counts; the default checker tolerance applies", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const [, key, n] of EXPECTED) expect(flat(at(values, key))).toHaveLength(n);
    for (const x of checked) expect(x.pt.check.tol, x.at).toBeUndefined();
  });

  it("each expected key resolves to finite numbers and is accepted at its own values, rejected when one value moves", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      for (const n of want) expect(Number.isFinite(n)).toBe(true);
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass; the 2-decimal lion answer 1.00 fails the catAll check", () => {
    expect(checkAnswer("0.9827, -0.2824", flat(values.catDogCar)).ok).toBe(true);
    expect(checkAnswer("0.9827, -0.2824, 0.9985", flat(values.catAll)).ok).toBe(true);
    expect(checkAnswer("0.9827, -0.2824, 1.00", flat(values.catAll)).ok).toBe(false);
    expect(checkAnswer("5, 0.5976", flat(values.intsDotCos)).ok).toBe(true);
    expect(checkAnswer("1.0000", flat(values.triple)).ok).toBe(true);
  });

  it("checkAnswer rejects 1.00 for 0.9985 at tolerance 0.001 and accepts 0.9985", () => {
    expect(checkAnswer("1.00", [values.cl]).ok).toBe(false);
    expect(checkAnswer("0.9985", [values.cl]).ok).toBe(true);
  });

  it("a wrong count is named, and the dot product written as a decimal fails", () => {
    expect(checkAnswer("0.5976", flat(values.intsDotCos)).error).toMatch(/Expected 2 numbers, got 1/);
    expect(checkAnswer("5.0, 0.5", flat(values.intsDotCos)).ok).toBe(false);
  });

  it("exam steps fill with the real numbers and have no leftover braces", () => {
    for (const x of checked) for (const s of x.pt.check.steps) expect(fill(s, values)).not.toMatch(/\{\{|NaN|undefined/);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u2-5-1.js"), "utf8");
    expect(body).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    expect(readFileSync(join(process.cwd(), "js/units/u2/text/u2-5-1.js"), "utf8")).not.toMatch(/^import\s/m);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-5-1.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-5-1.js");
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
