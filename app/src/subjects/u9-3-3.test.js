// 9.3.3 AI assistants: binding, content, compute check, theory additions, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-3-3.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u9-3-3.js";

const bound = bind(subject);
const { values, compute } = bound;
const { n, f } = values;

// Closed forms worked by hand from the data, never read back from core or bind.
const ROUTINE = 82 / 95; // 0.863157...
const SENSITIVE = 2 / 5; // 0.4
const OVERALL = (82 + 2) / (95 + 5); // 0.84
const MEAN = (ROUTINE + SENSITIVE) / 2; // 0.631578...

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(15);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the split of 100 rated answers: 82 of 95 routine, 2 of 5 sensitive, 84 helpful in all", () => {
    expect(values.byType.map((t) => [t.name, t.helpful, t.total])).toEqual([["routine", 82, 95], ["sensitive", 2, 5]]);
    expect(values.helpful).toBe(84);
    expect(values.total).toBe(100);
  });

  it("rates: 0.8632 routine, 0.4 sensitive, 0.84 pooled, 0.6316 mean of the two", () => {
    expect(values.byType[0].rate).toBeCloseTo(ROUTINE, 10);
    expect(values.byType[1].rate).toBeCloseTo(SENSITIVE, 10);
    expect(values.overall).toBeCloseTo(OVERALL, 10);
    expect(values.meanOfRates).toBeCloseTo(MEAN, 10);
    expect([n.byType[0].rate, n.byType[1].rate, n.overall, n.meanOfRates]).toEqual(["0.8632", "0.4", "0.84", "0.6316"]);
  });

  it("f prints four decimals and plain integers", () => {
    expect(f.overall).toBe("0.8400");
    expect(f.byType[0].helpful).toBe("82");
  });

  it("the old prose literals match: 84 of 100 is 0.84 and the sensitive rate is 0.40", () => {
    expect(subject.data.ratings).toEqual({ helpful: 84, total: 100 });
    expect(values.helpful / values.total).toBe(0.84);
    expect(n.byType[1].rate).toBe("0.4");
    expect(subject.theory[4].points[1]).toContain("84 of 100");
    expect(subject.theory[4].pitfalls[0].text).toContain("0.84");
    expect(subject.theory[4].pitfalls[0].text).toContain("0.40");
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, with its answer at index 0", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(0);
  });

  it("input is 45 of 50 routine and 3 of 10 sensitive, not the worked split", () => {
    expect(compute.input).toEqual({ routineHelpful: 45, routineTotal: 50, sensitiveHelpful: 3, sensitiveTotal: 10 });
    expect(values.alt.byType.map((t) => t.total)).not.toEqual(values.byType.map((t) => t.total));
  });

  it("options: pooled 0.8, mean of rates 0.6, sensitive alone 0.3, routine alone 0.9", () => {
    expect(compute.optionKeys).toEqual(["overall", "meanOfRates", "sensitiveOnly", "routineOnly"]);
    expect(compute.options[0]).toBeCloseTo(48 / 60, 10);
    expect(compute.options[1]).toBeCloseTo((45 / 50 + 3 / 10) / 2, 10);
    expect(compute.options[2]).toBeCloseTo(0.3, 10);
    expect(compute.options[3]).toBeCloseTo(0.9, 10);
    expect(compute.options[cq.answer]).toBe(values.alt.overall);
  });

  it("every option prints distinct at 4 dp, and the key's why prints 48 / 60 = 0.8000", () => {
    expect(new Set(compute.options.map((x) => x.toFixed(4))).size).toBe(4);
    expect(fill(cq.why[cq.answer], { ...values, input: compute.input })).toBe("Correct: (45 + 3) / (50 + 10) = 48 / 60 = 0.8000.");
  });

  it("the question fills from the input, and labels are plain words", () => {
    const q = fill(cq.q, { ...values, input: compute.input });
    expect(q).toContain("45 of 50 routine answers and 3 of 10 sensitive answers");
    expect(() => fill(cq.q, values)).toThrow(/missing value/);
    expect(validateCompute(compute, "9.3.3")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, four options each, answers 2, 1, 0, 3, 3", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 0, 3, 3]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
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
    for (const x of texts(subject).filter((s) => s.key !== "formula")) {
      const out = fill(x.s, valsForPath(x.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, x.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words and names both rates and the pooled rate", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("82 of 95 routine answers");
    expect(filled).toContain("a rate of 0.4");
    expect(filled).toContain("the rate is 0.84");
  });

  it("workItOut is a calc with six steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the calc prints the worked sums", () => {
    const text = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    expect(text).toContain("95 + 5 = 100 rated answers");
    expect(text).toContain("82 + 2 = 84 helpful in all");
    expect(text).toContain("84 / 100 = 0.84");
    expect(text).toContain("(0.8632 + 0.4) / 2 = 0.6316");
  });

  it("no exam and no practise on 9.3.3", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("every $...$ segment renders through KaTeX with throwOnError", () => {
    const render = (tex) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode: false }));
    for (const x of texts(subject)) {
      for (const p of splitMath(fill(x.s, valsForPath(x.path, subject, bound)))) {
        if (p.math) expect(() => render(p.text), `${x.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });
});

describe("theory: table, Remember", () => {
  it("the old five items are untouched in count and order, and the two new items are reactOnly (indices 5 and 6)", () => {
    expect(subject.theory).toHaveLength(7);
    for (const x of subject.theory.slice(0, 5)) expect(x.reactOnly, x.label).toBeUndefined();
    for (const x of subject.theory.slice(5)) expect(x.reactOnly, x.label).toBe(true);
  });

  it("only Measuring an assistant has a formula, with inWords, symbols whose TeX sits in the formula, and lines of at most 60 characters", () => {
    for (const x of subject.theory.filter((y) => y.label !== "Measuring an assistant")) {
      expect(x.formula, x.label).toBeUndefined();
      expect(x.symbols, x.label).toBeUndefined();
    }
    const m = subject.theory.find((y) => y.label === "Measuring an assistant");
    expect(m.inWords).toMatch(/\S/);
    for (const s of m.symbols) {
      expect(m.formula.includes(s.sym.slice(1, -1).replace(/\\\\/g, "\\")), s.sym).toBe(true);
      expect(s.means.trim().split(/\s+/).length, s.means).toBeLessThanOrEqual(20);
    }
    const lines = m.formula.split("\n");
    lines.forEach((l) => expect(l.length).toBeLessThanOrEqual(60));
    lines.slice(0, -1).forEach((l) => expect(l.trim().endsWith("\\qquad")).toBe(true));
  });

  it("table shape: one table, three columns, three rows, no empty cell", () => {
    const owners = subject.theory.filter((x) => x.table !== undefined);
    expect(owners.map((x) => x.label)).toEqual(["Data type against tool"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toEqual(["Data type", "Public assistant", "Approved enterprise tool"]);
    expect(rows).toHaveLength(3);
    for (const r of rows) {
      expect(r).toHaveLength(cols.length);
      for (const cell of r) expect(cell).toMatch(/\S/);
    }
  });

  it("Remember is last, five points, at most 60 words, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ").split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((x) => x.label === "Remember")).toHaveLength(1);
  });

  it("no theory item holds a placeholder", () => {
    for (const x of subject.theory) expect((x.points ?? []).join(" "), x.label).not.toMatch(/\{\{/);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed helpful count moves every rate and the compute options", () => {
    const d = structuredClone(subject);
    d.data.byType = [{ name: "routine", helpful: 80, total: 95 }, { name: "sensitive", helpful: 4, total: 5 }];
    d.data.altByType = [{ name: "routine", helpful: 40, total: 50 }, { name: "sensitive", helpful: 5, total: 10 }];
    const b = bind(d);
    expect(b.values.byType[1].rate).toBeCloseTo(0.8, 10);
    expect(b.values.overall).toBeCloseTo(0.84, 10);
    expect(b.compute.options[0]).toBeCloseTo(45 / 60, 10);
    expect(b.compute.input.routineHelpful).toBe(40);
  });

  it("a split that does not add to data.ratings throws", () => {
    const d = structuredClone(subject);
    d.data.byType[1].helpful = 3;
    expect(() => bind(d)).toThrow(/data.byType adds to 85 of 100/);
  });
});

describe("registry wiring", () => {
  it("u9-3-3 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u9-3-3");
  });
});
