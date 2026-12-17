// 7.1.3: binding, content, compute check, data inputs, typed-literal guard (R38).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { subject } from "../../../js/units/u7/text/u7-1-3.js";
import { bind } from "./u7-1-3.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Closed forms, not read back from core or bind.
// Worked pair, c = r = 5.
const SQRT_03 = Math.sqrt(0.6 * 0.5);
// Add-one: orders above 1 get +1; P2 3/5, P3 2/4, P4 1/3.
const ADD1_B4 = Math.pow(0.6 * 0.6 * 0.5 * (1 / 3), 0.25);
// Compute pair: c 5, r 6, P1 5/5, P2 3/4.
const BP_ALT = Math.exp(1 - 6 / 5);
const ALT_RIGHT = BP_ALT * Math.sqrt(1 * 0.75);
const ALT_NO_BP = Math.sqrt(1 * 0.75);
const ALT_AM_BP = BP_ALT * ((1 + 0.75) / 2);
const ALT_AM = (1 + 0.75) / 2;
// Short candidate: c 3, r 5, P1 and P2 both 1, so BLEU-2 = BP.
const BP_SHORT = Math.exp(1 - 5 / 3);

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;

// Subject with data patched; bind reads subject.data only.
const withData = (patch) => bind({ ...subject, data: { ...subject.data, ...patch } });

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite and there are plenty of them", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the worked pair: c 5, r 5, BP 1, P1 3/5, P2 2/4, BLEU-2 sqrt(0.3)", () => {
    expect(values.bleu.c).toBe(5);
    expect(values.bleu.r).toBe(5);
    expect(values.bleu.bp).toBe(1);
    expect(values.bleu.o1.clipped).toBe(3);
    expect(values.bleu.o1.total).toBe(5);
    expect(values.bleu.o1.p).toBeCloseTo(0.6, 12);
    expect(values.bleu.o2.clipped).toBe(2);
    expect(values.bleu.o2.total).toBe(4);
    expect(values.bleu.o2.p).toBeCloseTo(0.5, 12);
    expect(values.bleu.bleu2).toBeCloseTo(SQRT_03, 12);
  });

  it("BLEU-4 is exactly zero because P4 is zero; add-one BLEU-4 is the closed form 0.4949", () => {
    expect(values.bleu.p[3]).toBe(0);
    expect(values.bleu.bleu4).toBe(0);
    expect(values.bleu.add1).toBeCloseTo(ADD1_B4, 12);
  });

  it("the matched grams, repeats kept to the clip: i, love, nepal and the pairs i love, love nepal", () => {
    expect(values.m.match1).toBe("i, love, nepal");
    expect(values.m.match2).toBe("i love, love nepal");
    expect(values.bleu.pairs1).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
    expect(values.bleu.pairs2).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });

  it("compute alternative: P1 5/5, P2 3/4, c 5, r 6, BP exp(-0.2), BLEU-2 is the closed form 0.7090", () => {
    expect(values.alt.c).toBe(5);
    expect(values.alt.r).toBe(6);
    expect(values.alt.bp).toBeCloseTo(BP_ALT, 12);
    expect(values.alt.o1.p).toBe(1);
    expect(values.alt.o2.p).toBeCloseTo(0.75, 12);
    expect(values.alt.bleu).toBeCloseTo(ALT_RIGHT, 12);
    expect(values.alt.noBp).toBeCloseTo(ALT_NO_BP, 12);
    expect(values.alt.amBp).toBeCloseTo(ALT_AM_BP, 12);
    expect(values.alt.am).toBeCloseTo(ALT_AM, 12);
  });

  it("attention: one row per target word, each row a softmax summing to one; row 0 weight 0.4621 on the first source word", () => {
    expect(values.attention.nSource).toBe(4);
    expect(values.attention.nTarget).toBe(3);
    expect(values.attention.weights).toHaveLength(3);
    for (const s of values.attention.rowSums) expect(s).toBeCloseTo(1, 12);
    const e = Math.exp(2.5);
    expect(values.attention.weights[0][0]).toBeCloseTo(e / (2 * e + 2), 12);
    expect(values.m.weights[0]).toBe("[0.4621, 0.4621, 0.0379, 0.0379]");
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4 dp strings with integers plain", () => {
    expect(f.bleu.c).toBe("5");
    expect(f.bleu.bp).toBe("1");
    expect(f.bleu.o1.p).toBe("0.6000");
    expect(f.bleu.o2.p).toBe("0.5000");
    expect(f.bleu.bleu2).toBe("0.5477");
    expect(f.bleu.bleu4).toBe("0");
    expect(f.bleu.add1).toBe("0.4949");
    expect(f.alt.bleu).toBe("0.7090");
    expect(f.alt.noBp).toBe("0.8660");
    expect(f.alt.amBp).toBe("0.7164");
    expect(f.alt.am).toBe("0.8750");
  });

  it("values.n holds the trimmed strings: 0.6, 0.5, 5 and 0.5477 as typed in the prose", () => {
    expect(n.bleu.o1.p).toBe("0.6");
    expect(n.bleu.o2.p).toBe("0.5");
    expect(n.bleu.c).toBe("5");
    expect(n.bleu.bleu2).toBe("0.5477");
    expect(n.alt.o1.p).toBe("1");
  });

  it("every f leaf is a plain integer or a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f.bleu); // token lists under f are words, not numbers
    walk(values.f.alt);
    expect(strings.length).toBeGreaterThan(30);
    for (const x of strings) expect(x).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the placeholder strings the prose reads: candidate, reference and the source and target words", () => {
    expect(values.m.candidate).toBe("I love Nepal a lot");
    expect(values.m.reference).toBe("I love Nepal very much");
    expect(values.m.source).toBe("I love machine learning");
    expect(values.m.target).toEqual(["J'aime", "l'apprentissage", "automatique"]);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("input is the alternative pair, not the worked example", () => {
    expect(compute.input).toEqual({ candidate: "the cat sat on mat", reference: "the cat sat on the mat" });
    expect(compute.input.candidate).not.toBe(values.m.candidate);
  });

  it("options are the right BLEU-2, no brevity penalty, arithmetic with BP, arithmetic alone; the key is index 0", () => {
    expect(compute.optionKeys).toEqual(["right", "noBp", "amBp", "am"]);
    expect(compute.options[0]).toBeCloseTo(ALT_RIGHT, 12);
    expect(compute.options[1]).toBeCloseTo(ALT_NO_BP, 12);
    expect(compute.options[2]).toBeCloseTo(ALT_AM_BP, 12);
    expect(compute.options[3]).toBeCloseTo(ALT_AM, 12);
    expect(cq.answer).toBe(0);
    expect(compute.options[cq.answer]).toBeCloseTo(ALT_RIGHT, 12);
    expect(cq.compute).toBe(true);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
  });

  it("every option prints distinct at 4 dp", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(new Set(shown).size).toBe(4);
  });

  it("each wrong-answer why prints its own key's 4-dp value, and the key's why prints 0.7090", () => {
    expect(fill(cq.why[0], { ...values, input: compute.input })).toContain("0.7090");
    expect(fill(cq.why[1], { ...values, input: compute.input })).toContain("0.8660");
    expect(fill(cq.why[2], { ...values, input: compute.input })).toContain("0.7164");
    expect(fill(cq.why[3], { ...values, input: compute.input })).toContain("0.8750");
  });

  it("labels are plain words over the input keys, and validateCompute reports nothing", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, subject.id)).toEqual([]);
  });
});

describe("data drives the illustrative inputs", () => {
  it("a different compute pair in data.alt changes the alternative and every distractor", () => {
    const alt = withData({ alt: { candidate: "the cat sat", reference: "the cat sat on the mat" } });
    expect(alt.values.alt.c).toBe(3);
    expect(alt.values.alt.r).toBe(6);
    expect(alt.values.alt.bp).toBeCloseTo(Math.exp(1 - 6 / 3), 12);
    expect(alt.compute.input).toEqual({ candidate: "the cat sat", reference: "the cat sat on the mat" });
    expect(alt.compute.options[0]).not.toBeCloseTo(compute.options[0], 6);
  });

  it("a shorter candidate in data changes the bound lengths, the brevity penalty and BLEU-2", () => {
    const alt = withData({ bleu: { ...subject.data.bleu, candidate: "I love Nepal" } });
    expect(alt.values.bleu.c).toBe(3);
    expect(alt.values.bleu.o1.total).toBe(3);
    expect(alt.values.bleu.o1.p).toBe(1);
    expect(alt.values.bleu.o2.p).toBe(1);
    expect(alt.values.bleu.bp).toBeCloseTo(BP_SHORT, 12);
    expect(alt.values.bleu.bleu2).toBeCloseTo(BP_SHORT, 12);
    expect(alt.values.f.bleu.bleu2).toBe("0.5134");
    expect(values.bleu.c).toBe(5); // the shipped data is untouched
  });

  it("a flat attention row in data changes the printed weights for that row only", () => {
    const logits = subject.data.attention.logits.map((r) => [...r]);
    logits[0] = [0, 0, 0, 0];
    const flat = withData({ attention: { ...subject.data.attention, logits } });
    expect(flat.values.attention.weights[0]).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(flat.values.m.weights[0]).toBe("[0.2500, 0.2500, 0.2500, 0.2500]");
    expect(flat.values.m.weights[1]).toBe(values.m.weights[1]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the registry loads { subject, bind } for u7-1-3 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-1-3");
  });

  it("the check has exactly five questions, one compute question at index 2, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, true, false, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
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
    // No compute input: no values.
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("workItOut is a calc with six steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the intuition text is at most 80 words, has no leftover braces once filled, and states BLEU-2 0.5477", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("BLEU-2 is 0.5477");
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex" || t.key === "sym") continue; // TeX braces, not placeholders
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
    expect(maths).toBeGreaterThanOrEqual(10);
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

  it("no class-material, slide, lecture or exam wording appears anywhere in the subject", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("the two formulas: the BLEU-2 formula has no digit beyond its name, and the BP formula's digits are the constant 1 and the 1 to 4 of BLEU-4, p_1 to p_4 and the exponent 1/4", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas.map((t) => t.label)).toEqual(["Scoring a translation", "Penalising a short candidate"]);
    const [bleu, bp] = formulas;
    expect(bleu.formula.replace(/BLEU-2/g, "").replace(/_\d/g, "")).not.toMatch(/\d/); // subscripts p_1, p_2 are digits too
    expect((bp.formula.match(/\d/g) ?? []).every((d) => ["1", "2", "3", "4"].includes(d))).toBe(true);
    for (const t of formulas) expect(t.inWords, t.label).toMatch(/\S/);
  });

  it("every formula has symbols; each symbol's TeX appears in its formula, and every symbol has a meaning", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    for (const t of formulas) {
      expect(t.symbols?.length ?? 0, t.label).toBeGreaterThan(0);
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        expect(s.means, t.label).toMatch(/\S/);
        const tex = s.sym.slice(1, -1);
        expect(t.formula.includes(tex), `${t.label}: ${tex} is not in the formula`).toBe(true);
      }
    }
  });

  it("this subject owns no comparison table, so no theory item has a table field", () => {
    expect(subject.theory.every((t) => t.table === undefined)).toBe(true);
  });

  it("the last theory group is Remember, with five points, and it is the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
    expect(fill(last.points.join(" "), values)).not.toMatch(/\{\{|\}\}/);
  });

  it("the Remember points carry no placeholder and no typed digit", () => {
    const last = subject.theory.at(-1);
    for (const p of last.points) expect(p).not.toMatch(/\{\{|\}\}|\d/);
  });
});

describe("exam and trainer shape", () => {
  // No exam, no trainer.
  it("the subject has no exam block and no trainer block", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });
});

describe("typed-literal guard (R38, research section 9)", () => {
  // Typed digits in prose; each equals its bound value.
  const LITERALS = [
    ["3/5", `${values.bleu.o1.clipped}/${values.bleu.o1.total}`],
    ["0.6", String(+values.bleu.o1.p.toFixed(4))],
    ["2/4", `${values.bleu.o2.clipped}/${values.bleu.o2.total}`],
    ["0.5", String(+values.bleu.o2.p.toFixed(4))],
    ["5", String(values.bleu.c)],
    ["0.5477", String(+values.bleu.bleu2.toFixed(4))],
  ];
  // Structural: BLEU-2/4 names, Unit 8, the "0 to 1" range, constant 1.
  const STRUCTURAL = ["0", "1", "2", "4", "8"];

  const RAW = texts(subject)
    .filter((t) => t.key !== "formula" && t.key !== "tex")
    .map((t) => t.s)
    .join("\n");

  // Prose minus placeholders, maths, the subject id and the listed fractions (3/5, 2/4 are checked above).
  const PROSE = texts(subject)
    .filter((t) => t.key !== "formula" && t.key !== "tex" && t.path !== "s.id")
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ").replace(/\d+\/\d+/g, " "))
    .join("\n");

  it("every typed literal equals its bound value at the digits it prints", () => {
    for (const [lit, bound] of LITERALS) {
      expect(bound, lit).toBe(lit);
      expect(RAW.includes(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("every number in the cleaned prose is a listed literal or a structural number (no unknown or stale number)", () => {
    const found = [...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect([...new Set(found)].filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });

  it("the Scoring point prints the worked pair's precisions, lengths and BLEU-2 as typed", () => {
    const point = subject.theory.find((t) => t.label === "Scoring a translation").points[1];
    expect(point).toBe("For candidate I love Nepal a lot against reference I love Nepal very much: $p_1$ = 3/5 = 0.6 and $p_2$ = 2/4 = 0.5.");
    const lengths = subject.theory.find((t) => t.label === "Scoring a translation").points[2];
    expect(lengths).toContain("With c = r = 5");
    expect(lengths).toContain("= 0.5477.");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u7-1-3.js");
    expect(body).not.toMatch(/units\/u7\/text/);
  });
});
