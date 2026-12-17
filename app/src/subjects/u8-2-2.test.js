// 8.2.2 binding, content, compute, exam, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-2-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-2-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;
const near = (a, b, d = 12) => expect(a).toBeCloseTo(b, d);
const rows = (a, b) => a.forEach((r, i) => r.forEach((x, j) => near(x, b[i][j])));
const words = (s) => s.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length;

// closed forms by hand, not read back from core
const E = Math.exp(Math.SQRT1_2); // e^(1/sqrt 2): the scaled score of row 1
const W = E / (E + 1);
const SQ = Math.SQRT2;

describe("binding: colour scale", () => {
  it("3 on 0 to 12 gives t = 3/12 = 0.25, and there is one row per whole value", () => {
    near(values.scale.t, 3 / 12);
    expect(n.scale.t).toBe("0.25");
    expect(values.scale.rows).toHaveLength(13);
    values.scale.rows.forEach((r, i) => near(r.t, i / 12));
  });

  it("the diverging example: -0.1 on -0.2 to 0.2 is t 0.5 on the negative side", () => {
    near(values.scale.div.t, 0.5);
    expect(values.scale.div.side).toBe("neg");
    expect(n.scale.div.value).toBe("-0.1");
  });
});

describe("binding: the email confusion matrix", () => {
  it("counts [[3, 1], [1, 5]], row sums 4 and 6, rows [[0.75, 0.25], [1/6, 5/6]]", () => {
    expect(values.conf.counts).toEqual([[3, 1], [1, 5]]);
    expect(values.conf.rowSums).toEqual([4, 6]);
    rows(values.conf.rows, [[3 / 4, 1 / 4], [1 / 6, 5 / 6]]);
    expect(values.t.conf.counts).toBe("[[3, 1], [1, 5]]");
    expect(values.t.conf.rows).toBe("[[0.75, 0.25], [0.1667, 0.8333]]");
  });

  it("columns give [[0.75, 1/6], [0.25, 5/6]] and the share of all ten is [0.3, 0.1, 0.1, 0.5]", () => {
    rows(values.conf.cols, [[3 / 4, 1 / 6], [1 / 4, 5 / 6]]);
    [0.3, 0.1, 0.1, 0.5].forEach((x, i) => near(values.conf.all[i], x));
    expect(values.conf.total).toBe(10);
    expect(values.conf.pairs).toHaveLength(10);
    expect(values.conf.pairs[2]).toEqual({ truth: "S", pred: "N" });
    expect(values.conf.truthRun).toBe("SSSSNNNNNN");
    expect(values.conf.predRun).toBe("SSNSNNSNNN");
  });

  it("every row of the row shares adds up to one", () => {
    values.conf.rowShareSums.forEach((x) => near(x, 1));
  });
});

describe("binding: the attention map", () => {
  it("scores identity, scaled by sqrt 2, row 1 weights [e^x / (e^x + 1), 1 / (e^x + 1)]", () => {
    rows(values.att.scores, [[1, 0], [0, 1]]);
    near(values.att.sqrtDk, SQ);
    near(values.att.scaled[0][0], 1 / SQ);
    near(values.att.weights[0][0], W);
    near(values.att.weights[0][1], 1 - W);
    expect(values.t.att.w0).toBe("[0.6698, 0.3302]");
    near(values.att.exps[0], E);
    near(values.att.expSum, E + 1);
  });

  it("output for token 1 is W x 2 and (1 - W) x 4, which prints 1.3395 and 1.321", () => {
    near(values.att.output[0][0], 2 * W);
    near(values.att.output[0][1], 4 * (1 - W));
    expect(f.att.output[0]).toEqual(["1.3395", "1.3210"]);
    expect(values.t.att.out0).toBe("[1.3395, 1.321]");
  });

  it("hand-rounded weights give [1.3396, 1.3208]", () => {
    expect(values.t.att.rounded0).toBe("[1.3396, 1.3208]");
  });

  it("each row of weights sums to one", () => {
    values.att.rowSums.forEach((x) => near(x, 1));
  });

  it("a causal mask turns row 1 into [1, 0]; the other rows of the Check are the unmasked, equal and flipped rows", () => {
    expect(values.mask.row).toEqual([1, 0]);
    expect(values.t.mask.unmasked).toBe("[0.6698, 0.3302]");
    expect(values.t.mask.uniform).toBe("[0.5, 0.5]");
    expect(values.t.mask.flipped).toBe("[0, 1]");
  });
});

describe("binding: a map is not an explanation", () => {
  it("weights on A, B, D give [1, 1] three ways, and the slider sweep never moves the output", () => {
    expect(values.ne.out1).toEqual([1, 1]);
    expect(values.ne.out2).toEqual([1, 1]);
    near(values.ne.out3[0], 1);
    expect(values.ne.sweep).toHaveLength(21);
    for (const x of values.ne.sweep) {
      near(x.w[0] + x.w[1] + x.w[2], 1);
      near(x.out[0], 1);
      near(x.out[1], 1);
    }
    near(values.ne.sweep[0].w[2], 0);
    near(values.ne.sweep[20].w[2], 1);
    near(values.ne.s0, 0.5);
  });

  it("strings: vectors", () => {
    expect(values.t.ne.a).toBe("[2, 0]");
    expect(values.t.ne.w1).toBe("[0.5, 0.5, 0]");
    expect(values.t.ne.out2).toBe("[1, 1]");
  });

  it("every number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, with its answer at index 2", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(2);
  });

  it("input is one query against two keys, not the worked tokens", () => {
    expect(compute.input).toEqual({ query: [1, 1], firstKey: [1, 1], secondKey: [1, -1], dk: 2 });
    expect(compute.input.query).not.toEqual(subject.data.selfAttention.Q[0]);
  });

  it("options: no scaling, divided by d_k, the key, the plain share, in key order", () => {
    expect(compute.optionKeys).toEqual(["noScale", "byDk", "right", "share"]);
    near(compute.options[0], 1 / (1 + Math.exp(-2))); // softmax([2, 0])
    near(compute.options[1], 1 / (1 + Math.exp(-1))); // softmax([1, 0])
    near(compute.options[2], 1 / (1 + Math.exp(-SQ))); // softmax([sqrt 2, 0])
    near(compute.options[3], 1);
  });

  it("every option prints distinct, the key is 0.8044, and its why prints it", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(shown).toEqual(["0.8808", "0.7311", "0.8044", "1"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[2], { ...values, input: compute.input })).toContain("0.8044");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "8.2.2")).toEqual([]);
  });

  it("a changed data.alt moves every option", () => {
    const d = structuredClone(subject);
    d.data.alt = { query: [2, 0], keys: [[1, 0], [0, 1]] };
    const b = bind(d);
    near(b.compute.options[2], 1 / (1 + Math.exp(-SQ)));
    expect(b.compute.input.firstKey).toEqual([1, 0]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions with answers 1, 0, 2, 3, 1 and no all-of-the-above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([1, 0, 2, 3, 1]);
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
    expect(filled).toContain("strength t = 0.25");
    expect(filled).toContain("the output stays [1, 1]");
  });

  it("workItOut is a calc with nine steps; seeIt has seven captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(9);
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

  it("every theory formula and symbol speaks without a backslash", () => {
    for (const t of subject.theory.filter((x) => x.formula !== undefined)) {
      expect(speakTex(t.formula), t.label).not.toMatch(/\\/);
      for (const s of t.symbols) expect(speakTex(s.sym.slice(1, -1)), s.sym).not.toMatch(/\\/);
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
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);
  const labels = subject.theory.map((t) => t.label);

  it("eight old items, then three reactOnly items in order: columns, table, Remember", () => {
    expect(subject.theory).toHaveLength(11);
    expect(subject.theory.slice(0, 8).every((t) => !t.reactOnly)).toBe(true);
    expect(subject.theory.slice(8).every((t) => t.reactOnly === true)).toBe(true);
    expect(labels.slice(8)).toEqual(["Columns give precision", "Heatmap applications compared", "Remember"]);
  });

  it("three formulas, each with In words and symbols; every symbol is in the formula and has at most 20 words", () => {
    expect(formulas()).toHaveLength(3);
    for (const t of formulas()) {
      expect(t.inWords).toMatch(/\S/);
      expect(t.symbols.length).toBeGreaterThan(3);
      for (const s of t.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1)), `${t.label}: ${s.sym}`).toBe(true);
        expect(words(s.means)).toBeLessThanOrEqual(20);
      }
    }
  });

  it("each formula source line is under 60 characters", () => {
    for (const t of formulas()) for (const line of t.formula.split(/\n|\\\\|\\qquad|\\quad/)) expect(line.trim().length, line).toBeLessThan(60);
  });

  it("the table: one owner, five columns, five rows, no digits in the cells", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Heatmap applications compared"]);
    const { caption, cols, rows: body } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(5);
    expect(body).toHaveLength(5);
    for (const r of body) {
      expect(r).toHaveLength(cols.length);
      expect(r.join(" ")).not.toMatch(/\d|\{\{/);
    }
  });

  it("Remember is last, five points, placeholder-free, at most 60 words", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(words(last.points.join(" "))).toBeLessThanOrEqual(60);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("the columns item prints the column-normalised matrix and the S-to-N column share", () => {
    const text = fill(subject.theory[8].points.join(" "), values);
    expect(text).toContain("[[0.75, 0.1667], [0.25, 0.8333]]");
    expect(text).toContain("Row S, column N now reads 0.1667");
  });
});

describe("exam: old problems kept, no new problem (not an Important subject)", () => {
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;

  it("three problems of 10, 10 and 5 marks, none reactOnly", () => {
    expect(subject.exam).toHaveLength(3);
    expect(subject.exam.some((p) => p.reactOnly)).toBe(false);
    expect(subject.exam.map((p) => p.parts.reduce((a, x) => a + x.marks, 0))).toEqual([10, 10, 5]);
  });

  it("every part answer is mark by mark: one '1 mark:' per mark", () => {
    for (const p of subject.exam) for (const part of p.parts) expect(mark(part), part.ask).toBe(part.marks);
  });

  it("prompts and asks stay literal (the old page passes them through)", () => {
    for (const p of subject.exam) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
  });

  it("the answers the old page does not override stay placeholder-free: [0][0], [0][1], [2][1]", () => {
    for (const [i, j] of [[0, 0], [0, 1], [2, 1]]) expect(subject.exam[i].parts[j].answer, `${i}.${j}`).not.toMatch(/\{\{/);
  });

  it("the four old checks are kept, with their expected numbers", () => {
    const keys = subject.exam.flatMap((p) => p.parts.filter((x) => x.check).map((x) => x.check.expectedKey));
    expect(keys).toEqual(["exConfusion", "exWeights", "exOutput", "exNotExp"]);
    rows([values.exConfusion.slice(0, 2), values.exConfusion.slice(2)], [[0.75, 0.25], [1 / 6, 5 / 6]]);
    near(values.exWeights[0], W);
    near(values.exOutput[1], 4 * (1 - W));
    expect(values.exNotExp).toEqual([1, 1, 1, 1]);
  });

  it("every check resolves to finite numbers, with steps that fill", () => {
    for (const p of subject.exam) {
      for (const part of p.parts.filter((x) => x.check)) {
        const exp = values[part.check.expectedKey];
        expect(Array.isArray(exp) && exp.every(Number.isFinite), part.check.expectedKey).toBe(true);
        for (const s of part.check.steps) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("the answers fill to the typed numbers", () => {
    expect(fill(subject.exam[0].parts[2].answer, values)).toContain("[[0.75, 0.25], [0.1667, 0.8333]]");
    expect(fill(subject.exam[1].parts[0].answer, values)).toContain("the weights are [0.6698, 0.3302]");
    expect(fill(subject.exam[1].parts[1].answer, values)).toContain("[1.3396, 1.3208]");
    expect(fill(subject.exam[1].parts[1].answer, values)).toContain("exact arithmetic gives [1.3395, 1.321]");
    expect(fill(subject.exam[2].parts[0].answer, values)).toContain("= [1, 1]");
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const theory = subject.theory.filter((t) => !t.reactOnly);
  const oldText = [
    ...theory.flatMap((t) => [t.inWords ?? "", ...(t.points ?? []), ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text])]),
    ...subject.exam.flatMap((p) => [p.prompt, ...p.parts.flatMap((x) => [x.ask, x.answer])]),
  ].join("\n");
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
  const LITERALS = [
    ["12", values.scale.hi],
    ["3", values.scale.v],
    ["0.25", values.scale.t],
    ["0.2", values.scale.div.hi],
    ["0.75", values.conf.rows[0][0]],
    ["0.1667", values.conf.rows[1][0]],
    ["0.8333", values.conf.rows[1][1]],
    ["0.6698", values.att.weights[0][0]],
    ["0.3302", values.att.weights[0][1]],
    ["1.3395", values.att.output[0][0]],
    ["1.3210", values.att.output[0][1]],
    ["0.5", values.ne.w1[0]],
    ["2", values.att.dk],
    ["4", 4], // decimals the weights are rounded to
  ];
  const tol = (lit) => 0.5 * 10 ** -(lit.split(".")[1]?.length ?? 0);

  it("every typed number equals its data field or computed value, to the digits typed", () => {
    for (const [lit, bnd] of LITERALS) {
      expect(Math.abs(bnd - Number(lit)), lit).toBeLessThanOrEqual(tol(lit) + 1e-12);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("the quoted write-up roundings are the 3-decimal roundings of the exact values", () => {
    expect(values.att.weights[0][0].toFixed(3)).toBe("0.670");
    expect(values.att.weights[0][1].toFixed(3)).toBe("0.330");
    expect(values.att.output[0][0].toFixed(3)).toBe("1.340");
    expect(values.att.output[0][1].toFixed(3)).toBe("1.321");
  });

  // structural: "1 mark:" lead-ins, 10 and 5 marks, the 0 and 1 of the scale and the matrices, and the two example scales of the legend pitfall
  const STRUCTURAL = ["0", "1", "5", "10", "0.8", "80", "0.670", "0.330", "1.340", "1.320"];

  it("no other number appears in the old prose", () => {
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => !known.has(x))).toEqual([]);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed colourScale value moves t and the sweep stays one row per whole value", () => {
    const d = structuredClone(subject);
    d.data.colourScale.value = 6;
    const b = bind(d);
    near(b.values.scale.t, 0.5);
    expect(b.values.scale.rows).toHaveLength(13);
  });

  it("changed email labels move the counts and the row shares", () => {
    const d = structuredClone(subject);
    d.data.confusion.pred = "S S S S N N N N N N";
    const b = bind(d);
    expect(b.values.conf.counts).toEqual([[4, 0], [0, 6]]);
    expect(b.values.t.conf.rows).toBe("[[1, 0], [0, 1]]");
  });

  it("labels of different lengths throw", () => {
    const d = structuredClone(subject);
    d.data.confusion.pred = "S S";
    expect(() => bind(d)).toThrow(/same length/);
  });

  it("weights that do not give one output throw, so the slider cannot lie", () => {
    const d = structuredClone(subject);
    d.data.notExplanation.V.D = [1, 2];
    expect(() => bind(d)).toThrow(/same output/);
  });

  it("a starting weight off the slider grid throws", () => {
    const d = structuredClone(subject);
    d.data.notExplanation.weightsThree = [0.2, 0.2, 0.6];
    d.data.sweep.steps = 8;
    expect(() => bind(d)).toThrow(/slider grid/);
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

  it("every earn list has one '1 mark for' clause per mark", () => {
    for (const p of tr.parts) expect((p.earn.match(/\b\d+ marks? for/g) ?? []).length, p.name).toBe(p.marks);
  });

  it("no trainer string keeps a Marks: tail, and every part fills with no leftover braces", () => {
    expect(JSON.stringify(tr)).not.toMatch(/Marks:/);
    for (const p of tr.parts) {
      expect(fill(p.answer, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(fill(p.earn, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });
});

describe("check 2: the row-sum check, not the 'bright cell is not proof' idea of 8.2.1", () => {
  const q = subject.check[1];
  const shown = (s) => fill(s, values);

  it("asks for the validity check on token 1's row and keys the row sum at index 0", () => {
    expect(q.answer).toBe(0);
    expect(shown(q.q)).toContain(values.t.att.w0);
    expect(shown(q.options[0])).toBe("Both weights are positive and they add up to one: 0.6698 + 0.3302 = 1.");
    expect(shown(q.q)).not.toMatch(/not proof|cause/i);
  });

  it("the weights it prints really add up to one, and the key length is not one", () => {
    near(values.att.weights[0][0] + values.att.weights[0][1], 1);
    expect(values.att.dk).not.toBe(1);
    expect(shown(q.options[1])).toContain(`key length, ${values.att.dk}`);
  });
});

describe("registry wiring", () => {
  it("u8-2-2 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u8-2-2");
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("the question names two weightings; Part 2 gives the labels run together and asks for the diagonal", () => {
    expect(subject.workItOut.question).toContain("two weightings that give one output");
    const ask = filled(subject.workItOut.steps[1].ask);
    expect(ask).toContain("true SSSSNNNNNN, predicted SSNSNNSNNN");
    expect(ask).toContain("read the diagonal");
  });

  it("the cell formula is split over three short lines", () => {
    const lines = subject.workItOut.steps[1].formula.split("\n");
    expect(lines).toHaveLength(3);
    for (const l of lines) expect(l.trim().length).toBeLessThan(40);
  });

  it("Part 4 calls the value rows v1, v2 and v3, so the letter A stays the attention matrix", () => {
    const st = subject.workItOut.steps[8];
    expect(st.calc).toContain("$v_1$ = ");
    expect(st.calc).toContain("$v_3$ = ");
    expect(`${st.ask}${st.calc}${st.inWords}`).not.toMatch(/\bA, B\b|\bA = |\bB = |\bD = /);
  });
});
