// 7.2.2 Cross-lingual transfer: binding values, content rules, the scatter counts, and the typed-literal guard (R38, research section 9).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { sideCounts } from "../../../js/core/applications.js";
import { subject } from "../../../js/units/u7/text/u7-2-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { bind } from "./u7-2-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, a: A, s } = values;

// Closed forms, written here and not read back from core or bind.
const SRC = 0.9;
const HINDI = 0.82;
const NEPALI = 0.7;
const HINDI_GAP = 0.9 - 0.82; // 0.08
const NEPALI_GAP = 0.9 - 0.7; // 0.20
const HINDI_KEEP = 0.82 / 0.9; // 0.9111
const NEPALI_KEEP = 0.7 / 0.9; // 0.7778

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const { f: _f, a: _a, s: _s, n: _n, ...raw } = values;
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(50);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("gap is source minus target: Hindi 0.08, Nepali 0.20", () => {
    expect(values.gap.Hindi).toBeCloseTo(HINDI_GAP, 12);
    expect(values.gap.Nepali).toBeCloseTo(NEPALI_GAP, 12);
    expect(A.gap.Hindi).toBe("0.08");
    expect(A.gap.Nepali).toBe("0.20");
  });

  it("retention is target over source: Hindi 0.9111, Nepali 0.7778", () => {
    expect(values.keep.Hindi).toBeCloseTo(HINDI_KEEP, 12);
    expect(values.keep.Nepali).toBeCloseTo(NEPALI_KEEP, 12);
    expect(f.keep.Hindi).toBe("0.9111");
    expect(f.keep.Nepali).toBe("0.7778");
  });

  it("the source and target accuracies print at 2 dp: 0.90, 0.82, 0.70", () => {
    expect(A.src).toBe("0.90");
    expect(A.acc.English).toBe("0.90");
    expect(A.acc.Hindi).toBe("0.82");
    expect(A.acc.Nepali).toBe("0.70");
    expect(values.src).toBe(SRC);
  });

  it("slider grid runs from the floor 0.40 to the source 0.90 in hundredths: 51 targets, Nepali at index 30", () => {
    expect(values.slider).toEqual({ lo: 0.4, hi: 0.9 });
    expect(values.targets).toHaveLength(51);
    expect(values.targets[0].accuracy).toBe(0.4);
    expect(values.targets.at(-1).accuracy).toBe(0.9);
    expect(values.target.accuracy).toBe(NEPALI);
    expect(values.targets[30]).toBe(values.target);
    expect(values.target.gap).toBeCloseTo(NEPALI_GAP, 12);
    expect(values.target.retention).toBeCloseTo(NEPALI_KEEP, 12);
  });

  it("the slider sum line for the Nepali target reads gap 0.90 − 0.70 = 0.20; retention 0.70 / 0.90 = 0.7778", () => {
    expect(s.targetSums[30]).toBe("gap 0.90 − 0.70 = 0.20; retention 0.70 / 0.90 = 0.7778");
  });

  it("bind throws when the Nepali accuracy is off the slider grid", () => {
    const off = structuredClone(subject);
    off.data.accuracy.Nepali = 0.705;
    expect(() => bind(off)).toThrow(/slider grid/);
  });

  it("bind throws a clear Error when a language has no point on the scatter", () => {
    const bare = structuredClone(subject);
    bare.data.scatter.points = bare.data.scatter.points.filter((p) => p[0] !== "English");
    expect(() => bind(bare)).toThrow(/needs at least one English point/);
  });

  it("the scatter counts through core sideCounts: English 2 of 2, Hindi 2 of 2, Nepali 1 of 2, all 5 of 6", () => {
    const { line: { w, b }, points } = subject.data.scatter;
    const counts = sideCounts(points, w, b);
    expect(counts.byLang.English).toEqual({ right: 2, total: 2 });
    expect(counts.byLang.Hindi).toEqual({ right: 2, total: 2 });
    expect(counts.byLang.Nepali).toEqual({ right: 1, total: 2 });
    expect(counts.right).toBe(5);
    expect(counts.total).toBe(6);
    expect(values.scatter.byLang).toEqual(counts.byLang);
    expect(s.hindiSide).toBe("2 of 2");
    expect(s.nepaliSide).toBe("1 of 2");
  });

  it("the line is fitted on English: x + y = 0, every English point on the right side, the Nepali positive vector on the wrong side", () => {
    expect(values.scatter.w).toEqual([1, 1]);
    expect(values.scatter.b).toBe(0);
    for (const p of values.scatter.points.filter((x) => x.lang === "English")) expect(p.right, `${p.x},${p.y}`).toBe(true);
    const wrong = values.scatter.points.filter((x) => !x.right);
    expect(wrong).toHaveLength(1);
    expect(wrong[0]).toMatchObject({ lang: "Nepali", positive: true, x: 0.6, y: -0.9 });
    expect(s.lineText).toBe("x + y");
    expect(s.fitText).toBe("w = (1, 1), b = 0");
    expect(values.miss.score).toBeCloseTo(-0.3, 12);
    expect(s.missLine).toBe("Nepali positive vector (0.6, −0.9): 0.6 − 0.9 = −0.3; below zero, so it is called negative");
  });

  it("the language subsets: 8 masks, all three languages give 5 of 6, none gives 0 of 0, and the words name each", () => {
    expect(values.scatter.masks).toHaveLength(8);
    expect(values.scatter.masks[7]).toEqual({ on: ["English", "Hindi", "Nepali"], right: 5, total: 6 });
    expect(values.scatter.masks[0]).toEqual({ on: [], right: 0, total: 0 });
    expect(s.maskWords[0]).toBe("none");
    expect(s.maskWords[7]).toBe("English, Hindi, Nepali");
    expect(s.maskWords[3]).toBe("English, Hindi");
  });

  it("the compute alternative 0.85 and 0.68: retention 0.8, gap 0.17, inverted 1.25, lost 0.2", () => {
    expect(compute.input).toEqual({ source: 0.85, target: 0.68 });
    expect(compute.options[0]).toBeCloseTo(0.68 / 0.85, 12);
    expect(compute.options[1]).toBeCloseTo(0.85 - 0.68, 12);
    expect(compute.options[2]).toBeCloseTo(0.85 / 0.68, 12);
    expect(compute.options[3]).toBeCloseTo(1 - 0.68 / 0.85, 12);
    expect(values.alt.right).toBeCloseTo(0.8, 12);
    expect(values.alt.gap).toBeCloseTo(0.17, 12);
    expect(values.alt.inverted).toBeCloseTo(1.25, 12);
    expect(values.alt.lost).toBeCloseTo(0.2, 12);
  });

  it("the illustrative inputs come from data: a mutated English accuracy changes the bound gap and retention", () => {
    const moved = structuredClone(subject);
    moved.data.accuracy.English = 0.95;
    const b2 = bind(moved);
    expect(b2.values.gap.Hindi).toBeCloseTo(0.95 - 0.82, 12);
    expect(b2.values.f.keep.Hindi).toBe("0.8632");
    expect(b2.values.a.src).toBe("0.95");
  });

  it("the illustrative inputs come from data: a flipped Hindi vector changes the bound Hindi count", () => {
    const moved = structuredClone(subject);
    moved.data.scatter.points[2] = ["Hindi", true, -1.5, -2.1];
    const b2 = bind(moved);
    expect(b2.values.scatter.byLang.Hindi).toEqual({ right: 1, total: 2 });
    expect(b2.values.s.hindiSide).toBe("1 of 2");
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];

  it("is the only compute question, at index 1, with its input and not the worked example", () => {
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, true, false, false, false]);
    expect(compute.input).toEqual({ source: 0.85, target: 0.68 });
    expect(compute.input.source).not.toBe(SRC);
  });

  it("the question fills with the input: 0.85 on English and 0.68 on Nepali", () => {
    const text = fill(cq.q, { ...values, input: compute.input });
    expect(text).toContain("0.85");
    expect(text).toContain("0.68");
    expect(() => fill(cq.q, values)).toThrow(/missing value/);
  });

  it("options are retention 0.8000, gap 0.1700, inverted 1.2500, lost 0.2000, with the key at index 0", () => {
    expect(compute.optionKeys).toEqual(["right", "gap", "inverted", "lost"]);
    expect(compute.options[0]).toBeCloseTo(0.8, 12);
    expect(cq.answer).toBe(0);
    expect(compute.options[cq.answer]).toBeCloseTo(0.8, 12);
    expect(fill(cq.why[0], { ...values, input: compute.input })).toContain("0.8000");
  });

  it("every option prints distinct at 4 dp, and the compute block validates", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(new Set(shown).size).toBe(4);
    expect(validateCompute(compute, subject.id)).toEqual([]);
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the registry loads { subject, bind } for u7-2-2 and wires its two lazy figures", async () => {
    await expectRegistryWired("u7-2-2");
  });

  it("the check has exactly five questions, answers [1, 0, 3, 1, 2] (positions B, A, D, B, C), no 'all of the above'", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 0, 3, 1, 2]);
    expect(new Set(subject.check.map((q) => q.answer)).size).toBeGreaterThanOrEqual(4);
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

  it("every check question, option and why fills with the bound values (the compute question also gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of [...q.why, ...q.options]) expect(() => fill(w, vals), `check ${i}`).not.toThrow();
    });
  });

  it("every string fills against the bound values, with no leftover braces, undefined or NaN", () => {
    const all = texts(subject).filter((t) => t.key !== "formula");
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and the formula render through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(t.s, true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThanOrEqual(6);
  });

  it("no raw TeX leaks into prose: outside $...$ no backslash, caret or underscore is left", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      const plain = splitMath(fill(t.s, valsForPath(t.path, subject, bound)))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(t.s, t.path).not.toMatch(/\$\$/);
    }
  });

  it("no class-material, slide, lecture or exam wording appears in the subject or its bound values", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("the intuition text is at most 80 words, has no leftover braces once filled, and prints the gap and retention", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("0.90");
    expect(filled).toContain("0.7778");
    expect(filled).toContain("5 of 6");
    expect(filled).toContain("Nepali has 1 of 2");
  });

  it("the theory has the expected six groups; Remember is last with five points and no placeholder", () => {
    expect(subject.theory.map((t) => t.label)).toEqual([
      "Train once, use in another language",
      "Why it works at all",
      "Measure the gap",
      "Ways to close the gap",
      "The routes side by side",
      "Remember",
    ]);
    const last = subject.theory.at(-1);
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("two formulas, 'Why it works at all' (the line's score) and 'Measure the gap': each has an In words line and symbols, and each symbol's TeX is in its formula; the gap formula has no typed digit", () => {
    const formulas = subject.theory.filter((t) => t.formula !== undefined);
    expect(formulas.map((t) => t.label)).toEqual(["Why it works at all", "Measure the gap"]);
    const f0 = formulas[1];
    expect(f0.formula).not.toMatch(/\d/);
    expect(f0.symbols).toHaveLength(5);
    expect(formulas[0].symbols).toHaveLength(4);
    for (const t of formulas) {
      expect(t.inWords).toMatch(/\S/);
      for (const sym of t.symbols) {
        expect(sym.sym, t.label).toMatch(/^\$.+\$$/);
        expect(sym.means, t.label).toMatch(/\S/);
        // "x,\ y" names two symbols; each part must be in the formula.
        for (const part of sym.sym.slice(1, -1).split(/,\\ ?/)) expect(t.formula.includes(part.trim()), `${part} is not in the formula`).toBe(true);
      }
    }
  });

  it("the table: one theory item owns the comparison, 4 columns and 4 rows, every row the width of the header, placeholder-free", () => {
    const tables = subject.theory.filter((t) => t.table !== undefined);
    expect(tables.map((t) => t.label)).toEqual(["The routes side by side"]);
    const { cols, rows } = tables[0].table;
    expect(cols).toHaveLength(4);
    expect(rows).toHaveLength(4);
    for (const r of rows) expect(r).toHaveLength(cols.length);
    expect(JSON.stringify(tables[0].table)).not.toMatch(/\{\{/);
  });

  it("this subject has no exam and no trainer", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("workItOut is a calc with five steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });
});

describe("typed-literal guard (R38, research section 9)", () => {
  // Each literal printed in the old prose, with the bound value it stands for (2 dp or 4 dp as printed).
  const LITERALS = [
    ["0.90", A.src, SRC.toFixed(2)],
    ["0.82", A.acc.Hindi, HINDI.toFixed(2)],
    ["0.70", A.acc.Nepali, NEPALI.toFixed(2)],
    ["0.08", A.gap.Hindi, HINDI_GAP.toFixed(2)],
    ["0.20", A.gap.Nepali, NEPALI_GAP.toFixed(2)],
    ["0.7778", f.keep.Nepali, NEPALI_KEEP.toFixed(4)],
    ["0.9111", f.keep.Hindi, HINDI_KEEP.toFixed(4)],
  ];
  // Hypothetical, not measured: the pitfall says a retention of 0.78 is poor if English is 0.99.
  const HYPOTHETICAL = ["0.99"];
  // 0.78 is the Nepali retention rounded to 2 dp, so it is pinned to that value.
  const ROUNDED = ["0.78", f.keep.Nepali, NEPALI_KEEP.toFixed(2)];

  // Zero is the line's boundary ("> 0", "= 0"), a structural number, not a measured value.
  const STRUCTURAL = ["0"];

  // Prose with placeholders and maths removed. The subject id (s.id) is an identifier, not prose.
  const PROSE = texts(subject)
    .filter((t) => t.key !== "formula" && t.path !== "s.id")
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " "))
    .join("\n");

  it("every typed literal equals its bound value at the digits it prints", () => {
    for (const [lit, bound, closed] of LITERALS) {
      expect(bound, lit).toBe(lit);
      expect(closed, lit).toBe(lit);
      expect(PROSE.includes(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
    const [lit, bound, closed] = ROUNDED;
    expect(bound.length >= 4 && Number(bound).toFixed(2)).toBe(lit);
    expect(closed).toBe(lit);
    expect(PROSE.includes(lit)).toBe(true);
  });

  it("the hypothetical 0.99 is not a measured accuracy: no bound value equals it", () => {
    for (const lit of HYPOTHETICAL) {
      expect(PROSE.includes(lit)).toBe(true);
      expect(Object.values(subject.data.accuracy).map((x) => x.toFixed(2))).not.toContain(lit);
    }
  });

  it("every number in the cleaned prose is a listed literal (no unknown or stale number)", () => {
    const found = [...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
    const known = new Set([...LITERALS.map((r) => r[0]), ...HYPOTHETICAL, ROUNDED[0], ...STRUCTURAL]);
    expect([...new Set(found)].filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });

  it("the old page override for theory item 2 and pitfall [2][0] is by index: those items keep their labels", () => {
    expect(subject.theory[2].points[0]).toBe("Illustrative accuracy after English fine-tuning: English 0.90, Hindi 0.82, Nepali 0.70.");
    expect(subject.theory[2].points[2]).toBe("Nepali keeps 0.70 / 0.90 = 0.7778 of English accuracy, Hindi 0.82 / 0.90 = 0.9111.");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u7-2-2.js"), "utf8");
    expect(body).not.toMatch(/units\/u7\/text/);
  });
});
