// 2.3.1 bag of words and term frequency: binding values re-derived without js/core, content rules, Check answers, typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-3-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, SLIDE_REF, EXAM_REF } from "../../../tests/lib/patterns.js";
import { bagOf, bind } from "./u2-3-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (no js/core): lower-case, letters and digits only, first-appearance order.
const toks = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
function bag(s) {
  const tokens = toks(s);
  const counts = new Map();
  for (const w of tokens) counts.set(w, (counts.get(w) ?? 0) + 1);
  const words = [...counts.keys()];
  return { tokens, words, counts: words.map((w) => counts.get(w)) };
}

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the page fills or renders, with its path. figure is an author note (Theory never renders it).

const bound = bind(subject);
const { values, compute } = bound;
const ALT = { doc: "to be or not to be", word: "to" };
const DOC = "I like NLP I like Python NLP is fun";

// Hand-worked numbers: 9 words, 6 distinct, counts 2,2,2,1,1,1.
const MAIN = bag(DOC);
const SHARE = (n, d) => n / d;

describe("bind(subject): raw values re-derived", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves in f and s are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(20);
  });

  it("worked document: 9 words, 6 distinct, counts in first-appearance order", () => {
    expect(MAIN.tokens).toHaveLength(9);
    expect(MAIN.words).toEqual(["i", "like", "nlp", "python", "is", "fun"]);
    expect(values.words).toBe(9);
    expect(values.vocabSize).toBe(6);
    expect(values.counts).toEqual(MAIN.counts);
    expect(values.counts).toEqual([2, 2, 2, 1, 1, 1]);
    expect(values.countSum).toBe(9);
  });

  it("term frequencies are count / 9 for each slot and add up to 1", () => {
    values.tf.forEach((x, j) => expect(x).toBeCloseTo(SHARE(MAIN.counts[j], 9), 12));
    expect(values.tfSum).toBeCloseTo(1, 12);
    expect(values.tfMost).toBeCloseTo(2 / 9, 12);
    expect(values.tfLeast).toBeCloseTo(1 / 9, 12);
    expect(values.mostCount).toBe(2);
    expect(values.leastCount).toBe(1);
  });

  it("check distractors for like: count 2, TF 2/9, count over 6 distinct words 1/3, presence 1/9", () => {
    expect(values.askCount).toBe(2);
    expect(values.tfAsk).toBeCloseTo(2 / 9, 12);
    expect(values.askOverVocab).toBeCloseTo(2 / 6, 12);
    expect(values.askPresence).toBeCloseTo(1 / 9, 12);
  });

  it("AI / changing corpus: AI in all 3 documents, changing in 1 (independent document frequency)", () => {
    const docs = ["AI is useful.", "AI is changing the world.", "AI is everywhere."].map(toks);
    const df = (w) => docs.filter((d) => d.includes(w)).length;
    expect(values.slideN).toBe(3);
    expect(values.slideDfAi).toBe(df("ai"));
    expect(values.slideDfAi).toBe(3);
    expect(values.slideDfChanging).toBe(df("changing"));
    expect(values.slideDfChanging).toBe(1);
  });

  it("order corpus: dog bites man and man bites dog give identical counts over 3 slots", () => {
    const a = bag("dog bites man");
    const b = bag("man bites dog");
    expect(values.orderVocabSize).toBe(3);
    expect(values.orderCountsA).toEqual([1, 1, 1]);
    expect(values.orderCountsB).toEqual([1, 1, 1]);
    expect(a.words.sort()).toEqual(b.words.sort());
    expect(values.orderCountsA).toEqual(values.orderCountsB);
  });

  it("cat document: 4 words, 3 distinct, cat 2 times, TF(cat) 0.5, count over distinct 2/3", () => {
    const cat = bag("cat cat dog bird");
    expect(cat.tokens).toHaveLength(4);
    expect(cat.words).toHaveLength(3);
    expect(values.catWords).toBe(4);
    expect(values.catVocab).toBe(3);
    expect(values.catCount).toBe(2);
    expect(values.catTf).toBeCloseTo(0.5, 12);
    expect(values.catWrong).toBeCloseTo(2 / 3, 12);
  });

  it("full-stop trap: 'the cat sat on the mat.' is 7 tokens with the stop, 6 words without; the has 2 occurrences", () => {
    const s = "the cat sat on the mat.";
    const withStop = s.toLowerCase().match(/[a-z]+|\./g);
    const wordsOnly = s.toLowerCase().match(/[a-z]+/g);
    expect(withStop).toHaveLength(7);
    expect(wordsOnly).toHaveLength(6);
    expect(withStop.filter((t) => t === "the")).toHaveLength(2);
    expect(values.stopTokens).toBe(7);
    expect(values.stopWords).toBe(6);
    expect(values.stopCount).toBe(2);
    expect(values.tfStopFull).toBeCloseTo(2 / 7, 12);
    expect(values.tfStopPlain).toBeCloseTo(2 / 6, 12);
  });

  it("compute example (to be or not to be, word to): 6 words, 4 distinct, count 2, TF 1/3, over-vocab 1/2, share 1/4", () => {
    const alt = bag(ALT.doc);
    expect(values.alt.words).toBe(6);
    expect(values.alt.vocab).toBe(4);
    expect(values.alt.count).toBe(2);
    expect(values.alt.tf).toBeCloseTo(2 / 6, 12);
    expect(values.alt.overVocab).toBeCloseTo(2 / 4, 12);
    expect(values.alt.share).toBeCloseTo(1 / 4, 12);
    expect(alt.counts[alt.words.indexOf("to")]).toBe(2);
  });

  it("bagOf keeps the typed surface forms and edge cases: empty, punctuation-only, repeated mixed case", () => {
    expect(bagOf("").vocab).toEqual([]);
    expect(bagOf("...,!").vocab).toEqual([]);
    const b = bagOf("Cat cat CAT dog");
    expect(b.vocab).toEqual(["cat", "dog"]);
    expect(b.counts).toEqual([3, 1]);
    expect(b.shown).toEqual(["Cat", "dog"]);
  });
});

describe("bind(subject): display strings and the compute question", () => {
  it("values.s holds the worked document and its word lists in order", () => {
    expect(values.s.doc).toBe(DOC);
    expect(values.s.shown).toEqual(["I", "like", "NLP", "Python", "is", "fun"]);
    expect(values.s.list).toEqual(["I", "like", "NLP", "I", "like", "Python", "NLP", "is", "fun"]);
    expect(values.s.vocab).toBe("I, like, NLP, Python, is, fun");
    expect(values.s.words).toBe("I, like, NLP, I, like, Python, NLP, is, fun");
  });

  it("values.f holds 4-decimal strings for every number, integers included", () => {
    expect(values.f.tf).toEqual(["0.2222", "0.2222", "0.2222", "0.1111", "0.1111", "0.1111"]);
    expect(values.f.tfMost).toBe("0.2222");
    expect(values.f.tfLeast).toBe("0.1111");
    expect(values.f.tfSum).toBe("1.0000");
    expect(values.f.askOverVocab).toBe("0.3333");
    expect(values.f.alt.tf).toBe("0.3333");
    expect(values.f.alt.overVocab).toBe("0.5000");
    expect(values.f.alt.share).toBe("0.2500");
  });

  it("every f leaf is a 4-decimal string: no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative document and word; the options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, ascending, each matching the independent value", () => {
    const right = 2 / 6;
    const expected = [right, 2 / 4, 1 / 4, 2].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.2500", "0.3333", "0.5000", "2.0000"]);
  });

  it("compute options are distinct at 4 decimals and the right value sits at the answer index", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.3333")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.3333");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers 1, 2, 0, 3, 1", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 0, 3, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question fills with the bound values (compute also with its input) and no option leaves a placeholder", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
  });

  it("the right option of each non-compute question is the value the core-free reference gives", () => {
    const [q0, q1, q2, q3] = subject.check;
    // Q0 identical vectors; Q1 TF of like = 2/9 (option 2 text starts with 0.2222); Q2 TF divides for length; Q3 AI in all documents.
    expect(fill(q1.options[2], values).startsWith(fmt(2 / 9))).toBe(true);
    expect(bag("dog bites man").counts.join()).toBe(bag("man bites dog").counts.join());
    expect(q0.answer).toBe(1);
    expect(fill(q3.why[3], values)).toContain("AI is in all 3 documents");
    expect(fill(q2.options[0], values)).toMatch(/fairly/);
  });

  it("no wrong option of Q1 is also true: 2 (raw count), 0.3333 and 0.1111 are not 0.2222", () => {
    const q1 = subject.check[1];
    expect(fill(q1.options[0], values).startsWith("2")).toBe(true);
    expect(fill(q1.options[1], values).startsWith(fmt(2 / 6))).toBe(true);
    expect(fill(q1.options[3], values).startsWith(fmt(1 / 9))).toBe(true);
    expect(fmt(2 / 9)).not.toBe(fmt(2 / 6));
    expect(fmt(2 / 9)).not.toBe(fmt(1 / 9));
  });

  it("the compute explanation uses the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[1], vals)).toContain("2 / 6 = 0.3333");
    expect(fill(subject.check[4].why[0], vals)).toContain("0.2500");
    expect(fill(subject.check[4].why[3], vals)).toContain("is the raw count");
  });

  it("the calc steps fill: word count, distinct list, the six counts and TF lines", () => {
    const calc0 = fill(subject.workItOut.steps[0].calc, values);
    expect(calc0).toContain("$N$ = 9 words");
    const calc1 = fill(subject.workItOut.steps[1].calc, values);
    expect(calc1).toContain("$V$ = 6 words");
    const calc2 = fill(subject.workItOut.steps[2].calc, values);
    expect(calc2).toContain("I: 2");
    expect(calc2).toContain("Python: 1");
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("(I) = 2 / 9 = 0.2222");
    expect(calc3).toContain("(Python) = 1 / 9 = 0.1111");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("counts add up to 9");
  });

  it("workItOut has five calc steps and seeIt has four captions; the subject has no exam or trainer", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(4);
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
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
    expect(maths).toBeGreaterThanOrEqual(5); // 1 formula + 4 inline maths pieces in the calc steps and captions
  });

  it("the theory formula for TF is rendered and has an 'In words' line", () => {
    const withFormula = subject.theory.filter((t) => t.formula);
    expect(withFormula).toHaveLength(1);
    expect(withFormula[0].inWords).toMatch(/share of this document/);
  });

  it("the numeric check options obey the length rule: correct option at most 1.25 times the mean of the other three", () => {
    subject.check.forEach((q, i) => {
      const opts = q.compute ? compute.options.map((n) => fmt(n)) : q.options.map((o) => fill(o, values));
      const right = opts[q.answer].length;
      const others = opts.filter((_, j) => j !== q.answer);
      const mean = others.reduce((t, s) => t + s.length, 0) / others.length;
      expect(right, `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });
});

// Decimals and small integer claims typed in the prose, with the bound value each must equal. Sign is part of the literal.
const TYPED = [
  ["0.5", ["catTf"], 1],
  ["0.2222", ["tfMost", "tf.0", "tf.1", "tf.2"], 4],
  ["0.1111", ["tfLeast", "tf.3", "tf.4", "tf.5"], 4],
];
const FRACTIONS = [
  ["2/4", 2, 4],
  ["2/3", 2, 3],
  ["2/7", 2, 7],
  ["2/6", 2, 6],
  ["2/9", 2, 9],
  ["1/9", 1, 9],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
  const joined = prose.map((t) => bare(t.s)).join("\n");

  it("each typed decimal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(digits) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(digits)).join("/")}`).toBe(true);
    }
  });

  it("each typed fraction equals its count over its total in the bound values", () => {
    const pairs = {
      "2/4": values.catCount / values.catWords,
      "2/3": values.catCount / values.catVocab,
      "2/7": values.stopCount / values.stopTokens,
      "2/6": values.stopCount / values.stopWords,
      "2/9": values.counts[0] / values.words,
      "1/9": values.counts[3] / values.words,
    };
    for (const [lit, n, d] of FRACTIONS) {
      expect(lit, lit).toBe(`${n}/${d}`);
      expect(pairs[lit], lit).toBeCloseTo(n / d, 12);
    }
  });

  it("every decimal in the prose is in the TYPED table, so the table is complete", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every TYPED decimal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the worked-example sentence lists the six counts exactly as bound", () => {
    const sentence = subject.theory[3].points[1];
    const pairs = [...sentence.matchAll(/“([^”]+)” (\d+)/g)].map((m) => [m[1], Number(m[2])]);
    expect(pairs).toEqual([["I", 2], ["like", 2], ["NLP", 2], ["Python", 1], ["is", 1], ["fun", 1]]);
    expect(pairs.map(([, n]) => n)).toEqual(values.counts);
  });

  it("the small integers typed in the prose match their bound values (9 words, 6 distinct, 4 words, 3 vocabulary, 7 tokens)", () => {
    expect(subject.theory[3].points[0]).toContain(`${values.words} words and ${values.vocabSize} distinct`);
    expect(subject.theory[2].pitfalls[0].text).toContain(`${values.catWords} words`);
    expect(subject.theory[2].pitfalls[0].text).toContain(`${values.catVocab}`);
    expect(subject.theory[2].pitfalls[1].text).toContain(`${values.stopTokens} tokens`);
    expect(subject.theory[2].pitfalls[1].text).toContain(`${values.stopWords} words`);
  });

  it("the full-stop pitfall is reworded: the new wording is present and the false old wording is absent", () => {
    const text = subject.theory[2].pitfalls[1].text;
    expect(text).toContain("in “the cat sat on the mat.” that gives 7 tokens and TF(the) = 2/7, while counting words alone gives 6 words and TF(the) = 2/6.");
    expect(text).not.toContain("TF(the) = 2/7 there");
    expect(text).not.toMatch(/words alone give 2\/6(?! words)/);
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("forbidden wording (tests/lib/patterns.js)", () => {
  // Visible strings only: the figure key is an author note and never rendered.
  const visible = texts(subject).map((t) => ({ path: t.path, s: fill(t.s, /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values) }));

  it("no slide, lecture, class-material or sample-exam wording in any visible string", () => {
    for (const { path, s } of visible) {
      expect(s, path).not.toMatch(SLIDE_REF);
      expect(s, path).not.toMatch(EXAM_REF);
    }
  });

  it("no raw TeX outside rendered maths: every $ is a closed pair and no bare \\ or ^ or _ sits next to a $", () => {
    for (const { path, s } of visible) {
      if (path.endsWith(".formula")) continue; // formula is TeX on purpose
      const outside = splitMath(s)
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join(" ");
      expect(outside, path).not.toMatch(/\$/);
      expect(outside, path).not.toMatch(/\\[A-Za-z]+/);
      expect(RAW_TEX.test(outside), path).toBe(false);
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-3-1.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-3-1.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-3-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-3-1");
  });

});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-3-1.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-3-1.js");
    const { computeLabelErrors, labelOf } = await import("../../../js/shared/compute-labels.js");
    const { compute: c } = bindLabels(subj);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    expect(computeLabelErrors(c)).toEqual([]);
    for (const k of Object.keys(c.input)) {
      expect(labelOf(c, k)).toBe(c.labels[k]);
      expect(c.labels[k]).toMatch(/^[A-Za-z0-9, -]+$/);
    }
  });
});
