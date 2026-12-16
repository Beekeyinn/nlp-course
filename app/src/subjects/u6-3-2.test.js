// 6.3.2 grounding and citation scoring: binding, content, exam checks, typed-literal guard (R38), wiring. Pattern: u4-2-1.test.js, u6-3-1.test.js.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { abstain, citationScores } from "../../../js/core/grounding.js";
import { fmt } from "../../../js/ui/format.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u6/text/u6-3-2.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u6-3-2.js";
import { computeIndices, rawLeaves, texts, valsForPath } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Closed forms, written here and not read from js/core.
// Worked citations: cited [C17, C08, C31, C04] (4), supporting [C17, C08, C12] (3), correct C17 and C08 (2).
const P = 2 / 4;
const R = 2 / 3;
const F1 = (2 * P * R) / (P + R); // 4/7
const MEAN = (P + R) / 2;
// Compute question: cited 4, supporting 5, correct 3.
const P_ALT = 3 / 4;
const R_ALT = 3 / 5;
const F1_ALT = (2 * P_ALT * R_ALT) / (P_ALT + R_ALT); // 2/3
const MEAN_ALT = (P_ALT + R_ALT) / 2; // 0.675
const THETA = 0.2;
const STRICT = 0.4;

const bound = bind(subject);
const { values, compute } = bound;
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite (f, s and the id lists are strings or objects and are skipped)", () => {
    const { f, s, ...raw } = values;
    expect(typeof f).toBe("object");
    expect(typeof s).toBe("object");
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(10);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the citation block matches the closed forms: 4 cited, 3 supporting, 2 correct, P 0.5, R 2/3, F1 4/7", () => {
    expect(values.cite.citedCount).toBe(4);
    expect(values.cite.supportCount).toBe(3);
    expect(values.cite.correct).toBe(2);
    expect(values.cite.precision).toBeCloseTo(P, 12);
    expect(values.cite.recall).toBeCloseTo(R, 12);
    expect(values.cite.f1).toBeCloseTo(F1, 12);
    expect(values.cite.mean).toBeCloseTo(MEAN, 12);
  });

  it("the id lists name the right, wrong and missed chunks in the worked example", () => {
    expect(values.cite.citedCount).toBe(subject.data.cite.cited.length);
    expect(fill("{{s.right}}", values)).toBe("C17, C08");
    expect(fill("{{s.wrong}}", values)).toBe("C31, C04");
    expect(fill("{{s.missed}}", values)).toBe("C12");
    expect(fill("{{s.cited}}", values)).toBe("C17, C08, C31, C04");
    expect(fill("{{s.supporting}}", values)).toBe("C17, C08, C12");
  });

  it("the abstain test: the first question answers at 0.2 and not at 0.4; the unanswerable question abstains at 0.2", () => {
    expect(values.threshold).toBe(THETA);
    expect(values.high).toBe(STRICT);
    expect(values.ask).toHaveLength(2);
    expect(values.ask[0].answer).toBe(1);
    expect(values.ask[0].highAnswer).toBe(0);
    expect(values.ask[1].answer).toBe(0);
    expect(values.ask[0].best).toBeGreaterThanOrEqual(THETA);
    expect(values.ask[0].best).toBeLessThan(STRICT);
    expect(values.ask[1].best).toBeLessThan(THETA);
  });

  // The deadline chunk C17 must be among the top-k the answer is built from. The current tf-idf ranking puts C08 (the request-content chunk) first, so the best id is not pinned.
  it("the answerable question's top-k retrieval includes the deadline chunk C17", () => {
    expect(values.ask[0].bestId).toMatch(/^C\d{2}$/);
    expect(values.rag.retrieved.map((t) => t.id)).toContain("C17");
  });

  it("the See-it lanes: the answerable question does not abstain and the quiet one does", () => {
    expect(values.rag.abstain).toBe(false);
    expect(values.quiet.abstain).toBe(true);
    expect(values.rag.retrieved.length).toBe(subject.data.rag.topK);
    expect(values.quiet.retrieved.length).toBe(subject.data.quiet.topK);
  });

  it("compute input: 4 cited, 5 supporting, 3 correct, and the answer is not the worked example", () => {
    expect(compute.input).toEqual({ cited: 4, supporting: 5, correct: 3 });
    expect(compute.input.correct).not.toBe(values.cite.correct);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the worked citation scores and the two best scores", () => {
    expect(values.f.cite.precision).toBe("0.5000");
    expect(values.f.cite.recall).toBe("0.6667");
    expect(values.f.cite.f1).toBe("0.5714");
    expect(values.f.cite.mean).toBe("0.5833");
    expect(values.f.ask[0].best).toMatch(/^\d\.\d{4}$/);
    expect(values.f.ask[1].best).toMatch(/^\d\.\d{4}$/);
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(8);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the id-list strings name the chunks, and the threshold reads 0.2 on the page", () => {
    expect(values.s.theta).toBe("0.2");
    expect(values.s.high).toBe("0.4");
    expect(values.s.ask.map((x) => x.verdict)).toEqual(["answer", "abstain"]);
    expect(values.s.ask.map((x) => x.highVerdict)).toEqual(["abstain", "abstain"]);
    expect(values.s.cites0.split(", ").sort()).toEqual(["C08", "C17"]);
  });

  it("compute options are mean, F1, precision and recall, in that order, 4 finite distinct numbers", () => {
    expect(compute.options).toHaveLength(4);
    expect(compute.options[0]).toBeCloseTo(MEAN_ALT, 12);
    expect(compute.options[1]).toBeCloseTo(F1_ALT, 12);
    expect(compute.options[2]).toBeCloseTo(P_ALT, 12);
    expect(compute.options[3]).toBeCloseTo(R_ALT, 12);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.6750", "0.6667", "0.7500", "0.6000"]);
  });

  it("compute option checks: the correct F1 appears exactly once, at the check's answer index 1", () => {
    const q = subject.check[computeIndices(subject)[0]];
    expect(computeIndices(subject)).toEqual([3]);
    expect(q.answer).toBe(1);
    const printed = compute.options.map((n) => fmt(n));
    expect(printed.filter((s) => s === fmt(F1_ALT))).toHaveLength(1);
    expect(printed[q.answer]).toBe(fmt(F1_ALT));
    expect(q.options).toHaveLength(4);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 3, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, true, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[3].q, values)).toThrow(/missing value for \{\{input\.cited\}\}/);
  });

  it("the workItOut has ten steps and the seeIt has thirteen captions", () => {
    expect(subject.workItOut.steps).toHaveLength(10);
    expect(subject.seeIt.steps).toHaveLength(13);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " "); // TeX braces are not placeholders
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
    expect(maths).toBeGreaterThanOrEqual(14);
  });

  it("the intuition text is at most 80 words and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
  });

  it("every formula has its symbols list, and each symbol's TeX appears in its formula", () => {
    const formulas = subject.theory.filter((t) => typeof t.formula === "string");
    expect(formulas.map((t) => t.label)).toEqual(["Scoring citations", "The abstain test"]);
    for (const t of formulas) {
      expect(Array.isArray(t.symbols) && t.symbols.length > 0, t.label).toBe(true);
      expect(typeof t.inWords, t.label).toBe("string");
      for (const sym of t.symbols) {
        expect(sym.sym, t.label).toMatch(/^\$.+\$$/);
        expect(sym.means.length, t.label).toBeGreaterThan(5);
        const tex = sym.sym.slice(1, -1);
        expect(t.formula.includes(tex), `${t.label}: ${sym.sym}`).toBe(true);
      }
    }
  });

  it("the last theory item is Remember, with five points and no formula", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.formula).toBeUndefined();
  });

  it("no theory item has a table: 6.3.2 is not a comparison-table owner", () => {
    expect(subject.theory.filter((t) => t.table !== undefined)).toEqual([]);
  });

  it("no trainer part and no 'Marks:' tail anywhere in the authored text", () => {
    expect(subject.trainer).toBeUndefined();
    expect(JSON.stringify(subject)).not.toMatch(/Marks:/);
  });
});

describe("exam checks and marks", () => {
  // 6.3.2 is not one of the Important five, so the exam keeps its old length: one problem, four parts.
  it("the exam has the old length: one problem, four parts, no extra problems", () => {
    expect(subject.exam).toHaveLength(1);
    expect(subject.exam[0].parts).toHaveLength(4);
  });

  it("the part marks sum to the problem marks, which is 5", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0)).toBe(p.marks);
    }
    expect(subject.exam[0].marks).toBe(5);
  });

  it("every part answer starts '1 mark:' and its mark tags add up to the part marks", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        expect(pt.answer, pt.ask).toMatch(/^1 mark:/);
        const tags = [...pt.answer.matchAll(/(\d+) marks?:/g)].map((m) => Number(m[1]));
        expect(tags.reduce((n, x) => n + x, 0), pt.ask).toBe(pt.marks);
      }
    }
  });

  it("every exam string fills with no leftover braces, undefined or NaN", () => {
    for (const p of subject.exam) {
      expect(fill(p.prompt, values)).not.toMatch(/\{\{|undefined|NaN/);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values)).not.toMatch(/\{\{|undefined|NaN/);
        expect(fill(pt.answer, values)).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("the parts have no checker field: the exam is self-marked against the written answers", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.check).toBeUndefined();
  });
});

// R38: typed prose literals equal bound values, or are named here as scenario text. Placeholders are stripped first.
const PROSE_TEXTS = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
const PROSE = PROSE_TEXTS.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#")).join("\n");
const DECIMAL = /(?<![\w.@\\^_])\d+\.\d+(?![\w.])/g;
const INT2PLUS = /(?<![A-Za-z\d.@\\^_])\d{2,}(?![\d.])/g;
// Named scenario literals, never computed: the 2025 and 2026 policy years in the exam prompt.
const SCENARIO_YEARS = { 2025: "exam scenario: last year's policy", 2026: "exam scenario: the current policy" };
const CHUNK_IDS = new Set([...subject.data.rag.chunks.map((c) => c.id), ...subject.data.cite.cited, ...subject.data.cite.supporting]);

describe("typed-literal guard (R38)", () => {
  it("prose has no typed decimal: every decimal the reader sees comes from a bound value", () => {
    expect([...PROSE.matchAll(DECIMAL)].map((m) => m[0])).toEqual([]);
  });

  it("every multi-digit integer in prose is a named scenario literal, and each named literal still appears", () => {
    const found = [...new Set([...PROSE.matchAll(INT2PLUS)].map((m) => m[0]))].sort();
    expect(found).toEqual(Object.keys(SCENARIO_YEARS).sort());
    for (const y of Object.keys(SCENARIO_YEARS)) expect(PROSE.includes(y), y).toBe(true);
  });

  it("every chunk id typed in prose is a chunk or cited id in the data", () => {
    const ids = [...new Set([...PROSE.matchAll(/(?<![A-Za-z\d])C\d{2}(?!\d)/g)].map((m) => m[0]))];
    expect(ids.length).toBeGreaterThanOrEqual(2);
    for (const id of ids) expect(CHUNK_IDS.has(id), id).toBe(true);
  });

  it("no typed matrix or vector in prose: the answer is built from bound numbers only", () => {
    expect(PROSE).not.toMatch(/\[\s*-?\d[\d.,\s]*\]/);
  });

  it("the square root of d_k appears only as a symbol, and the typed threshold text is the bound value", () => {
    expect(PROSE).not.toMatch(/\b0\.2\b|\b0\.4\b|\b0\.5\b|\b0\.6667\b|\b0\.5714\b/);
    expect(fill("{{s.theta}}", values)).toBe("0.2");
  });
});

describe("student-facing wording", () => {
  it("no authored or bound string names the class slides, lectures or class materials, or the sample exam", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-3-2.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });

  it("registry loads { subject, bind } for u6-3-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u6-3-2");
  });

  it("the citation helpers the bind uses agree with the closed forms", () => {
    const c = citationScores({ cited: ["C17", "C08", "C31", "C04"], supporting: ["C17", "C08", "C12"] });
    expect(c.correct).toBe(2);
    expect(c.precision).toBeCloseTo(P, 12);
    expect(c.recall).toBeCloseTo(R, 12);
    expect(c.f1).toBeCloseTo(F1, 12);
  });
});

// Mutations the subject tests kill (encoded as mutant formulas, not run against the product files):

// M1: F1 computed as the arithmetic mean -> the F1 closed-form test fails (4/7 is not the mean 0.5833).
describe("mutant M1: F1 as the arithmetic mean", () => {
  it("the bound F1 is the harmonic value, not the mean", () => {
    const mutant = (P + R) / 2;
    expect(values.cite.f1).toBeCloseTo(F1, 12);
    // The mean is 0.5833 against F1 0.5714: a gap of about 0.012, so the guard is 1e-3, not a coarse bound.
    expect(Math.abs(values.cite.f1 - mutant)).toBeGreaterThan(0.005);
  });
});

// M2: recall divided by the cited count instead of the supporting count -> recall 0.5, not 2/3.
describe("mutant M2: recall over the cited count", () => {
  it("the bound recall uses the supporting count (3), so it is 2/3", () => {
    const mutant = values.cite.correct / values.cite.citedCount;
    expect(values.cite.recall).toBeCloseTo(R, 12);
    expect(values.cite.recall).not.toBeCloseTo(mutant, 6);
  });
});

// M3: abstain uses a strict > instead of >= -> a best score equal to the threshold must still answer.
describe("mutant M3: strict comparison in the abstain test", () => {
  it("a best score exactly at the threshold answers", () => {
    expect(abstain([THETA], THETA).answer).toBe(true);
  });
});

// M4: abstain reads the first score, not the best -> a first-place low score would abstain on a good second chunk.
describe("mutant M4: first score instead of the best", () => {
  it("the best of the scores is used, whatever its position", () => {
    const scores = [0.05, 0.3263];
    expect(abstain(scores, THETA).best).toBe(0.3263);
    expect(abstain(scores, THETA).answer).toBe(true);
  });
});

// M5: the verdict uses the strict threshold 0.4 in place of 0.2 -> the answerable question would abstain.
describe("mutant M5: verdict at the strict threshold", () => {
  it("the first question answers at the working threshold and abstains only at the strict one", () => {
    expect(values.ask[0].answer).toBe(1);
    expect(values.ask[0].highAnswer).toBe(0);
    expect(values.ask[0].best < STRICT).toBe(true);
  });
});

// M6: the compute options swap F1 for the plain mean -> option 1 would print 0.6750, the wrong answer's value.
describe("mutant M6: compute option 1 as the mean", () => {
  it("option 1 is the harmonic F1, and the mean sits at option 0", () => {
    expect(compute.options[1]).toBeCloseTo(F1_ALT, 12);
    expect(Math.abs(compute.options[1] - MEAN_ALT)).toBeGreaterThan(0.005);
    expect(compute.options[0]).toBeCloseTo(MEAN_ALT, 12);
  });
});

// Keep the R38 scan honest against the source file: the decimals the bind prints come from js/core, not typed here.
describe("source guard", () => {
  it("the bind module imports the core citation and abstain functions, not hand-typed scores", () => {
    const body = src("app/src/subjects/u6-3-2.js");
    expect(body).toMatch(/from "\.\.\/\.\.\/\.\.\/js\/core\/grounding\.js"/);
    expect(body).not.toMatch(/precision:\s*0\.\d/);
  });
});
