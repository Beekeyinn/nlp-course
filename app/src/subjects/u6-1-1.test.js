// 6.1.1: binding, content, exam checks, typed-literal guard (R38, R40), trainer rule, table rule, Remember last.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { entropy, tokenLoss } from "../../../js/core/generation.js";
import { tempSoftmax, topK, topP } from "../../../js/core/genai.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { isImportantSubject } from "../../../js/importance.js";
import { subject } from "../../../js/units/u6/text/u6-1-1.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u6-1-1.js";
import { texts, rawLeaves } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const fmt4 = (x) => x.toFixed(4);

// Closed forms, written here and not read from js/core: an independent check of every bound number.
const Z = [2, 1, 0.1];
const softmax = (zs) => {
  const e = zs.map(Math.exp);
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const at1 = softmax(Z);
const at05 = softmax(Z.map((x) => x / 0.5));
const at2 = softmax(Z.map((x) => x / 2));
const entropyOf = (p) => -p.reduce((a, q) => a + q * Math.log(q), 0);
const NEXT = [0.62, 0.2, 0.11, 0.04, 0.03];

// Compute question: logits [3, 1, 0] at T = 2 (the input is fixed in data.examples.compute).
const CZ = [3, 1, 0];
const CT = 2;
const right = softmax(CZ.map((x) => x / CT))[0]; // 0.6285
const mult = softmax(CZ.map((x) => x * CT))[0]; // 0.9796, T multiplied
const noT = softmax(CZ)[0]; // 0.8438, T ignored
const raw = CZ[0] / CZ.reduce((a, b) => a + b, 0); // 0.75, raw share

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting (f, s and the strings in t* are skipped)", () => {
    const { f, s, ...raw } = values;
    expect(typeof f).toBe("object");
    expect(typeof s).toBe("object");
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("temperature runs match the closed-form softmax at T = 1, 0.5 and 2", () => {
    expect(values.t1.probs).toHaveLength(3);
    values.t1.probs.forEach((p, i) => expect(p).toBeCloseTo(at1[i], 12));
    values.t05.probs.forEach((p, i) => expect(p).toBeCloseTo(at05[i], 12));
    values.t2.probs.forEach((p, i) => expect(p).toBeCloseTo(at2[i], 12));
    expect(values.t1.scaled).toEqual([2, 1, 0.1]);
    expect(values.t05.scaled[0]).toBeCloseTo(4, 12);
    expect(values.t05.scaled[2]).toBeCloseTo(0.2, 12);
    expect(values.t2.scaled[0]).toBeCloseTo(1, 12);
    expect(values.t1.top).toBeCloseTo(at1[0], 12);
    expect(values.t05.top).toBeCloseTo(at05[0], 12);
    expect(values.top1).toBeCloseTo(at1[0], 12);
    expect(values.top05).toBeCloseTo(at05[0], 12);
  });

  it("the printed four-decimal strings match the closed forms: T = 1 and T = 0.5 and T = 2 probabilities", () => {
    expect(values.s.t1.probs).toBe(`[${at1.map(fmt4).join(", ")}]`);
    expect(values.s.t05.probs).toBe(`[${at05.map(fmt4).join(", ")}]`);
    expect(values.s.t2.probs).toBe(`[${at2.map(fmt4).join(", ")}]`);
    expect(values.s.t1.probs).toBe("[0.6590, 0.2424, 0.0986]");
    expect(values.s.t05.probs).toBe("[0.8638, 0.1169, 0.0193]");
    expect(values.s.t2.probs).toBe("[0.5017, 0.3043, 0.1940]");
  });

  it("entropy and the top-token loss match the closed forms (nats)", () => {
    expect(values.t1.entropy).toBeCloseTo(entropyOf(at1), 12);
    expect(values.t05.entropy).toBeCloseTo(entropyOf(at05), 12);
    expect(values.t2.entropy).toBeCloseTo(entropyOf(at2), 12);
    expect(values.t1.loss).toBeCloseTo(-Math.log(at1[0]), 12);
    expect(values.t05.loss).toBeCloseTo(-Math.log(at05[0]), 12);
    expect(entropy(at1)).toBeCloseTo(entropyOf(at1), 12);
    expect(tokenLoss(at1[0])).toBeCloseTo(-Math.log(at1[0]), 12);
  });

  it("the cut on the T = 1 distribution: top-k keeps two and top-p keeps two (0.9014 reaches p = 0.9)", () => {
    const keepK = [0, 1];
    expect(values.kKeep).toEqual(keepK);
    expect(values.kMass).toBeCloseTo(at1[0] + at1[1], 12);
    expect(values.kDropped).toBe(1);
    values.kProbs.forEach((p, i) => {
      const kept = keepK.includes(i) ? at1[i] / (at1[0] + at1[1]) : 0;
      expect(p).toBeCloseTo(kept, 12);
    });
    expect(values.kProbs[2]).toBe(0);
    expect(values.s.kProbs).toBe("[0.7311, 0.2689]");
    expect(values.pCount).toBe(2);
    expect(values.pKeep).toEqual([0, 1]);
    expect(values.pMass).toBeCloseTo(at1[0] + at1[1], 12);
    // The library cut and the closed form agree.
    expect(topK(at1, 2).keep).toEqual(keepK);
    expect(topP(at1, 0.9).keep).toEqual(keepK);
  });

  it("next-token training data: the five probabilities sum to one and the loss of create is -ln 0.62", () => {
    expect(values.next.probs).toEqual(NEXT);
    expect(values.next.sum).toBeCloseTo(1, 12);
    expect(values.next.total).toBe(100);
    expect(values.next.trueProb).toBe(0.62);
    expect(values.next.trueLoss).toBeCloseTo(-Math.log(0.62), 12);
    expect(values.next.entropy).toBeCloseTo(entropyOf(NEXT), 12);
  });

  it("exam checker keys: top1 is the T = 1 top probability and top05 is the T = 0.5 top probability", () => {
    expect(values.top1).toBeCloseTo(0.659, 3);
    expect(values.top05).toBeCloseTo(0.8638, 3);
    expect(fmt4(values.top1)).toBe("0.6590");
    expect(fmt4(values.top05)).toBe("0.8638");
  });

  it("the compute alternative: the four options are the right answer and three real slips, all distinct at 4 dp", () => {
    expect(compute.input).toEqual({ z1: 3, z2: 1, z3: 0, T: 2 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(compute.options[0]).toBeCloseTo(mult, 12); // multiplied by T
    expect(compute.options[1]).toBeCloseTo(right, 12); // correct
    expect(compute.options[2]).toBeCloseTo(raw, 12); // raw share
    expect(compute.options[3]).toBeCloseTo(noT, 12); // T ignored
    expect(new Set(compute.options.map(fmt4)).size).toBe(4);
  });
});

describe("bind(subject): display strings", () => {
  it("the compute options print as 0.9796, 0.6285, 0.7500 and 0.8438 in their key order", () => {
    expect(compute.options.map(fmt4)).toEqual(["0.9796", "0.6285", "0.7500", "0.8438"]);
    expect(compute.labels).toEqual({ z1: "first logit", z2: "second logit", z3: "third logit", T: "temperature" });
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
    expect(strings.length).toBeGreaterThan(20);
    // Whole numbers such as k = 2 print plain; every other leaf is 4 dp.
    // Labels such as "token A" carry no digit; every numeric leaf is 4 dp, or plain when whole.
    for (const s of strings) if (/\d/.test(s)) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the display words for the logits and the next-token list are plain text, with no leftover braces", () => {
    expect(values.s.z).toBe("[2.0, 1.0, 0.1]");
    expect(values.s.nextWords).toBe("create, generate, produce, analyze, other");
    expect(values.s.ctxCount).toBe(3); // "The model reads" is three tokens
    for (const v of Object.values(values.s)) {
      if (typeof v === "string") expect(v).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("every theory formula has symbols, each with a sym and a means (sym is the inline $...$ segment)", () => {
    const withFormula = subject.theory.filter((t) => t.formula);
    expect(withFormula.length).toBeGreaterThanOrEqual(4);
    for (const t of withFormula) {
      expect(Array.isArray(t.symbols), t.label).toBe(true);
      expect(t.symbols.length, t.label).toBeGreaterThan(0);
      for (const x of t.symbols) {
        expect(x.sym, t.label).toMatch(/^\$.+\$$/);
        expect(x.means.trim().length, t.label).toBeGreaterThan(0);
      }
      expect(t.inWords, t.label).toBeTruthy();
    }
    // Mutation kill: a formula stripped of its symbols list fails here (see the comment on the figure test).
    expect(withFormula.map((t) => t.label)).toEqual(["Predictive against generative", "Temperature", "Cut the tail on the worked example", "Entropy and token loss"]);
  });

  it("the last theory item is Remember, with five bullets", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
  });

  it("no theory item carries a table: this subject is not a table owner", () => {
    for (const t of subject.theory) expect(t.table, t.label).toBeUndefined();
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the compute check's correct option (index 1) is the closed-form right answer, and the other three are the real slips", () => {
    const q = subject.check[4];
    expect(q.answer).toBe(1);
    expect(fmt4(compute.options[q.answer])).toBe("0.6285");
    expect(fmt4(right)).toBe("0.6285");
    expect(compute.options.filter((n) => fmt4(n) === "0.6285")).toHaveLength(1);
    expect(q.options[1]).toMatch(/^Divide the logits by the temperature/);
  });

  it("option length: the correct option is at most 1.25 times the mean length of the other three", () => {
    for (const [i, q] of subject.check.entries()) {
      const others = q.options.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, o) => a + o.length, 0) / others.length;
      expect(q.options[q.answer].length / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.z1\}\}/);
  });

  it("seeIt has eight captions and workItOut has nine steps", () => {
    expect(subject.seeIt.steps).toHaveLength(8);
    expect(subject.workItOut.steps).toHaveLength(9);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, " "); // TeX braces are not placeholders
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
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
    expect(maths).toBeGreaterThanOrEqual(30);
  });

  it("the intuition text is at most 80 words and has no leftover braces once filled", () => {
    const words = fill(subject.intuition.text, values).split(/\s+/).filter(Boolean).length;
    expect(words).toBeLessThanOrEqual(80);
    expect(fill(subject.intuition.text, values)).not.toMatch(/\{\{|\}\}/);
  });

  it("forbidden wording: no visible or authored string names slides, lectures, class materials or the sample exam", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    for (const t of texts(subject).filter((x) => x.key !== "figure")) {
      expect(fill(t.s, { ...values, input: compute.input }), t.path).not.toMatch(SLIDE_REF);
    }
  });

  it("no raw TeX outside $...$ in any visible string (RAW_TEX finds nothing)", () => {
    // sym is one inline $...$ segment by design; the RAW_TEX rule covers the prose around it.
    for (const t of texts(subject).filter((x) => x.key !== "formula" && x.key !== "tex" && x.key !== "figure" && x.key !== "sym")) {
      // Inline maths is legal; a stray $, backslash or caret outside it is not.
      const outside = fill(t.s, { ...values, input: compute.input }).replace(/\$[^$]*\$/g, " ");
      expect(outside, t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("exam rules", () => {
  it("exam length is the old count, since 6.1.1 is not an Important subject (old count + 2 only when Important)", () => {
    const OLD_EXAM_PROBLEMS = 1; // js/pages/u6-1-1.js mounted one exam problem
    expect(isImportantSubject("u6-1-1")).toBe(false);
    expect(subject.exam).toHaveLength(isImportantSubject("u6-1-1") ? OLD_EXAM_PROBLEMS + 2 : OLD_EXAM_PROBLEMS);
  });

  it("each part's answer starts with '1 mark', holds one '1 mark' per mark, and the part marks sum to the problem marks", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0), p.title).toBe(p.marks);
      for (const pt of p.parts) {
        const ans = fill(pt.answer, values);
        expect(ans, pt.ask).toMatch(/^1 mark: /);
        expect(ans.match(/1 mark:/g), pt.ask).toHaveLength(pt.marks);
        expect(ans).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("the checked exam parts carry the expected keys, and each key is a bound value", () => {
    const checked = subject.exam.flatMap((p) => p.parts.filter((x) => x.check));
    expect(checked.map((x) => x.check.expectedKey)).toEqual(["top1", "top05"]);
    for (const x of checked) expect(values).toHaveProperty(x.check.expectedKey);
  });

  it("each expectedKey value is accepted at its true number and rejects a changed number", () => {
    for (const x of subject.exam.flatMap((p) => p.parts.filter((y) => y.check))) {
      const want = flat(at(values, x.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.check.expectedKey).toBe(true);
      expect(checkAnswer(want.map((n) => n + 0.01), want).ok, x.check.expectedKey).toBe(false);
    }
  });

  it("the top-token probability checks accept the typed 4 dp answer and reject a neighbour", () => {
    expect(checkAnswer("0.6590", [values.top1]).ok).toBe(true);
    expect(checkAnswer("0.6690", [values.top1]).ok).toBe(false); // the app checker tolerance is 1e-3
    expect(checkAnswer("0.8638", [values.top05]).ok).toBe(true);
    expect(checkAnswer("0.8738", [values.top05]).ok).toBe(false);
  });
});

describe("trainer and Practise", () => {
  it("6.1.1 has no trainer block, so the earn and Marks rules do not apply", () => {
    expect(subject.trainer).toBeUndefined();
  });
});

// R38: typed prose literals equal bound values at printed digits. Every typed decimal and percentage is pinned below.
const ALL_PROSE = texts(subject).filter((t) => t.key !== "figure" && !t.path.startsWith("s.data"));
const PROSE = ALL_PROSE.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, "#")).join("\n");

// Typed decimal -> the closed value it stands for, at its printed digits.
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0);
const TYPED_DECIMALS = new Map([
  ["2.0", [Z[0], 1]],
  ["1.0", [Z[1], 1]],
  ["0.1", [Z[2], 1]],
  ["0.5", [0.5, 1]],
  ["0.6590", [at1[0], 4]],
  ["0.2424", [at1[1], 4]],
  ["0.0986", [at1[2], 4]],
  ["0.8638", [at05[0], 4]],
  ["0.1169", [at05[1], 4]],
  ["0.0193", [at05[2], 4]],
  ["0.5017", [at2[0], 4]],
  ["0.3043", [at2[1], 4]],
  ["0.1940", [at2[2], 4]],
  ["7.3891", [Math.exp(2), 4]],
  ["2.7183", [Math.exp(1), 4]],
  ["1.1052", [Math.exp(0.1), 4]],
  ["11.2125", [sumOf([2, 1, 0.1].map(Math.exp)), 4]],
  ["4.0", [4, 1]],
  ["0.2", [0.2, 1]],
  ["54.598", [Math.exp(4), 3]],
  ["7.389", [Math.exp(2), 3]],
  ["1.2214", [Math.exp(0.2), 4]],
]);
// The T = 0.5 exam sum is the sum of the three printed exponentials, not the exact total: 63.2084 (exact 63.2086).
const SUM_OF_PRINTED = 54.598 + 7.389 + 1.2214;
const PERCENT = new Map([
  ["62%", 62],
  ["20%", 20],
  ["11%", 11],
  ["4%", 4],
  ["3%", 3],
]);

describe("typed-literal guard (R38)", () => {
  it("every typed decimal in theory, exam and check prose is in the table, and each table entry still appears in the prose", () => {
    const found = new Set([...PROSE.matchAll(/(?<![\w.])\d+\.\d+(?!\.\d)/g)].map((m) => m[0]));
    const unknown = [...found].filter((x) => !TYPED_DECIMALS.has(x) && x !== "63.2084");
    expect(unknown, "decimals not pinned").toEqual([]);
    for (const lit of TYPED_DECIMALS.keys()) expect(PROSE.includes(lit), lit).toBe(true);
  });

  it("every typed decimal equals its closed value at the digits it prints", () => {
    for (const [lit, [value, dp]] of TYPED_DECIMALS) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      expect(Math.abs(Number(lit) - value), `${lit} vs ${value}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-12);
    }
  });

  it("the T = 0.5 exam sum 63.2084 is the sum of the printed parts, and within 0.0003 of the exact total", () => {
    expect(PROSE).toContain("63.2084");
    expect(fmt4(SUM_OF_PRINTED)).toBe("63.2084");
    expect(Math.abs(SUM_OF_PRINTED - sumOf([Math.exp(4), Math.exp(2), Math.exp(0.2)]))).toBeLessThan(0.0003);
  });

  it("every typed percentage is the rounded next-token probability, and each one still appears", () => {
    const pct = [...PROSE.matchAll(/\b\d+%/g)].map((m) => m[0]);
    for (const p of pct) expect(PERCENT.has(p), `unknown percent ${p}`).toBe(true);
    for (const [lit, n] of PERCENT) {
      expect(PROSE.includes(lit), lit).toBe(true);
      expect(Math.round(100 * NEXT[[62, 20, 11, 4, 3].indexOf(n)]), lit).toBe(n);
    }
  });

  it("no two-digit whole number is typed in the prose, so the numbers that matter are all in the table above", () => {
    const ints = PROSE.replace(/\d+\.\d+/g, " ").replace(/\b\d+%/g, " ").match(/(?<![\w.])\d{2,}(?![\w.])/g) ?? [];
    expect(ints).toEqual([]);
  });

  it("the typed logits in the probability sentence are the bound logits at one decimal", () => {
    const temp = subject.theory.find((t) => t.label === "Temperature");
    expect(temp.points[1]).toContain("[2.0, 1.0, 0.1]");
    expect(temp.points[1]).toContain("0.6590, 0.2424, 0.0986");
    expect(temp.points[2]).toContain("0.8638, 0.1169, 0.0193");
    expect(temp.points[2]).toContain("0.5017, 0.3043, 0.1940");
  });

  it("no root-of-two claim is typed: this subject has no d_k, so no sqrt literal appears", () => {
    expect(PROSE).not.toMatch(/√2/);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-1-1.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });

  it("registry loads { subject, bind } for u6-1-1 and wires its lazy figures", async () => {
    await expectRegistryWired("u6-1-1");
  });

  it("the bind module builds a probability check that throws on a mismatched tempSoftmax (hand softmax is checked)", () => {
    const body = src("app/src/subjects/u6-1-1.js");
    expect(body).toMatch(/hand softmax differs from tempSoftmax/);
    expect(tempSoftmax(Z, 1)[0]).toBeCloseTo(at1[0], 12);
  });
});
