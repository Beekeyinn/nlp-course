// 8.2.3 binding, content, compute, exam, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-2-3.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-2-3.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;
const near = (a, b, d = 12) => expect(a).toBeCloseTo(b, d);
const words = (s) => s.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;

describe("binding: the worked review not bad", () => {
  it("occlusion 0.55 and 0.30 (sum 0.85); Shapley 0.225 and -0.025 (sum 0.20); shift 0.20", () => {
    // by hand: occlusion = both - the other word alone; phi = mean gain over the two orders
    near(values.nb.occ[0], 0.7 - 0.15);
    near(values.nb.occ[1], 0.7 - 0.4);
    near(values.nb.occSum, 0.85);
    near(values.nb.shap[0], 0.5 * (0.4 - 0.5 + (0.7 - 0.15)));
    near(values.nb.shap[1], 0.5 * (0.15 - 0.5 + (0.7 - 0.4)));
    near(values.nb.phiSum, 0.2);
    near(values.nb.shift, 0.2);
    expect(n.nb.occ).toEqual(["0.55", "0.3"]);
    expect(n.nb.shap).toEqual(["0.225", "-0.025"]);
    expect(f.nb.shap).toEqual(["0.2250", "-0.0250"]);
  });

  it("both orders: gains in each step and the totals per word", () => {
    expect(values.nb.orders.map((o) => o.order)).toEqual([["not", "bad"], ["bad", "not"]]);
    expect(n.nb.orders[0].steps.map((s) => s.gain)).toEqual(["-0.1", "0.3"]);
    expect(n.nb.orders[1].steps.map((s) => s.gain)).toEqual(["-0.35", "0.55"]);
    expect(n.nb.gainSum).toEqual(["0.45", "-0.05"]);
    expect(values.nb.orderCount).toBe(2);
    expect(values.t.nb.gain).toEqual(["-0.1 + 0.55", "0.3 - 0.35"]);
    expect(values.t.nb.phiAdd).toBe("0.225 - 0.025");
    expect(values.t.nb.occAdd).toBe("0.55 + 0.3");
  });

  it("the linear score: z 0.7, p 0.6682; without great z -1.3, p 0.2142, occlusion 0.4540", () => {
    near(values.lin.z, 0.7);
    expect(f.lin.p).toBe("0.6682");
    near(values.lin.zWithout, -1.3);
    expect(f.lin.pWithout).toBe("0.2142");
    expect(f.lin.occl).toBe("0.4540");
    expect(values.t.lin.sum).toBe("2 - 1.5 + 0 + 0.2");
    expect(values.t.lin.without).toBe("-1.5 + 0 + 0.2");
  });

  it("LIME weights 0.7788, 0.3679, 0.0183 from sigma 0.5, with squares 0.0625, 0.25, 1", () => {
    expect(f.lime.weights).toEqual(["0.7788", "0.3679", "0.0183"]);
    expect(n.lime.sq).toEqual(["0.0625", "0.25", "1"]);
    expect(n.lime.sigma2).toBe("0.25");
  });

  it("2 to the power 20 is 1,048,576", () => {
    expect(values.subsets).toEqual({ words: 20, count: 1048576 });
  });

  it("every number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];

  it("is the one compute question, with its answer at index 0 (letter A)", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(0);
  });

  it("input is the alternative game, not either worked one", () => {
    expect(compute.input).toEqual({ baseline: 0.2, aAlone: 0.5, bAlone: 0.4, both: 0.9 });
    expect(compute.input).not.toEqual({ baseline: subject.data.shapleyTwo.baseline, aAlone: subject.data.shapleyTwo.aAlone, bAlone: subject.data.shapleyTwo.bAlone, both: subject.data.shapleyTwo.both });
  });

  it("options are the Shapley value, occlusion, one order and the whole shift, in key order", () => {
    expect(compute.optionKeys).toEqual(["right", "occlusion", "oneOrder", "whole"]);
    // by hand: 0.5 * ((0.5 - 0.2) + (0.9 - 0.4)); 0.9 - 0.4; 0.5 - 0.2; 0.9 - 0.2
    near(compute.options[0], 0.5 * (0.5 - 0.2 + (0.9 - 0.4)));
    near(compute.options[1], 0.9 - 0.4);
    near(compute.options[2], 0.5 - 0.2);
    near(compute.options[3], 0.9 - 0.2);
  });

  it("every option prints distinct, the key is 0.4000, and its why prints it", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(shown).toEqual(["0.4000", "0.5000", "0.3000", "0.7000"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[0], { ...values, input: compute.input })).toContain("0.4000");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const l of Object.values(compute.labels)) expect(l).not.toContain(",");
    expect(validateCompute(compute, "8.2.3")).toEqual([]);
  });

  it("a changed data.alt moves every option", () => {
    const d = structuredClone(subject);
    d.data.alt = { baseline: 0.1, aAlone: 0.6, bAlone: 0.3, both: 0.8 };
    const b = bind(d);
    near(b.compute.options[0], 0.5 * (0.6 - 0.1 + (0.8 - 0.3)));
    near(b.compute.options[1], 0.5);
    near(b.compute.options[2], 0.5);
    near(b.compute.options[3], 0.7);
    expect(b.compute.input.both).toBe(0.8);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions with answers 3, 0, 2, 1, 3 and no all-of-the-above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([3, 0, 2, 1, 3]);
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

  it("no keyed option is guessable by length: at most 1.25 times the mean of the others and 10 percent over the longest", () => {
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    let checked = 0;
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      checked += 1;
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, j) => j !== q.answer);
      expect(lens[q.answer] / mean(others), `Q${i + 1} ratio`).toBeLessThanOrEqual(1.25);
      expect(lens[q.answer] / Math.max(...others), `Q${i + 1} lead`).toBeLessThanOrEqual(1.1);
    });
    expect(checked).toBe(4);
  });

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    expect(words(filled)).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("shift of 0.2");
    expect(filled).toContain("add up to 0.85");
  });

  it("workItOut is a calc with ten steps; seeIt has seven captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(10);
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("the theory formulas and symbols speak without a backslash or the word setminus", () => {
    for (const t of subject.theory.filter((x) => x.formula !== undefined)) {
      expect(speakTex(t.formula), t.label).not.toMatch(/\\|setminus/);
      for (const s of t.symbols) expect(speakTex(s.sym.slice(1, -1)), s.sym).not.toMatch(/\\|setminus/);
    }
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });

  it("no raw TeX outside $...$ in any prose string", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      const plain = t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(plain, t.path).not.toMatch(/\$/);
    }
  });
});

describe("theory: formulas, symbols, table, Remember, reactOnly order", () => {
  const formulas = subject.theory.filter((t) => t.formula !== undefined);

  it("eight old items, then two reactOnly items in order: table, Remember", () => {
    expect(subject.theory).toHaveLength(10);
    expect(subject.theory.slice(0, 8).every((t) => !t.reactOnly)).toBe(true);
    expect(subject.theory.slice(8).every((t) => t.reactOnly === true)).toBe(true);
    expect(subject.theory.slice(8).map((t) => t.label)).toEqual(["Attribution methods compared", "Remember"]);
  });

  it("four formulas, each with In words and symbols; every symbol sits in the formula and has at most 20 words", () => {
    expect(formulas).toHaveLength(4);
    for (const t of formulas) {
      expect(t.inWords, t.label).toMatch(/\S/);
      expect(t.symbols.length, t.label).toBeGreaterThan(3);
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1)), `${t.label}: ${s.sym}`).toBe(true);
        expect(s.means.trim().split(/\s+/).length, s.sym).toBeLessThanOrEqual(20);
      }
    }
  });

  it("every formula source line is under 60 characters", () => {
    for (const t of formulas) {
      for (const line of t.formula.split(/\n|\\\\/).map((l) => l.trim())) expect(line.length, `${t.label}: ${line}`).toBeLessThan(60);
    }
  });

  it("the table: one owner, five columns, four rows, no digits in the cells, the four methods in order", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Attribution methods compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(5);
    expect(rows.map((r) => r[0])).toEqual(["Occlusion", "Gradient times input", "LIME", "Shapley"]);
    for (const r of rows) {
      expect(r).toHaveLength(cols.length);
      expect(r.join(" ")).not.toMatch(/\d|\{\{/);
    }
  });

  it("Remember is last, six points, at most 60 words, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points.length).toBeGreaterThanOrEqual(4);
    expect(last.points.length).toBeLessThanOrEqual(6);
    expect(last.points.reduce((a, p) => a + words(p), 0)).toBeLessThanOrEqual(60);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("no old theory item gained or lost a point", () => {
    expect(subject.theory.slice(0, 8).map((t) => t.points.length)).toEqual([4, 4, 4, 3, 4, 3, 3, 3]);
  });
});

describe("exam: three old problems, marks by mark, checks kept", () => {
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;

  it("three problems of 10, 10 and 5 marks, none new (not an Important subject)", () => {
    expect(subject.exam).toHaveLength(3);
    expect(subject.exam.some((p) => p.reactOnly)).toBe(false);
    expect(subject.exam.map((p) => p.parts.reduce((a, x) => a + x.marks, 0))).toEqual([10, 10, 5]);
  });

  it("every part answer is mark by mark: one '1 mark:' per mark", () => {
    for (const p of subject.exam) for (const part of p.parts) expect(mark(part), part.ask).toBe(part.marks);
  });

  it("prompts and asks stay literal (the old page passes them through), and so does the one answer it does not override", () => {
    for (const p of subject.exam) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
    expect(subject.exam[2].parts[0].answer).not.toMatch(/\{\{/);
  });

  it("the six old checks, in order, with their expected numbers", () => {
    const keys = subject.exam.flatMap((p) => p.parts).filter((p) => p.check).map((p) => p.check.expectedKey);
    expect(keys).toEqual(["exOcc", "exShap", "exSums", "exLin", "exWithout", "exLime"]);
    expect(values.exOcc.map((x) => +x.toFixed(4))).toEqual([0.4, 0.3]);
    expect(values.exShap.map((x) => +x.toFixed(4))).toEqual([0.35, 0.25]);
    expect(values.exSums.map((x) => +x.toFixed(4))).toEqual([0.6, 0.7]);
    expect(values.exLin.map((x) => +x.toFixed(4))).toEqual([0.7, 0.6682]);
    expect(values.exWithout.map((x) => +x.toFixed(4))).toEqual([0.2142, 0.454]);
    expect(values.exLime.map((x) => +x.toFixed(4))).toEqual([0.7788, 0.3679, 0.0183]);
  });

  it("every check resolves to finite numbers, with steps that fill", () => {
    for (const p of subject.exam) {
      for (const part of p.parts.filter((x) => x.check)) {
        const exp = values[part.check.expectedKey];
        expect(Array.isArray(exp) && exp.every(Number.isFinite), part.check.expectedKey).toBe(true);
        for (const s of part.check.steps ?? []) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("the Shapley answer prints each order's gains from the exam pair", () => {
    const text = fill(subject.exam[0].parts[1].answer, values);
    expect(text).toContain("order (a, b) gives 0.6 - 0.3 = 0.3");
    expect(text).toContain("order (b, a) gives 0.9 - 0.5 = 0.4, so the average is 0.35");
    expect(text).toContain("order (b, a) gives 0.5 - 0.3 = 0.2");
    expect(text).toContain("so the average is 0.25");
  });

  it("the linear and LIME answers print their live values", () => {
    expect(fill(subject.exam[1].parts[0].answer, values)).toContain("z = 2 - 1.5 + 0 + 0.2 = 0.7");
    expect(fill(subject.exam[1].parts[2].answer, values)).toContain("occlusion = 0.6682 - 0.2142 = 0.454");
    expect(fill(subject.exam[2].parts[1].answer, values)).toContain("d = 0.25 gives exp(-0.0625 / 0.25) = 0.7788");
  });

  it("a changed shapleyTwo moves the checks", () => {
    const d = structuredClone(subject);
    d.data.shapleyTwo.both = 1;
    const b = bind(d);
    near(b.values.exShap[0], 0.5 * (0.6 - 0.3 + (1 - 0.5)));
    near(b.values.exOcc[0], 1 - 0.5);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const theory = subject.theory.filter((t) => !t.reactOnly);
  const oldText = [
    ...theory.flatMap((t) => [t.inWords ?? "", ...(t.points ?? []), ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text])]),
    ...subject.exam.flatMap((p) => [p.prompt, ...p.parts.map((x) => x.ask)]),
    subject.exam[2].parts[0].answer,
  ].join("\n");
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:[.,]\d+)*/g)].map((m) => m[0]);
  const { nb, two, lin, lime } = values;
  // literal, the bound values it must equal (4 dp literals within rounding)
  const LITERALS = [
    ["0.70", [nb.both]],
    ["0.50", [nb.baseline, two.solo[1], lime.sigma]],
    ["0.20", [nb.shift]],
    ["0.15", [nb.solo[1]]],
    ["0.55", [nb.occ[0]]],
    ["0.40", [nb.solo[0]]],
    ["0.30", [nb.occ[1], two.baseline]],
    ["0.60", [two.solo[0]]],
    ["0.90", [two.both]],
    ["2.0", [lin.weights[0]]],
    ["1.5", [-lin.weights[1]]],
    ["0.0", [lin.weights[2]]],
    ["0", [lin.weights[2]]],
    ["0.2", [lin.bias]],
    ["0.7", [lin.z]],
    ["0.5", [lime.sigma, lime.distances[1]]],
    ["0.25", [lime.distances[0]]],
    ["1", [lime.distances[2]]],
    ["0.7788", [lime.weights[0]]],
    ["0.3679", [lime.weights[1]]],
    ["0.0183", [lime.weights[2]]],
    ["0.225", [nb.shap[0]]],
    ["0.025", [-nb.shap[1]]],
    ["0.85", [nb.occSum]],
    ["2", [nb.orderCount]],
    ["20", [values.subsets.words]],
    ["1,048,576", [values.subsets.count]],
    ["2017", [values.cites.lundbergLee]],
    ["10", [10]], // problem total, as typed in "(10 marks)"
    ["5", [5]], // problem total, as typed in "(5 marks)"
  ];

  it("every typed number equals each bound value that stands for it", () => {
    for (const [lit, bounds] of LITERALS) {
      const x = Number(lit.replace(/,/g, ""));
      const tol = /\.\d{4}$/.test(lit) ? 5e-5 : 1e-9;
      for (const b of bounds) expect(Math.abs(b - x), `${lit} against ${b}`).toBeLessThan(tol);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("no other number appears in the old prose", () => {
    const known = new Set(LITERALS.map((r) => r[0]));
    expect(found.filter((x) => !known.has(x))).toEqual([]);
  });

  it("the year is pinned in data.cites and the prose names it", () => {
    expect(subject.data.cites).toEqual({ lundbergLee: 2017 });
    expect(oldText).toContain("Lundberg and Lee 2017");
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed reviewNotBad moves occlusion, Shapley and the strings", () => {
    const d = structuredClone(subject);
    d.data.reviewNotBad.both = 0.9;
    const b = bind(d);
    near(b.values.nb.occ[0], 0.9 - 0.15);
    near(b.values.nb.phiSum, 0.4);
    expect(b.values.n.nb.shift).toBe("0.4");
  });

  it("the slider range is data", () => {
    expect(values.sliders).toEqual({ min: 0, max: 1, step: 0.05 });
  });

  it("a game with other than two words throws", () => {
    const d = structuredClone(subject);
    d.data.reviewNotBad.words = ["not", "bad", "very"];
    expect(() => bind(d)).toThrow(/two words/);
  });
});

describe("trainer: earn lists and marks", () => {
  const tr = subject.trainer;

  it("five parts, each with an earn list, marks totalling 10", () => {
    expect(tr.parts).toHaveLength(5);
    expect(tr.marks).toBe(10);
    expect(tr.parts.reduce((a, p) => a + p.marks, 0)).toBe(tr.marks);
    for (const p of tr.parts) expect(p.earn, p.name).toMatch(/\S/);
  });

  it("every earn list has one '1 mark for' clause per mark, bar the old numeric line", () => {
    // The old "Worked numeric" earn line reads "1 mark for each value", so only the other parts are counted.
    for (const p of tr.parts.filter((x) => x.name !== "Worked numeric")) expect((p.earn.match(/\b\d+ marks? for/g) ?? []).length, p.name).toBe(p.marks);
    expect(tr.parts.find((p) => p.name === "Worked numeric").earn).toMatch(/^1 mark for each value/);
  });

  it("no trainer string keeps a Marks: tail, and every part fills with no leftover braces", () => {
    expect(JSON.stringify(tr)).not.toMatch(/Marks:/);
    for (const p of tr.parts) {
      expect(fill(p.answer, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(fill(p.earn, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });
});

describe("registry wiring", () => {
  it("u8-2-3 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u8-2-3");
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("the occlusion step says f(x) is v(N) and names the score once word i is taken out", () => {
    const st = subject.workItOut.steps[2];
    expect(st.inWords).toContain("$f(x)=v(N)$");
    expect(st.inWords).toContain("the score once word $i$ is taken out");
  });

  it("the gradient Theory formula puts the probability on its own line", () => {
    const t = subject.theory.find((x) => x.label === "Gradients: how sensitive is the output");
    expect(t.formula.split("\n").at(-1)).toBe("P=\\dfrac{1}{1+e^{-f(x)}}");
  });
});
