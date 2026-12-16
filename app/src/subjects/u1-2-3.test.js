// 1.2.3 stemming and lemmatization: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { LEMMAS, lemmatize, measure, porterStem } from "../../../js/core/preprocessing.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-2-3.js";
import { RAW_TEX, refHits } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u1-2-3.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain calls into js/core/preprocessing.js, not the calc module the bind uses.
const WORD_POS = [["studies", "v"], ["running", "v"], ["flying", "v"], ["better", "a"], ["goes", "v"], ["cats", "n"]];
const EXAM_POS = [["better", "a"], ["best", "a"], ["goes", "v"], ["going", "v"], ["was", "v"], ["studies", "v"]];
const ALT_POS = [["running", "v"], ["runs", "v"], ["runner", "n"], ["ran", "v"]];
const distinct = (a) => new Set(a).size;
const inLexicon = (w) => Object.values(LEMMAS).some((set) => set.has(w));
const refStems = (pairs) => pairs.map(([w]) => porterStem(w).stem);
const refLemmas = (pairs) => pairs.map(([w, p]) => lemmatize(w, p).lemma);
const refBad = (pairs) => pairs.filter(([w]) => {
  const st = porterStem(w).stem;
  return !(st === w.toLowerCase() || inLexicon(st));
}).length;

// Rule conditions in Porter's paper: step 2 and 3 need m > 0, step 4 needs m > 1. Only these three fire on generalization.
const PORTER_NEED = { 2: 0, 3: 0, 4: 1 };

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") {
    if (key !== "figure" && key !== "data") out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

const bound = bind(subject);
const { values, compute } = bound;
const COMPUTE_INPUT = { words: "running/v runs/v runner/n ran/v" };

describe("bind(subject): raw values against the core", () => {
  it("every raw number is finite; string leaves are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(10);
  });

  it("worked list: 6 words, 6 distinct stems, 6 distinct lemmas, 3 stems that are not words", () => {
    const stems = refStems(WORD_POS);
    const lemmas = refLemmas(WORD_POS);
    expect(values.counts).toEqual({ words: 6, distinctStems: 6, distinctLemmas: 6, badStems: 3 });
    expect(distinct(stems)).toBe(values.counts.distinctStems);
    expect(distinct(lemmas)).toBe(values.counts.distinctLemmas);
    expect(refBad(WORD_POS)).toBe(values.counts.badStems);
    expect(values.counts.words).toBe(WORD_POS.length);
  });

  it("Porter trace of generalization: three fired rules, kept-stem m values [3,2,2] and needs [0,0,1]", () => {
    const trace = porterStem("generalization").trace;
    expect(values.trace.count).toBe(trace.length);
    expect(values.trace.count).toBe(3);
    const ms = trace.map((t) => measure(t.from.slice(0, t.from.length - t.suffix.length)));
    expect(values.trace.m).toEqual(ms);
    expect(values.trace.m).toEqual([3, 2, 2]);
    expect(values.trace.need).toEqual(trace.map((t) => PORTER_NEED[t.step]));
    expect(values.trace.need).toEqual([0, 0, 1]);
  });

  it("exam list: 6 distinct stems and 4 distinct lemmas, and the exam key is [6, 4]", () => {
    expect(distinct(refStems(EXAM_POS))).toBe(6);
    expect(distinct(refLemmas(EXAM_POS))).toBe(4);
    expect(values.exam).toMatchObject({ words: 6, distinctStems: 6, distinctLemmas: 4 });
    expect(values.examCounts).toEqual([6, 4]);
  });

  it("compute list (running runs runner ran): 3 stems, 2 lemmas, ratios 0.75, 0.5, 0.25 and 1", () => {
    expect(distinct(refStems(ALT_POS))).toBe(3);
    expect(distinct(refLemmas(ALT_POS))).toBe(2);
    expect(values.alt).toMatchObject({ words: 4, stems: 3, lemmas: 2 });
    expect(values.alt.ratio).toBeCloseTo(3 / 4, 12);
    expect(values.alt.lemmaRatio).toBeCloseTo(2 / 4, 12);
    expect(values.alt.oneStem).toBeCloseTo(1 / 4, 12);
    expect(values.alt.none).toBe(1);
  });

  it("demo word running: stem run, verb lemma run, noun lemma running", () => {
    expect(values.s.demo).toMatchObject({ word: "running", stem: "run", lemmaA: "run", lemmaB: "running", nonWord: "studi" });
    expect(porterStem("running").stem).toBe(values.s.demo.stem);
    expect(lemmatize("running", "v").lemma).toBe(values.s.demo.lemmaA);
    expect(lemmatize("running", "n").lemma).toBe(values.s.demo.lemmaB);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the compute ratios", () => {
    expect(values.f.alt.oneStem).toBe("0.2500");
    expect(values.f.alt.lemmaRatio).toBe("0.5000");
    expect(values.f.alt.ratio).toBe("0.7500");
    expect(values.f.alt.none).toBe("1.0000");
    expect(values.f.alt.ratio).toBe(fmt(3 / 4));
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(5);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("stem and lemma strings read as the core returns them (worked list, exam list)", () => {
    expect(values.s.stemOf).toEqual({ studies: "studi", happily: "happili", flying: "fli", was: "wa", goes: "goe", organization: "organ", runner: "runner", running: "run" });
    expect(values.s.lemmaOf).toEqual({ studiesV: "study", runningV: "run", runningN: "running", betterA: "good", goesN: "go" });
    expect(values.s.stemList).toBe("studi, run, fli, better, goe, cat");
    expect(values.s.lemmaList).toBe("study, run, fly, good, go, cat");
    expect(values.s.exam.stemList).toBe("better, best, goe, go, wa, studi");
    expect(values.s.exam.lemmaList).toBe("good, good, go, go, be, study");
  });

  it("compute input is the alternative list and the four options are finite, sorted, distinct at 4 dp", () => {
    expect(compute.input).toEqual(COMPUTE_INPUT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(compute.options).toEqual([0.25, 0.5, 0.75, 1]);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
  });

  it("the correct compute value, recomputed from the core, appears once and sits at check[4].answer", () => {
    const right = distinct(refStems(ALT_POS)) / ALT_POS.length;
    const hits = compute.options.filter((n) => Math.abs(n - right) < 1e-9);
    expect(hits).toHaveLength(1);
    expect(compute.options.indexOf(hits[0])).toBe(subject.check[4].answer);
    expect(compute.options.indexOf(hits[0])).toBe(2);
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
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 0, 3, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      for (const o of q.options) expect(o).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is never the strictly longest by more than 25 percent (filled strings)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const correct = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      if (correct > Math.max(...others)) expect(correct / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.words\}\}/);
  });

  it("the compute question's explanations use the alternative list numbers", () => {
    const vals = { ...values, input: compute.input };
    const why0 = fill(subject.check[4].why[0], vals);
    expect(why0).toContain("0.2500");
    expect(why0).toContain("3 different strings");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.7500");
  });

  it("workItOut has four steps; seeIt has five captions; check question text is filled", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(4);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      // "}}" is legal inside $...$; braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    expect(maths).toBeGreaterThanOrEqual(2);
  });

  it("no visible string has slide, lecture, sample-exam or raw TeX wording (patterns.js)", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, { ...values, input: compute.input });
      expect(refHits(out), t.path).toEqual([]);
      const prose = splitMath(out).filter((p) => !p.math).map((p) => p.text).join(" ");
      expect(RAW_TEX.test(prose), t.path).toBe(false);
    }
  });
});

describe("exam and trainer checks", () => {
  it("the one numeric exam part carries the expected key examCounts, with no tolerance override", () => {
    const parts = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })));
    const checked = parts.filter((x) => x.pt.check);
    expect(checked.map((x) => x.at)).toEqual(["0.3"]);
    expect(checked[0].pt.check.expectedKey).toBe("examCounts");
    expect(checked[0].pt.check.tol).toBeUndefined();
    expect(checked[0].pt.check.steps).toHaveLength(2);
    expect(values).toHaveProperty("examCounts");
  });

  it("examCounts is accepted at its true numbers and rejects a changed or swapped pair", () => {
    const want = flat(values.examCounts);
    expect(checkAnswer("6, 4", want).ok).toBe(true);
    expect(checkAnswer("6, 5", want).ok).toBe(false);
    expect(checkAnswer("4, 6", want).ok).toBe(false);
    expect(checkAnswer("6", want)).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
  });

  it("the exam step text fills with the real list words", () => {
    const steps = subject.exam[0].parts[3].check.steps;
    expect(fill(steps[0], values)).toBe(`Stem each word with the suffix rules and ignore the tags: ${values.s.exam.stemPairs}.`);
    expect(fill(steps[1], values)).toBe(`Lemmatize each word using its tag: ${values.s.exam.lemmaPairs}.`);
  });

  it("trainer marks add to 10, as do the exam part marks, and the exam prompt says 10 marks", () => {
    const trainerTotal = subject.trainer.parts.reduce((a, p) => a + p.marks, 0);
    expect(trainerTotal).toBe(subject.trainer.marks);
    expect(subject.trainer.marks).toBe(10);
    const examTotal = subject.exam[0].parts.reduce((a, p) => a + p.marks, 0);
    expect(examTotal).toBe(10);
    expect(subject.exam[0].prompt).toContain("(10 marks)");
  });
});

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
  const joined = prose.map((t) => bare(t.s)).join("\n");

  it("every multi-digit or decimal literal in the prose is in the table", () => {
    const found = new Map();
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])-?\d+(?:\.\d+)?/g)) {
        if (m[0].length > 1 && !found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const known = new Set(["10"]);
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the literal 10 in the prose equals the bound total marks", () => {
    expect(subject.trainer.marks).toBe(10);
    expect(joined).toContain("(10 marks)");
  });

  it("the word-form claims match the bound values: three stems are not words; the lists are all distinct", () => {
    const t = subject.workItOut.steps[3].why;
    expect(t).toContain("Three of the stems are keys that are not words.");
    expect(values.counts.badStems).toBe(3);
    expect(t).toContain("No two of these words share a stem or a lemma");
    expect(values.counts.distinctStems).toBe(values.counts.words);
    expect(values.counts.distinctLemmas).toBe(values.counts.words);
  });

  it("theory claim: a lemmatizer with no tag reads better as better and goes as go; running stays running as a noun", () => {
    expect(lemmatize("better", "a").lemma).toBe("good");
    expect(lemmatize("better", "n").lemma).toBe("better");
    expect(lemmatize("goes", "n").lemma).toBe("go");
    expect(lemmatize("running", "n").lemma).toBe("running");
    expect(joined).toContain("running gives running as a noun but run as a verb");
  });

  it("theory claim: the strict Porter y rule keeps y when the stem has no vowel, so flying would give fly", () => {
    // Stem of flying after 1b is fl: no vowel, so a strict y-to-i rule does not fire.
    expect(/[aeiou]/.test("fl")).toBe(false);
    expect(porterStem("flying").trace.map((t) => t.step)).toEqual(["1b", "1c"]);
    expect(joined).toContain("would give fly");
  });

  it("theory claim: organization becomes organ and runner stays runner, both as the core returns them", () => {
    expect(porterStem("organization").stem).toBe("organ");
    expect(porterStem("runner").stem).toBe("runner");
    expect(joined).toContain("organization to organ");
    expect(joined).toContain("runner stays runner");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u1-2-3.js");
    expect(body).not.toMatch(/units\/u1\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-2-3.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u1-2-3 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-2-3");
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
