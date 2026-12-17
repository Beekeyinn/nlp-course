// 5.1.4 PEFT and LoRA: binding values, content rules, exam checks and the typed-literal guard (R38, R40; Unit 5 brief).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath, unknownCommands } from "../../../js/shared/mathtext-core.js";
import { fmt, fmtAny } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u5/text/u5-1-4.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u5-1-4.js";
import { rawLeaves, texts } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Plain arithmetic written out here, not read from js/core, so a wrong formula in bind or in the core fails.
const mul = (A, B) => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const plus = (A, B) => A.map((row, i) => row.map((v, j) => v + B[i][j]));
const times = (c, A) => A.map((row) => row.map((v) => c * v));
const col = (M) => M.map((r) => r[0]);
const show = (v) => `[${v.join(", ")}]`;
const pct = (a, b) => (100 * a) / b;

// Rank by Gaussian elimination, independent of js/core matrixRank.
function rankOf(M) {
  const A = M.map((r) => r.map(Number));
  let rank = 0;
  for (let c = 0; c < A[0].length; c += 1) {
    const p = A.findIndex((row, i) => i >= rank && Math.abs(row[c]) > 1e-9);
    if (p < 0) continue;
    [A[rank], A[p]] = [A[p], A[rank]];
    for (let i = rank + 1; i < A.length; i += 1) {
      const f = A[i][c] / A[rank][c];
      for (let j = c; j < A[0].length; j += 1) A[i][j] -= f * A[rank][j];
    }
    rank += 1;
  }
  return rank;
}

// Worked 3 x 3 case, recomputed from the printed inputs (alpha 4, r 2, so alpha / r = 2).
const LO = {
  x: [[1], [2], [1]],
  W0: [[1, 0, 2], [0, 1, 1], [2, 1, 0]],
  B: [[1, 0], [0, 1], [2, 1]],
  A: [[1, 2, 0], [0, 1, 1]],
  alpha: 4,
  r: 2,
};
const SC = LO.alpha / LO.r;
const BASE = mul(LO.W0, LO.x);
const AX = mul(LO.A, LO.x);
const BAX = mul(LO.B, AX);
const UPDATE = times(SC, BAX);
const H = plus(BASE, UPDATE);
const DELTA = times(SC, mul(LO.B, LO.A));
const MERGED = plus(LO.W0, DELTA);
const HMERGED = mul(MERGED, LO.x);

// Typed-literal table: the literal as printed, and the value it must match at the digits it prints.
const frozen = 4096 * 4096;
const perM = 2 * 4096 * 8;
const wholeTotal = 32 * 2 * perM;
const wholeAdapted = 32 * 2 * frozen;
const e1Frozen = 1024 * 1024;
const e1Count = 1024 * 4 * 2;
const e2Matrix = 768 * 16 * 2;
const e2Layer = 2 * e2Matrix;
const e2Total = 12 * e2Layer;
const e2Adapted = 12 * 2 * 768 * 768;
const e2Half = 12 * 2 * (768 * 8 * 2);
const TYPED = [
  ["4096", 4096], ["1024", 1024], ["768", 768], ["32", 32], ["64", 64], ["12", 12], ["16", 16],
  ["16,777,216", frozen], ["65,536", perM], ["0.3906", pct(perM, frozen)], ["0.39", pct(perM, frozen)],
  ["4,194,304", wholeTotal], ["1,073,741,824", wholeAdapted],
  ["1,048,576", e1Frozen], ["4,096", 4096], ["8,192", e1Count], ["0.0078125", e1Count / e1Frozen], ["0.78125", pct(e1Count, e1Frozen)],
  ["12,288", 768 * 16], ["24,576", e2Matrix], ["49,152", e2Layer], ["589,824", e2Total], ["14,155,776", e2Adapted],
  ["0.041667", e2Total / e2Adapted], ["4.17", pct(e2Total, e2Adapted)], ["294,912", e2Half], ["2.08", pct(e2Half, e2Adapted)],
];
// Typed numbers that are not counts: the paper year and the percent sign's 100.
const ALLOWED_PROSE = new Set(["2021", "100"]);

const bound = bind(subject);
const { values, compute } = bound;
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);
const forCheck = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: compute.input } : values);
const visible = (t) => fill(t.s, forCheck(t.path));
// Visible text of every filled string, without the maths segments.
const plainOf = (s) => splitMath(s).filter((p) => !p.math).map((p) => p.text).join("");

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, c: undefined, s: undefined });
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the single-matrix counts match plain arithmetic for d = k = 4096, r = 8", () => {
    expect(values.single).toMatchObject({ d: 4096, k: 4096, r: 8, dr: 32768, rk: 32768, perMatrix: 65536, frozen: 16777216 });
    expect(values.single.perMatrix).toBe(4096 * 8 + 8 * 4096);
    expect(values.single.frozen).toBe(4096 * 4096);
    expect(values.single.fraction).toBeCloseTo(0.00390625, 12);
    expect(values.single.pct).toBeCloseTo(pct(65536, 16777216), 12);
  });

  it("the whole-model totals match 32 layers, 2 matrices each", () => {
    expect(values.whole).toMatchObject({ layers: 32, targets: 2, perMatrix: 65536, total: 4194304, adapted: 1073741824 });
    expect(values.whole.total).toBe(32 * 2 * 65536);
    expect(values.whole.adapted).toBe(32 * 2 * 4096 * 4096);
  });

  it("the exam counts match plain arithmetic for both exam problems and the halved rank", () => {
    expect(values.e1).toMatchObject({ d: 1024, k: 1024, r: 4, perMatrix: 8192, frozen: 1048576, twoR: 8, dr: 4096 });
    expect(values.e1.pct).toBeCloseTo(0.78125, 12);
    expect(values.e2).toMatchObject({ layers: 12, targets: 2, perMatrix: 24576, perLayer: 49152, total: 589824, adapted: 14155776 });
    expect(values.e2.pct).toBeCloseTo(pct(589824, 14155776), 9);
    expect(values.half).toMatchObject({ r: 8, total: 294912 });
    expect(values.half.pct).toBeCloseTo(pct(294912, 14155776), 9);
  });

  it("the worked example matches the hand arithmetic: base, adapter lane, update, h, delta, merged, W' x", () => {
    expect(values.ex).toMatchObject({ d: 3, k: 3, scale: 2 });
    expect(values.ex.rank).toBe(2);
    expect(rankOf(DELTA)).toBe(2);
    expect(col(values.lora.base)).toEqual(col(BASE));
    expect(col(values.lora.base)).toEqual([3, 3, 4]);
    expect(col(values.lora.update)).toEqual(col(UPDATE));
    expect(col(values.lora.update)).toEqual([10, 6, 26]);
    expect(col(values.lora.h)).toEqual(col(H));
    expect(col(values.lora.h)).toEqual([13, 9, 30]);
    expect(values.lora.delta).toEqual(DELTA);
    expect(values.lora.delta).toEqual([[2, 4, 0], [0, 2, 2], [4, 10, 2]]);
    expect(values.lora.merged).toEqual(MERGED);
    expect(col(values.lora.hMerged)).toEqual(col(HMERGED));
    expect(col(values.lora.hMerged)).toEqual(col(values.lora.h));
  });

  it("the display strings of the worked example are the printed vectors (integers bare)", () => {
    expect(values.s).toMatchObject({
      x: show([1, 2, 1]),
      base: show([3, 3, 4]),
      ax: show([5, 3]),
      bax: show([5, 3, 13]),
      update: show([10, 6, 26]),
      h: show([13, 9, 30]),
      hMerged: show([13, 9, 30]),
      twice: show([23, 15, 56]),
    });
    expect(values.s.delta).toBe("[[2, 4, 0], [0, 2, 2], [4, 10, 2]]");
    expect(values.s.merged).toBe("[[3, 4, 2], [0, 3, 3], [6, 11, 2]]");
  });

  it("the compute alternative (d 768, k 3072, r 8) matches plain arithmetic", () => {
    expect(values.alt.dr).toBe(768 * 8);
    expect(values.alt.rk).toBe(8 * 3072);
    expect(values.alt.right).toBe(768 * 8 + 8 * 3072);
    expect(values.alt.kAsD).toBe(768 * 8 + 8 * 768);
    expect(values.alt.whole).toBe(768 * 3072);
    expect(values.alt.pct).toBeCloseTo(pct(30720, 2359296), 9);
  });

  it("the rank demo has the printed shape, and its rank is min(r, 6) for every r from 1 to 16", () => {
    const { demo } = values;
    expect(demo.size).toBe(6);
    expect(demo.B).toHaveLength(6);
    expect(demo.B[0]).toHaveLength(16);
    expect(demo.A).toHaveLength(16);
    expect(demo.A[0]).toHaveLength(6);
    for (let r = 1; r <= 16; r += 1) {
      // P = B[:, :r] A[:r, :], built entry by entry.
      const P = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => Array.from({ length: r }, (_, k) => demo.B[i][k] * demo.A[k][j]).reduce((s, v) => s + v, 0)));
      expect(rankOf(P), `r ${r}`).toBe(Math.min(r, 6));
    }
  });

  it("the published rank range is carried as values, with the Intuition's rank range 1 to 16 inside the demo's reach", () => {
    expect(values.rankTried).toEqual([1, 64]);
    expect(values.demo.maxRank).toBe(16);
  });
});

describe("bind(subject): display strings, exam keys and compute question", () => {
  it("values.f holds 4-decimal strings for the printed fractions and integers plain", () => {
    expect(values.f.single.pct).toBe("0.3906");
    expect(values.f.alt.pct).toBe("1.3021");
    expect(values.f.e2.pct).toBe("4.1667");
    expect(values.f.half.pct).toBe("2.0833");
    expect(values.f.single.d).toBe("4096");
    expect(values.f.ex.scale).toBe("2");
  });

  it("every f leaf is a string: integers plain, other numbers 4 decimals, with no NaN, undefined or dash placeholder", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.c holds thousands separators for counts of 10,000 and up, and bare digits below", () => {
    expect(values.c.single).toMatchObject({ dr: "32,768", rk: "32,768", perMatrix: "65,536", frozen: "16,777,216" });
    expect(values.c.whole).toMatchObject({ total: "4,194,304", adapted: "1,073,741,824" });
    expect(values.c.e1.frozen).toBe("1,048,576");
    expect(values.c.e1.dr).toBe("4096");
    expect(values.c.e2).toMatchObject({ perMatrix: "24,576", perLayer: "49,152", total: "589,824", adapted: "14,155,776" });
    expect(values.c.half.total).toBe("294,912");
    expect(values.c.e2.layers).toBe("12");
  });

  it("the compute input is d 768, k 3072, r 8, and the four options are the named values in ascending order", () => {
    expect(compute.input).toEqual({ d: 768, k: 3072, r: 8 });
    expect(compute.options).toEqual([768 * 8, 768 * 8 + 8 * 768, 768 * 8 + 8 * 3072, 768 * 3072]);
    expect(compute.optionKeys).toEqual(["bOnly", "kAsD", "right", "whole"]);
    expect(subject.check[4].answer).toBe(2);
    expect(compute.options[subject.check[4].answer]).toBe(30720);
  });

  it("the compute options are distinct at 4 decimals and the correct value appears exactly once", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "30720.0000")).toHaveLength(1);
  });

  it("the compute labels cover exactly the compute input keys, as plain words", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
    expect(validateCompute(compute, "u5-1-4")).toEqual([]);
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
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 1, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  // Addendum rule 13 on the options a student reads. Check.jsx:51 shows the four bound numbers for the compute question
  // (optionText), so its authored option statements never render: the rule runs on the displayed numbers there.
  const displayed = (i) => {
    const q = subject.check[i];
    if (q.compute === true) return compute.options.map((n) => (Number.isInteger(n) ? String(n) : n.toFixed(4)));
    return q.options.map((o, k) => visible({ path: `s.check.${i}.options.${k}`, s: o }));
  };
  const lengthRatio = (i) => {
    const out = displayed(i);
    const a = subject.check[i].answer;
    const others = [0, 1, 2, 3].filter((k) => k !== a);
    return out[a].length / (others.reduce((s, k) => s + out[k].length, 0) / others.length);
  };
  it("the correct option is at most 1.25 times the mean length of the other three, for every Check question as shown", () => {
    for (let i = 0; i < 5; i += 1) expect(lengthRatio(i), `check ${i}`).toBeLessThanOrEqual(1.25);
  });

  it("the compute question shows the four bound numbers in ascending order, with the correct value at the answer index", () => {
    expect(displayed(4)).toEqual(["6144", "12288", "30720", "2359296"]);
    expect(displayed(4)[subject.check[4].answer]).toBe("30720");
  });

  it("the check's compute question has a fixed input and its options read from the input", () => {
    const q = subject.check[4];
    expect(q.compute).toBe(true);
    const vals = { ...values, input: compute.input };
    const stem = fill(q.q, vals);
    expect(stem).toContain("768 rows and 3072 columns");
    expect(stem).toContain("rank 8");
    for (const o of q.options) expect(fill(o, vals), o).not.toMatch(/\{\{/);
  });

  it("workItOut has nine steps and seeIt has seven captions, one per LoraFlow step", () => {
    expect(subject.workItOut.steps).toHaveLength(9);
    expect(subject.seeIt.steps).toHaveLength(7);
  });

  it("check questions fill with the bound values; the compute question needs its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.d\}\}/);
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      const out = fill(t.s, forCheck(t.path));
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("no rendered text keeps a brace placeholder or a stray dollar sign after fill", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, forCheck(t.path)).replace(/\$[^$]*\$/g, "");
      expect(out, t.path).not.toMatch(/\$|\{\{/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(fill(t.s, forCheck(t.path)), true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, forCheck(t.path)))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThan(50);
  });

  it("every math segment has a non-empty spoken form with no raw backslash", () => {
    const bad = [];
    let n = 0;
    for (const t of texts(subject)) {
      const segs = t.key === "formula" || t.key === "tex" ? [fill(t.s, forCheck(t.path))] : splitMath(fill(t.s, forCheck(t.path))).filter((p) => p.math).map((p) => p.text);
      for (const tex of segs) {
        n += 1;
        const spoken = speakTex(tex);
        if (!spoken.trim() || spoken.includes("\\")) bad.push(`${t.path}: ${tex} -> ${spoken}`);
      }
    }
    expect(n).toBeGreaterThan(50);
    expect(bad).toEqual([]);
  });

  it("every control word that falls through the speech table is a Greek letter read by name (alpha, Delta, beta)", () => {
    // speakTex reads an unmapped control word as its bare name by design, so \alpha is spoken "alpha". Any other word is a gap.
    const GREEK = new Set(["alpha", "Delta", "beta"]);
    const other = new Set();
    for (const t of texts(subject)) {
      const segs = t.key === "formula" || t.key === "tex" ? [fill(t.s, forCheck(t.path))] : splitMath(fill(t.s, forCheck(t.path))).filter((p) => p.math).map((p) => p.text);
      for (const tex of segs) for (const name of unknownCommands(tex)) if (!GREEK.has(name)) other.add(`${t.path}:${name}`);
    }
    expect([...other]).toEqual([]);
  });

});

describe("pinned wording: Intuition, Work it out 4-9, Check keyed options and why", () => {
  const f = (s) => fill(s, values);
  const steps = subject.workItOut.steps;

  it("Intuition text fills with the single-matrix counts and the share, no fallback", () => {
    expect(f(subject.intuition.text)).toBe(
      "LoRA freezes the big matrix and trains two thin ones beside it. At $d$ = 4096 and $r$ = 8, that is 65,536 numbers against the matrix's 16,777,216, or 0.3906%. Double $r$ and the count doubles. Double $d$ and the share halves, because the count grows with $d$ but the matrix grows with $d$ squared. The update $B A$ has rank at most $r$.",
    );
  });

  it("Work it out step 4 (second adapter factor) prints B (A x) = [5, 3, 13]", () => {
    expect(f(steps[3].calc)).toBe("row 1: 1·5 + 0·3 = 5\nrow 2: 0·5 + 1·3 = 3\nrow 3: 2·5 + 1·3 = 13\n$B (A x)$ = [5, 3, 13]");
  });

  it("Work it out steps 2 and 3 print the row sums before W0 x and A x", () => {
    expect(f(steps[1].calc)).toBe("row 1: 1·1 + 0·2 + 2·1 = 3\nrow 2: 0·1 + 1·2 + 1·1 = 3\nrow 3: 2·1 + 1·2 + 0·1 = 4\n$W_0 x$ = [3, 3, 4]");
    expect(f(steps[2].calc)).toBe("row 1: 1·1 + 2·2 + 0·1 = 5\nrow 2: 0·1 + 1·2 + 1·1 = 3\n$A x$ = [5, 3]");
  });

  it("Work it out step 5 (scale) prints alpha over r = 4 / 2 = 2 and update = 2 · [5, 3, 13] = [10, 6, 26]", () => {
    expect(f(steps[4].calc)).toBe("$\\alpha / r$ = 4 / 2 = 2\nupdate = 2 · [5, 3, 13] = [10, 6, 26]");
  });

  it("Work it out step 6 (add) prints h = [3, 3, 4] + [10, 6, 26] = [13, 9, 30]", () => {
    expect(f(steps[5].calc)).toBe("$h$ = [3, 3, 4] + [10, 6, 26] = [13, 9, 30]");
  });

  it("Work it out step 7 (merge) prints delta W, the merged matrix, W' x and the rank of delta W", () => {
    expect(f(steps[6].calc)).toBe(
      "$B A$ = [[1, 2, 0], [0, 1, 1], [2, 5, 1]]\n$\\Delta W$ = $\\alpha / r$ · $B A$ = 2 · [[1, 2, 0], [0, 1, 1], [2, 5, 1]] = [[2, 4, 0], [0, 2, 2], [4, 10, 2]]\n$W'$ = $W_0$ + $\\Delta W$ = [[3, 4, 2], [0, 3, 3], [6, 11, 2]]\n$W' x$ = [13, 9, 30]\nrank of $\\Delta W$ = 2, in a 3 by 3 matrix",
    );
  });

  it("Work it out step 8 (count one matrix) prints the factor sizes, the total and the share 65,536 / 16,777,216 = 0.3906%", () => {
    expect(f(steps[7].calc)).toBe(
      "$d$ = 4096, $k$ = 4096, $r$ = 8\n$B$ holds 4096·8 = 32,768\n$A$ holds 8·4096 = 32,768\nLoRA trains 32,768 + 32,768 = 65,536\n$W_0$ holds 4096·4096 = 16,777,216\nshare = 65,536 / 16,777,216 = 0.3906%",
    );
  });

  it("Work it out step 9 (count the whole model) prints 32 layers, 2 matrices, the total and the adapted count", () => {
    expect(f(steps[8].calc)).toBe("$L$ = 32, $t$ = 2\n32 layers · 2 matrices · 65,536 = 4,194,304\nthe adapted matrices hold 1,073,741,824");
  });

  it("Check Q4 keyed option is the exact reworded line, and its stem keeps the repeated 4 (r = 4, 1024 by 1024)", () => {
    const q = subject.check[3];
    expect(q.options[q.answer]).toBe("The rank $r$, the inner width");
    expect(f(q.q)).toBe("LoRA with $r$ = 4 is added to a 1024 by 1024 matrix. What is the largest rank the update $B A$ can have?");
  });

  it("every Check why starts Correct for the keyed option and Not correct for the other three, in each question", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      q.why.forEach((w, j) => {
        const want = j === q.answer ? /^Correct:/ : /^Not correct:/;
        expect(fill(w, vals), `check ${i} why ${j}`).toMatch(want);
      });
    });
  });

  it("the compute question's why[i] names String(options[i]) for each of the four values, in order", () => {
    const q = subject.check[4];
    const vals = { ...values, input: compute.input };
    compute.options.forEach((n, i) => {
      expect(fill(q.why[i], vals), `why ${i}`).toContain(String(n));
    });
  });
});

describe("exam checks", () => {
  // Expected key per checked part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "exam1Counts"],
    ["0.2", "exam1SharePct"],
    ["1.0", "exam2Matrix"],
    ["1.1", "exam2Totals"],
    ["1.2", "exam2ShareHalf"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the five checked parts carry the expected keys, and each key exists in values", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => [x.at, x.pt.check.expectedKey])).toEqual(EXPECTED);
    for (const x of checked) expect(values, x.pt.check.expectedKey).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each key holds the plain-arithmetic values, finite", () => {
    expect(values.exam1Counts).toEqual([1048576, 8192]);
    expect(values.exam1SharePct).toBeCloseTo(0.78125, 12);
    expect(values.exam2Matrix).toEqual([24576, 49152]);
    expect(values.exam2Totals).toEqual([589824, 14155776]);
    expect(values.exam2ShareHalf[0]).toBeCloseTo(pct(589824, 14155776), 9);
    expect(values.exam2ShareHalf[1]).toBe(294912);
    for (const x of checked) for (const n of flat(at(values, x.pt.check.expectedKey))) expect(Number.isFinite(n)).toBe(true);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a number off by ten tolerances", () => {
    for (const x of checked) {
      const tol = x.pt.check.tol ?? 1e-3;
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tol).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 10 * tol : n));
      expect(checkAnswer(wrong, want, tol).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  // Shared defect (js/ui/format.js fmtAny, used by Checker.jsx:115 for the reveal's Answer line): integers print at 4 dp.
  // Browser pass: "Answer: [1048576.0000, 8192.0000]". Expected to fail until fmtAny prints integers plain.
  it.fails("shared defect: the exam Answer line prints integer answers plain, [1048576, 8192], not 4 dp", () => {
    expect(fmtAny(values.exam1Counts)).toBe("[1048576, 8192]");
  });

  it("the typed share accepts 0.78 and 0.78125 and rejects 0.8 (tolerance 0.01)", () => {
    const want = flat(values.exam1SharePct);
    expect(checkAnswer("0.78", want, 0.01).ok).toBe(true);
    expect(checkAnswer("0.78125", want, 0.01).ok).toBe(true);
    expect(checkAnswer("0.8", want, 0.01).ok).toBe(false);
  });

  it("the first exam counts accept the typed pair in order and reject the swapped pair", () => {
    const want = flat(values.exam1Counts);
    expect(checkAnswer("1048576, 8192", want).ok).toBe(true);
    expect(checkAnswer("8192, 1048576", want).ok).toBe(false);
  });

  it("the second-problem share and half-rank accept 4.17 and 294912 and reject a 4.5 share", () => {
    const want = flat(values.exam2ShareHalf);
    expect(checkAnswer("4.17, 294912", want, 0.01).ok).toBe(true);
    expect(checkAnswer("4.5, 294912", want, 0.01).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("1048576, 8000", flat(values.exam1Counts));
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, false]);
  });
});

// R38: every decimal or 2+ digit number typed in the prose must equal the bound value at the digits it prints.
describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  // Placeholders and subscripts (W_0, q_proj) are not typed numbers.
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/_\{?\w+\}?/g, " ");
  const joined = prose.map((t) => bare(t.s)).join("\n");

  it("each typed literal equals the bound value at the digits it prints", () => {
    for (const [lit, value] of TYPED) {
      const digits = lit.replace(/,/g, "");
      const dp = (digits.split(".")[1] ?? "").length;
      const shown = dp ? value.toFixed(dp) : String(value);
      expect(digits, `${lit} vs ${shown}`).toBe(shown);
    }
  });

  it("every typed number in the prose is in the table (or is an allowed prose number)", () => {
    const known = new Set(TYPED.map(([lit]) => lit.replace(/,/g, "")));
    const unknown = new Map();
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])\d+(?:,\d{3})*(?:\.\d+)?/g)) {
        const lit = m[0];
        if (lit.length < 2 && !lit.includes(".")) continue;
        const digits = lit.replace(/,/g, "");
        if (known.has(digits) || ALLOWED_PROSE.has(digits)) continue;
        if (!unknown.has(lit)) unknown.set(lit, t.path);
      }
    }
    expect([...unknown], JSON.stringify([...unknown])).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the typed rank range is the published range 1 to 64", () => {
    expect(joined).toContain("compared ranks from 1 to 64");
    expect(subject.data.facts.rankRange.value).toEqual([1, 64]);
  });

  it("the typed phrases that carry the worked numbers match the bound values", () => {
    const frags = [
      "A 4096 × 4096 matrix holds 16,777,216 numbers.",
      "With r = 8, B has 4096 × 8 and A has 8 × 4096, so LoRA trains 65,536 numbers.",
      "That is 0.3906% of the matrix, about 0.39%.",
      "For 4096 × 4096 and r = 8 that is 65,536 of 16,777,216 numbers, 0.39%.",
      "A 32-layer model with d = 4096, both projections adapted at r = 8, trains 32 × 2 × 65,536 = 4,194,304 numbers.",
      "Those matrices hold 1,073,741,824 numbers.",
      "W0: 1024 × 1024 = 1,048,576. LoRA: d·r + r·k = 1024·4 + 4·1024 = 4,096 + 4,096 = 8,192.",
      "8,192 / 1,048,576 = 0.0078125, which is 0.78125%.",
      "One matrix: 768·16 + 16·768 = 12,288 + 12,288 = 24,576. One layer has two adapted matrices: 2 × 24,576 = 49,152.",
      "Trainable: 12 × 49,152 = 589,824. Adapted matrices: 12 × 2 × 768 × 768 = 14,155,776.",
      "589,824 / 14,155,776 = 0.041667, about 4.17%. Halving r to 8 halves the trainable count to 294,912, about 2.08%.",
    ];
    for (const f of frags) expect(joined.includes(f), f).toBe(true);
  });

  it("the typed count per matrix matches the worked numbers used in Work it out", () => {
    expect(values.c.single.perMatrix).toBe("65,536");
    expect(fill("{{c.single.perMatrix}}", values)).toBe("65,536");
    expect(fill("{{f.single.pct}}%", values)).toBe("0.3906%");
  });
});

// Pinned rewordings: the writer's fact-check fixes and the Task 6 fixes. The new wording must be present, the old absent.
describe("rewordings pinned (writer fact-check and Task 6)", () => {
  const theory = subject.theory;
  it("Hu et al. range sentence: the new claim is present and the unsupported old sentence is absent", () => {
    const line = theory[4].points[1];
    expect(line).toContain("Hu et al. 2021 compared ranks from 1 to 64 and report that a small r already worked well on the tasks they tested.");
    expect(JSON.stringify(subject)).not.toContain("start at 8 to 16 and raise it if the model underfits");
  });

  it("rank of B A is bounded by the smallest of r, d and k; the old 'min(d, k) in a useful way' is gone", () => {
    expect(theory[4].pitfalls[0].text).toContain("the rank of B A is at most the smallest of r, d and k.");
    expect(JSON.stringify(subject)).not.toContain("never exceeds min(d, k) in a useful way");
  });

  it("A starts at random values (not small ones)", () => {
    expect(theory[5].points[0]).toContain("A at random values");
    expect(theory[5].points[0]).not.toContain("small random values");
  });

  it("'often close to full fine-tuning' replaces the unsupported forgetting claim", () => {
    expect(theory[6].points[2]).toContain("LoRA is often close to full fine-tuning.");
    expect(JSON.stringify(subject)).not.toContain("tends to preserve base behaviour better");
  });

  it("the insertion point is plain text: no texttt or escaped underscore left in the authored text", () => {
    expect(theory[3].points[0]).toBe("LoRA is commonly inserted into the attention projections q_proj and v_proj.");
    const text = src("js/units/u5/text/u5-1-4.js");
    expect(text).not.toContain("texttt");
    expect(text).not.toContain("q\\_proj");
  });

  it("the keyed Check Q2 option renders the delta as a Greek symbol, never as bare letters in maths", () => {
    const keyed = fill(subject.check[1].options[3], values);
    const maths = splitMath(keyed).filter((p) => p.math).map((p) => p.text);
    expect(maths).toContain("\\Delta W");
    for (const tex of maths) expect(tex, tex).not.toMatch(/(?<!\\)(Delta|alpha|beta)/);
  });

  it("no math segment anywhere has a bare Delta, alpha or beta (a single backslash lost in a JS string)", () => {
    for (const t of texts(subject)) {
      for (const p of splitMath(fill(t.s, forCheck(t.path)))) {
        if (p.math) expect(p.text, t.path).not.toMatch(/(?<!\\)(Delta|alpha|beta)/);
      }
    }
  });

  it("the worked example calls the hand-set matrices trainable, never trained", () => {
    const why = subject.workItOut.steps[0].why;
    expect(why).toContain("trainable");
    expect(why).not.toMatch(/\btrained\b/);
  });
});

describe("toy honesty and visible wording", () => {
  it("the hand-set worked example is never called trained or learned in Work it out or See it", () => {
    const worked = [...subject.workItOut.steps.map((s) => [s.label, s.why]), ...subject.seeIt.steps.map((s) => [s.caption])].flat();
    for (const s of worked) expect(s, s).not.toMatch(/\b(learned|understands?|trained)\b/i);
  });

  it("no visible string names the class slides, lectures, class materials or the sample exam (SLIDE_REF, EXAM_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    for (const t of texts(subject)) {
      const out = fill(t.s, forCheck(t.path));
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
      expect(plainOf(out), t.path).not.toMatch(RAW_TEX);
    }
  });

  it("the source citation for the rank range is metadata only: its cite never prints", () => {
    const cite = subject.data.facts.rankRange.cite;
    expect(cite).toBeTruthy();
    for (const t of texts(subject)) {
      const out = fill(t.s, forCheck(t.path));
      expect(out, t.path).not.toContain("arXiv");
      expect(out, t.path).not.toContain("2106.09685");
      expect(out, t.path).not.toContain("Table 6");
    }
  });

  it("the counted and published figures never share a sentence (no published figure on this page)", () => {
    for (const t of texts(subject)) {
      for (const sentence of fill(t.s, forCheck(t.path)).split(/(?<=[.!?])\s+/)) {
        expect(/published/i.test(sentence) && /counted/i.test(sentence), t.path).toBe(false);
      }
    }
  });
});

describe("compute input and option shape", () => {
  it("the compute question's correct option is index 2 and its why cites the same number", () => {
    const q = subject.check[4];
    expect(q.answer).toBe(2);
    expect(fill(q.why[2], { ...values, input: compute.input })).toContain("30720");
  });

  it("every compute distractor is a named mistake, recomputed from the input", () => {
    const { d, k, r } = compute.input;
    expect(compute.options).toEqual([d * r, d * r + r * d, d * r + r * k, d * k]);
  });
});

describe("student-facing number display", () => {
  it("no visible number is 0.0000 or in scientific notation", () => {
    for (const t of texts(subject)) {
      const out = plainOf(fill(t.s, forCheck(t.path)));
      expect(out, t.path).not.toMatch(/\b0\.0000\b/);
      expect(out, t.path).not.toMatch(/\d[eE][-+]\d/);
    }
  });

  it("the bound counts print a thousands separator from 10,000 up, and never a bare 5-digit or larger number", () => {
    for (const group of Object.values(values.c)) {
      for (const s of Object.values(group)) expect(s).not.toMatch(/\b\d{5,}\b/);
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u5-1-4.js");
    expect(body).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-1-4 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u5-1-4");
  });
});

describe("exam label and page shape", () => {
  it("the exam has two problems with the parts marks summing to the problem marks (2+2+1 and 2+2+1)", () => {
    expect(subject.exam).toHaveLength(2);
    for (const p of subject.exam) {
      expect(p.parts.reduce((s, pt) => s + pt.marks, 0)).toBe(p.marks);
    }
  });

  it("no exam check label is math only: each keeps words outside $...$", () => {
    const labelled = subject.exam.flatMap((p) => p.parts.filter((pt) => pt.check).map((pt) => pt.check));
    expect(labelled).toHaveLength(5);
    for (const c of labelled) expect(c.label.replace(/\$[^$]*\$/g, "").trim().length, c.label).toBeGreaterThan(0);
  });

  it("the Exam and Check pages carry no Practise trainer on this subject", () => {
    expect(subject.trainer).toBeUndefined();
  });
});
