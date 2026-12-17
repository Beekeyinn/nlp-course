// 7.1.2: binding, content, compute checks, typed-literal guard (R38).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u7/text/u7-1-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { bind } from "./u7-1-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;

// Closed forms, written here and not read back from core or bind.
const STARTS = [0.1, 0.2, 0, 3.1, 0.4, 0];
const ENDS = [0, 0.1, 0, 0.5, 2.2, 0.3];

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(100);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("span: 21 legal of 36 pairs, best 8849 metres 3.1 + 2.2 = 5.3", () => {
    expect(values.legalCount).toBe(21);
    expect(values.pairCount).toBe(36);
    expect(values.illegalCount).toBe(15);
    expect(values.best.i).toBe(3);
    expect(values.best.j).toBe(4);
    expect(values.best.score).toBeCloseTo(STARTS[3] + ENDS[4], 12);
    expect(values.s.bestSpan).toBe("8849 metres");
  });

  it("grid: null below the diagonal, start plus end on and above it", () => {
    values.grid.forEach((row, i) =>
      row.forEach((x, j) => {
        if (j < i) expect(x).toBeNull();
        else expect(x).toBeCloseTo(STARTS[i] + ENDS[j], 12);
      }),
    );
    expect(values.m.grid[4][3]).toBe("n/a");
    expect(values.m.grid[3][4]).toBe("5.3");
  });

  it("named pair: 8849 alone 3.6, metres alone 2.6, reversed pair 0.9", () => {
    expect(values.pair.aa).toBeCloseTo(3.6, 12);
    expect(values.pair.bb).toBeCloseTo(2.6, 12);
    expect(values.pair.ba).toBeCloseTo(0.9, 12);
  });

  it("match: Everest against Mount Everest gives P 1, R 0.5, F1 0.6667, EM 0", () => {
    expect(values.match.common).toBe(1);
    expect(values.match.precision).toBe(1);
    expect(values.match.recall).toBe(0.5);
    expect(values.match.f1).toBeCloseTo(2 / 3, 12);
    expect(values.match.em).toBe(0);
    expect(n.match.f1).toBe("0.6667");
    expect(n.sumPR).toBe("1.5");
  });

  it("guess table: 16 subsets, pair count equals shared words, the whole gold phrase is EM 1", () => {
    expect(values.guess.table).toHaveLength(16);
    for (const row of values.guess.table) expect(row.matches).toHaveLength(row.match.common);
    const whole = values.guess.table.find((r) => r.pred === "Mount Everest");
    expect(whole.match.em).toBe(1);
    expect(whole.match.f1).toBe(1);
    const the = values.guess.table.find((r) => r.pred === "highest Mount Everest");
    expect(the.match.em).toBe(0);
    expect(the.match.f1).toBeCloseTo(0.8, 12);
    expect(values.guess.table[0].match.f1).toBe(0);
  });

  it("text strings: starts and ends print trimmed", () => {
    expect(values.m.starts).toBe("[0.1, 0.2, 0, 3.1, 0.4, 0]");
    expect(values.m.ends).toBe("[0, 0.1, 0, 0.5, 2.2, 0.3]");
    expect(values.s.predNorm).toBe("everest");
    expect(values.s.goldNorm).toBe("mount everest");
  });

  it("f holds 4 dp strings with integers plain", () => {
    expect(f.match.f1).toBe("0.6667");
    expect(f.match.precision).toBe("1");
    expect(f.alt.f1).toBe("0.8000");
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("input is the Bagmati pair, not the worked example", () => {
    expect(compute.input).toEqual({ pred: "Bagmati river bank", gold: "Bagmati river" });
    expect(compute.input.pred).not.toBe(values.s.pred);
  });

  it("options are P 2/3, R 1, mean 5/6, F1 0.8, with the key at index 3", () => {
    expect(compute.options[0]).toBeCloseTo(2 / 3, 12);
    expect(compute.options[1]).toBe(1);
    expect(compute.options[2]).toBeCloseTo(5 / 6, 12);
    expect(compute.options[3]).toBeCloseTo(0.8, 12);
    expect(cq.answer).toBe(3);
    expect(cq.compute).toBe(true);
    expect(subject.check.filter((q) => q.compute)).toHaveLength(1);
  });

  it("every option prints distinct and the key's why prints 0.8000", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[3], { ...values, input: compute.input })).toContain("0.8000");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "7.1.2")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("answers vary: 1, 2, 3, 0, 1; no option says all of the above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every string fills against the bound values", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every maths segment renders through KaTeX and speaks without a backslash", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(t.s, true), t.path).not.toThrow();
        expect(speakTex(t.s), t.path).not.toMatch(/\\/);
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), p.text).not.toThrow();
      }
    }
  });

  it("no source wording on any visible string", () => {
    for (const t of texts(subject)) expect(t.s, t.path).not.toMatch(SLIDE_REF);
  });
});

describe("theory: symbols, table, Remember", () => {
  it("both formulas have symbols and inWords", () => {
    const withFormula = subject.theory.filter((t) => t.formula !== undefined);
    expect(withFormula).toHaveLength(2);
    for (const t of withFormula) {
      expect(t.symbols.length).toBeGreaterThan(3);
      expect(t.inWords).toBeTruthy();
    }
  });

  it("one table with 4 columns and 5 rows, and its points hold no placeholder", () => {
    const tables = subject.theory.filter((t) => t.table);
    expect(tables.map((t) => t.label)).toEqual(["Three kinds of question answering compared"]);
    expect(tables[0].table.cols).toHaveLength(4);
    expect(tables[0].table.rows).toHaveLength(5);
    expect(tables[0].points.join(" ")).not.toMatch(/\{\{/);
  });

  it("Remember is last, five points, no placeholder", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
  });

  it("the old items keep their order: the first five labels are unchanged", () => {
    expect(subject.theory.slice(0, 5).map((t) => t.label)).toEqual([
      "Three kinds of question answering",
      "Extractive QA scores spans",
      "Scoring an answer",
      "Answering from retrieved context",
      "Why QA is hard",
    ]);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");

  it("span item: 8849, 3.1, 2.2 and 5.3 are the data and the best score", () => {
    const text = pts("Extractive QA scores spans");
    expect(text).toContain(`token ${values.pair.a} has start score ${n.peak.start.score}`);
    expect(text).toContain(`${values.pair.b} has end score ${n.peak.end.score}`);
    expect(text).toContain(`${values.s.bestSpan} scores ${n.peak.start.score} + ${n.peak.end.score} = ${n.best.score}`);
    expect(subject.data.span).toEqual({ startScore: STARTS[3], endScore: ENDS[4] });
  });

  it("scoring item: 1/1, 1/2, 1, 0.5, 1.5, 0.6667 and EM 0 are the match", () => {
    const text = pts("Scoring an answer");
    expect(text).toContain(`precision ${values.match.common}/${values.match.predLen} = ${n.match.precision}`);
    expect(text).toContain(`recall ${values.match.common}/${values.match.goldLen} = ${n.match.recall}`);
    expect(text).toContain(`F1 = 2 × ${n.match.precision} × ${n.match.recall} / ${n.sumPR} = ${n.match.f1}, while EM = ${values.match.em}`);
  });

  it("the old computed strings agree with the same values", () => {
    const c = subject.data.computed;
    expect(c["span.score"]).toBe(`${n.peak.start.score} + ${n.peak.end.score} = ${n.best.score}`);
    expect(c["match.f1"]).toBe(`2 * ${n.match.precision} * ${n.match.recall} / (${n.match.precision} + ${n.match.recall}) = ${n.match.f1}`);
  });
});

describe("registry and shape", () => {
  it("registry loads { subject, bind } for u7-1-2 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-1-2");
  });

  it("no exam and no trainer: 7.1.2 has no Important problems and no Practise", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("the one table has a caption, 4 columns, 5 rows, and every row fills all 4 cells", () => {
    const tables = subject.theory.filter((t) => t.table !== undefined);
    expect(tables).toHaveLength(1);
    const { caption, cols, rows } = tables[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(4);
    expect(rows).toHaveLength(5);
    for (const r of rows) expect(r).toHaveLength(cols.length);
  });
});

describe("formulas and symbols", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);

  it("each symbol's TeX appears in its formula; a comma pair is checked part by part", () => {
    for (const t of formulas()) {
      for (const s of t.symbols) {
        const tex = s.sym.slice(1, -1);
        // "i,\ j" and "n_{..},\ n_{..}" name two symbols; each part must be in the formula.
        for (const part of tex.split(/,\\ ?/).map((p) => p.trim())) {
          expect(t.formula.includes(part), `${t.label}: ${part} is not in the formula`).toBe(true);
        }
      }
    }
  });

  it("every symbol has a meaning of at most 20 words", () => {
    for (const t of formulas()) {
      for (const s of t.symbols) {
        const words = s.means.trim().split(/\s+/).length;
        expect(words, s.means).toBeLessThanOrEqual(20);
        expect(words, s.means).toBeGreaterThan(0);
      }
    }
  });
});

describe("data drives the bound output", () => {
  it("a changed reader score moves the best span sum and the printed score", () => {
    const d = structuredClone(subject);
    d.data.qa.starts[3] = 3.0;
    d.data.span.startScore = 3.0; // bind() rejects data.span that no longer matches the best scores
    const b = bind(d);
    expect(b.values.best.score).toBeCloseTo(5.2, 12);
    expect(b.values.n.best.score).toBe("5.2");
    expect(b.values.pair.as).toBe(3);
    expect(b.values.s.bestSpan).toBe("8849 metres");
  });

  it("a changed gold answer in data moves the compute options and the key", () => {
    const d = structuredClone(subject);
    d.data.altMatch = { pred: "Bagmati river", gold: "Bagmati river bank" }; // P 1, R 2/3, F1 0.8
    const b = bind(d);
    expect(b.compute.input).toEqual({ pred: "Bagmati river", gold: "Bagmati river bank" });
    expect(b.compute.options[0]).toBe(1);
    expect(b.compute.options[3]).toBeCloseTo(0.8, 12);
    expect(b.compute.options).not.toEqual(compute.options);
  });

  it("the Intuition text prints the bound best sum, F1 and exact match in place", () => {
    const text = fill(subject.intuition.text, values);
    expect(text).toContain("start 8849 and end metres give 5.3");
    expect(text).toContain("shares 1 word, so token F1 is 0.6667 while exact match is 0");
  });
});

describe("typed-literal guard over all prose (research section 9)", () => {
  // Closed forms written here, then compared with the bound value that each typed digit stands for.
  const LITERALS = [
    ["8849", "8849", values.s.bestStart],
    ["3.1", String(3.1), String(values.pair.as)],
    ["2.2", String(2.2), String(values.pair.be)],
    ["5.3", "5.3", values.n.best.score],
    ["1", "1", String(values.match.precision)],
    ["0.5", String(1 / 2), String(values.match.recall)],
    ["1.5", String(1 + 1 / 2), String(values.sumPR)],
    ["0.6667", (2 / 3).toFixed(4), values.f.match.f1],
    ["0", "0", String(values.match.em)],
  ];
  // Structural: 1 and 2 in the 1/1 and 1/2 counts and the F1 formula's 2; 9 is the Unit 9 cross-reference.
  const STRUCTURAL = ["2", "9"];

  // All prose the app shows, with placeholders and inline maths removed.
  const PROSE = [
    ...subject.theory.flatMap((t) => [
      t.label,
      t.inWords ?? "",
      ...(t.points ?? []),
      ...(t.symbols ?? []).map((s) => s.means),
      ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text]),
    ]),
    subject.intuition.text,
    ...subject.workItOut.steps.flatMap((s) => [s.label, s.calc, s.why]),
    ...subject.seeIt.steps.map((s) => s.caption),
    ...subject.check.flatMap((q) => [q.q, ...q.options, ...q.why]),
  ]
    .join("\n")
    .replace(/\{\{[^}]*\}\}/g, "#")
    .replace(/\$[^$]*\$/g, " ");

  it("every typed literal equals its bound value at the digits it prints, and appears in the prose", () => {
    const found = new Set([...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]));
    for (const [lit, closed, bound] of LITERALS) {
      expect(closed, lit).toBe(lit);
      expect(bound, lit).toBe(lit);
      expect(found.has(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("every number in the prose is a listed literal or a structural number (no stale digit)", () => {
    const found = [...new Set([...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]))];
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });
});

describe("no source wording, no raw TeX, every filled string", () => {
  it("SLIDE_REF, EXAM_REF find nothing in the subject or its bound values", () => {
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no raw TeX outside $...$: no backslash, caret, underscore or lone dollar left in prose", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      const plain = t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(plain, t.path).not.toMatch(/\$/);
    }
  });
});
