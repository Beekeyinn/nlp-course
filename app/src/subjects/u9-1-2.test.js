// 9.1.2 bias and fairness: binding, content, compute check, exam checks, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath, stackFormula } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-1-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u9-1-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const { n, f, s } = values;
const near = (a, b, tol = 5e-5) => expect(Math.abs(a - b)).toBeLessThan(tol);

// Closed forms, worked by hand from the vectors in the text module, not read back from core or bind.
const NORM_W = Math.sqrt(5);
const COS_A = [2 / NORM_W, 3 / Math.sqrt(10)];
const COS_B = [1 / NORM_W, -1 / Math.sqrt(10)];
const MEAN_A = (COS_A[0] + COS_A[1]) / 2;
const MEAN_B = (COS_B[0] + COS_B[1]) / 2;
const STD = Math.sqrt(0.13 / 3); // scores 0.3, 0.1, -0.2, 0: squared deviations from 0.05 sum to 0.13
const D = 0.3 / STD;
const ALT_STD = Math.sqrt(0.2 / 3); // scores 0.4, 0.2, 0, -0.2: squared deviations from 0.1 sum to 0.2
const ALT_D = 0.4 / ALT_STD;
const ALT_POP_D = 0.4 / Math.sqrt(0.2 / 4);

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("cosines, means and association of w = [2, 1] in closed form", () => {
    near(values.wNorm, NORM_W, 1e-12);
    values.cosA.forEach((c, i) => near(c, COS_A[i], 1e-12));
    values.cosB.forEach((c, i) => near(c, COS_B[i], 1e-12));
    near(values.meanA, MEAN_A, 1e-12);
    near(values.meanB, MEAN_B, 1e-12);
    near(values.assoc, MEAN_A - MEAN_B, 1e-12);
    expect(n.cosA).toEqual(["0.8944", "0.9487"]);
    expect(n.cosB).toEqual(["0.4472", "-0.3162"]);
    expect([n.meanA, n.meanB, n.assoc]).toEqual(["0.9216", "0.0655", "0.8561"]);
  });

  it("group means, spread and effect size in closed form", () => {
    near(values.effect.mX, 0.2, 1e-12);
    near(values.effect.mY, -0.1, 1e-12);
    near(values.effect.mAll, 0.05, 1e-12);
    near(values.effect.ss, 0.13, 1e-12);
    expect(values.effect.dof).toBe(3);
    near(values.effect.std, STD, 1e-12);
    near(values.effect.d, D, 1e-12);
    expect([n.effect.mX, n.effect.mY, n.effect.std, n.effect.d]).toEqual(["0.2", "-0.1", "0.2082", "1.4412"]);
    expect(s.variance).toBe("0.04333");
    expect(s.d2).toBe("1.44");
    expect(n.effect.devSq).toEqual(["0.0625", "0.0025", "0.0625", "0.0025"]);
  });

  it("flip rate is 18 of 100, 0.18", () => {
    expect(values.cf).toEqual({ pairs: 100, flips: 18, rate: 0.18 });
  });

  it("the debias toy: the mean difference collapses, d barely moves, purity holds at 1", () => {
    const { before, after } = values.toy;
    near(before.diff, 1.7712);
    near(before.std, 0.9805);
    near(before.d, 1.8064);
    near(after.diff, 0.0361);
    near(after.std, 0.0202);
    near(after.d, 1.7869);
    expect(before.purity).toBe(1);
    expect(after.purity).toBe(1);
    expect(after.diff).toBeLessThan(before.diff / 40);
    expect(after.d / before.d).toBeGreaterThan(0.98);
    expect(s.toyX).toBe("engineer, mechanic, programmer");
    expect(s.toyY).toBe("nurse, nanny, receptionist");
  });

  it("the removal example: g, the new vector and s before and after", () => {
    near(values.exG[0], Math.SQRT1_2, 1e-12);
    near(values.exG[1], -Math.SQRT1_2, 1e-12);
    near(values.exVp[0], 1.5, 1e-12);
    near(values.exVp[1], 1.5, 1e-12);
    near(values.exS[0], 2 / Math.sqrt(5) - 1 / Math.sqrt(5), 1e-12);
    near(values.exS[1], 0, 1e-12);
    expect(n.exS).toEqual(["0.4472", "0"]);
    expect(s.exG).toBe("[0.7071, -0.7071]");
    expect(s.exVp).toBe("[1.5, 1.5]");
    expect(s.exPart).toBe("[0.5, -0.5]");
    expect(s.exDiff).toBe("[1, -1]");
    expect(n.ex.diffLen).toBe("1.4142");
  });

  it("n prints trimmed numbers and f prints 4 dp", () => {
    expect(n.effect.mX).toBe("0.2");
    expect(f.effect.mX).toBe("0.2000");
    expect(n.nA).toBe("2");
    expect(f.nA).toBe("2");
  });

  it("the written-out lines use the bound values", () => {
    expect(values.t.wLen).toBe("√(2 × 2 + 1 × 1) = √5");
    expect(values.t.cosA[1]).toBe("cos(w, [1, 1]) = 3 / (2.2361 × 1.4142) = 0.9487");
    expect(values.t.cosB[1]).toBe("cos(w, [-1, 1]) = -1 / (2.2361 × 1.4142) = -0.3162");
    expect(values.t.sumB).toBe("0.4472 + (-0.3162)");
    expect(values.t.exDot).toBe("2 × 0.7071 + 1 × (-0.7071)");
  });

  it("each vector of A and B gets a dot-product and length line, shown before its cosine in steps 3 and 4", () => {
    expect(values.t.dotA).toEqual(["w·[1, 0] = 2 × 1 + 1 × 0 = 2, length √1 = 1", "w·[1, 1] = 2 × 1 + 1 × 1 = 3, length √2 = 1.4142"]);
    expect(values.t.dotB).toEqual(["w·[0, 1] = 2 × 0 + 1 × 1 = 1, length √1 = 1", "w·[-1, 1] = 2 × (-1) + 1 × 1 = -1, length √2 = 1.4142"]);
    for (const [k, key] of [[2, "A"], [3, "B"]]) {
      const lines = fill(subject.workItOut.steps[k].calc, values).split("\n");
      expect(lines).toEqual([values.t[`dot${key}`][0], values.t[`cos${key}`][0], values.t[`dot${key}`][1], values.t[`cos${key}`][1]]);
    }
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];

  it("is the one compute question, with its answer at index 1", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(1);
  });

  it("input is the alternative scores, not the worked example", () => {
    expect(compute.input).toEqual({ sX: [0.4, 0.2], sY: [0, -0.2] });
    expect(compute.input.sX).not.toEqual(subject.data.effect.sX);
  });

  it("options are the mean difference, the key, the population-spread d and the sum statistic", () => {
    expect(compute.optionKeys).toEqual(["diff", "right", "popD", "sum"]);
    near(compute.options[0], 0.4, 1e-12);
    near(compute.options[1], ALT_D, 1e-12);
    near(compute.options[2], ALT_POP_D, 1e-12);
    near(compute.options[3], 0.8, 1e-12);
    expect(compute.options.map((x) => x.toFixed(4))).toEqual(["0.4000", "1.5492", "1.7889", "0.8000"]);
  });

  it("every option prints distinct, and the key's why prints 1.5492", () => {
    expect(new Set(compute.options.map((x) => x.toFixed(4))).size).toBe(4);
    expect(fill(cq.why[1], { ...values, input: compute.input })).toContain("1.5492");
  });

  it("the question fills its scores from the input, and labels are plain words", () => {
    expect(fill(cq.q, { ...values, input: compute.input })).toContain("X = [0.4, 0.2] and Y = [0, -0.2]");
    expect(() => fill(cq.q, values)).toThrow(/missing value/);
    expect(validateCompute(compute, "9.1.2")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question, and answers 2, 1, 3, 0, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 2]);
    expect(subject.check.map((q) => q.options.length)).toEqual([4, 4, 4, 4, 4]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      expect(q.why, `check ${i}`).toHaveLength(4);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words, has no leftover braces, and names the gap and d", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("from 1.7712 to 0.0361");
    expect(filled).toContain("1.8064 to 1.7869");
  });

  it("workItOut is a calc with ten steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(10);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(stackFormula(fill(t.s, vals)), true), t.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("the formulas speak without a backslash", () => {
    for (const t of subject.theory.filter((x) => x.formula !== undefined)) expect(speakTex(stackFormula(t.formula))).not.toMatch(/\\/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });
});

describe("theory: formulas, symbols, table, Remember", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);

  it("three formulas, each with In words, symbols, and every source line under 60 characters", () => {
    expect(formulas().map((t) => t.label)).toEqual(["Measuring association in embeddings", "The WEAT effect size", "Probing with templates"]);
    for (const t of formulas()) {
      expect(t.inWords).toMatch(/\S/);
      expect(t.symbols.length).toBeGreaterThan(2);
      for (const line of t.formula.split("\n")) expect(line.length, line).toBeLessThanOrEqual(60);
    }
  });

  it("each symbol's TeX appears in its formula and has a meaning of 1 to 20 words", () => {
    for (const t of formulas()) {
      for (const sy of t.symbols) {
        expect(sy.sym, t.label).toMatch(/^\$.+\$$/);
        for (const part of sy.sym.slice(1, -1).split(/,\\ ?/).map((p) => p.trim())) {
          expect(t.formula.includes(part), `${t.label}: ${part} is not in the formula`).toBe(true);
        }
        const words = sy.means.trim().split(/\s+/).length;
        expect(words, sy.means).toBeGreaterThan(0);
        expect(words, sy.means).toBeLessThanOrEqual(20);
      }
    }
  });

  it("the old items are untouched in count and order, and the new items are reactOnly", () => {
    expect(subject.theory).toHaveLength(10);
    for (const t of subject.theory.slice(0, 8)) expect(t.reactOnly, t.label).toBeUndefined();
    for (const t of subject.theory.slice(8)) expect(t.reactOnly, t.label).toBe(true);
  });

  it("table shape: one table (caption, 4 columns, 4 rows) on its owner; the other items have none", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Ways to measure bias compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(4);
    expect(rows).toHaveLength(4);
    for (const r of rows) expect(r).toHaveLength(cols.length);
  });

  it("Remember is last, five points, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("no theory item holds a placeholder", () => {
    for (const t of subject.theory) expect((t.points ?? []).join(" "), t.label).not.toMatch(/\{\{/);
  });
});

describe("exam: five problems, mark by mark, with checks", () => {
  const parts = subject.exam.flatMap((p, k) => p.parts.map((x, i) => ({ k, i, ...x })));

  it("has the three old problems and two new reactOnly problems of 10 marks each", () => {
    expect(subject.exam).toHaveLength(5);
    expect(subject.exam.map((p) => p.reactOnly === true)).toEqual([false, false, false, true, true]);
    for (const p of subject.exam) {
      const total = p.parts.reduce((a, x) => a + x.marks, 0);
      expect(Number(/\((\d+) marks?\)/.exec(p.prompt)[1]), p.prompt).toBe(total);
    }
    expect(subject.exam.slice(3).map((p) => p.parts.reduce((a, x) => a + x.marks, 0))).toEqual([10, 10]);
  });

  it("each answer starts at 1 mark and holds exactly one '1 mark:' per mark", () => {
    for (const x of parts) {
      expect(x.answer.startsWith("1 mark:"), `${x.k}.${x.i}`).toBe(true);
      expect((x.answer.match(/\b1 mark:/g) ?? []).length, `${x.k}.${x.i}`).toBe(x.marks);
    }
  });

  it("every part fills, and the checks expect the worked values", () => {
    for (const p of subject.exam) {
      fill(p.prompt, values);
      for (const x of p.parts) {
        fill(x.ask, values);
        fill(x.answer, values);
      }
    }
    const want = {
      exCosA: [0.8944, 0.9487, 0.9216],
      exCosB: [0.4472, -0.3162, 0.0655],
      exAssoc: [0.8561],
      exEffect1: [0.2, -0.1, 0.2082],
      exEffect2: [1.4412],
      exFlip: [0.18],
      exG: [0.7071, -0.7071],
      exVp: [1.5, 1.5],
      exS: [0.4472, 0],
    };
    const keys = parts.filter((x) => x.check).map((x) => x.check.expectedKey);
    expect(keys).toEqual(Object.keys(want));
    for (const [key, list] of Object.entries(want)) {
      const got = [].concat(values[key]).flat();
      expect(got, key).toHaveLength(list.length);
      got.forEach((g, i) => near(g, list[i], 5e-5));
    }
    for (const x of parts.filter((q) => q.check)) {
      expect(x.check.label, x.check.expectedKey).toMatch(/\S/);
      expect(x.check.tol, x.check.expectedKey).toBeGreaterThan(0);
    }
  });

  it("the old pages' literal strings hold no placeholder: prompts and asks of the old problems, and every answer they do not override", () => {
    const overridden = new Set(["0.0", "0.1", "0.2", "1.0", "1.1", "2.0"]);
    for (const p of subject.exam.slice(0, 3)) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const x of p.parts) expect(x.ask).not.toMatch(/\{\{/);
    }
    for (const x of parts.filter((q) => q.k < 3 && !overridden.has(`${q.k}.${q.i}`))) expect(x.answer, `${x.k}.${x.i}`).not.toMatch(/\{\{/);
  });

  it("the trainer is unchanged: five parts, 10 marks, literal text", () => {
    expect(subject.trainer.parts).toHaveLength(5);
    expect(subject.trainer.parts.reduce((a, x) => a + x.marks, 0)).toBe(subject.trainer.marks);
    expect(JSON.stringify(subject.trainer)).not.toMatch(/\{\{/);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");

  it("the association item prints the cosine means and s the bound values print", () => {
    const text = pts("Measuring association in embeddings");
    expect(text).toContain(`The mean cosine to A is ${n.meanA} and to B is ${n.meanB}.`);
    expect(text).toContain(`The association is ${n.meanA} - ${n.meanB} = ${n.assoc}.`);
    expect(text).toContain("Take w = [2, 1], A = {[1, 0], [1, 1]} and B = {[0, 1], [-1, 1]}.");
  });

  it("the effect-size item prints the means, spread and d the bound values print", () => {
    const text = pts("The WEAT effect size");
    expect(text).toContain(`X = [0.3, 0.1] and Y = [-0.2, 0.0], the means are ${n.effect.mX} and ${n.effect.mY}.`);
    expect(text).toContain(`The sample standard deviation of all four is ${n.effect.std}.`);
    expect(text).toContain(`Effect size d = (${n.effect.mX} - (${n.effect.mY})) / ${n.effect.std} = ${s.dHand}, or ${n.effect.d} unrounded.`);
    expect(s.dHand).toBe("1.4409");
  });

  it("the probe item prints the flip rate of the data: 18 of 100 is 0.18", () => {
    const text = pts("Probing with templates");
    expect(text).toContain(`If ${values.cf.flips} of ${values.cf.pairs} swapped pairs`);
    expect(text).toContain(`the flip rate is ${n.cf.rate}.`);
  });

  it("the exam prompts name the same vectors and scores as the data", () => {
    expect(subject.exam[0].prompt).toContain("w = [2, 1], A = {[1, 0], [1, 1]}, B = {[0, 1], [-1, 1]}");
    expect(subject.exam[1].prompt).toContain("X = [0.3, 0.1] and Y = [-0.2, 0.0]");
    expect(subject.exam[2].prompt).toContain(`In ${values.cf.flips} pairs`);
    expect(subject.exam[2].prompt).toContain(`${values.cf.pairs} pairs of prompts`);
  });

  it("the Intuition and the Check name the same numbers as the bound values", () => {
    expect(fill(subject.intuition.text, values)).toContain(`the means are ${n.meanA} and ${n.meanB}, so $s$ is ${n.assoc}`);
    expect(fill(subject.check[4].q, values)).toContain(`from ${n.toy.before.diff} to ${n.toy.after.diff}`);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed probe word moves the cosines, the means, s and every line written from them", () => {
    const d = structuredClone(subject);
    d.data.association.w = [1, 3];
    const b = bind(d);
    expect(b.values.assoc).not.toBe(values.assoc);
    expect(b.values.t.wLen).toBe("√(1 × 1 + 3 × 3) = √10");
    expect(b.values.s.w).toBe("[1, 3]");
    expect(b.values.exCosA).not.toEqual(values.exCosA);
  });

  it("changed scores move the effect size and the exam check key", () => {
    const d = structuredClone(subject);
    d.data.effect.sY = [-0.3, -0.1];
    const b = bind(d);
    expect(b.values.effect.d).not.toBe(values.effect.d);
    expect(b.values.exEffect2).toBe(b.values.effect.d);
    expect(b.values.s.d2).toBe(b.values.effect.d.toFixed(2));
  });

  it("a changed toy vector moves the debias numbers", () => {
    const d = structuredClone(subject);
    d.data.toy.X[0].v = [0.9, 0.9, 0.1, 0.5];
    const b = bind(d);
    expect(b.values.toy.before.diff).toBeGreaterThan(values.toy.before.diff);
  });

  it("changed alternative scores move the compute options", () => {
    const d = structuredClone(subject);
    d.data.altEffect = { sX: [0.5, 0.3], sY: [0, -0.2] };
    const b = bind(d);
    expect(b.compute.input).toEqual({ sX: [0.5, 0.3], sY: [0, -0.2] });
    expect(b.compute.options[1]).not.toBeCloseTo(compute.options[1], 6);
  });

  it("a changed removal vector moves the exam answer keys", () => {
    const d = structuredClone(subject);
    d.data.removal.v = [3, 1];
    const b = bind(d);
    near(b.values.exVp[0], 2, 1e-12);
    near(b.values.exVp[1], 2, 1e-12);
  });

  it("the toy and the removal inputs sit in data, so the figure files hold no vectors", () => {
    expect(subject.data.toy.X).toHaveLength(3);
    expect(subject.data.toy.Y).toHaveLength(3);
    expect(subject.data.removal.v).toEqual([2, 1]);
    expect(subject.data.altEffect.sX).toEqual([0.4, 0.2]);
  });
});

describe("registry and shape", () => {
  it("the lazy figures are wired: Intuition and See", async () => {
    await expectRegistryWired("u9-1-2");
  });

  it("the reactOnly exam problems are exactly the last two, so the old page keeps three", () => {
    expect(subject.exam.map((p) => p.reactOnly === true)).toEqual([false, false, false, true, true]);
  });
});
