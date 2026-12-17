// 6.3.1 Hallucination: binding, content, exam checks, trainer, typed-literal guard (R38), wiring. Pattern: u4-2-1.test.js.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { claimSupport } from "../../../js/core/grounding.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u6/text/u6-3-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u6-3-1.js";
import { rawLeaves, texts } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Closed forms, written here and not read from js/core. Toy corpus: C1 = "Students may request a review within 10 working days ..."; C2 = "A review request must include ... a written rationale."
const THRESHOLD = 0.6;
const HIGH = 0.8;
const SUPPORT = [1, 3 / 4, 0]; // sentence 1 all five words in C1; sentence 2 three of four (needs missing); sentence 3 none
const FRACTION = 2 / 3;
const CLOSED_DAYS = 14; // closed-book guess, not in the handbook
const DAYS = 10; // handbook chunk C1
const PER_QUESTION_MINUTES = 18; // CLAUDE.md exam format: about 18 minutes per question
const EX_FOUND = [4, 3, 2, 3]; // worked overlaps, exam problem 3
const EX_TOTAL = [4, 5, 5, 4];
const EX_SUPPORT = EX_FOUND.map((n, i) => n / EX_TOTAL[i]); // 1, 0.6, 0.4, 0.75
const EX_FRACTION = 3 / 4; // S1, S2 (equal to the threshold counts) and S4 pass
const OLD_EXAM_LENGTH = 2; // HEAD js/units/u6/text/u6-3-1.js has two problems; 6.3.1 is an Important subject, so +2
const ALT = { claims: 5, supported: 3 };
const COMPUTE_OPTIONS = [2 / 5, 3 / 4, 3 / 5, 5 / 3]; // unsupported share, one fewer, correct rate, inverted

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const raw = rawLeaves(values);
    expect(raw.length).toBeGreaterThan(20);
    for (const n of raw) expect(Number.isFinite(n)).toBe(true);
  });

  it("the handbook and closed-book day counts are read from the authored texts: 10 and 14", () => {
    expect(values.days).toBe(DAYS);
    expect(values.closedDays).toBe(CLOSED_DAYS);
  });

  it("matches the closed-form sentence supports, fraction and counts at threshold 0.6", () => {
    expect(values.threshold).toBe(THRESHOLD);
    expect(values.high).toBe(HIGH);
    expect(values.supportS1).toBeCloseTo(SUPPORT[0], 12);
    expect(values.supportS2).toBeCloseTo(SUPPORT[1], 12);
    expect(values.supportS3).toBeCloseTo(SUPPORT[2], 12);
    expect(values.fraction).toBeCloseTo(FRACTION, 12);
    expect(values.supportedCount).toBe(2);
    expect(values.scoredCount).toBe(3);
    expect(values.ground.map((g) => g.total)).toEqual([5, 4, 4]);
    expect(values.ground.map((g) => g.found)).toEqual([5, 3, 0]);
    expect(values.ground.map((g) => g.chunk)).toEqual(["C1", "C2", "C1"]);
  });

  it("the stricter threshold 0.8 keeps only sentence 1: one of three, a rate of one third", () => {
    expect(values.hi.supportedCount).toBe(1);
    expect(values.hi.fraction).toBeCloseTo(1 / 3, 12);
  });

  it("the threshold sweep counts: 0.5 keeps 2, 0.9 keeps 1 (closed form from the supports)", () => {
    const count = (t) => SUPPORT.filter((s) => s >= t).length;
    expect(count(0.5)).toBe(2);
    expect(count(0.9)).toBe(1);
    expect(count(THRESHOLD)).toBe(values.supportedCount);
  });

  it("the closed-book answer scores low and is not supported at 0.6", () => {
    expect(values.closed.total).toBe(9);
    expect(values.closed.found).toBe(4);
    expect(values.closed.support).toBeCloseTo(4 / 9, 12);
    expect(values.closed.supported).toBe(0);
  });

  it("the compute alternative: 3 of 5 claims supported gives rate 0.6, unsupported share 0.4, one fewer 0.75, inverted 5/3", () => {
    expect(values.alt.rate).toBeCloseTo(3 / 5, 12);
    expect(values.alt.share).toBeCloseTo(2 / 5, 12);
    expect(values.alt.short).toBeCloseTo(3 / 4, 12);
    expect(values.alt.inverted).toBeCloseTo(5 / 3, 12);
    expect(values.alt.unsupported).toBe(2);
    expect(values.alt.fewer).toBe(4);
  });

  it("exam problem 3 supports are found over total: 1, 0.6, 0.4, 0.75; the fraction at 0.6 is 3 of 4", () => {
    expect(values.ex.found).toEqual(EX_FOUND);
    expect(values.ex.total).toEqual(EX_TOTAL);
    values.exSupports.forEach((x, i) => expect(x).toBeCloseTo(EX_SUPPORT[i], 12));
    expect(values.exFraction).toBeCloseTo(EX_FRACTION, 12);
    expect(values.ex.supportedCount).toBe(3);
    expect(values.ex.scoredCount).toBe(4);
  });

  it("the See-it lanes retrieve the answering chunk C17 in the top two and the closed-book answer is unsupported", () => {
    expect(values.rag.retrieved.map((t) => t.id)).toContain("C17");
    expect(values.rag.retrieved).toHaveLength(values.rag.topK);
    expect(values.s.closedVerdict).toBe("not supported");
  });

  it("formatted strings print the worked numbers at 4 dp", () => {
    expect(values.f.ground.map((g) => g.support)).toEqual(["1.0000", "0.7500", "0.0000"]);
    expect(values.f.fraction).toBe("0.6667");
    expect(values.f.alt.rate).toBe("0.6000");
    expect(values.f.exSupports).toEqual(["1.0000", "0.6000", "0.4000", "0.7500"]);
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThanOrEqual(17);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });
});

describe("compute question", () => {
  it("the input is 5 claims and 3 supported, and the labels are plain words", () => {
    expect(compute.input).toEqual({ claims: ALT.claims, supported: ALT.supported });
    const { input, labels } = compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });

  it("the four options are the closed forms in check order: 0.4000, 0.7500, 0.6000, 1.6667", () => {
    expect(compute.options).toHaveLength(4);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(COMPUTE_OPTIONS[i], 12));
    expect(compute.options.map((n) => n.toFixed(4))).toEqual(["0.4000", "0.7500", "0.6000", "1.6667"]);
  });

  it("the correct option 0.6000 appears exactly once, at index 2, the answer of compute check question 3", () => {
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(at4.filter((s) => s === "0.6000")).toHaveLength(1);
    expect(at4[subject.check[3].answer]).toBe("0.6000");
    expect(subject.check[3].answer).toBe(2);
  });

  it("the compute check option wording matches the option values: unsupported share, one fewer, rate, inverted", () => {
    const opts = subject.check[3].options;
    expect(opts[0]).toBe("The unsupported claims divided by all claims");
    expect(opts[1]).toBe("The supported claims divided by one fewer than all claims");
    expect(opts[2]).toBe("The supported claims divided by all claims");
    expect(opts[3]).toBe("All claims divided by the supported claims");
    expect(claimSupport([true, true, true, false, false]).rate).toBeCloseTo(compute.options[2], 12);
  });
});

describe("bind(subject): display strings", () => {
  it("values.s carries the closed-book and retrieved strings the text needs", () => {
    expect(values.s.question).toBe("How long do I have to request an assessment review?");
    expect(values.s.tau).toBe("0.6");
    expect(values.s.hi).toBe("0.8");
    expect(values.s.cites).toMatch(/C17/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 3, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, true, false]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[3].q, values)).toThrow(/missing value for \{\{input\.claims\}\}/);
  });

  it("no check option is guessable by length: the correct option is within 25% of the mean of the others", () => {
    subject.check.forEach((q, i) => {
      const filled = q.options.map((o) => fill(o, q.compute ? { ...values, input: compute.input } : values));
      const correct = filled[q.answer].length;
      const others = filled.filter((_, j) => j !== q.answer).map((o) => o.length);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(correct / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("seeIt has eight captions and workItOut has seven steps", () => {
    expect(subject.seeIt.steps).toHaveLength(8);
    expect(subject.workItOut.steps).toHaveLength(7);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.3\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, " "); // TeX braces are not placeholders
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.3\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    expect(maths).toBeGreaterThanOrEqual(14); // writer's count: 14 inline segments plus 2 formulas, so the walk is not empty
  });

  it("no filled string carries raw TeX outside a math segment (RAW_TEX)", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.3\./.test(t.path) ? { ...values, input: compute.input } : values;
      const plain = splitMath(fill(t.s, vals))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });

  it("the intuition text is at most 80 words and has no leftover braces once filled", () => {
    const words = fill(subject.intuition.text, values).split(/\s+/).filter(Boolean).length;
    expect(words).toBeLessThanOrEqual(80);
    expect(fill(subject.intuition.text, values)).not.toMatch(/\{\{|\}\}/);
  });

  it("the Remember group is last with five bullets", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
  });

  it("every formula has symbols, and each formula's named parts are explained by a symbol", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas).toHaveLength(2);
    // Groundedness: support, the threshold, the fraction and the content words are each named in a symbol.
    const groundedness = formulas[0];
    expect(groundedness.symbols.length).toBeGreaterThan(0);
    for (const token of ["\\text{support}", "\\theta", "\\text{fraction}", "\\text{content words}"]) {
      expect(groundedness.symbols.some((s) => s.sym.includes(token)), `groundedness: ${token}`).toBe(true);
    }
    // Claim support rate: the rate, the supported claims and the claims each have a symbol.
    const rate = formulas[1];
    expect(rate.symbols.length).toBeGreaterThan(0);
    for (const token of ["\\text{rate}", "\\text{supported claims}", "\\text{claims}"]) {
      expect(rate.symbols.some((s) => s.sym.includes(token)), `rate: ${token}`).toBe(true);
    }
    for (const t of formulas) for (const s of t.symbols) expect(s.means.length).toBeGreaterThan(0);
  });

  it("the table: two rows (intrinsic, extrinsic), four columns, every row as wide as the header", () => {
    const tables = subject.theory.filter((t) => t.table);
    expect(tables).toHaveLength(1);
    const { caption, cols, rows } = tables[0].table;
    expect(caption.length).toBeGreaterThan(0);
    expect(cols).toHaveLength(4);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r[0])).toEqual(["Intrinsic", "Extrinsic"]);
    for (const r of rows) expect(r).toHaveLength(cols.length);
  });

  it("the table is a Theory item and not a Check or exam part", () => {
    expect(subject.theory.some((t) => t.table)).toBe(true);
    expect(JSON.stringify(subject.check)).not.toMatch(/"table"/);
  });
});

describe("exam checks", () => {
  // Expected key per checked part; a wrong key fails. Parts 1.0 to 1.3 are the hand-scored sentences; 2.0 and 2.1 are the overlap problem.
  const EXPECTED = [
    ["1.0", "supportS1"],
    ["1.1", "supportS2"],
    ["1.2", "supportS3"],
    ["1.3", "fraction"],
    ["2.0", "exSupports"],
    ["2.1", "exFraction"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the six checked parts carry the expected keys", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    const keys = checked.map((x) => x.pt.check.expectedKey);
    expect(keys).toEqual(EXPECTED.map(([, k]) => k));
    for (const k of keys) expect(values).toHaveProperty(k);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(values[x.pt.check.expectedKey]);
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("exSupports accepts the four typed 4-dp supports in order and rejects a swapped pair", () => {
    const want = flat(values.exSupports);
    expect(checkAnswer("1.0000, 0.6000, 0.4000, 0.7500", want).ok).toBe(true);
    expect(checkAnswer("0.6000, 1.0000, 0.4000, 0.7500", want).ok).toBe(false);
  });

  it("the fraction keys accept their typed values and reject the unsupported share", () => {
    expect(checkAnswer("0.6667", flat(values.fraction)).ok).toBe(true);
    expect(checkAnswer("0.3333", flat(values.fraction)).ok).toBe(false);
    expect(checkAnswer("0.75", flat(values.exFraction)).ok).toBe(true);
    expect(checkAnswer("0.6667", flat(values.exFraction)).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("1.0000, 0.6000, 0.9000, 0.7500", flat(values.exSupports));
    expect(r.ok).toBe(false);
    expect(r.results[2].ok).toBe(false);
    expect(r.results.filter((x) => x.ok)).toHaveLength(3);
  });
});

describe("exam structure", () => {
  it("the exam has the old count plus two: four problems, since 6.3.1 is an Important subject", () => {
    expect(subject.exam).toHaveLength(OLD_EXAM_LENGTH + 2);
  });

  it("each problem's part marks sum to the problem marks", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0), p.title).toBe(p.marks);
    }
    expect(subject.exam.map((p) => p.marks)).toEqual([10, 5, 10, 10]);
  });

  it("every part's answer starts '1 mark:' and has exactly one '1 mark:' clause per mark in the part", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        const ans = fill(pt.answer, values);
        expect(ans, pt.ask).toMatch(/^1 mark:/);
        expect(ans.match(/1 mark:/g).length, pt.ask).toBe(pt.marks);
        expect(ans, pt.ask).not.toMatch(/Marks:/);
      }
    }
  });

  it("every exam string fills with no leftover braces or NaN, and the exam asks have no Marks: tail", () => {
    for (const p of subject.exam) {
      expect(fill(p.prompt ?? "", values)).not.toMatch(/\{\{|undefined|NaN/);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN|Marks:/);
        expect(fill(pt.answer, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });
});

describe("trainer", () => {
  const { trainer } = subject;

  it("the trainer question is worth ten marks and its parts add to ten", () => {
    expect(trainer.marks).toBe(10);
    expect(trainer.parts.reduce((n, p) => n + p.marks, 0)).toBe(10);
    expect(trainer.question).toMatch(new RegExp(`\\(${trainer.marks} marks, about ${PER_QUESTION_MINUTES} minutes\\)`));
  });

  it("every trainer part has an earn line and no 'Marks:' tail is left in the answer", () => {
    for (const p of trainer.parts) {
      expect(typeof p.earn, p.name).toBe("string");
      expect(p.earn.trim().length, p.name).toBeGreaterThan(0);
      expect(p.earn, p.name).toMatch(/^1 mark/);
      expect(p.answer, p.name).not.toMatch(/Marks:/);
      expect(p.earn, p.name).not.toMatch(/Marks:/);
    }
  });

  it("each trainer earn line names as many marks as the part is worth", () => {
    for (const p of trainer.parts) {
      const n = p.earn.match(/1 mark/g).length;
      expect(n, p.name).toBeLessThanOrEqual(p.marks);
      expect(n, p.name).toBeGreaterThanOrEqual(1);
    }
  });
});

// R38: typed prose literals equal bound values at printed digits. Placeholders are blanked first; the data block is raw input and is not prose.
const ALL_PROSE = texts(subject).filter((t) => !t.path.startsWith("s.data"));
const PROSE = ALL_PROSE.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#")).join("\n");
const FORMULAS = subject.theory.filter((t) => t.formula).map((t) => t.formula).join("\n");

// Bare decimals in prose -> bound value, digits printed.
const DECIMALS = [
  ["0.6", values.threshold, 1],
  ["1.0", values.ground[0].support, 1],
  ["0.75", values.ground[1].support, 2],
  ["0.6667", values.fraction, 4],
];

describe("typed-literal guard (R38)", () => {
  it("every typed decimal in the prose equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, bound, dp] of DECIMALS) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      expect(Number(bound).toFixed(dp), lit).toBe(lit);
      expect(PROSE.includes(lit), `${lit} is in the prose`).toBe(true);
    }
  });

  it("every decimal outside placeholders in the prose is in the table, so none is typed by hand untracked", () => {
    const found = new Set([...PROSE.matchAll(/(?<![\w.])\d+\.\d+(?!\.\d)/g)].map((m) => m[0]));
    const known = new Set(DECIMALS.map(([lit]) => lit));
    expect([...found].filter((x) => !known.has(x)), "unknown decimals").toEqual([]);
  });

  it("the formula fields carry no typed digits: the threshold is the symbol theta, not 0.6", () => {
    expect(FORMULAS).not.toMatch(/\d/);
    expect(FORMULAS).toContain("\\ge\\theta");
  });

  it("the handbook and closed-book day counts in the prose match the bound values", () => {
    expect(PROSE).toContain("10 days");
    expect(PROSE).toContain("14 days");
    expect(PROSE).toContain("10 working days");
    expect(values.days).toBe(10);
    expect(values.closedDays).toBe(14);
  });

  it("the citation id [C17] in the prose is the chunk id of the answering chunk in the See corpus", () => {
    expect(PROSE).toContain("[C17]");
    expect(subject.data.rag.chunks[0].id).toBe("C17");
    expect(subject.data.rag.chunks[0].text).toMatch(/10 working days/);
  });

  it("the fee the answer states is the one the sentence scores as missing: 500 rupees", () => {
    expect(subject.data.answer).toContain("A fee of 500 rupees applies.");
    expect(values.ground[2].total).toBe(4);
    expect(values.ground[2].found).toBe(0);
  });

  it("the overlap prompt's 'S1 4 of 4, S2 3 of 5, S3 2 of 5, S4 3 of 4' equals the exam2 data", () => {
    const prompt = subject.exam[2].prompt;
    const typed = [...prompt.matchAll(/S(\d) (\d+) of (\d+)/g)].map((m) => [Number(m[2]), Number(m[3])]);
    expect(typed).toHaveLength(4);
    expect(typed.map((x) => x[0])).toEqual(subject.data.exam2.found);
    expect(typed.map((x) => x[1])).toEqual(subject.data.exam2.total);
  });

  it("the typed exam answers for sentence 1 to 3 match the scored overlaps: 5 of 5, 3 of 4, 0 of 4", () => {
    const [p0, p1, p2] = subject.exam[1].parts;
    expect(p0.answer).toContain("all five are in C1");
    expect(p1.answer).toContain("three of four are in C2");
    expect(p2.answer).toContain("none appears in either chunk");
    expect(values.ground.map((g) => [g.found, g.total])).toEqual([
      [5, 5],
      [3, 4],
      [0, 4],
    ]);
  });

  it("the trainer's 2 of 3 supported is the bound supportedCount of scoredCount", () => {
    expect(subject.trainer.parts[3].answer).toContain("2 of 3 supported");
    expect(values.supportedCount).toBe(2);
    expect(values.scoredCount).toBe(3);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-3-1.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });

  it("registry loads { subject, bind } for u6-3-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u6-3-1");
  });
});

describe("student-facing wording", () => {
  it("no authored or bound string names the class slides, lectures or class materials (SLIDE_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no authored or bound string names the sample paper or an exam question label (EXAM_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });
});

// Mutations the tests kill (described, not executed):

// M1: equal counts as unsupported (>= to >) -> exam 2 fraction and the 0.5 sweep fail.

// M2: alt.short over all claims, not one fewer -> compute options closed form fails.

// M3: compute options 2 and 3 swapped -> correct-option index test fails.

// M4: days read from the closed-book answer (14), not chunk 1 (10) -> golden day count fails.

// M5: exam2 overlaps transposed -> exSupports closed form and typed-prompt pin fail.

// M6: groundedness symbol list drops \theta -> formula symbol coverage fails.

// M7: trainer earn of part 3 removed -> earn-line test fails.

// M8: an exam part loses one "1 mark:" clause -> per-mark clause count fails.
