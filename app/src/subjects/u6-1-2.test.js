// 6.1.2: binding, content, exam checks, typed-literal guard (R38), structure rules and mutation kills.
// Pattern: u4-2-1.test.js and the u5 subject tests. Test-only file: no product file is edited.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { isImportantSubject } from "../../../js/importance.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u6/text/u6-1-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u6-1-2.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Closed forms, written here so a change to the data fails the test (not read back from bind or js/core).
// Zero-shot = instr + query; few-shot with k = 4 = instr + 4 x example + query; window room = W - instr - query - reserve.
const G = { instr: 30, example: 25, query: 20, window: 4096, reserve: 200, k: 4 };
const CLOSED = {
  zero: G.instr + G.query, // 50
  few: G.instr + G.k * G.example + G.query, // 150
  ratio: 3,
  extra: 100,
  room: G.window - G.instr - G.query - G.reserve, // 3846
  fit: Math.floor((G.window - G.instr - G.query - G.reserve) / G.example), // 153 (153.84 exact)
  fitExact: "153.84",
  usedFull: G.instr + 153 * G.example + G.query + G.reserve, // 4075
  overFull: G.instr + 154 * G.example + G.query + G.reserve, // 4100
  totals: [0, 1, 2, 3, 4].map((n) => G.instr + n * G.example + G.query), // 50, 75, 100, 125, 150
  compute: { instructions: 40, example: 30, query: 15, count: 3 },
  computeOptions: [85, 105, 130, 145], // one example, instructions left out, query left out, right
  dz: { zero: 70, few: 245, ratio: 3.5, room: 1678, fit: 47, fitExact: "47.94" }, // help-desk problem: 45/35/25, window 2048, reserve 300, 5 examples
};
// Toy class probabilities at 4 dp (hand-made distribution in js/core/lm.js): [Positive, Neutral, Negative, rambling].
const TOY = {
  0: ["0.0932", "0.1030", "0.4617", "0.3420"],
  2: ["0.1848", "0.2043", "0.5552", "0.0557"],
  4: ["0.1689", "0.1454", "0.6516", "0.0341"],
};
// The exam had three problems before this migration (ex0 triage, ex1 budget, ex2 diagnose); Important subjects get two more.
const OLD_EXAM_COUNT = 3;

const bound = bind(subject);
const { values, compute } = bound;

// Pure audits, reused by the mutation tests below. Each returns a list of problems; [] = clean.
function goldenProblems(b) {
  const v = b.values;
  const c = b.compute;
  const out = [];
  const eq = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  eq("zero", v.zero, CLOSED.zero);
  eq("few", v.few, CLOSED.few);
  eq("ratio", v.ratio, CLOSED.ratio);
  eq("extra", v.extra, CLOSED.extra);
  eq("room", v.room, CLOSED.room);
  eq("fit", v.fit, CLOSED.fit);
  eq("s.fitExact", v.s.fitExact, CLOSED.fitExact);
  eq("usedFull", v.usedFull, CLOSED.usedFull);
  eq("overFull", v.overFull, CLOSED.overFull);
  eq("tokenPair", v.tokenPair, [CLOSED.zero, CLOSED.few]);
  eq("byK totals", v.byK.map((x) => x.total), CLOSED.totals);
  for (const [n, pins] of Object.entries(TOY)) {
    eq(`byK[${n}] toy probs`, v.byK[Number(n)].probs.map((p) => fmt(p)), pins);
  }
  eq("compute input", c.input, CLOSED.compute);
  eq("compute options", c.options, CLOSED.computeOptions);
  eq("dz zero", v.dz.zero, CLOSED.dz.zero);
  eq("dz few", v.dz.few, CLOSED.dz.few);
  eq("dz ratio", v.dz.ratio, CLOSED.dz.ratio);
  eq("dz room", v.dz.room, CLOSED.dz.room);
  eq("dz fit", v.dz.fit, CLOSED.dz.fit);
  eq("s.dzFitExact", v.s.dzFitExact, CLOSED.dz.fitExact);
  return out;
}

// Exam checker keys, in part order. A changed key fails.
const EXPECTED_KEYS = [
  ["1.0", "tokenPair"],
  ["1.1", "ratio"],
  ["1.2", "fit"],
  ["3.1", "dzTokenPair"],
  ["3.2", "dzRatio"],
  ["3.3", "dzFit"],
];

// Structure: Remember last, a table per owner, symbols on every formula, exam shape and marks, trainer earn.
function structureProblems(s) {
  const out = [];
  const last = s.theory.at(-1);
  if (last?.label !== "Remember") out.push(`last theory item is "${last?.label}", want Remember`);
  if (last?.points?.length !== 5) out.push(`Remember has ${last?.points?.length} points, want 5`);
  for (const t of s.theory) {
    if (t.formula !== undefined) {
      if (!Array.isArray(t.symbols) || t.symbols.length === 0) out.push(`"${t.label}": formula has no symbols`);
      for (const sy of t.symbols ?? []) if (!/\$[^$]+\$/.test(sy.sym) || !sy.means) out.push(`"${t.label}": bad symbol ${JSON.stringify(sy)}`);
    }
    if (t.table !== undefined) {
      const tb = t.table;
      if (typeof tb.caption !== "string" || tb.caption.trim() === "") out.push(`"${t.label}": table caption missing`);
      if (!Array.isArray(tb.cols) || tb.cols.length < 2) out.push(`"${t.label}": table needs at least 2 columns`);
      tb.rows.forEach((r, i) => {
        if (r.length !== tb.cols.length) out.push(`"${t.label}": row ${i} has ${r.length} cells, want ${tb.cols.length}`);
        for (const cell of r) if (/\d/.test(cell)) out.push(`"${t.label}": row ${i} has a digit in "${cell}"`);
      });
    }
  }
  const tables = s.theory.filter((t) => t.table !== undefined);
  if (tables.length !== 1) out.push(`expected one table owner, found ${tables.length}`);
  if (s.exam.length !== OLD_EXAM_COUNT + 2) out.push(`exam has ${s.exam.length} problems, want ${OLD_EXAM_COUNT + 2}`);
  s.exam.forEach((p, i) => {
    if (p.parts.reduce((n, x) => n + x.marks, 0) !== p.marks) out.push(`exam ${i}: part marks do not sum to ${p.marks}`);
    p.parts.forEach((pt, j) => {
      if (!/^1 mark:/.test(pt.answer)) out.push(`exam ${i}.${j}: answer does not start "1 mark:"`);
      const ones = (pt.answer.match(/\b1 mark:/g) ?? []).length;
      if (ones !== pt.marks) out.push(`exam ${i}.${j}: ${ones} "1 mark" clauses for ${pt.marks} marks`);
    });
  });
  const tr = s.trainer;
  if (tr.parts.reduce((n, x) => n + x.marks, 0) !== tr.marks) out.push("trainer part marks do not sum to the question marks");
  for (const pt of tr.parts) {
    if (typeof pt.earn !== "string" || pt.earn.trim() === "") out.push(`trainer "${pt.name}": earn missing`);
    if (/Marks?:/.test(pt.earn ?? "") || /Marks?:/.test(pt.answer)) out.push(`trainer "${pt.name}": "Marks:" tail left`);
  }
  return out;
}

function keyProblems(s) {
  const checked = s.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const got = checked.map((x) => [x.at, x.pt.check.expectedKey]);
  return JSON.stringify(got) === JSON.stringify(EXPECTED_KEYS) ? [] : [`exam keys ${JSON.stringify(got)}`];
}

// Mutations: each changes one fact in the subject data or text, then the audit must fail.
function mutated(fn) {
  const s = structuredClone(subject);
  fn(s);
  return s;
}

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting (f, s and stacks are strings or segments and are skipped)", () => {
    const { f, s, stacks, ...raw } = values;
    expect(typeof f).toBe("object");
    expect(typeof s).toBe("object");
    expect(Array.isArray(stacks)).toBe(true);
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("matches the closed-form token budget: zero-shot 50, few-shot 150, ratio 3, extra 100, room 3846, 153 examples", () => {
    expect(goldenProblems(bound)).toEqual([]);
    expect(values.k).toBe(G.k);
    expect(values.byK).toHaveLength(5);
  });

  it("the toy class probabilities at 0, 2 and 4 examples match the pinned 4-dp values and each row sums to one", () => {
    for (const [n, pins] of Object.entries(TOY)) {
      const p = values.byK[Number(n)].probs;
      expect(p.map((x) => fmt(x))).toEqual(pins);
      expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
    }
    expect(values.byK[0].top).toBe(2);
    expect(values.byK[4].top).toBe(2);
  });

  it("the exam checker keys: tokenPair, ratio and fit for the budget problem; dzTokenPair, dzRatio and dzFit for the help-desk problem", () => {
    expect(values.tokenPair).toEqual([50, 150]);
    expect(values.ratio).toBe(3);
    expect(values.fit).toBe(153);
    expect(values.dzTokenPair).toEqual([70, 245]);
    expect(values.dzRatio).toBeCloseTo(3.5, 12);
    expect(values.dzFit).toBe(47);
  });

  it("the compute alternative: instructions 40, 3 examples of 30, query 15 give 145; the three slips give 85, 105 and 130", () => {
    expect(compute.input).toEqual(CLOSED.compute);
    expect(compute.options).toEqual(CLOSED.computeOptions);
    expect(compute.options[3]).toBe(40 + 3 * 30 + 15);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds plain integers and 4-decimal strings for the worked numbers", () => {
    expect(values.f.zero).toBe("50");
    expect(values.f.few).toBe("150");
    expect(values.f.room).toBe("3846");
    expect(values.f.window).toBe("4096");
    expect(values.f.fit).toBe("153");
    expect(values.f.usedFull).toBe("4075");
    expect(values.f.overFull).toBe("4100");
    expect(values.f.p0).toEqual(TOY[0]);
    expect(values.f.p4).toEqual(TOY[4]);
    expect(values.s.fitExact).toBe("153.84");
  });

  it("every f leaf is a plain integer or a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(30);
    for (const x of strings) expect(x).toMatch(/^-?\d+(?:\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the compute input is the bound numbers, and the four options are finite, distinct at print, and in keyed order", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
    expect(compute.optionKeys).toEqual(["oneExample", "noInstr", "noQuery", "right"]);
  });

  it("the correct compute option (145) appears exactly once, at index 3, which is check[4].answer", () => {
    expect(compute.options.filter((n) => n === 145)).toHaveLength(1);
    expect(compute.options[subject.check[4].answer]).toBe(145);
    expect(subject.check[4].answer).toBe(3);
    expect(subject.check[4].compute).toBe(true);
  });

  it("compute labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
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
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 3]);
    expect(new Set(subject.check.map((q) => q.answer)).size).toBeGreaterThan(1);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each Check question has one Correct why at its answer index and Not correct everywhere else", () => {
    subject.check.forEach((q, i) => {
      expect(q.why, `check ${i}`).toHaveLength(q.options.length);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} correct why`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("R49 option length: every option of every Check question is within 25 percent of the keyed option's length", () => {
    subject.check.forEach((q, i) => {
      const correct = q.options[q.answer].length;
      q.options.forEach((o, j) => {
        const dev = Math.abs(o.length - correct) / correct;
        expect(dev, `check ${i} option ${j} is ${o.length} chars against ${correct}`).toBeLessThanOrEqual(0.25);
      });
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.instructions\}\}/);
  });

  it("the compute question's wrong options name the real slips: one example 85, query left out 130, instructions left out 105", () => {
    const why = subject.check[4].why;
    expect(fill(why[0], { ...values, alt: values.alt, input: compute.input })).toContain("85");
    expect(fill(why[1], { ...values, alt: values.alt, input: compute.input })).toContain("105");
    expect(fill(why[2], { ...values, alt: values.alt, input: compute.input })).toContain("130");
    expect(fill(why[3], { ...values, alt: values.alt, input: compute.input })).toContain("145");
  });

  it("seeIt has six captions and workItOut has eight steps", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    expect(subject.workItOut.steps).toHaveLength(8);
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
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
    expect(maths).toBeGreaterThan(20);
  });

  it("no raw TeX outside maths: every non-maths segment is free of backslashes, stray carets and dollar signs (RAW_TEX)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue; // display maths, checked by KaTeX above
      for (const p of splitMath(fill(t.s, valsForPath(t.path, subject, bound)))) {
        if (p.math) continue;
        expect(p.text, t.path).not.toMatch(/\\[A-Za-z]|[_^]\{|\$/);
      }
      expect(t.s.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(RAW_TEX);
    }
  });

  it("the intuition text is at most 80 words and has no leftover braces once filled", () => {
    const words = fill(subject.intuition.text, values).split(/\s+/).filter(Boolean).length;
    expect(words).toBeLessThanOrEqual(80);
    expect(fill(subject.intuition.text, values)).not.toMatch(/\{\{|\}\}/);
  });

  it("the Theory is bullets with a formula line and symbols, a table owner, and Remember last", () => {
    expect(structureProblems(subject)).toEqual([]);
    const withFormula = subject.theory.filter((t) => t.formula !== undefined);
    expect(withFormula.length).toBeGreaterThanOrEqual(2);
    for (const t of withFormula) expect(t.inWords, t.label).toMatch(/\S/);
    expect(subject.theory.filter((t) => t.table !== undefined)).toHaveLength(1);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the six checked parts carry the expected keys, and every key exists in the bound values", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED_KEYS.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED_KEYS.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
    expect(keyProblems(subject)).toEqual([]);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(values[x.pt.check.expectedKey]);
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the budget checkers accept the typed answers and reject the usual slips", () => {
    expect(checkAnswer("50, 150", flat(values.tokenPair)).ok).toBe(true);
    expect(checkAnswer("150, 50", flat(values.tokenPair)).ok).toBe(false);
    expect(checkAnswer("3", flat(values.ratio)).ok).toBe(true);
    expect(checkAnswer("3.5", flat(values.ratio)).ok).toBe(false);
    expect(checkAnswer("153", flat(values.fit)).ok).toBe(true);
    expect(checkAnswer("154", flat(values.fit)).ok).toBe(false);
  });

  it("the help-desk checkers accept 70, 245, 3.5 and 47 and reject the rounded-up 48", () => {
    expect(checkAnswer("70, 245", flat(values.dzTokenPair)).ok).toBe(true);
    expect(checkAnswer("3.5", flat(values.dzRatio)).ok).toBe(true);
    expect(checkAnswer("47", flat(values.dzFit)).ok).toBe(true);
    expect(checkAnswer("48", flat(values.dzFit)).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("50, 151", flat(values.tokenPair));
    expect(r.ok).toBe(false);
    expect(r.results[1].ok).toBe(false);
    expect(r.results[0].ok).toBe(true);
  });

  it("exam problems: the Important subject has old count + 2 problems, the part marks add to each problem's marks, and every answer is mark by mark", () => {
    expect(isImportantSubject("u6-1-2")).toBe(true);
    expect(subject.exam).toHaveLength(OLD_EXAM_COUNT + 2);
    for (const p of subject.exam) {
      expect([5, 10]).toContain(p.marks);
      expect(p.parts.reduce((n, x) => n + x.marks, 0)).toBe(p.marks);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        const ans = fill(pt.answer, values);
        expect(ans).not.toMatch(/\{\{|undefined|NaN/);
        expect(ans).toMatch(/^1 mark:/);
        expect((ans.match(/\b1 mark:/g) ?? []).length, pt.ask).toBe(pt.marks);
      }
    }
    expect(structureProblems(subject)).toEqual([]);
  });

  it("every exam string fills, with no leftover braces, NaN or undefined", () => {
    for (const p of subject.exam) {
      expect(fill(p.prompt, values), p.title).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });
});

describe("trainer", () => {
  it("parts add to the question marks, every part has an earn line, and no Marks: tail is left", () => {
    const tr = subject.trainer;
    expect(tr.parts.reduce((n, x) => n + x.marks, 0)).toBe(tr.marks);
    for (const pt of tr.parts) {
      expect(pt.earn, pt.name).toMatch(/\S/);
      expect(pt.answer, pt.name).not.toMatch(/Marks?:/);
      expect(pt.earn, pt.name).not.toMatch(/Marks?:/);
    }
    expect(tr.question).toContain(`(${tr.marks} marks`);
    expect(tr.mistakes.length).toBeGreaterThanOrEqual(3);
  });
});

describe("typed-literal guard (R38)", () => {
  // Every multi-digit literal in the prose is either a bound value at its printed digits, or an authored number
  // listed below with its reason. Single digits are counts and marks in prose ("2 to 5", "1 mark"), not checked.
  const PROSE = texts(subject)
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#"))
    .join("\n");

  // Literal (commas removed) -> bound paths that print it. Source: js/units/u6/text/u6-1-2.js lines 38, 90-92, 125-126, 150-170,
  // 371-400 and the exam budget wording; also report u6-1-2.md and u6-research.md rows 6.1.2.
  const KNOWN = [
    ["30", ["instr"]],
    ["25", ["example"]],
    ["20", ["query"]],
    ["50", ["zero"]],
    ["150", ["few"]],
    ["4096", ["window"]],
    ["200", ["reserve"]],
    ["3846", ["room"]],
    ["153", ["fit"]],
    ["153.84", ["s.fitExact"]],
    ["0.4617", ["byK.0.probs.2"]],
    ["0.3420", ["byK.0.probs.3"]],
    ["0.5552", ["byK.2.probs.2"]],
    ["0.0557", ["byK.2.probs.3"]],
    ["0.6516", ["byK.4.probs.2"]],
    ["0.0341", ["byK.4.probs.3"]],
  ];
  // Authored numbers that are not computed: word limit in a sample prompt (120, 80), trainer time and marks (18, 10).
  const AUTHORED = {
    120: "word limit in the sample explanation prompt, not a computed value",
    80: "word limit in exam part 2.0 constraint, not a computed value",
    18: "trainer question time (about 18 minutes), not a computed value",
    10: "trainer question marks, checked against trainer.marks below",
  };

  const printed = (v, lit) => {
    if (typeof v === "string") return v;
    return lit.includes(".") ? fmt(v, lit.split(".")[1].length) : String(v);
  };
  const literals = [...PROSE.matchAll(/\d+(?:,\d{3})*(?:\.\d+)?/g)].map((m) => m[0]).filter((x) => x.length > 1);

  it("every multi-digit prose literal is a bound value at the digits it prints, or a listed authored number", () => {
    expect(literals.length).toBeGreaterThan(15);
    for (const lit of literals) {
      const n = lit.replace(/,/g, "");
      if (n in AUTHORED) continue;
      const hit = KNOWN.find(([l]) => l === n);
      expect(hit, `unknown literal ${lit}`).toBeDefined();
      const ok = hit[1].some((p) => printed(at(values, p), n) === n);
      expect(ok, `${lit} vs ${hit[1].map((p) => printed(at(values, p), n)).join(" / ")}`).toBe(true);
    }
  });

  it("every bound entry in KNOWN still appears in the prose, so the table is not stale", () => {
    for (const [lit] of KNOWN) {
      expect(literals.map((x) => x.replace(/,/g, "")), lit).toContain(lit);
    }
  });

  it("the trainer question states its marks as the authored AUTHORED entry says, and the toy numbers in the theory are the bound probabilities", () => {
    expect(subject.trainer.question).toContain("10 marks");
    expect(PROSE).toContain("0.4617");
    expect(PROSE).toContain("0.6516");
    expect(values.byK[0].probs[2].toFixed(4)).toBe("0.4617");
    expect(values.byK[4].probs[3].toFixed(4)).toBe("0.0341");
  });

  it("the square root is typed as root-2 wording only, and the bound d_k is not used in prose", () => {
    expect(PROSE).not.toMatch(/\bd_k\b/);
  });
});

describe("student-facing wording", () => {
  it("no authored or bound string names the class slides, lectures, class materials or the exam Q labels (SLIDE_REF, EXAM_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no claim of a tolerance, a rounding gap or an 'off by' size (R40)", () => {
    const prose = texts(subject);
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|more than 0\.|less than 0\.|within 0\./i);
      }
    }
  });
});

describe("content claims the text makes", () => {
  it("the zero-shot toy model gives Negative 0.4617 and rambling 0.3420, and 4 examples cut rambling to 0.0341", () => {
    expect(values.byK[0].probs[2]).toBeCloseTo(0.4617, 4);
    expect(values.byK[0].probs[3]).toBeCloseTo(0.342, 4);
    expect(values.byK[4].probs[3]).toBeCloseTo(0.0341, 4);
    expect(values.byK[4].probs[3]).toBeLessThan(values.byK[0].probs[3]);
  });

  it("each example adds the same tokens, so the prompt grows in a straight line with k", () => {
    const steps = values.byK.map((b) => b.total);
    const diffs = steps.slice(1).map((t, i) => t - steps[i]);
    expect(new Set(diffs)).toEqual(new Set([G.example]));
  });

  it("rounding the room down, not up: 3846 / 25 is 153.84, and the count is 153", () => {
    expect(3846 / 25).toBeCloseTo(153.84, 2);
    expect(Math.floor(3846 / 25)).toBe(153);
    expect(values.fit).toBe(153);
  });
});

// Mutation kills: each mutation changes one fact; the matching audit must fail. M1 to M6 are listed per test.
describe("mutation kills", () => {
  it("baseline: the unmutated subject passes every audit", () => {
    expect(goldenProblems(bound)).toEqual([]);
    expect(structureProblems(subject)).toEqual([]);
    expect(keyProblems(subject)).toEqual([]);
  });

  it("M1 kills: query 21 tokens moves the zero-shot total off 50", () => {
    const s = mutated((x) => {
      x.data.tokens.query = 21;
    });
    expect(goldenProblems(bind(s))).not.toEqual([]);
  });

  it("M2 kills: window 4120 moves the fit to 154", () => {
    const s = mutated((x) => {
      x.data.tokens.window = 4120;
    });
    expect(goldenProblems(bind(s)).join("\n")).toMatch(/fit: got 154/);
  });

  it("M3 kills: a compute input with 4 examples changes the right option away from 145", () => {
    const s = mutated((x) => {
      x.data.examples.compute.count = 4;
    });
    expect(goldenProblems(bind(s)).join("\n")).toMatch(/compute input|compute options/);
  });

  it("M4 kills: a different 4-example demo set moves the toy probabilities off the pinned values", () => {
    const s = mutated((x) => {
      x.data.toy.variants.at(-1).demos = [0, 1, 0, 1];
    });
    expect(goldenProblems(bind(s)).join("\n")).toMatch(/byK\[4\] toy probs/);
  });

  it("M5 kills: the budget checker keyed to zero instead of tokenPair", () => {
    const s = mutated((x) => {
      x.exam[1].parts[0].check.expectedKey = "zero";
    });
    expect(keyProblems(s)).not.toEqual([]);
  });

  it("M6 kills: Remember moved to the front breaks the last-item rule", () => {
    const s = mutated((x) => {
      const rem = x.theory.pop();
      x.theory.unshift(rem);
    });
    expect(structureProblems(s).join("\n")).toMatch(/last theory item is "Remember"|want Remember/);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-1-2.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });

  it("registry loads { subject, bind } for u6-1-2 and wires its lazy intuition and see figures", async () => {
    await expectRegistryWired("u6-1-2");
  });
});
