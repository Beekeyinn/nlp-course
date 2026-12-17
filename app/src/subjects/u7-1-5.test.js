// 7.1.5: binding, content, compute checks, typed-literal guard (R38).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { jointGoalAccuracy, slotAccuracy } from "../../../js/core/applications.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u7/text/u7-1-5.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { bind } from "./u7-1-5.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;

// Closed forms, written here and not read back from core or bind.
const SLOTS = 3;
const CORRECT = [3, 3, 2, 1]; // slots right in each of the four turns
const T = true;
const F = false;

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(25);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("slots: 9 of 12 slots right gives slot accuracy 0.75; turns 1 and 2 are full, so 2 of 4 gives joint goal 0.5", () => {
    expect(values.slots).toBe(SLOTS);
    expect(values.turns).toBe(4);
    expect(values.correct).toEqual(CORRECT);
    expect(values.right).toBe(9);
    expect(values.cells).toBe(12);
    expect(values.wrong).toBe(3);
    expect(values.full).toBe(2);
    expect(values.fullTurns).toEqual([1, 2]);
    expect(values.slot).toBeCloseTo(0.75, 12);
    expect(values.joint).toBeCloseTo(0.5, 12);
    expect(values.mean).toBeCloseTo(2.25, 12);
    expect(values.error).toBeCloseTo(0.25, 12);
  });

  it("grid: one row per turn, true for the first right slots of that turn", () => {
    expect(values.grid).toEqual([
      [T, T, T],
      [T, T, T],
      [T, T, F],
      [T, F, F],
    ]);
  });

  it("printed values: 0.75 and 0.5 at trimmed and 4 dp, integers plain", () => {
    expect(n.slot).toBe("0.75");
    expect(n.joint).toBe("0.5");
    expect(f.slot).toBe("0.7500");
    expect(f.joint).toBe("0.5000");
    expect(f.right).toBe("9");
    expect(f.cells).toBe("12");
  });

  it("strings: the full turns read 1 and 2, the slot pairs read in order", () => {
    expect(values.m.fullTurns).toBe("1 and 2");
    expect(values.m.slotPairs).toBe("price = cheap, food = Nepali, area = north");
  });

  it("joint goal accuracy never exceeds slot accuracy, for every per-turn count vector (4 turns, 3 slots)", () => {
    for (let a = 0; a <= SLOTS; a += 1)
      for (let b = 0; b <= SLOTS; b += 1)
        for (let c = 0; c <= SLOTS; c += 1)
          for (let d = 0; d <= SLOTS; d += 1) {
            const v = [a, b, c, d];
            const slot = slotAccuracy(v, SLOTS);
            const joint = jointGoalAccuracy(v, SLOTS);
            expect(joint, v.join(",")).toBeLessThanOrEqual(slot + 1e-12);
          }
  });

  it("compute alternative: 11 of 12 slots right gives 11/12, joint 3 of 4 gives 0.75, mean 2.75, error 1/12", () => {
    expect(compute.options[0]).toBeCloseTo(0.75, 12);
    expect(compute.options[1]).toBeCloseTo(11 / 12, 12);
    expect(compute.options[2]).toBeCloseTo(2.75, 12);
    expect(compute.options[3]).toBeCloseTo(1 / 12, 12);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("input is the alternative [3, 2, 3, 3], not the worked grid", () => {
    expect(compute.input).toEqual({ slots: 3, correct: "[3, 2, 3, 3]" });
    expect(compute.input.correct).not.toBe(`[${CORRECT.join(", ")}]`);
  });

  it("options are joint 0.75, slot 11/12, mean 2.75, error 1/12, with the key at index 1", () => {
    expect(cq.answer).toBe(1);
    expect(cq.compute).toBe(true);
    expect(subject.check.filter((q) => q.compute)).toHaveLength(1);
    expect(compute.optionKeys).toEqual(["jointGoal", "right", "meanPerTurn", "errorRate"]);
  });

  it("every option prints distinct, and the key's why prints 0.9167", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(new Set(shown).size).toBe(4);
    expect(shown).toEqual(["0.7500", "0.9167", "2.7500", "0.0833"]);
    const why = fill(cq.why[1], { ...values, input: compute.input });
    expect(why).toContain("11 slots are right out of 4 × 3 = 12");
    expect(why).toContain("= 0.9167");
  });

  it("labels are plain words over the input keys, and validateCompute passes", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "7.1.5")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("answers are 2, 0, 1, 3, 2; no option says all of the above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 1, 3, 2]);
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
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

  it("the intuition is at most 80 words", () => {
    expect(subject.intuition.text.trim().split(/\s+/).length).toBeLessThanOrEqual(80);
  });
});

describe("theory: symbols, table, Remember", () => {
  it("the one formula has symbols and inWords", () => {
    const withFormula = subject.theory.filter((t) => t.formula !== undefined);
    expect(withFormula).toHaveLength(1);
    for (const t of withFormula) {
      expect(t.symbols.length).toBeGreaterThan(3);
      expect(t.inWords).toBeTruthy();
    }
  });

  it("one table: 3 columns, 5 rows, every row fills all 3 cells, and its points hold no placeholder", () => {
    const tables = subject.theory.filter((t) => t.table);
    expect(tables.map((t) => t.label)).toEqual(["Task-oriented against open-domain dialogue"]);
    const { caption, cols, rows } = tables[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toEqual(["Feature", "Task-oriented", "Open-domain"]);
    expect(rows).toHaveLength(5);
    for (const r of rows) expect(r).toHaveLength(cols.length);
    expect(tables[0].points.join(" ")).not.toMatch(/\{\{/);
  });

  it("Remember is last, five points, no placeholder", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
  });

  it("the theory keeps its order", () => {
    expect(subject.theory.map((t) => t.label)).toEqual([
      "Two kinds of dialogue system",
      "The task-oriented pipeline",
      "Measuring slot tracking",
      "Open-domain and LLM assistants",
      "Task-oriented against open-domain dialogue",
      "Remember",
    ]);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");

  it("the ELIZA item: 1966 is the published year in data", () => {
    expect(pts("Two kinds of dialogue system")).toContain(`ELIZA (${values.elizaYear})`);
    expect(subject.data.facts.elizaYear).toBe(1966);
  });

  it("the slot item: 3 slots, 4 turns, 3, 3, 2 and 1 right, 9/12 = 0.75", () => {
    const text = pts("Measuring slot tracking");
    expect(text).toContain(`With ${values.slots} slots and ${values.turns} turns, if 3, 3, 2 and 1 slots are correct`);
    expect(values.correct.join(", ")).toBe("3, 3, 2, 1");
    expect(text).toContain(`slot accuracy = ${values.right}/${values.cells} = ${n.slot}`);
  });

  it("the joint item: 2/4 = 0.5, and the pitfall's 0.5 against 0.75", () => {
    const text = pts("Measuring slot tracking");
    expect(text).toContain(`Joint goal accuracy = ${values.full}/${values.turns} = ${n.joint}`);
    const pitfall = subject.theory.find((t) => t.label === "Measuring slot tracking").pitfalls[0].text;
    expect(pitfall).toContain(`${n.joint} against ${n.slot} here`);
  });

  it("the old computed strings agree with the same values", () => {
    const c = subject.data.computed;
    expect(c.slotAccuracy).toBe(`(3 + 3 + 2 + 1) / (4 * 3) = ${n.slot}`);
    expect(c.jointGoalAccuracy).toBe(`turns with 3 of 3 correct = ${values.full}; ${values.full} / ${values.turns} = ${n.joint}`);
  });
});

describe("registry and shape", () => {
  it("registry loads { subject, bind } for u7-1-5 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-1-5");
  });

  it("no exam and no trainer: 7.1.5 has no Important problems and no Practise", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("seeIt has six captions and workItOut six steps, each with its parts", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const s of subject.seeIt.steps) expect(s.caption).toMatch(/\S/);
    expect(subject.workItOut.steps).toHaveLength(6);
    for (const s of subject.workItOut.steps) {
      expect(s.label).toMatch(/\S/);
      expect(s.calc).toMatch(/\S/);
      expect(s.why).toMatch(/\S/);
    }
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
  it("a changed dialogue slot value moves the printed slot pairs and the See-it caption", () => {
    const d = structuredClone(subject);
    d.data.dialog.slots[0].value = "budget";
    const b = bind(d);
    expect(b.values.m.slotPairs).toBe("price = budget, food = Nepali, area = north");
    const caption = fill(d.seeIt.steps[2].caption, b.values);
    expect(caption).toContain("price = budget");
    expect(caption).not.toContain("price = cheap");
  });

  it("a changed turn count moves the slot accuracy, the printed sum and the Intuition sentence", () => {
    const d = structuredClone(subject);
    d.data.turns.correctPerTurn[3] = 0;
    const b = bind(d);
    expect(b.values.right).toBe(8);
    expect(b.values.n.slot).toBe("0.6667");
    expect(b.values.n.joint).toBe("0.5");
    expect(fill(d.intuition.text, b.values)).toContain("8 of 12 gives 0.6667");
    expect(b.values.correct).not.toEqual(CORRECT);
  });

  it("a changed published year moves the printed fact in Check question 1", () => {
    const d = structuredClone(subject);
    d.data.facts.elizaYear = 1970;
    const b = bind(d);
    expect(fill(d.check[0].q, b.values)).toContain("published in 1970");
  });

  it("bind throws when the dialogue has a different slot count from the turns", () => {
    const d = structuredClone(subject);
    d.data.dialog.slots.pop();
    expect(() => bind(d)).toThrow(/dialog has 2 slots, turns say 3/);
  });

  it("bind throws when a turn has more right slots than there are slots", () => {
    const d = structuredClone(subject);
    d.data.turns.correctPerTurn[0] = 4;
    expect(() => bind(d)).toThrow(/every turn must have 0 to slots right/);
  });

  it("bind throws when the worked turns are not four, because the worked steps name four", () => {
    const d = structuredClone(subject);
    d.data.turns.correctPerTurn.push(3);
    expect(() => bind(d)).toThrow(/four turns/);
  });
});

describe("typed-literal guard over all prose (research section 9)", () => {
  // Closed forms written here, then compared with the bound value that each typed digit stands for.
  const LITERALS = [
    ["1966", String(values.elizaYear)],
    ["3", String(values.slots)],
    ["4", String(values.turns)],
    ["9", String(values.right)],
    ["12", String(values.cells)],
    ["2", String(values.full)],
    ["0.75", String(slotAccuracy(CORRECT, SLOTS))],
    ["0.5", String(jointGoalAccuracy(CORRECT, SLOTS))],
  ];
  // Structural: the turn numbers 1 to 4 that label the worked steps ("turn 1:" to "turn 4:"); checked below against the turn count.
  const STRUCTURAL = ["1", "2", "3", "4"];

  // All prose the app shows, with placeholders and inline maths removed.
  const PROSE = [
    ...subject.theory.flatMap((t) => [
      t.label,
      t.inWords ?? "",
      ...(t.points ?? []),
      ...(t.symbols ?? []).map((s) => s.means),
      ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text]),
      ...(t.table ? [t.table.caption, ...t.table.cols, ...t.table.rows.flat()] : []),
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
    for (const [lit, bound] of LITERALS) {
      expect(bound, lit).toBe(lit);
      expect(found.has(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("the typed list 3, 3, 2 and 1 is the bound per-turn array, with the turn labels matching the turn count", () => {
    expect(PROSE).toContain("if 3, 3, 2 and 1 slots are correct");
    expect(PROSE.match(/turn \d:/g)).toHaveLength(values.turns);
    expect(PROSE.match(/turn \d:/g).map((x) => x.slice(5, 6))).toEqual(["1", "2", "3", "4"]);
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
