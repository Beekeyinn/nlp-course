// 4.1.1 binding (values, f strings, compute question), content rules, and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-1-1.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-1-1.js";
import { texts, rawLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Expected values computed here, not from js/core, so the check is independent of the binding.
const FAST = 0.9;
const GROW = 1.1;
const NEAR = 10;
const FAR = 50;
const DECAY_NEAR = FAST ** NEAR;
const DECAY_FAR = FAST ** FAR;
const GROW_FAR = GROW ** FAR;
const ALT_FACTOR = 0.8;
const ALT_STEPS = 5;

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);

// Every string the app fills or renders, with its path. "figure" (author notes for images) and "data" (raw inputs) are not rendered.

// Check question 4 is the compute question: it fills with the alternative input, as Check does.
const COMPUTE_PATH = /^s\.check\.4\./;
const valsFor = (path, values, input) => (COMPUTE_PATH.test(path) ? { ...values, input } : values);

const bound = bind(subject);
const { values, compute } = bound;

// Prose the reader sees: every string except author notes and raw inputs.
const prose = texts(subject);
const joinedProse = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined });
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the worked-example values are exact (decay, growth, steps, fade and rise series)", () => {
    expect(values.fast).toBe(FAST);
    expect(values.grow).toBe(GROW);
    expect(values.near).toBe(NEAR);
    expect(values.far).toBe(FAR);
    expect(values.decayNear).toBeCloseTo(DECAY_NEAR, 9);
    expect(values.decayFar).toBeCloseTo(DECAY_FAR, 9);
    expect(values.growFar).toBeCloseTo(GROW_FAR, 9);
    expect(values.decay2).toBeCloseTo(0.81, 12);
    expect(values.steps).toEqual([0, 1, 2, NEAR, FAR]);
    expect(values.fade[0]).toBe(1);
    expect(values.fade[1]).toBeCloseTo(FAST, 12);
    expect(values.fade[2]).toBeCloseTo(0.81, 12);
    expect(values.fade[3]).toBeCloseTo(DECAY_NEAR, 9);
    expect(values.fade[4]).toBeCloseTo(DECAY_FAR, 9);
    expect(values.rise[1]).toBeCloseTo(GROW, 12);
    expect(values.rise[2]).toBeCloseTo(1.21, 12);
    expect(values.rise[3]).toBeCloseTo(GROW ** NEAR, 9);
    expect(values.rise[4]).toBeCloseTo(GROW_FAR, 9);
  });

  it("the distractor and counting values are exact (per-step, pairs, tokens, twice, triangle)", () => {
    expect(values.perStep).toBeCloseTo(FAST / FAR, 12);
    expect(values.pairs4).toBe(16);
    expect(values.tokens).toBe(4);
    expect(values.twice).toBe(8);
    expect(values.triangle).toBe(10);
  });

  it("the alternative-example values are exact (right, over, under, once, plus, minus)", () => {
    expect(values.alt.right).toBeCloseTo(ALT_FACTOR ** ALT_STEPS, 12);
    expect(values.alt.over).toBeCloseTo(ALT_FACTOR ** (ALT_STEPS + 1), 12);
    expect(values.alt.under).toBeCloseTo(ALT_FACTOR ** (ALT_STEPS - 1), 12);
    expect(values.alt.once).toBe(ALT_FACTOR);
    expect(values.alt.plus).toBe(6);
    expect(values.alt.minus).toBe(4);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds the 4-decimal strings the prose and checks print", () => {
    expect(values.f.decayNear).toBe("0.3487");
    expect(values.f.decayFar).toBe("0.0052");
    expect(values.f.growFar).toBe("117.3909");
    expect(values.f.decay2).toBe("0.8100");
    expect(values.f.fast).toBe("0.9000");
    expect(values.f.perStep).toBe("0.0180");
    expect(values.f.fade[4]).toBe("0.0052");
    expect(values.f.rise[3]).toBe("2.5937");
    expect(values.f.rise[4]).toBe("117.3909");
    expect(values.f.alt.right).toBe("0.3277");
    expect(values.f.alt.over).toBe("0.2621");
    expect(values.f.alt.under).toBe("0.4096");
    expect(values.f.alt.once).toBe("0.8000");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined or dash placeholder", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // a number left in f would print unformatted
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(30);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative example and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ factor: ALT_FACTOR, steps: ALT_STEPS });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are distinct at 4 decimals; the correct value appears exactly once, at check[4].answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.3277")).toHaveLength(1);
    expect(at4.indexOf("0.3277")).toBe(subject.check[4].answer);
  });

  it("the three distractors are the named mistakes: one step too many, one too few, applied once", () => {
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.2621", "0.3277", "0.4096", "0.8000"]);
  });

  it("compute options are word-only (the numbers come from the question, not the options)", () => {
    for (const o of subject.check[4].options) expect(o).not.toMatch(/\d/);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 1, 0, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check explanation marks the answer as Correct and every other option as Not correct", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i}`).toMatch(/^Correct/);
        else expect(w, `check ${i} option ${j}`).toMatch(/^Not correct/);
      });
    });
  });

  it("the compute question fails to fill without its input, and fills with it", () => {
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.factor\}\}/);
    expect(() => fill(subject.check[4].q, { ...values, input: compute.input })).not.toThrow();
  });

  it("seeIt has five captions and workItOut has five steps", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = prose.filter((t) => t.key !== "formula" && t.key !== "tex");
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const out = fill(t.s, valsFor(t.path, values, compute.input));
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of prose) {
      const filled = fill(t.s, valsFor(t.path, values, compute.input));
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(filled, true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(filled)) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThanOrEqual(10); // 11 maths spans today; a floor, so the test still runs if one is removed
  });

  it("the filled worked-example maths shows the power values (0.9 to the 10th, 0.9 to the 50th)", () => {
    const calc = fill(subject.workItOut.steps[2].calc, values);
    expect(calc).toContain("$0.9^{10}$ = 0.3487");
    const far = fill(subject.workItOut.steps[3].calc, values);
    expect(far).toContain("$0.9^{50}$ = 0.0052");
    expect(far).toContain("$1.1^{50}$ = 117.3909");
  });

  it("no sentence states a tolerance or an off-by margin (none is claimed, so none is checked)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/toleran|off by|within 0\.\d|to within/i);
      }
    }
  });
});

// R38: every decimal typed in the prose must equal a bound value at the digits it prints.
const TYPED = [
  ["0.9", ["fast"], 1],
  ["1.1", ["grow"], 1],
  ["0.3487", ["decayNear", "fade.3"], 4],
  ["0.0052", ["decayFar", "fade.4"], 4],
  ["117.3909", ["growFar", "rise.4"], 4],
];

describe("typed-literal guard (R38)", () => {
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
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joinedProse.includes(lit), lit).toBe(true);
  });

  it("the integer steps are tied to their decimals in the theory prose (10 and 50 with 0.3487 and 0.0052)", () => {
    const theory = subject.theory[2].points.join("\n");
    expect(theory).toContain(`0.3487 after ${NEAR} steps`);
    expect(theory).toContain(`0.0052 after ${FAR}`);
    expect(theory).toContain(`117.3909 after ${FAR} steps`);
  });

  it("the figure note in the attention-path theory states n = 4 gives 16 pairs (the tokens and pairs4 values)", () => {
    const note = subject.theory[5].figure;
    expect(note).toContain(`n = ${values.tokens} gives ${values.pairs4} pairs`);
  });
});

describe("R49 polish: Q1 and Q3 text prints formatted values", () => {
  it("Q1 question, option and why print 0.9000 (the formatted factor), never the raw 0.9", () => {
    const q1 = subject.check[1];
    expect(fill(q1.q, values)).toBe("A gradient is multiplied by 0.9000 at each of 50 steps along a recurrent chain. About how much of it is left?");
    expect(fill(q1.options[0], values)).toBe("0.9000: the factor applied once");
    expect(fill(q1.why[0], values)).toBe("Not correct: 0.9000 is the factor applied once. The chain applies it again at every one of the 50 steps.");
    expect(fill(q1.why[3], values)).toBe("Correct: 0.9000 multiplied 50 times is 0.0052, so the signal has almost vanished.");
    for (const t of [q1.q, q1.options[0], q1.why[0], q1.why[3]]) expect(fill(t, values)).not.toMatch(/(?<!\d)0\.9(?!\d)/);
  });

  it("Q3 why for the triangle distractor counts the lower triangle (10), not half the table", () => {
    expect(fill(subject.check[3].why[3], values)).toBe(
      "Not correct: 10 counts only the lower triangle. Full self-attention scores every pair; only a mask removes some.",
    );
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u4-1-1.js");
    expect(body).not.toMatch(/units\/u4\/text/);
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

describe("exam problem (optimise batch O3)", () => {
  it("one 10-mark problem with three parts; the two numeric parts carry the expected keys", () => {
    expect(subject.exam).toHaveLength(1);
    expect(subject.exam[0].parts.map((p) => p.marks)).toEqual([4, 3, 3]);
    const keys = subject.exam[0].parts.filter((p) => p.check).map((p) => p.check.expectedKey);
    expect(keys).toEqual(["examDecay", "examPaths"]);
    for (const k of keys) expect(values).toHaveProperty(k);
  });

  it("the decay values are 0.8 to the 10th and to the 20th; the path values are 36, 5 and 1", () => {
    expect(values.examDecay[0]).toBeCloseTo(0.8 ** 10, 12);
    expect(values.examDecay[1]).toBeCloseTo(0.8 ** 20, 12);
    expect(values.f.exam.left).toEqual(["0.1074", "0.0115"]);
    expect(values.examPaths).toEqual([36, 5, 1]);
  });

  it("the checker accepts the true numbers typed at 4 decimals and rejects a swapped pair", async () => {
    const { checkAnswer } = await import("../../../js/shared/answer.js");
    expect(checkAnswer("0.1074, 0.0115", values.examDecay).ok).toBe(true);
    expect(checkAnswer("0.0115, 0.1074", values.examDecay).ok).toBe(false);
    expect(checkAnswer("36, 5, 1", values.examPaths).ok).toBe(true);
    expect(checkAnswer("36, 6, 1", values.examPaths).ok).toBe(false);
  });

  it("every exam string fills with the bound values, and each model answer is marked one mark at a time", () => {
    for (const p of subject.exam[0].parts) {
      expect(fill(p.ask, values)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      const ans = fill(p.answer, values);
      expect(ans).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(ans).toMatch(/^1 mark:/);
      expect(ans.match(/\d mark:/g)).toHaveLength(p.marks === 4 ? 4 : 3);
    }
    expect(fill(subject.exam[0].parts[1].ask, values)).toContain("multiplied by 0.8 at every step");
  });

  it("the new theory groups end with Remember and the side-by-side group keeps the cost formulas", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels.slice(-2)).toEqual(["Recurrent and attention side by side", "Remember"]);
    expect(subject.theory.at(-1).points).toHaveLength(5);
    expect(subject.theory.at(-2).formula).toContain("O(n\\,d^{2})");
  });
});
