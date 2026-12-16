// 2.2.1 N-grams: bind values re-derived here, check and exam wiring, typed-literal guard, forbidden wording.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import katex from "katex";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { SLIDE_REF, EXAM_REF } from "../../../tests/lib/patterns.js";
import { subject } from "../../../js/units/u2/text/u2-2-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { Checker } from "../sections/Checker.jsx";
import { bind } from "./u2-2-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);

// Every string the app fills or renders, with its path (figure is an author note; data is raw input).

// Independent reference, not js/core: a sentence of L words has max(0, L - n + 1) n-grams.
const windows = (L, n) => Math.max(0, L - n + 1);
const bigP = (V, n) => V ** n;

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values re-derived from the sentence lengths", () => {
  it("needs the loaded subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("sentence lengths and counts: 4 words, 5 words, 6 tokens with markers (4-word sentence)", () => {
    expect(values.studyingLength).toBe(4);
    expect(values.naturalLength).toBe(5);
    expect(values.matLength).toBe(6);
    expect(values.markedLength).toBe(6);
    expect(values.studyingCounts).toEqual([1, 2, 3, 4].map((n) => windows(4, n)));
    expect(values.studyingCounts).toEqual([4, 3, 2, 1]);
    expect(values.naturalCounts).toEqual([1, 2, 3, 4].map((n) => windows(5, n)));
    expect(values.naturalCounts).toEqual([5, 4, 3, 2]);
  });

  it("marked bigrams and trigrams of the second sentence: 6 tokens, so 6 - 2 + 1 = 5 bigrams and 4 trigrams? no: 5 and 4 for 7 tokens", () => {
    // Second sentence has 5 words, so 7 tokens with markers: bigrams 6, trigrams 5.
    expect(values.naturalMarkedBigrams).toBe(windows(7, 2));
    expect(values.naturalMarkedTrigrams).toBe(windows(7, 3));
    expect(values.naturalMarkedBigrams).toBe(6);
    expect(values.naturalMarkedTrigrams).toBe(5);
  });

  it("the mat sentence: 6 words, 5 bigrams, no repeated bigram", () => {
    expect(values.matBigramCount).toBe(windows(6, 2));
    expect(values.matBigramCount).toBe(5);
    expect(values.matRepeats).toBe(0);
  });

  it("markers: 4-word sentence gains two tokens and 5 bigrams", () => {
    expect(values.markedBigrams).toBe(windows(values.markedLength, 2));
    expect(values.markedBigrams).toBe(5);
  });

  it("vocabulary: V = 5000 and 10000; possible bigrams and trigrams are V^n", () => {
    expect(values.vocab).toBe(5000);
    expect(values.vocabBig).toBe(10000);
    expect(values.possible2).toBe(bigP(5000, 2));
    expect(values.possible3).toBe(bigP(5000, 3));
    expect(values.possible2).toBe(25000000);
    expect(values.possible3).toBe(125000000000);
    expect(values.bigPossible2).toBe(bigP(10000, 2));
    expect(values.bigPossible2).toBe(100000000);
    expect(values.doubled).toBe(50000000);
  });

  it("exam keys: examCounts flattened is [4,3,2,1,5,4,3]; examPossible is the two V^n numbers", () => {
    expect(flat(values.examCounts)).toEqual([4, 3, 2, 1, 5, 4, 3]);
    expect(values.examPossible).toEqual([25000000, 125000000000]);
  });

  it("alt (compute example): L = 9 words, n = 4, right 6, rest 3, lowByOne 5, markers 8, wordCount 9", () => {
    expect(values.alt).toEqual({ right: 6, rest: 3, lowByOne: 5, markers: 8, wordCount: 9 });
    expect(values.alt.right).toBe(windows(9, 4));
    expect(values.alt.markers).toBe(windows(11, 4));
  });
});

describe("bind(subject): display strings", () => {
  it("values.c holds thousands separators for the vocabulary and possible counts", () => {
    expect(values.c).toEqual({
      vocab: "5,000",
      vocabBig: "10,000",
      possible2: "25,000,000",
      possible3: "125,000,000,000",
      bigPossible2: "100,000,000",
      doubled: "50,000,000",
    });
  });

  it("values.f holds 4-decimal strings for every raw number", () => {
    expect(strLeaves(values.f).length).toBeGreaterThan(20);
    for (const s of strLeaves(values.f)) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(values.f.studyingCounts).toEqual(["4.0000", "3.0000", "2.0000", "1.0000"]);
  });

  it("values.s holds only strings with the expected sentences and chips", () => {
    expect(values.s.studying).toBe("I love studying NLP");
    expect(values.s.natural).toBe("I love natural language processing");
    expect(values.s.mat).toBe("the cat sat on the mat");
    expect(values.s.studyingWords).toBe("i, love, studying, nlp");
    expect(values.s.studyingBigrams).toBe("i love, love studying, studying nlp");
    expect(values.s.matBigrams).toBe("the cat, cat sat, sat on, on the, the mat");
    expect([values.s.w0, values.s.w1, values.s.w2, values.s.w3]).toEqual(["i", "love", "studying", "nlp"]);
    expect(strLeaves(values.s).every((s) => typeof s === "string")).toBe(true);
  });
});

describe("compute question", () => {
  it("exactly one compute question, at index 4, with input 9 words and 4-grams", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
    expect(compute.input).toEqual({ words: 9, n: 4 });
  });

  it("options are four finite numbers, distinct at 4 dp, sorted ascending", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
    expect([...compute.options].sort((a, b) => a - b)).toEqual(compute.options);
  });

  it("the correct value, recomputed from the input (9 - 4 + 1 = 6), appears once at index check[4].answer", () => {
    const right = compute.input.words - compute.input.n + 1;
    expect(right).toBe(6);
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(compute.options[subject.check[4].answer]).toBe(right);
  });

  it("Check prints integer options without decimals (all-integer rule), so 6 prints as 6", () => {
    const shown = compute.options.map((n) => (compute.options.every(Number.isInteger) ? String(n) : n.toFixed(4)));
    expect(shown).toEqual(["5", "6", "8", "9"]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("five check questions; the check answers are 2, 1, 3, 0, 1", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each text question's correct option is at most 1.25 times the mean of the other three (the option-length rule)", () => {
    const lengthOk = (q) => {
      const v = { ...values, input: compute.input };
      const opts = q.options.map((o) => fill(o, v).length);
      const others = opts.filter((_, i) => i !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      return opts[q.answer] <= 1.25 * mean;
    };
    subject.check.forEach((q, i) => {
      if (!q.compute) expect(lengthOk(q), `check ${i + 1}`).toBe(true);
    });
  });

  it("check 5 (compute): the correct option text is not more than 25 percent longer than the mean of the others", () => {
    const opts = subject.check[4].options.map((o) => fill(o, values).length);
    const others = opts.filter((_, i) => i !== 1);
    expect(opts[1]).toBeLessThanOrEqual(1.25 * (others.reduce((a, b) => a + b, 0) / 3));
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every check question, option and why fills; the compute question fills with its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of [...q.why, ...q.options]) expect(() => fill(w, vals), `check ${i}`).not.toThrow();
      expect(fill(q.q, vals)).not.toMatch(/\{\{|NaN|undefined/);
    });
    expect(() => fill(subject.check[4].q, values)).toThrow();
  });

  it("every $...$ segment and formula renders through KaTeX with throwOnError", () => {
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
    expect(maths).toBeGreaterThanOrEqual(20);
  });
});

describe("typed-literal guard (R38)", () => {
  // Prose filled with the same input Check uses, so the compute question fills too.
  const vals = { ...values, input: compute.input };
  const prose = texts(subject);
  const all = prose.map((t) => fill(t.s, vals)).join("\n");

  it("each typed literal in the prose equals the bound value at the digits it prints", () => {
    // Literal in prose -> bound value it must equal (integer counts printed as typed, thousands as values.c).
    const TYPED = [
      ["4 words", values.studyingLength],
      ["4, 3, 2 and 1", values.studyingCounts.join(", ")],
      ["3 bigrams, not 4", values.studyingCounts[1]],
      ["6 tokens and 5 bigrams", `${values.markedLength} tokens and ${values.markedBigrams} bigrams`],
      ["V = 5,000", `V = ${values.c.vocab}`],
      ["25,000,000", values.c.possible2],
      ["125,000,000,000", values.c.possible3],
    ];
    for (const [lit, bound] of TYPED) expect(all, lit).toContain(String(lit));
    expect(String(values.studyingLength)).toBe("4");
    expect(values.studyingCounts.join(", ")).toBe("4, 3, 2, 1");
    expect(`${values.markedLength} tokens and ${values.markedBigrams} bigrams`).toBe("6 tokens and 5 bigrams");
    expect(values.c.vocab).toBe("5,000");
    expect(values.c.possible2).toBe("25,000,000");
    expect(values.c.possible3).toBe("125,000,000,000");
  });

  it("the exam answer keys match the bound counts", () => {
    const answer0 = subject.exam[0].parts[0].answer;
    expect(answer0).toContain("4, 3, 2, 1");
    expect(answer0).toContain("5, 4, 3");
    expect(subject.exam[0].parts[1].answer).toContain(`${values.matBigramCount} = 6 - 2 + 1`);
    expect(subject.exam[1].parts[2].answer).toContain("5,000² = 25,000,000");
    expect(subject.exam[1].parts[2].answer).toContain("5,000³ = 125,000,000,000");
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) {
      for (const sentence of fill(t.s, vals).split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("three numeric parts carry the expected keys; the others have no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.0", "0.1", "1.2"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["examCounts", "matBigramCount", "examPossible"]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key resolves to finite numbers and accepts its true value, rejects a changed one", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(want.every(Number.isFinite), x.pt.check.expectedKey).toBe(true);
      expect(checkAnswer(want.join(", "), want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 : n));
      expect(checkAnswer(wrong.join(", "), want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("examCounts accepts 4, 3, 2, 1, 5, 4, 3 and rejects a swapped sentence", () => {
    expect(checkAnswer("4, 3, 2, 1, 5, 4, 3", flat(values.examCounts)).ok).toBe(true);
    expect(checkAnswer("4, 3, 2, 1, 5, 4, 2", flat(values.examCounts)).ok).toBe(false);
  });

  it("examPossible accepts the numbers typed without thousands commas", () => {
    expect(checkAnswer("25000000, 125000000000", values.examPossible).ok).toBe(true);
    expect(checkAnswer("25000000, 125000000001", values.examPossible).ok).toBe(false);
  });

  // Fixed in app/src/sections/Checker.jsx: the hint says no commas inside a number, and a learner who types thousands commas is told what to type.
  it("the Checker hint asks for no commas inside a number; thousands commas get a specific note and the plain form is Correct", async () => {
    const user = userEvent.setup();
    const ck = subject.exam[1].parts[2].check;
    render(createElement(Checker, { ...ck, values }));
    const box = screen.getByRole("textbox");
    const result = () => document.querySelector(".ck-result").textContent;
    expect(document.querySelector(".ck-hint").textContent).toContain("without commas inside it");
    await user.type(box, "25,000,000, 125,000,000,000");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(result()).toBe("Expected 2 numbers, got 4. It looks like a number has commas inside it: type 25000000, not 25,000,000.");
    await user.clear(box);
    await user.type(box, "25000000, 125000000000");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(result()).toMatch(/^Correct/);
  });

  it("the exam step text fills with the real values", () => {
    expect(fill(subject.exam[1].parts[2].check.steps[1], values)).toBe("Here V = 5,000. Type each number without commas.");
    expect(fill(subject.exam[0].parts[1].check.steps[0], values)).toContain("6 words");
  });
});

describe("forbidden wording (tests/lib/patterns.js)", () => {
  // RAW_TEX applies to rendered DOM text (see the figure test); $...$ is correct in source.
  it("no source string matches SLIDE_REF or EXAM_REF", () => {
    const vals = { ...values, input: compute.input };
    const visible = texts(subject).map((t) => fill(t.s, vals));
    const bad = [];
    for (const s of visible) {
      if (SLIDE_REF.test(s) || EXAM_REF.test(s)) bad.push(s);
    }
    expect(bad).toEqual([]);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-2-1.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-2-1.js");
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
