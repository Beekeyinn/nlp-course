// 7.1.1 Text classification and sentiment: bind values, content rules, compute check, typed-literal guard (R38), mutation kills.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u7/text/u7-1-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { bind } from "./u7-1-1.js";

// Closed forms, written here and not read back from js/core or bind.
const sig = (z) => 1 / (1 + Math.exp(-z));
const Z_WORKED = 1.2 + 0.5 - 1.0; // 0.7
const P_WORKED = sig(Z_WORKED); // 0.66818777...
const Z_ALT = 0.9 - 0.4 + 0.6; // 1.1
const P_ALT = sig(Z_ALT); // 0.75026...
const P_ALT_NEG = sig(-Z_ALT); // 0.24973...
const P_ALT_DROP = sig(0.9 + 0.4 + 0.6); // 0.86989...
const N = 100; // 90 positive, 10 negative
const LO = 50; // ceil(100 / 2)
const HI = 99; // all but one positive

const clone = () => structuredClone(subject);
const bound = bind(subject);
const { values, compute } = bound;
const { f, n, s, ...raw } = values;

// Forbidden in the raw text: any number that is not a listed literal or citation. Structural: the bare 1 and 0 of formulas and ranges, the Unit 8 pointer.
const STRUCTURAL = ["1", "8"];

// Prose with placeholders and maths removed: the text a reader sees as plain words.
function proseOf(subj) {
  return texts(subj)
    .filter((t) => t.key !== "formula" && t.key !== "tex")
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " "))
    .join("\n");
}

// Each typed literal that prose prints, the bound value it stands for, and the decimals it is printed to.
function pins(subj, v) {
  const d = subj.data;
  return [
    ["1.2", d.linear.weights.great, 1],
    ["0.5", d.linear.weights.plot, 1],
    ["1.0", Math.abs(d.linear.weights.slow), 1], // "- 1.0" in the worked sum
    ["0", d.linear.bias, 0],
    ["0.7", v.z, 1],
    ["0.6682", v.p, 4],
    ["0.90", v.base.accuracy, 2],
    ["90", d.imbalance.positive, 0],
  ];
}

// Returns problems, [] when every typed literal matches its bound value and every prose number is listed.
function literalProblems(subj, v) {
  const problems = [];
  const prose = proseOf(subj);
  const pinned = pins(subj, v);
  for (const [lit, bv, dp] of pinned) {
    if (!prose.includes(lit)) problems.push(`${lit} is listed but not in the prose`);
    if (!(Math.abs(bv - Number(lit)) < 0.5 * 10 ** -dp)) problems.push(`${lit} prints ${Number(lit)} but the bound value is ${bv}`);
  }
  const known = new Set([...pinned.map((p) => p[0]), ...STRUCTURAL]);
  for (const m of prose.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)) {
    if (!known.has(m[0])) problems.push(`unknown literal ${m[0]}`);
  }
  return problems;
}

// Every formula has symbols; each symbol is inline maths with a meaning; each symbol's TeX appears in its formula.
function symbolProblems(subj) {
  const out = [];
  for (const t of subj.theory.filter((x) => x.formula)) {
    if (!t.symbols?.length) out.push(`${t.label}: no symbols`);
    for (const sym of t.symbols ?? []) {
      if (!/^\$.+\$$/.test(sym.sym)) out.push(`${t.label}: ${sym.sym} is not inline maths`);
      if (!sym.means?.trim()) out.push(`${t.label}: ${sym.sym} has no meaning`);
      if (!t.formula.includes(sym.sym.slice(1, -1))) out.push(`${t.label}: ${sym.sym} is not in the formula`);
    }
  }
  return out;
}

// Remember is the one and last Theory item, five points, and placeholder-free.
function rememberProblems(subj) {
  const out = [];
  const last = subj.theory.at(-1);
  if (last?.label !== "Remember") out.push("Remember is not last");
  if (subj.theory.filter((t) => t.label === "Remember").length !== 1) out.push("Remember is not the only Remember");
  if (last?.points?.length !== 5) out.push(`Remember has ${last?.points?.length} points, not 5`);
  if (/\{\{|\}\}/.test(JSON.stringify(last ?? {}))) out.push("placeholder inside Remember");
  return out;
}

// Each Check entry: Correct at the answer index, Not correct elsewhere.
function answerProblems(subj) {
  const out = [];
  subj.check.forEach((q, i) => {
    if (!(q.answer >= 0 && q.answer < q.options.length)) out.push(`check ${i}: answer out of range`);
    q.why.forEach((w, j) => {
      const want = j === q.answer ? /^Correct:/ : /^Not correct:/;
      if (!want.test(w)) out.push(`check ${i} why ${j} tag is wrong`);
    });
  });
  return out;
}

// Owners only: 7.1.1 owns no comparison table, so no Theory item has a table.
function tableProblems(subj) {
  return subj.theory.filter((t) => t.table !== undefined).map((t) => `${t.label} has a table`);
}

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(100);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the worked example: z = 0.7 and P(positive) is the sigmoid of 0.7, above the 0.5 threshold", () => {
    expect(values.z).toBeCloseTo(Z_WORKED, 12);
    expect(values.p).toBeCloseTo(P_WORKED, 12);
    expect(values.expNeg).toBeCloseTo(Math.exp(-Z_WORKED), 12);
    expect(values.threshold).toBe(0.5);
    expect(values.p).toBeGreaterThanOrEqual(values.threshold);
    expect(s.label).toBe("positive");
  });

  it("the word subsets: 8 of them, all three words present is the last mask and tie only at mask 0", () => {
    expect(values.combos).toHaveLength(8);
    expect(values.combos[7].on).toEqual([true, true, true]);
    expect(values.combos[7].z).toBeCloseTo(Z_WORKED, 12);
    expect(values.combos[0].z).toBe(0);
    expect(values.combos[0].p).toBe(0.5);
    expect(values.combos[0].tie).toBe(true);
    expect(values.combos.filter((c) => c.tie)).toHaveLength(1);
  });

  it("the sigmoid curve runs from -4 to 4 in steps of 0.5 and passes through (0, 0.5)", () => {
    expect(values.curve).toHaveLength(17);
    expect(values.curve[0].z).toBe(-4);
    expect(values.curve.at(-1).z).toBe(4);
    expect(values.curve[8]).toEqual({ z: 0, p: 0.5 });
  });

  it("the always-positive baseline: 90 of 100 gives accuracy 0.9 and negative recall 0, found 0 of 10", () => {
    expect(values.base.n).toBe(N);
    expect(values.base.accuracy).toBeCloseTo(0.9, 12);
    expect(values.base.negativeRecall).toBe(0);
    expect(values.base.found).toBe(0);
  });

  it("the slider rows run from 50 to 99 positives, each with accuracy = positives / 100 and no negative found", () => {
    expect(values.shares).toHaveLength(HI - LO + 1);
    expect(values.shares[0].positive).toBe(LO);
    expect(values.shares.at(-1).positive).toBe(HI);
    values.shares.forEach((r) => {
      expect(r.accuracy).toBeCloseTo(r.positive / N, 12);
      expect(r.negativeRecall).toBe(0);
    });
  });

  it("the compute alternative: z = 1.1, P = 0.7503, the flipped sigmoid 0.2497 and the dropped-sign sigmoid 0.8699", () => {
    expect(values.alt.z).toBeCloseTo(Z_ALT, 12);
    expect(values.alt.right).toBeCloseTo(P_ALT, 12);
    expect(values.alt.flipped).toBeCloseTo(P_ALT_NEG, 12);
    expect(values.alt.dropped).toBeCloseTo(P_ALT_DROP, 12);
  });
});

describe("bind(subject): display strings", () => {
  it("f holds the 4-dp probability, n the trimmed numbers, s the words", () => {
    expect(f.p).toBe("0.6682");
    expect(f.expNeg).toBe("0.4966");
    expect(n.z).toBe("0.7");
    expect(n.threshold).toBe("0.5");
    expect(n.b).toBe("0");
    expect(n.w.great).toBe("1.2");
    expect(n.w.plot).toBe("0.5");
    expect(n.w.slow).toBe("−1");
    expect(n.base.accuracy).toBe("0.9");
    expect(f.alt.right).toBe("0.7503");
    expect(f.alt.flipped).toBe("0.2497");
    expect(f.alt.dropped).toBe("0.8699");
    expect(n.alt.z).toBe("1.1");
  });

  it("the review words: known are the three weighted words, unknown is 'but', and the label is positive", () => {
    expect(s.review).toBe("great plot, but slow");
    expect(s.tokens).toBe("great, plot, but, slow");
    expect(s.known).toBe("great, plot, slow");
    expect(s.unknown).toBe("but");
    expect(s.label).toBe("positive");
  });

  it("the signed weights print with a true minus sign, and the full sum reads 1.2 + 0.5 − 1 + 0 = 0.7", () => {
    expect(s.signed).toEqual({ great: "+1.2", plot: "+0.5", slow: "−1" });
    expect(s.comboSums[7]).toBe("1.2 + 0.5 − 1 + 0 = 0.7");
    expect(s.comboWords[0]).toBe("none");
  });

  it("the compute input prints the alternative weights and bias", () => {
    expect(compute.input).toEqual({ weights: "[0.9, −0.4, 0.6]", bias: 0 });
  });

  it("validateCompute reports no problems for the bound compute block", () => {
    expect(validateCompute(compute, subject.id)).toEqual([]);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("the four options are z, P, the flipped P and the dropped-sign P, in key order", () => {
    expect(compute.optionKeys).toEqual(["zOnly", "right", "flipped", "dropped"]);
    expect(compute.options[0]).toBeCloseTo(Z_ALT, 12);
    expect(compute.options[1]).toBeCloseTo(P_ALT, 12);
    expect(compute.options[2]).toBeCloseTo(P_ALT_NEG, 12);
    expect(compute.options[3]).toBeCloseTo(P_ALT_DROP, 12);
  });

  it("the key is index 1 (add the weights, then the sigmoid), and it is the only compute question", () => {
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(1);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
  });

  it("every option prints distinct at 4 dp, and the key's why prints 0.7503", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[1], { ...values, input: compute.input })).toContain("0.7503");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the registry loads { subject, bind } for u7-1-1 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-1-1");
  });

  it("the check has five questions, one compute question at index 2, and answer positions 2, 0, 1, 3, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, true, false, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 1, 3, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each Check entry is tagged: Correct at its answer index, Not correct elsewhere", () => {
    expect(answerProblems(subject)).toEqual([]);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("workItOut is a six-step calc, each step with a label, calc and why; step 3 prints the worked sum", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    for (const st of subject.workItOut.steps) {
      expect(st.label).toMatch(/\S/);
      expect(st.why).toMatch(/\S/);
    }
    expect(fill(subject.workItOut.steps[2].calc, values)).toBe("z = 1.2 + 0.5 + (−1) + 0 = 0.7");
  });

  it("seeIt has six captions, each a full sentence with no leftover braces", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) {
      const out = fill(st.caption, values);
      expect(out.trim().endsWith(".")).toBe(true);
      expect(out).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the intuition text is at most 80 words excluding inline maths, and fills with the review words and P", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("great, plot, slow present, z is 0.7 and P(positive) is 0.6682");
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsForPath(t.path, subject, bound));
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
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
    expect(maths).toBeGreaterThanOrEqual(8); // the formula and its seven symbols
  });

  it("no raw TeX leaks into prose: outside $...$ no backslash, caret or underscore is left", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;

      const plain = splitMath(fill(t.s, valsForPath(t.path, subject, bound)))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(t.s, t.path).not.toMatch(/\$\$/);
    }
  });

  it("the two lines that once held a bare caret now print exp(−z) with no raw TeX", () => {
    expect(subject.workItOut.steps[3].calc).not.toContain("^");
    expect(subject.check[2].why[1]).not.toContain("^");
    expect(subject.workItOut.steps[3].calc).toContain("exp(");
  });

  it("no class-material, slide, lecture or exam wording appears anywhere in the subject", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("two formulas (the linear score, then accuracy and recall) each have an In words line and no decimal number: they are symbols, not values", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas.map((t) => t.label)).toEqual(["A linear score by hand", "Measure it correctly"]);
    for (const f of formulas) {
      expect(f.inWords).toMatch(/\S/);
      expect(f.formula).not.toMatch(/\d\.\d/);
    }
  });

  it("every formula has symbols; each symbol's TeX appears in its formula, and every symbol has a meaning", () => {
    expect(symbolProblems(subject)).toEqual([]);
    expect(subject.theory.find((t) => t.formula).symbols).toHaveLength(8);
  });

  it("the table shape: this subject owns no comparison table, so no theory item has a table", () => {
    expect(tableProblems(subject)).toEqual([]);
  });

  it("Remember is the last theory item: five points, the only Remember, and placeholder-free", () => {
    expect(rememberProblems(subject)).toEqual([]);
    expect(subject.theory.at(-1).label).toBe("Remember");
  });

  it("exam and trainer: 7.1.1 has neither (no Exam section, no Practise)", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });
});

describe("typed-literal guard (R38)", () => {
  it("every typed literal in the prose equals its bound value at the digits it prints, and no prose number is unlisted", () => {
    expect(literalProblems(subject, values)).toEqual([]);
  });

  it("the worked sum in the theory prints the same weights as data", () => {
    const sum = subject.theory[2].points[1];
    expect(sum).toBe("A review with all three words has z = 1.2 + 0.5 - 1.0 = 0.7.");
    expect(subject.data.linear.weights).toEqual({ great: 1.2, plot: 0.5, slow: -1.0 });
    expect(subject.data.linear.bias).toBe(0);
  });

  it("the accuracy point prints 0.90 and 90 as the bound always-positive baseline", () => {
    const point = subject.theory[3].points[1];
    expect(point).toBe("A model that always says positive scores 0.90 when 90 percent of reviews are positive.");
    expect(values.base.accuracy.toFixed(2)).toBe("0.90");
    expect(subject.data.imbalance.positive).toBe(90);
  });
});

describe("illustrative inputs come from data", () => {
  it("a mutated linear weight changes the bound output: great 1.3 gives z 0.8 and the printed weight 1.3", () => {
    const m = clone();
    m.data.linear.weights.great = 1.3;
    const v = bind(m).values;
    expect(v.n.w.great).toBe("1.3");
    expect(v.n.z).toBe("0.8");
  });

  it("a mutated imbalance changes the printed accuracy: 80 positive of 90 gives 0.8889", () => {
    const m = clone();
    m.data.imbalance.positive = 80;
    expect(bind(m).values.n.base.accuracy).toBe("0.8889");
  });

  it("a mutated threshold is printed in the bound output", () => {
    const m = clone();
    m.data.decision.threshold = 0.6;
    expect(bind(m).values.n.threshold).toBe("0.6");
  });

  it("a review that drops a weighted word is refused by bind", () => {
    const m = clone();
    m.data.review.text = "great plot";
    expect(() => bind(m)).toThrow(/every weighted word/);
  });

  it("the compute alternative weights and bias come from data: a mutated alternative moves compute.input, the options and the keyed value", () => {
    const m = clone();
    m.data.alternative = { weights: [1, -0.5, 0.5], bias: 0 };
    const b = bind(m);
    expect(b.compute.input.weights).toBe("[1, −0.5, 0.5]");
    expect(b.compute.options[1]).toBeCloseTo(sig(1), 12);
    expect(b.values.n.alt.z).toBe("1");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u7-1-1.js"), "utf8");
    expect(body).not.toMatch(/units\/u7\/text/);
  });
});

// Mutants: each is applied to a deep copy of the subject (or its data) and must be caught by a named predicate.
const MUTANTS = [
  {
    id: "M1",
    what: "the sigmoid symbol is dropped from the formula",
    mutate: (m) => {
      const t = m.theory.find((x) => x.formula);
      t.formula = t.formula.replace("\\sigma(z)", "\\sigma");
    },
    kill: (m) => symbolProblems(m),
  },
  {
    id: "M2",
    what: "Remember is not the last Theory item",
    mutate: (m) => {
      const i = m.theory.findIndex((t) => t.label === "Remember");
      m.theory.unshift(m.theory.splice(i, 1)[0]);
    },
    kill: (m) => rememberProblems(m),
  },
  {
    id: "M3",
    what: "the compute key moves to index 0 without its tag",
    mutate: (m) => {
      m.check[2].answer = 0;
    },
    kill: (m) => answerProblems(m),
  },
  {
    id: "M4",
    what: "a placeholder leaks into a Remember point",
    mutate: (m) => {
      m.theory.at(-1).points[0] += " {{n.z}}";
    },
    kill: (m) => rememberProblems(m),
  },
  {
    id: "M5",
    what: "a comparison table is added to a non-owner subject",
    mutate: (m) => {
      m.theory[0].table = { caption: "x", cols: ["a"], rows: [["b"]] };
    },
    kill: (m) => tableProblems(m),
  },
  {
    id: "M6",
    what: "a linear weight in data drifts from the printed 1.2",
    mutate: (m) => {
      m.data.linear.weights.great = 1.3;
    },
    kill: (m) => literalProblems(m, bind(m).values),
  },
  {
    id: "M7",
    what: "the imbalance in data drifts from the printed 90",
    mutate: (m) => {
      m.data.imbalance.positive = 80;
    },
    kill: (m) => literalProblems(m, bind(m).values),
  },
];

describe("mutation-kill guards", () => {
  it("the real subject passes every predicate the mutants rely on", () => {
    expect(symbolProblems(subject)).toEqual([]);
    expect(rememberProblems(subject)).toEqual([]);
    expect(answerProblems(subject)).toEqual([]);
    expect(tableProblems(subject)).toEqual([]);
    expect(literalProblems(subject, values)).toEqual([]);
  });

  it("seven mutants are listed, the brief asks for 5 to 7", () => {
    expect(MUTANTS.length).toBeGreaterThanOrEqual(5);
    expect(MUTANTS.length).toBeLessThanOrEqual(7);
  });

  for (const mu of MUTANTS) {
    it(`${mu.id} is killed: ${mu.what}`, () => {
      const m = clone();
      mu.mutate(m);
      expect(mu.kill(m).length, mu.id).toBeGreaterThan(0);
    });
  }
});
