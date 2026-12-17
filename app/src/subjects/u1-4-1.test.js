// 1.4.1 semantics and pragmatics (walk subject, counting only): binding values, content rules, compute question and typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u1/text/u1-4-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, refHits } from "../../../tests/lib/patterns.js";
import { bind } from "./u1-4-1.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference, plain arithmetic: a shared reading needs one book, a book-each reading needs one per student.
const booksShared = () => 1;
const booksEach = (n) => n;
const SENT = "Every student read a book";

// Every string the app fills or renders, with its path. figure is an author note; data is raw input (none here).

const bound = bind(subject);
const { values, compute } = bound;
const CHECK = subject.check;
const COMPUTE_IDX = CHECK.findIndex((q) => q.compute === true);
const correctCount = (n) => booksEach(n) - booksShared();

describe("bind(subject): raw values", () => {
  it("is callable with the loaded subject and returns values and compute", () => {
    expect(() => bind(subject)).not.toThrow();
    expect(Object.keys(bound).sort()).toEqual(["compute", "values"]);
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThanOrEqual(10);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("worked class of 3 students: words 5, readings 2, shared 1, each 3, extra 2", () => {
    expect(values.students).toBe(3);
    expect(values.words).toBe(SENT.split(" ").length);
    expect(values.words).toBe(5);
    expect(values.readings).toBe(2);
    expect(values.shared).toBe(booksShared());
    expect(values.each).toBe(booksEach(3));
    expect(values.extra).toBe(correctCount(3));
    expect(values.extra).toBe(2);
  });

  it("alternative example (5 students): once 1, right 4, each 5, plus 6, each matching the independent count", () => {
    expect(values.alt.once).toBe(booksShared());
    expect(values.alt.right).toBe(correctCount(5));
    expect(values.alt.right).toBe(4);
    expect(values.alt.each).toBe(booksEach(5));
    expect(values.alt.plus).toBe(booksEach(5) + booksShared());
  });

  it("the display strings: sentence and comma-separated word list", () => {
    expect(values.s.sentence).toBe(SENT);
    expect(values.s.words).toBe("Every, student, read, a, book");
    expect(values.s.words.split(", ")).toHaveLength(values.words);
  });

  it("the only string leaves are the two display strings; every other leaf is a number", () => {
    expect(strLeaves(values)).toEqual([SENT, "Every, student, read, a, book"]);
    expect(rawLeaves(values).length).toBe(10);
  });
});

describe("bind(subject): compute question", () => {
  it("compute input is 5 students and differs from the worked example", () => {
    expect(compute.input).toEqual({ students: 5 });
    expect(compute.input.students).not.toBe(values.students);
  });

  it("exactly one compute question in check", () => {
    expect(CHECK.filter((q) => q.compute === true)).toHaveLength(1);
    expect(COMPUTE_IDX).toBe(4);
  });

  it("compute options: 4 finite numbers, distinct at 4 decimals, sorted ascending", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    expect(compute.options).toEqual([...compute.options].sort((a, b) => a - b));
  });

  it("the correct value recomputed from compute.input appears once, at index equal to check answer", () => {
    const want = correctCount(compute.input.students);
    expect(want).toBe(4);
    expect(compute.options.filter((n) => n === want)).toHaveLength(1);
    expect(compute.options[CHECK[COMPUTE_IDX].answer]).toBe(want);
    expect(CHECK[COMPUTE_IDX].answer).toBe(1);
  });

  it("the three mistakes match their named causes: shared count, whole book-each total, and the sum", () => {
    const n = compute.input.students;
    expect(compute.options).toEqual([booksShared(), correctCount(n), booksEach(n), booksEach(n) + booksShared()].sort((a, b) => a - b));
  });

  it("compute options pass checkAnswer with the true count and reject a wrong one", () => {
    const want = [correctCount(compute.input.students)];
    expect(checkAnswer([compute.options[CHECK[COMPUTE_IDX].answer]], want).ok).toBe(true);
    expect(checkAnswer([compute.options[0]], want).ok).toBe(false);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("validateLegacy reports no problems", () => {
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("check has five questions, exact compute flags, and the expected answers", () => {
    expect(CHECK).toHaveLength(5);
    expect(CHECK.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(CHECK.map((q) => q.answer)).toEqual([1, 2, 3, 0, 1]);
  });

  it("each check question has 4 options and 4 why entries; no 'all of the above'", () => {
    for (const [i, q] of CHECK.entries()) {
      expect(q.options, `q${i}`).toHaveLength(4);
      expect(q.why, `q${i}`).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is not the strictly longest by more than 25%", () => {
    for (const [i, q] of CHECK.entries()) {
      const correct = q.options[q.answer].length;
      const others = q.options.filter((_, j) => j !== q.answer).map((o) => o.length);
      expect(correct / Math.max(...others), `q${i} correct ${correct} vs ${others}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("every check question fills against the bound values (compute question with its input)", () => {
    CHECK.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `q${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `q${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `q${i} option`).not.toThrow();
    });
  });

  it("without the compute input, the compute question throws (the input is required)", () => {
    expect(() => fill(CHECK[COMPUTE_IDX].q, values)).toThrow(/missing value/);
  });

  it("the compute explanation uses the alternative numbers: 5 students, 1 shared, 4 more", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(CHECK[COMPUTE_IDX].why[1], vals)).toContain("5 books");
    expect(fill(CHECK[COMPUTE_IDX].why[1], vals)).toContain("1");
    expect(fill(CHECK[COMPUTE_IDX].why[1], vals)).toContain("4 more");
    expect(fill(CHECK[COMPUTE_IDX].why[0], vals)).toContain("1 is the number of books");
    expect(fill(CHECK[COMPUTE_IDX].why[2], vals)).toContain("5 is the whole book-each total");
    expect(fill(CHECK[COMPUTE_IDX].why[3], vals)).toContain("6 adds");
  });

  it("workItOut: walk kind, four steps, each step has label, calc and why", () => {
    expect(subject.workItOut.kind).toBe("walk");
    expect(subject.workItOut.steps).toHaveLength(4);
    for (const st of subject.workItOut.steps) {
      expect(st.label.length).toBeGreaterThan(3);
      expect(st.calc.length).toBeGreaterThan(3);
      expect(st.why.length).toBeGreaterThan(3);
    }
  });

  it("workItOut calc strings fill to the exact printed numbers (every placeholder is present)", () => {
    const calcs = subject.workItOut.steps.map((st) => fill(st.calc, values));
    expect(calcs).toEqual([
      "Every student read a book\n3 students are in the class\nKind of ambiguity: scope",
      "all 3 students read the same book\nbooks needed: 1",
      "every student read a different book\nbooks needed: 3",
      "3 − 1 = 2 more books in reading 2",
    ]);
  });

  it("the compute question fills with the 5-student input in its stem", () => {
    expect(fill(CHECK[COMPUTE_IDX].q, { ...values, input: compute.input })).toContain("all 5 students read the same book");
  });

  it("seeIt has five captions", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values with no leftover braces or NaN", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN|\bnull\b/);
      if (t.key !== "formula") expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/); // a formula may close two groups with }}
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode = false) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    let maths = 0;
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      if (t.key === "formula") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBe(4 + symbolCount(subject)); // 4 formula blocks (1 theory, 3 in Work it out steps) and the Theory symbols; the prose uses no TeX
  });

  it("no exam or trainer in this subject (walk only)", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
    expect(subject.data).toBeUndefined();
  });
});

// Typed-literal guard (R38): the text has no typed numbers outside {{}} placeholders, so none can go stale.
describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");

  it("no digit run in any prose string outside a placeholder, except reading ordinals (Reading 1, reading 2)", () => {
    // s.id is metadata; "Reading N" names the reading, not a count.
    const found = prose
      .filter((t) => t.path !== "s.id")
      .map((t) => ({ path: t.path, key: t.key, s: bare(t.s).replace(/[Rr]eading \d/g, " ") }))
      .flatMap((t) => (t.s.match(/\d+(?:\.\d+)?/g) ?? []).filter((d) => (t.key !== "formula" && t.key !== "inWords") || d.length > 1).map((d) => `${t.path}:${d}`)); // a formula and its In words line may hold a single digit
    expect(found).toEqual([]);
  });

  it("numeric words the text uses match the bound counts: one shared book, the 3-student class", () => {
    const joined = prose.map((t) => t.s).join("\n");
    expect(joined).toContain("one shared book");
    expect(joined).toContain("{{students}} students");
    expect(values.shared).toBe(1);
    expect(values.students).toBe(3);
  });

  it("wording claims: the implicature cancel and entailment-one-way lines are the true versions", () => {
    const joined = prose.map((t) => t.s).join("\n");
    expect(joined).toContain("Implicatures can be cancelled; entailments cannot.");
    expect(joined).toMatch(/Entailment goes one way/);
    expect(joined).not.toMatch(/entailments? can be cancelled/i);
  });
});

describe("forbidden wording and raw TeX (R40 and class-material rule)", () => {
  it("no slide, lecture, class-material or sample-exam reference in any visible string", () => {
    const hits = texts(subject).flatMap((t) => refHits(fill(t.s, { ...values, input: compute.input })).map((h) => `${t.path}: ${h}`));
    expect(hits).toEqual([]);
  });

  it("no raw TeX in any visible string", () => {
    // Maths is stripped first: a Theory symbol is $...$ by design and a formula is TeX by design.
    const visible = texts(subject)
      .filter((t) => t.key !== "formula")
      .map((t) => ({ path: t.path, s: fill(t.s, /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values).replace(/\$[^$]*\$/g, " ") }));
    expect(visible.filter((x) => RAW_TEX.test(x.s)).map((x) => x.path)).toEqual([]);
  });
});

describe("wiring rules", () => {
  it("the bind module imports nothing and never the text module", () => {
    const body = src("app/src/subjects/u1-4-1.js");
    expect(body).not.toMatch(/^import\s/m);
    expect(body).not.toMatch(/units\/u1\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-4-1.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u1-4-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-4-1");
  });

  it("migrated.js lists u1-4-1", () => {
    expect(src("js/units/migrated.js")).toMatch(/"u1-4-1"/);
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
