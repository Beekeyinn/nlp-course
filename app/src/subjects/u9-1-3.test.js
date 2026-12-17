// 9.1.3 privacy: binding, content, compute check, exam checks, typed-literal guard (R38), data-driven inputs, the tie case.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-1-3.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u9-1-3.js";

const bound = bind(subject);
const { values, compute } = bound;
const { n, f, t } = values;
const clone = () => structuredClone(subject);

// Hand work on the six records, not read from core: R1-R3 (30-39, 44600), R4-R5 (40-49, 44600), R6 (50-59, 44700).
describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves({ ...values, combos: undefined });
    expect(leaves.length).toBeGreaterThan(15);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
    for (const c of values.curve.stops) for (const p of c.points) for (const x of p) expect(Number.isFinite(x)).toBe(true);
  });

  it("groups and k: 3, 2, 1 give k 1; one column alone leaves k 1; both give 3, 3 and k 3", () => {
    expect(values.sizesBefore).toEqual([3, 2, 1]);
    expect(values.sizesAfter).toEqual([3, 3]);
    expect([values.kBefore, values.kOne, values.kAfter]).toEqual([1, 1, 3]);
    expect(values.combos.map((c) => c.sizes)).toEqual([[3, 2, 1], [3, 2, 1], [3, 2, 1], [3, 3]]);
    expect(values.combos.map((c) => c.k)).toEqual([1, 1, 1, 3]);
    expect(t.sizesBefore).toBe("3, 2, 1");
    expect(t.smallestBefore).toBe("R6");
  });

  it("the widening truncates postcodes to 44xxx and never changes a digit", () => {
    expect(values.wideCode).toBe("44xxx");
    expect(values.wideAge).toBe("40-59");
    expect(values.ageFrom).toEqual(["40-49", "50-59"]);
    expect(values.postFrom).toEqual(["44600", "44700"]);
    for (const r of values.combos[3].rows) expect(r.post).toBe("44xxx");
    expect(t.after).toEqual(["group 1: R1, R2, R3 (30-39, 44xxx) = 3 records", "group 2: R4, R5, R6 (40-59, 44xxx) = 3 records"]);
  });

  it("Laplace scale is sensitivity over epsilon: 2 and 1", () => {
    expect(values.sens).toBe(1);
    expect(values.eps).toEqual([0.5, 1]);
    expect(values.scale).toEqual([1 / 0.5, 1 / 1]);
    expect(n.scale).toEqual(["2", "1"]);
  });

  it("the density curves peak at 1 / (2 scale) and run through the slider stops", () => {
    const { stops, start, ref, yMax } = values.curve;
    expect(stops.map((s) => s.eps)).toEqual([0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);
    expect(stops[start].eps).toBe(0.5);
    expect(stops[ref].eps).toBe(1);
    for (const s of stops) expect(s.peak).toBeCloseTo(s.eps / 2, 12);
    expect(yMax).toBeCloseTo(1, 12);
    const mid = stops[start].points.find(([x]) => x === 1);
    expect(mid[1]).toBeCloseTo(Math.exp(-1 / 2) / 4, 12);
    expect(stops[start].text).toBe("1 / 0.5 = 2");
  });

  it("n prints trimmed numbers and f prints 4 dp", () => {
    expect(n.eps).toEqual(["0.5", "1"]);
    expect(f.eps).toEqual(["0.5000", "1"]);
    expect(n.kMean).toBe("2");
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, answer index 3", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(3);
  });

  it("input is the alternative query, not the worked epsilon", () => {
    expect(compute.input).toEqual({ sensitivity: 1, epsilon: 0.25 });
    expect(compute.input.epsilon).not.toBe(values.eps[0]);
  });

  it("options are the product, the sensitivity alone, one minus epsilon and the key 4", () => {
    expect(compute.optionKeys).toEqual(["product", "ignored", "complement", "scale"]);
    expect(compute.options).toEqual([0.25, 1, 0.75, 4]);
    expect(new Set(compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)))).size).toBe(4);
    expect(fill(cq.why[3], { ...values, input: compute.input })).toContain("4");
  });

  it("labels are plain words and the strict validator is clean", () => {
    expect(compute.labels).toEqual({ sensitivity: "sensitivity of the count", epsilon: "privacy budget" });
    expect(validateCompute(compute, subject.id)).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy are clean", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("every text fills, with no raw braces, NaN or slide wording", () => {
    for (const x of texts(subject)) {
      const out = fill(x.s, valsForPath(x.path, subject, bound));
      expect(out, x.path).not.toMatch(/\{\{|\}\}|NaN|undefined/);
      expect(out, x.path).not.toMatch(SLIDE_REF);
      if (x.key !== "label") expect(out, x.path).not.toMatch(EXAM_REF);
    }
  });

  it("every formula and symbol renders in KaTeX with throwOnError", () => {
    for (const th of subject.theory) {
      if (!th.formula) continue;
      expect(() => katex.renderToString(th.formula, { ...katexOptions(), throwOnError: true })).not.toThrow();
      for (const sy of th.symbols) for (const p of splitMath(sy.sym)) if (p.math) expect(() => katex.renderToString(p.text, { ...katexOptions(), throwOnError: true })).not.toThrow();
    }
  });

  it("both formulas carry symbols and fit on one line", () => {
    const formulas = subject.theory.filter((th) => th.formula);
    expect(formulas).toHaveLength(2);
    for (const th of formulas) {
      expect(th.symbols.length).toBeGreaterThan(2);
      expect(th.formula).not.toContain("\n");
      expect(th.formula.length).toBeLessThanOrEqual(60);
      for (const sy of th.symbols) expect(sy.means.split(/\s+/).length).toBeLessThanOrEqual(20);
    }
  });

  it("theory ends with a placeholder-free reactOnly Remember after a reactOnly table; five old items stay", () => {
    expect(subject.theory).toHaveLength(7);
    const [tab, rem] = subject.theory.slice(5);
    expect(tab.reactOnly).toBe(true);
    expect(tab.table.cols).toEqual(["Aspect", "k-anonymity", "Differential privacy"]);
    expect(tab.table.rows.every((r) => r.length === 3)).toBe(true);
    expect(rem.label).toBe("Remember");
    expect(rem.reactOnly).toBe(true);
    expect(rem.points.length).toBeGreaterThanOrEqual(4);
    expect(rem.points.join(" ")).not.toContain("{{");
    expect(subject.theory.slice(0, 5).some((th) => th.reactOnly)).toBe(false);
  });

  it("check answers vary and the old theory placeholders stay out", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
    for (const th of subject.theory) expect(JSON.stringify(th)).not.toContain("{{");
  });
});

describe("exam", () => {
  const parts = subject.exam.flatMap((p) => p.parts);

  it("two problems whose part marks add to 6 and 8, each answer mark by mark", () => {
    expect(subject.exam).toHaveLength(2);
    expect(subject.exam.map((p) => p.parts.reduce((a, x) => a + x.marks, 0))).toEqual([6, 8]);
    for (const p of parts) {
      expect(p.answer.startsWith("1 mark:")).toBe(true);
      expect(p.answer.match(/1 mark:/g)).toHaveLength(p.marks);
    }
  });

  it("checks expect k 1 and scale 2, and only the three old-override parts hold placeholders", () => {
    expect(subject.exam[0].parts[0].check.expectedKey).toBe("exK");
    expect(subject.exam[1].parts[2].check.expectedKey).toBe("exScale");
    expect(values.exK).toBe(1);
    expect(values.exScale).toBe(2);
    const withPh = subject.exam.flatMap((p, i) => p.parts.flatMap((x, j) => (/\{\{/.test(x.ask + x.answer) ? [`${i}.${j}`] : [])));
    expect(withPh).toEqual(["0.0", "0.1", "1.2"]);
    expect(fill(subject.exam[0].parts[0].answer, values)).toBe("1 mark: k = min(3, 2, 1) = 1, the size of the smallest group. 1 mark: that record stands alone, so it is unique and that person can be re-identified.");
    expect(fill(subject.exam[1].parts[2].answer, values)).toContain("scale = 1 / 0.5 = 2");
  });
});

describe("typed-literal guard (R38): numbers typed in the old prose match the core", () => {
  const joined = subject.theory.map((th) => th.points.join(" ")).join(" ");

  it("groups 3, 2, 1 and 3, 3 and k 1 and 3 in the k-anonymity points", () => {
    const k = subject.theory[2].points.join(" ");
    expect(k).toContain(`groups of ${values.sizesBefore[0]}, ${values.sizesBefore[1]} and ${values.sizesBefore[2]}`);
    expect(k).toContain(`k = min(${values.sizesBefore.join(", ")}) = ${values.kBefore}`);
    expect(k).toContain(`groups ${values.sizesAfter[0]} and ${values.sizesAfter[1]}: k = ${values.kAfter}`);
    expect(subject.data.groups).toEqual(values.sizesBefore);
    expect(subject.data.merged).toEqual(values.sizesAfter);
  });

  it("scale 2 for epsilon 0.5 and scale 1 for epsilon 1, and a count changes by at most 1", () => {
    const dp = subject.theory[3].points.join(" ");
    expect(dp).toContain(`ε = ${n.eps[0]} gives scale ${n.scale[0]} and ε = ${n.eps[1]} gives scale ${n.scale[1]}`);
    expect(dp).toContain(`at most ${values.sens} per person`);
  });

  it("the exam prompt's group sizes and the Carlini year", () => {
    expect(subject.exam[0].prompt).toContain(`groups of sizes ${values.sizesBefore[0]}, ${values.sizesBefore[1]} and ${values.sizesBefore[2]}`);
    expect(joined).toContain("Carlini et al. 2021");
  });
});

describe("inputs come from data", () => {
  it("changing epsilon in data changes the scale and the printed text", () => {
    const s = clone();
    s.data.dp.epsilons = [0.25, 1];
    const b = bind(s).values;
    expect(b.scale[0]).toBe(4);
    expect(fill(subject.intuition.text, b)).toContain("ε = 0.25 gives scale 4");
  });

  it("changing the records changes the groups and k", () => {
    const s = clone();
    s.data.records[5] = ["R6", "40-49", "44600"];
    s.data.groups = [3, 3];
    s.data.merged = [3, 3];
    const b = bind(s).values;
    expect(b.sizesBefore).toEqual([3, 3]);
    expect(b.kBefore).toBe(3);
  });

  it("records that disagree with data.groups throw", () => {
    const s = clone();
    s.data.groups = [2, 2, 2];
    expect(() => bind(s)).toThrow(/disagree/);
  });

  it("a postcode off the five-digit shape throws", () => {
    const s = clone();
    s.data.records[0] = ["R1", "30-39", "446"];
    expect(() => bind(s)).toThrow();
  });
});

describe("the tie case: all groups equal", () => {
  it("both columns widened gives sizes 3, 3: no row is smallest and the view says tied", () => {
    const c = values.combos[3];
    expect(c.tied).toBe(true);
    expect(c.rows.some((r) => r.smallest)).toBe(false);
  });

  it("unequal groups still mark the smallest rows, and only those", () => {
    const c = values.combos[0];
    expect(c.tied).toBe(false);
    expect(c.rows.filter((r) => r.smallest).map((r) => r.id)).toEqual(["R6"]);
    expect(t.smallestBefore).toBe("R6");
  });
});

describe("registry and shape", () => {
  it("the lazy figures are wired: Intuition and See", async () => {
    await expectRegistryWired("u9-1-3");
  });

  it("no trainer: Practise belongs to 9.1.2 and 9.2.1 only", () => {
    expect(subject.trainer).toBeUndefined();
  });

  it("one table (3 columns, 5 rows) on its owner; the other items have none", () => {
    const owners = subject.theory.filter((x) => x.table !== undefined);
    expect(owners.map((x) => x.label)).toEqual([subject.theory[5].label]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(3);
    expect(rows).toHaveLength(5);
    for (const r of rows) expect(r).toHaveLength(cols.length);
  });

  it("the Remember item is the last and has no table or formula", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.table).toBeUndefined();
    expect(last.formula).toBeUndefined();
  });
});
