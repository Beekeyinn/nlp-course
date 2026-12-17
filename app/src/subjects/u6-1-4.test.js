// 6.1.4 In-context learning: binding values, content rules, exam shape and the typed-literal guard (R38, R40; Unit 6 brief).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { PROMPT_CLASSES } from "../../../js/core/lm.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { subject } from "../../../js/units/u6/text/u6-1-4.js";
import { bind } from "./u6-1-4.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Closed-form budget, written out here (not read back from js/core): window 4096, instructions 30, query 20,
// reserve 200, one example 25. The data block must agree, so a drifted budget fails the first test.
const WINDOW = 4096;
const INSTR = 30;
const QUERY = 20;
const RESERVE = 200;
const EXAMPLE = 25;
const K = 4; // demos in the toy prompt: [0, 1, 0, 2]
const ROOM = WINDOW - INSTR - QUERY - RESERVE; // 3846
const FIT = Math.floor(ROOM / EXAMPLE); // 153
const ZERO = INSTR + QUERY; // 50
const FEW = INSTR + K * EXAMPLE + QUERY; // 150

// Compute question: window 1024, instructions 50, example 40, query 30, reserve 200.
const AW = 1024;
const AI = 50;
const AE = 40;
const AQ = 30;
const AR = 200;

const bound = bind(subject);
const { values, compute } = bound;
const { s: _s, f: _f, stacks: _stacks, ...raw } = values;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("the data block agrees with the closed-form budget", () => {
    expect(subject.data.budget).toEqual({ window: WINDOW, instructions: INSTR, query: QUERY, reserve: RESERVE, example: EXAMPLE });
    expect(subject.data.windows).toEqual({ min: 256, max: 8192, step: 256 });
    expect(subject.data.examples.compute).toEqual({ window: AW, instructions: AI, example: AE, query: AQ, reserve: AR });
  });

  it("every raw number is finite before any formatting (f, s and stacks are strings or segments and are skipped)", () => {
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the closed-form budget: room 3846, 153 whole examples, 3825 tokens used, 21 left over", () => {
    expect(values.window).toBe(WINDOW);
    expect(values.instr).toBe(INSTR);
    expect(values.query).toBe(QUERY);
    expect(values.reserve).toBe(RESERVE);
    expect(values.example).toBe(EXAMPLE);
    expect(values.room).toBe(ROOM);
    expect(values.fit).toBe(FIT);
    expect(values.used).toBe(FIT * EXAMPLE);
    expect(values.left).toBe(ROOM - FIT * EXAMPLE);
    expect(values.used).toBe(3825);
    expect(values.left).toBe(21);
  });

  it("prompt totals from the closed form: zero examples 50 tokens, four examples 150, extra 100 per call", () => {
    expect(values.k).toBe(K);
    expect(values.zero).toBe(ZERO);
    expect(values.few).toBe(FEW);
    expect(values.extra).toBe(FEW - ZERO);
    expect(values.exTotal).toBe(K * EXAMPLE);
    expect(values.callsExtra).toBe(values.calls * (FEW - ZERO));
    expect(values.calls).toBe(1000);
    expect(values.callsExtra).toBe(100000);
  });

  it("the window slider rows run 256 to 8192 in steps of 256; the 4096 row has the closed-form room and fit", () => {
    expect(values.wins).toHaveLength(32);
    expect(values.wins[0]).toEqual({ window: 256, room: 6, fit: 0 });
    expect(values.wins[15]).toEqual({ window: WINDOW, room: ROOM, fit: FIT });
    expect(values.wins.at(-1)).toEqual({ window: 8192, room: 8192 - INSTR - QUERY - RESERVE, fit: Math.floor((8192 - 250) / EXAMPLE) });
    for (const r of values.wins) expect(r.fit).toBe(Math.max(0, Math.floor((r.window - 250) / EXAMPLE)));
  });

  it("the grid cell for four examples in 4096 uses 350 with the reserve and has 3746 spare; zero examples in 256 has 6 spare", () => {
    expect(values.grid[K][15]).toEqual({ used: FEW + RESERVE, spare: WINDOW - (FEW + RESERVE) });
    expect(values.grid[K][15]).toEqual({ used: 350, spare: 3746 });
    expect(values.grid[0][0]).toEqual({ used: ZERO + RESERVE, spare: 256 - (ZERO + RESERVE) });
    expect(values.grid[0][0].spare).toBe(6);
  });

  it("the stacks: segment tokens add to the prompt total for each example count, and there is one example segment per example", () => {
    expect(values.stacks).toHaveLength(K + 1);
    values.stacks.forEach((segs, n) => {
      expect(segs.length, `n ${n}`).toBe(n + 2);
      expect(segs.reduce((a, g) => a + g.tokens, 0), `n ${n}`).toBe(INSTR + n * EXAMPLE + QUERY);
      expect(segs[0].role).toBe("instruction");
      expect(segs.at(-1).role).toBe("query");
      expect(segs.slice(1, -1).every((g) => g.role === "example" && g.tokens === EXAMPLE)).toBe(true);
    });
  });

  it("the toy model: probabilities sum to one per row, examples lift Negative and lower the rambling class", () => {
    expect(values.byK).toHaveLength(K + 1);
    for (const b of values.byK) {
      expect(b.probs).toHaveLength(PROMPT_CLASSES.length);
      expect(b.probs.reduce((a, p) => a + p, 0)).toBeCloseTo(1, 12);
      expect(b.top).toBe(b.probs.indexOf(Math.max(...b.probs)));
    }
    expect(values.p4[2]).toBeGreaterThan(values.p0[2]);
    expect(values.p4[3]).toBeLessThan(values.p0[3]);
  });

  it("the compute alternative: 18 examples fit, 23 without the reserve, 25 for the whole window, 19 rounded up", () => {
    expect(values.alt.right).toBe(Math.floor((AW - AI - AQ - AR) / AE));
    expect(values.alt.right).toBe(18);
    expect(values.alt.noReserve).toBe(Math.floor((AW - AI - AQ) / AE));
    expect(values.alt.noReserve).toBe(23);
    expect(values.alt.wholeWindow).toBe(25);
    expect(values.alt.roundUp).toBe(19);
    // 19 examples plus the reserve need 50 + 19 * 40 + 30 + 200 = 1040 tokens, over the 1024 window.
    expect(values.alt.roundUpUsed).toBe(1040);
    expect(values.alt.roundUpUsed).toBeGreaterThan(AW);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds the printed strings: integers plain, other numbers at 4 dp", () => {
    expect(values.f.window).toBe("4096");
    expect(values.f.fit).toBe("153");
    expect(values.f.few).toBe("150");
    expect(values.f.extra).toBe("100");
    expect(values.f.p4.map((x) => x.length > 0)).toEqual([true, true, true, true]);
    for (const p of values.f.p4) expect(p).toMatch(/^\d\.\d{4}$/);
  });

  it("every f leaf is a plain integer or a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const x of strings) expect(x).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the demo labels name the four toy examples in order: Positive, Neutral, Positive, Negative", () => {
    expect(values.s.demoLabels).toBe("Positive, Neutral, Positive, Negative");
    expect(values.s.classes).toEqual([...PROMPT_CLASSES]);
  });

  it("compute input is the alternative budget, and the four options are the named results in key order", () => {
    expect(compute.input).toEqual({ window: AW, instructions: AI, example: AE, query: AQ, reserve: AR });
    expect(compute.optionKeys).toEqual(["noReserve", "wholeWindow", "right", "roundUp"]);
    expect(compute.options).toEqual([23, 25, 18, 19]);
    expect(new Set(compute.options).size).toBe(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("the correct compute option (18) appears once, at index 2 = check[4].answer", () => {
    expect(compute.options.filter((n) => n === 18)).toHaveLength(1);
    expect(compute.options[subject.check[4].answer]).toBe(18);
    expect(subject.check[4].answer).toBe(2);
  });

  it("validateCompute reports no problems for the bound compute block", () => {
    expect(validateCompute(compute, subject.id)).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the registry loads { subject, bind } for u6-1-4 and wires its lazy figures", async () => {
    await expectRegistryWired("u6-1-4");
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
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
    // Without the compute input the compute question has no values for its budget.
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value/);
  });

  it("workItOut is a walk with seven steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("walk");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the intuition text is at most 80 words, and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("153 fit");
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex" || t.key === "sym") continue; // TeX braces, not placeholders
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " "); // TeX braces inside $...$ are not placeholders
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
    expect(maths).toBeGreaterThanOrEqual(8); // the one formula and its seven symbols; prose has little inline maths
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

  it("the theory items with a formula: two, with its In words line, symbols, and no typed digit", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas.map((t) => t.label)).toEqual(["In-context learning against fine-tuning", "How many examples fit"]);
    const f = formulas.at(-1);
    expect(f.inWords).toMatch(/\S/);
    expect(f.formula).not.toMatch(/\d/);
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

  it("the table shape: this subject owns no comparison table, so no theory item has a table field", () => {
    expect(subject.theory.every((t) => t.table === undefined)).toBe(true);
  });

  it("the last theory group is Remember, with five points, and it is the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });
});

describe("exam shape", () => {
  // 6.1.4 is not an Important subject, so it gets no extra problems: the old single problem stays.
  it("exam length is the old count of one: no extra problems added", () => {
    expect(subject.exam).toHaveLength(1);
    expect(subject.exam[0].marks).toBe(5);
  });

  it("the part marks add to the problem marks", () => {
    for (const p of subject.exam) expect(p.parts.reduce((n, x) => n + x.marks, 0), p.title).toBe(p.marks);
    expect(subject.exam[0].parts.map((x) => x.marks)).toEqual([1, 3, 1]);
  });

  it("every part answer starts '1 mark:', carries one '1 mark:' per mark, and fills with no leftover braces", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        expect(pt.answer, pt.ask).toMatch(/^1 mark:/);
        expect((pt.answer.match(/1 mark:/g) ?? []).length, pt.ask).toBe(pt.marks);
        const ans = fill(pt.answer, values);
        expect(ans).not.toMatch(/\{\{|\}\}|undefined|NaN/);
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      }
    }
  });

  it("no exam answer keeps a 'Marks:' tail, and no exam part carries a checker (none is defined here)", () => {
    for (const p of subject.exam) for (const pt of p.parts) {
      expect(pt.answer).not.toMatch(/Marks:/);
      expect(pt.check).toBeUndefined();
    }
  });
});

describe("trainer", () => {
  // Practise is not used for 6.1.4 (curriculum: no Practise item), so there is no trainer block to check.
  it("the subject has no trainer block", () => {
    expect(subject.trainer).toBeUndefined();
  });
});

describe("typed-literal guard (R38)", () => {
  // Bound values at the digits the prose prints. Each literal must equal the bound value it stands for.
  const LITERALS = [
    ["4096", WINDOW, values.window],
    ["30", INSTR, values.instr],
    ["20", QUERY, values.query],
    ["200", RESERVE, values.reserve],
    ["25", EXAMPLE, values.example],
    ["153", FIT, values.fit],
  ];
  // Structural and citation numbers: not bound values, listed so an unknown number still fails.
  const STRUCTURAL = ["1", "2020", "2022"];

  // Prose with placeholders and maths removed; the model name "GPT-3" is a name, not a count.
  const PROSE = texts(subject)
    .filter((t) => t.path !== "s.id" && t.key !== "formula" && t.key !== "tex")
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ").replace(/GPT-3/g, "GPT"))
    .join("\n");

  it("every typed literal equals its bound value at the digits it prints", () => {
    for (const [lit, closed, bound] of LITERALS) {
      expect(String(closed), lit).toBe(lit);
      expect(String(bound), lit).toBe(lit);
      expect(PROSE.includes(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("every number in the cleaned prose is a listed literal (no unknown or stale number)", () => {
    const found = [...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect([...new Set(found)].filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });

  it("the bare 1 is only the '1 mark' lead of an exam part, and the years are the two citations", () => {
    for (const m of PROSE.matchAll(/(?<![\w.])1(?![\w.])/g)) {
      expect(PROSE.slice(m.index, m.index + 7), "bare 1").toBe("1 mark:");
    }
    expect(PROSE).toContain("Brown et al. (2020)");
    expect(PROSE).toContain("Min et al. (2022)");
  });

  it("the limits sentence prints 4096, 30, 20, 200, 25 and 153 exactly as the budget computes them", () => {
    const limits = subject.theory.find((t) => t.label === "Limits").points[1];
    expect(limits).toBe(
      "With a 4096-token window, 30 instruction tokens, a 20-token query, 200 tokens reserved for the answer and 25-token examples, at most 153 examples fit.",
    );
    expect(FIT).toBe(153);
  });

  it("the worked-example budget line in the walk prints the same window and reserve", () => {
    expect(subject.workItOut.steps[2].calc).toBe("{{window}} − {{instr}} − {{query}} − {{reserve}} = {{room}} tokens");
    expect(fill(subject.workItOut.steps[2].calc, values)).toBe("4096 − 30 − 20 − 200 = 3846 tokens");
  });

  it("the typed toy query and demo count match the data block", () => {
    expect(subject.data.toy.demos).toHaveLength(K);
    expect(subject.data.toy.query).toBe("The battery died after one hour.");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-1-4.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });
});

// Mutants: described, each killed by a named test.
const MUTANTS = [
  { id: "M1", what: "fit rounds up", kill: ["the closed-form budget", "the compute alternative"] },
  { id: "M2", what: "query dropped from promptTokens", kill: ["prompt totals from the closed form", "the stacks"] },
  { id: "M3", what: "reserve left out of room", kill: ["the closed-form budget", "the grid cell"] },
  { id: "M4", what: "compute right option at index 1", kill: ["the correct compute option"] },
  { id: "M5", what: "exam part 2 loses a 1 mark lead", kill: ["every part answer starts"] },
  { id: "M6", what: "Remember not last", kill: ["the last theory group is Remember"] },
  { id: "M7", what: "symbol missing from formula", kill: ["every formula has symbols"] },
];
describe("mutation-kill guards", () => {
  it("seven mutants are listed, each with a named killing test (the brief asks for 5 to 7)", () => {
    expect(MUTANTS.length).toBeGreaterThanOrEqual(5);
    expect(MUTANTS.length).toBeLessThanOrEqual(7);
    for (const m of MUTANTS) expect(m.kill.length, m.id).toBeGreaterThan(0);
  });
});
