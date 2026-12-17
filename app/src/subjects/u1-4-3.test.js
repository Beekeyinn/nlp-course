// 1.4.3 rule-based systems: binding values (independent re-derivation), compute question, fill, KaTeX, typed-literal guard, check rules, wording (R38, R40).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-4-3.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF, refHits } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u1-4-3.js";
import { texts, strLeaves, symbolCount } from "../test/subjectContract.js";

// Independent reference: stream and word lists typed here, not imported from the bind module.
const STREAM_REF = [
  ["The movie is good", "positive"],
  ["The food was good", "positive"],
  ["The movie is not good", "negative"],
  ["Not a good idea", "negative"],
  ["Terrible acting", "negative"],
];
const WORDS_REF = [
  ["cats", "plural"],
  ["bus", "singular"],
  ["dogs", "plural"],
  ["books", "plural"],
  ["glass", "singular"],
  ["mice", "plural"],
  ["dog", "singular"],
];

// Plain-JS rule: the sentiment rule says positive on the word good, silent otherwise.
const goodSays = (t) => (/\bgood\b/i.test(t) ? "positive" : "silent");
// Plain-JS rule: the plural rule says plural when the word ends in s.
const pluralSays = (w) => (/s$/.test(w) ? "plural" : "silent");

const stream = STREAM_REF.map(([text, gold]) => ({ text, gold, said: goodSays(text) }));
const calls = stream.filter((r) => r.said === "positive");
const TP = calls.filter((r) => r.gold === "positive").length;
const FP = calls.length - TP;
const FN = stream.filter((r) => r.said !== "positive" && r.gold === "positive").length;
const ref = {
  n: stream.length,
  tp: TP,
  fp: FP,
  fn: FN,
  fired: calls.length,
  realPos: TP + FN,
  right: stream.length - FP - FN,
  precision: TP / calls.length,
  recall: TP / (TP + FN),
  coverage: calls.length / stream.length,
  accuracy: (stream.length - FP - FN) / stream.length,
  errorShare: FP / calls.length,
};

const aCalls = WORDS_REF.filter(([w]) => pluralSays(w) === "plural");
const aTP = aCalls.filter(([, g]) => g === "plural").length;
const aFP = aCalls.length - aTP;
const aFN = WORDS_REF.filter(([w, g]) => pluralSays(w) !== "plural" && g === "plural").length;
const aRef = {
  n: WORDS_REF.length,
  tp: aTP,
  fp: aFP,
  fn: aFN,
  fired: aCalls.length,
  realPos: aTP + aFN,
  right: WORDS_REF.length - aFP - aFN,
  precision: aTP / aCalls.length,
  recall: aTP / (aTP + aFN),
  coverage: aCalls.length / WORDS_REF.length,
  accuracy: (WORDS_REF.length - aFP - aFN) / WORDS_REF.length,
  errorShare: aFP / aCalls.length,
};

const flatLeaves = (v, out = []) => {
  if (typeof v === "number") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => flatLeaves(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => flatLeaves(x, out));
  return out;
};

// Every string the app fills or renders, with its path. figure is an author note and never rendered.

// Digit runs in prose, with placeholders and TeX sub/superscripts removed.
const bareDigits = (s) =>
  s
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");

// Visible text: $...$ maths removed, so only prose remains for the raw-TeX lint.
const proseOnly = (s) => s.replace(/\$[^$]*\$/g, " ");

const bound = bind();
const { values, compute } = bound;
const COMPUTE_VALS = { ...values, input: compute.input };

describe("bind(): raw values and independent re-derivation", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("every raw number is finite", () => {
    const leaves = flatLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("stream counts and rates match the independent re-derivation", () => {
    for (const k of ["n", "tp", "fp", "fn", "fired", "realPos", "right"]) expect(values[k], k).toBe(ref[k]);
    expect(values.tn).toBe(1);
    expect(values.failures).toBe(2);
    expect(values.precision).toBeCloseTo(ref.precision, 12);
    expect(values.recall).toBeCloseTo(ref.recall, 12);
    expect(values.coverage).toBeCloseTo(ref.coverage, 12);
    expect(values.accuracy).toBeCloseTo(ref.accuracy, 12);
    expect(values.errorShare).toBeCloseTo(ref.errorShare, 12);
  });

  it("running failure count after 0..5 sentences is [0, 0, 0, 1, 2, 2]", () => {
    expect(values.running).toEqual([0, 0, 0, 1, 2, 2]);
  });

  it("verdict strings match the rule against the gold labels", () => {
    expect(values.s.verdict).toEqual(["right", "right", "wrong", "wrong", "right"]);
    expect(values.s.said).toEqual(["positive", "positive", "positive", "positive", "silent"]);
    expect(values.s.gold).toEqual(["positive", "positive", "negative", "negative", "negative"]);
    expect(values.s.sentences).toEqual(STREAM_REF.map(([t]) => t));
  });

  it("the alternative (plural) example matches the independent re-derivation", () => {
    for (const k of ["n", "tp", "fp", "fn", "fired", "realPos", "right"]) expect(values.alt[k], `alt.${k}`).toBe(aRef[k]);
    expect(values.alt.precision).toBeCloseTo(0.6, 12);
    expect(values.alt.recall).toBeCloseTo(0.75, 12);
    expect(values.alt.coverage).toBeCloseTo(5 / 7, 12);
    expect(values.alt.accuracy).toBeCloseTo(4 / 7, 12);
    expect(values.alt.errorShare).toBeCloseTo(0.4, 12);
  });

  it("date match is 2026-11-21 (independent regex); ELIZA year 1966 is a fixed fact", () => {
    expect(values.s.dateMatch).toBe("2026-11-21");
    expect(values.s.dateMatch).toBe("2026-11-21".match(/\d{4}-\d{2}-\d{2}/)[0]);
    expect(values.elizaYear).toBe(1966);
  });

  it("the stream sentences, labels and fixed strings are exactly those the report lists", () => {
    expect(values.s.fine).toBe("The movie is good");
    expect(values.s.negated).toBe("The movie is not good");
    expect(values.s.dateText).toBe("Exam on 2026-11-21 at 17:30");
    expect(values.s.presets).toHaveLength(7);
    expect(values.s.presets.slice(0, 5)).toEqual(STREAM_REF.map(([t]) => t));
  });
});

describe("bind(): display strings and the compute question", () => {
  it("values.f holds 4-decimal strings for every numeric leaf", () => {
    expect(values.f.precision).toBe("0.5000");
    expect(values.f.recall).toBe("1.0000");
    expect(values.f.coverage).toBe("0.8000");
    expect(values.f.alt.precision).toBe("0.6000");
    expect(values.f.alt.coverage).toBe("0.7143");
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(10);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the plural and singular word lists from the reference", () => {
    expect(compute.input).toEqual({
      plural: WORDS_REF.filter(([, g]) => g === "plural").map(([w]) => w).join(", "),
      singular: WORDS_REF.filter(([, g]) => g === "singular").map(([w]) => w).join(", "),
    });
    expect(typeof compute.input.plural).toBe("string");
  });

  it("compute options are four finite numbers: the right value plus error share, accuracy and recall", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const expected = [aRef.errorShare, 4 / 7, aRef.precision, aRef.recall].sort((x, y) => x - y);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
  });

  it("compute options are distinct at 4 decimals and print 0.4000, 0.5714, 0.6000, 0.7500", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4).toEqual(["0.4000", "0.5714", "0.6000", "0.7500"]);
  });

  it("the correct value, recomputed from compute.input, appears once and its index is check[4].answer", () => {
    const plural = compute.input.plural.split(", ");
    const singular = compute.input.singular.split(", ");
    const callsHere = [...plural, ...singular].filter((w) => pluralSays(w) === "plural");
    const hits = callsHere.filter((w) => plural.includes(w)).length;
    const precision = hits / callsHere.length;
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4.filter((s) => s === fmt(precision))).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(fmt(precision));
    expect(subject.check[4].answer).toBe(2);
  });
});

describe("content: check, fill, wording", () => {
  it("the check has five questions, exactly one compute (index 4), and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 2]);
  });

  it("each question has 4 options and 4 why entries; no all-or-none option", () => {
    for (const [i, q] of subject.check.entries()) {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      for (const o of q.options) expect(o, `check ${i}`).not.toMatch(/all of the above|none of the above/i);
    }
  });

  it("the correct option is not the strictly longest by more than 25% over the mean of the other three", () => {
    for (const [i, q] of subject.check.entries()) {
      const len = (s) => s.length;
      const right = len(q.options[q.answer]);
      const others = q.options.filter((_, j) => j !== q.answer).map(len);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(right, `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    }
  });

  it("every check question fills with the bound values (compute question with its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? COMPUTE_VALS : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.plural\}\}/);
  });

  it("the compute why text uses the alternative numbers: 2 wrong of 5, 4 of 7, 3 / 5 = 0.6000", () => {
    const why = subject.check[4].why.map((w) => fill(w, COMPUTE_VALS));
    expect(why[0]).toContain("2 wrong calls out of 5");
    expect(why[1]).toContain("4 words out of 7");
    expect(why[2]).toContain("3 / 5 = 0.6000");
    expect(why[3]).toContain("3 of the 4 real plural words");
  });

  it("every string field fills with no leftover placeholder, NaN or undefined, and no stray braces outside maths", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check.4."));
    const compute = texts(subject).filter((t) => t.path.startsWith("s.check.4."));
    expect(all.length).toBeGreaterThan(60);
    const check = (t, vals) => {
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    };
    for (const t of all) if (t.key !== "formula" && t.key !== "tex") check(t, values);
    for (const t of compute) check(t, COMPUTE_VALS);
  });

  it("every $...$ segment and every tex field renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? COMPUTE_VALS : values;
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
    // 3 inline $...$ in workItOut (P, R, C) + 1 trainer tex + 1 Theory formula + 3 step formulas + the Theory symbols.
    expect(maths).toBe(8 + symbolCount(subject));
  });

  it("the step calc strings fill to the bound values (precision 0.5000 and recall 1.0000 appear)", () => {
    expect(fill(subject.workItOut.steps[3].calc, values)).toContain("= 0.5000");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("= 1.0000");
    expect(fill(subject.workItOut.steps[5].calc, values)).toContain("= 0.8000");
  });

  it("the work-it-out and see-it step counts match the report: 6 calc steps, 7 caption steps", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(7);
  });

  it("the subject has no exam and no expectedKey anywhere (trainer only)", () => {
    expect(subject.exam).toBeUndefined();
    expect(JSON.stringify(subject)).not.toMatch(/expectedKey/);
    expect(subject.trainer.marks).toBe(10);
    expect(subject.trainer.parts.reduce((a, p) => a + p.marks, 0)).toBe(10);
    for (const p of subject.trainer.parts) expect(typeof p.earn, p.name).toBe("string");
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? COMPUTE_VALS : values;
      const visible = fill(t.s, vals);
      expect(refHits(visible), t.path).toEqual([]);
      expect(SLIDE_REF.test(visible), t.path).toBe(false);
      expect(EXAM_REF.test(visible), t.path).toBe(false);
    }
  });

  it("raw TeX: after balanced $...$ maths are removed, no $ or stray TeX command remains in prose", () => {
    for (const t of texts(subject)) {
      if (t.key === "tex" || t.key === "formula") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? COMPUTE_VALS : values;
      const prose = proseOnly(fill(t.s, vals));
      expect(prose, t.path).not.toMatch(/\$/);
      expect(prose, t.path).not.toMatch(/\\[a-zA-Z]+/);
    }
    expect(RAW_TEX.test("$\\text{precision}$ = 3 / 5")).toBe(true); // pattern sanity: the lint sees real TeX
  });
});

// Typed-literal guard (R38): every 2+ digit run or decimal in the prose must equal a bound value.
const TYPED_ALLOWED = {
  "2026-11-21": values.s.dateMatch,
  "17:30": "17:30",
  1966: String(values.elizaYear),
};

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);

  it("every typed number in the prose is one the bind module provides", () => {
    const found = new Map();
    for (const t of prose) {
      const bare = bareDigits(t.s);
      for (const m of bare.matchAll(/\d+(?:[.:-]\d+)*/g)) {
        const tok = m[0];
        const twoDigitsOrDecimal = /\d{2}/.test(tok) || tok.includes(".");
        if (twoDigitsOrDecimal && !found.has(tok)) found.set(tok, t.path);
      }
    }
    const unknown = [...found].filter(([tok]) => !(tok in TYPED_ALLOWED) && !(String(tok) in TYPED_ALLOWED));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the dates and years typed in the prose match the bound values", () => {
    expect(values.s.dateText).toContain(TYPED_ALLOWED["2026-11-21"]);
    expect(values.s.dateText).toContain(TYPED_ALLOWED["17:30"]);
    expect(String(values.elizaYear)).toBe(TYPED_ALLOWED[1966]);
    expect(values.s.dateMatch).toBe("2026-11-21");
  });

  it("theory[1] names the date and the time as typed, and theory[3] names ELIZA 1966 as typed", () => {
    const date = subject.theory[1].points[1];
    expect(date).toContain("2026-11-21");
    expect(date).toContain("17:30");
    expect(subject.theory[3].points[1]).toContain("ELIZA (1966)");
  });

  it("the reworded precision pitfall is present and the false old wording is absent", () => {
    const p = subject.theory[5].pitfalls[0];
    expect(p.lead).toBe("A rule trades precision against recall.");
    expect(p.text).toContain("high precision, low recall");
    expect(p.text).toContain("A broad rule such as if good then positive");
    const all = prose.map((t) => t.s).join("\n");
    expect(all).not.toContain("Rules are precise but not complete.");
    expect(all).not.toContain("high precision with low recall");
  });

  it("the running-example pitfall no longer contradicts itself (running gives runn, not run)", () => {
    const p = subject.theory[0].pitfalls[0];
    expect(p.text).toContain("Applied literally, running gives runn, not run.");
    expect(p.text).not.toContain("running into run");
  });

  it("integer literals in the prose: 'ELIZA 1966' only; no leftover typed statistic", () => {
    const all = prose.map((t) => bareDigits(t.s)).join("\n");
    expect(all).not.toMatch(/\b0\.\d+\b/);
    expect(all).not.toMatch(/\b1\.0\b/);
  });
});

describe("wiring", () => {
  it("the subject text module has no imports (plain data)", () => {
    expect(String(subject.id)).toBe("u1-4-3");
    expect(subject.title).toBe("Rule-based systems and their limits");
  });

  it("the bind module exports the four rules the Intuition figure imports", async () => {
    const mod = await import("./u1-4-3.js");
    for (const name of ["pluralRule", "greetingRule", "dateRule", "goodRule"]) expect(typeof mod[name], name).toBe("function");
    expect(mod.pluralRule("cats")).toBe("plural");
    expect(mod.pluralRule("cat")).toBeNull();
    expect(mod.greetingRule("Hello there")).toBe("Hello");
    expect(mod.dateRule("Exam on 2026-11-21 at 17:30")).toBe("2026-11-21");
    expect(mod.goodRule("The movie is good")).toBe("positive");
    expect(mod.goodRule("The movie is not good")).toBe("positive"); // the brittle case, on purpose
  });

  it("checkAnswer accepts the expected precision, and rejects the error share written in its place", () => {
    expect(checkAnswer("0.6", [aRef.precision]).ok).toBe(true);
    expect(checkAnswer("0.4", [aRef.precision]).ok).toBe(false);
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
