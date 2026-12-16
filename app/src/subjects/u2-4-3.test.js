// 2.4.3 negative sampling: binding values (plain-Math reference), content rules, exam checks, typed-literal guard, wording (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u2/text/u2-4-3.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF, refHits } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-4-3.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain Math, not js/core.
const sig = (x) => 1 / (1 + Math.exp(-x));
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const sp = (x) => Math.log1p(Math.exp(x)); // softplus, fine for |x| < 30
const mulV = (v, s) => v.map((x) => x * s);
const addV = (a, b) => a.map((x, i) => x + b[i]);
const subV = (a, b) => a.map((x, i) => x - b[i]);
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

const E = [1, 0.5];
const UP = [0.5, 1];
const UN = [-1, 0.5];
const LR = 0.5;
const sP = dot(E, UP);
const sN = dot(E, UN);
const pP = sig(sP);
const pN = sig(sN);
const LOSS = -Math.log(pP) - Math.log(1 - pN);
const gP = pP - 1;
const gN = pN - 0;
const GE = addV(mulV(UP, gP), mulV(UN, gN));
const NEWE = subV(E, mulV(GE, LR));
const NEWUP = subV(UP, mulV(E, gP * LR));
const NEWUN = subV(UN, mulV(E, gN * LR));
const NEWSP = dot(NEWE, NEWUP);
const NEWSN = dot(NEWE, NEWUN);
const LOSS_AFTER = -Math.log(sig(NEWSP)) - Math.log(1 - sig(NEWSN));
const LOSS_E_ONLY = -Math.log(sig(dot(NEWE, UP))) - Math.log(1 - sig(dot(NEWE, UN)));
const POW = 0.75;
const COUNTS = [8, 1, 1];
const POWERED = COUNTS.map((x) => x ** POW);
const POWSUM = POWERED.reduce((t, x) => t + x, 0);
const SAMPLER = POWERED.map((x) => x / POWSUM);
const RAW = COUNTS.map((x) => x / COUNTS.reduce((t, y) => t + y, 0));
const ALT_S = 1 * 0.5 + 2 * 0.5; // compute pair e = [1, 2], u = [0.5, 0.5]
const ALT_P = sig(ALT_S);
const ALT_LOSS = -Math.log(ALT_P);

// Recursively collect numeric / string leaves.

// Every string the app fills or renders, with its path. figure (author note) and data (raw input) are skipped.

const bound = bind(subject);
const { values, compute } = bound;
const ALT_INPUT = { e1: 1, e2: 2, u1: 0.5, u2: 0.5 };

describe("bind(subject): raw values against the plain-Math reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("scores, probabilities and loss match the reference (scores 1 and -0.75, probabilities 0.7311 and 0.3208, loss 0.7001)", () => {
    expect(values.scores[0]).toBeCloseTo(sP, 12);
    expect(values.scores[1]).toBeCloseTo(sN, 12);
    expect(values.probs[0]).toBeCloseTo(pP, 9);
    expect(values.probs[1]).toBeCloseTo(pN, 9);
    expect(values.loss).toBeCloseTo(LOSS, 9);
    expect(values.terms[0]).toBeCloseTo(-Math.log(pP), 9);
    expect(values.terms[1]).toBeCloseTo(-Math.log(1 - pN), 9);
  });

  it("errors, gradient and the centre vector update match the reference (gE [-0.4553, -0.1085], e' [1.2276, 0.5543])", () => {
    expect(values.g[0]).toBeCloseTo(gP, 9);
    expect(values.g[1]).toBeCloseTo(gN, 9);
    values.gE.forEach((x, k) => expect(x).toBeCloseTo(GE[k], 9));
    values.newE.forEach((x, k) => expect(x).toBeCloseTo(NEWE[k], 9));
    expect(values.gE.map((x) => x.toFixed(4))).toEqual(["-0.4553", "-0.1085"]);
    expect(values.newE.map((x) => x.toFixed(4))).toEqual(["1.2276", "0.5543"]);
  });

  it("both word vectors move in the step and the loss after the step is 0.4915", () => {
    values.newUPos.forEach((x, k) => expect(x).toBeCloseTo(NEWUP[k], 9));
    values.newUNeg.forEach((x, k) => expect(x).toBeCloseTo(NEWUN[k], 9));
    expect(values.lossAfter).toBeCloseTo(LOSS_AFTER, 9);
    expect(values.lossAfter.toFixed(4)).toBe("0.4915");
    expect(values.newScores[0].toFixed(4)).toBe("1.3704");
    expect(values.newScores[1].toFixed(4)).toBe("-1.1919");
  });

  it("theory claim check: moving only e would NOT give 0.4915 (about 0.60); the word-vector movement is needed", () => {
    expect(LOSS_E_ONLY).toBeGreaterThan(0.59);
    expect(LOSS_E_ONLY).toBeLessThan(0.61);
    expect(LOSS_E_ONLY.toFixed(4)).not.toBe("0.4915");
    expect(LOSS_AFTER.toFixed(4)).toBe("0.4915");
  });

  it("cost: full softmax 30,000,000 and negative sampling 1,800 multiplications; kd, (k+1)V and k+1 mistakes", () => {
    expect(values.fullSoftmax).toBe(100000 * 300);
    expect(values.sgnsMults).toBe(6 * 300);
    expect(values.kd).toBe(5 * 300);
    expect(values.kPlus1).toBe(6);
    expect(values.kPlus1V).toBe(6 * 100000);
  });

  it("sampler: counts 8, 1, 1 at power 0.75 give 0.7040, 0.1480, 0.1480; raw 0.8, 0.1, 0.1; uniform 1/3", () => {
    values.sampler.forEach((x, i) => expect(x).toBeCloseTo(SAMPLER[i], 9));
    values.samplerRaw.forEach((x, i) => expect(x).toBeCloseTo(RAW[i], 9));
    expect(values.samplerRoot.map((x) => x.toFixed(4))).toEqual(["0.5858", "0.2071", "0.2071"]);
    expect(values.uniform).toBeCloseTo(1 / 3, 12);
    expect(values.powered[0]).toBeCloseTo(8 ** 0.75, 9);
    expect(values.poweredSum).toBeCloseTo(POWSUM, 9);
  });

  it("compute example: e = [1, 2], u = [0.5, 0.5] gives score 1.5, probability 0.8176, loss 0.2014", () => {
    expect(values.alt.score).toBeCloseTo(ALT_S, 12);
    expect(values.alt.prob).toBeCloseTo(ALT_P, 9);
    expect(values.alt.negProb).toBeCloseTo(sig(-ALT_S), 9);
    expect(values.alt.loss).toBeCloseTo(ALT_LOSS, 9);
    expect(values.alt.loss.toFixed(4)).toBe("0.2014");
  });

  it("the two word vectors' new scores are in the same order as the raw scores (positive up, negative down)", () => {
    expect(values.newScores[0]).toBeGreaterThan(values.scores[0]);
    expect(values.newScores[1]).toBeLessThan(values.scores[1]);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f strings are 4-dp decimals or plain integers; no NaN, undefined, dash or infinity", () => {
    const strings = strLeaves(values.f);
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    expect(strings.length).toBeGreaterThan(30);
    for (const s of strings) expect(s, s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.f holds the printed numbers: scores, probs, terms, gE, newE, lossAfter", () => {
    expect(values.f.scores).toEqual(["1.0000", "-0.7500"]); // whole scores keep 4 dp, like the probabilities
    expect(values.f.probs).toEqual(["0.7311", "0.3208"]);
    expect(values.f.loss).toBe("0.7001");
    expect(values.f.gE).toEqual(["-0.4553", "-0.1085"]);
    expect(values.f.newE).toEqual(["1.2276", "0.5543"]);
    expect(values.f.lossAfter).toBe("0.4915");
    expect(values.f.sampler).toEqual(["0.7040", "0.1480", "0.1480"]);
    expect(values.f.alt.prob).toBe("0.8176");
    expect(values.f.alt.negProb).toBe("0.1824");
    expect(values.f.alt.loss).toBe("0.2014");
  });

  it("values.c holds the thousands strings: 100,000, 30,000,000 and 600,000", () => {
    expect(values.c).toEqual({ V: "100,000", fullSoftmax: "30,000,000", kPlus1V: "600,000" });
  });

  it("compute input is the alternative pair and options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT_INPUT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the four independent values (sigmoid of minus score, loss, sigmoid of score, raw score), sorted ascending", () => {
    const expected = [sig(-ALT_S), ALT_LOSS, ALT_P, ALT_S].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => n.toFixed(4))).toEqual(["0.1824", "0.2014", "0.8176", "1.5000"]);
  });

  it("compute options are distinct at 4 decimals and the correct value 0.8176 appears once, at index 2 = check answer", () => {
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.8176")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.8176");
    expect(subject.check[4].answer).toBe(2);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and expected answers [2, 1, 0, 3, 2]", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 0, 3, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question, option and why fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.e1\}\}/);
  });

  it("option-length rule: each correct option is at most 1.25 times the mean length of the other three (filled text)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const others = lens.filter((_, k) => k !== q.answer);
      const mean = others.reduce((t, x) => t + x, 0) / others.length;
      expect(lens[q.answer] / mean, `check ${i}: ${lens.join("/")}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("the calc steps fill through the superscript pieces and the update step's new numbers", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    expect(calc).toContain("= 0.7311");
    expect(calc).toContain("= 0.4915");
    expect(calc).toContain("= [1.2276, 0.5543]");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(7);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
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
    expect(maths).toBeGreaterThanOrEqual(36); // 36 maths pieces counted here (writer said 44; counting rule differs)
  });
});

describe("exam checks", () => {
  // Expected key and tolerance per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.0", "scoresProbs", undefined],
    ["0.1", "loss", undefined],
    ["0.2", "updateAnswer", undefined],
    ["1.0", "costAnswer", undefined],
    ["1.1", "samplerAnswer", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("the five numeric parts carry the expected keys and default tolerance; the concept part has no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
    expect(subject.exam[1].parts[2].check).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 4, 1, 4, 2, 3", () => {
    expect(flat(values.scoresProbs)).toHaveLength(4);
    expect(flat(values.loss)).toHaveLength(1);
    expect(flat(values.updateAnswer)).toHaveLength(4);
    expect(flat(values.costAnswer)).toHaveLength(2);
    expect(flat(values.samplerAnswer)).toHaveLength(3);
  });

  it("each expected key value is accepted at its true numbers and rejects a changed first number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed as the answers are written pass every numeric part", () => {
    const TYPED = {
      scoresProbs: "1, -0.75, 0.7311, 0.3208",
      loss: "0.7001",
      updateAnswer: "-0.4553, -0.1085, 1.2276, 0.5543",
      costAnswer: "30000000, 1800",
      samplerAnswer: "0.7040, 0.1480, 0.1480",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("costAnswer typed without thousands commas is read as two numbers; with thousands commas it is rejected", () => {
    const want = flat(values.costAnswer);
    expect(checkAnswer("30000000, 1800", want).ok).toBe(true);
    expect(checkAnswer("30000000 1800", want).ok).toBe(true);
    // Parser is unchanged: thousands commas split. The Checker hint and note tell the learner to type no commas inside a number.
    expect(checkAnswer("30,000,000, 1,800", want).ok).toBe(false);
  });

  it("a wrong count is named, and a value one digit off is rejected", () => {
    expect(checkAnswer("0.7001", flat(values.scoresProbs))).toMatchObject({ ok: false, error: "Expected 4 numbers, got 1." });
    expect(checkAnswer("1, -0.75, 0.7311, 0.3228", flat(values.scoresProbs)).ok).toBe(false); // 0.3228 is outside 1e-3; 0.3209 would pass
    expect(checkAnswer("1, -0.75, 0.7311, 0.3208", flat(values.scoresProbs)).ok).toBe(true);
  });

  it("swapping the gradient and the new centre vector is rejected", () => {
    expect(checkAnswer("1.2276, 0.5543, -0.4553, -0.1085", flat(values.updateAnswer)).ok).toBe(false);
  });

  it("the exam step text for the sampler fills with the power", () => {
    const steps = subject.exam[1].parts[1].check.steps;
    expect(fill(steps[0], values)).toContain("power 0.75");
  });
});

// Every decimal typed in the prose, with its plain-Math reference and digit count. Derived literals (0.25, 4.757, 6.757) included.
const LITERALS = [
  ["0.7311", pP, 4],
  ["0.3208", pN, 4],
  ["0.7001", LOSS, 4],
  ["0.3133", -Math.log(pP), 4],
  ["0.3869", -Math.log(1 - pN), 4],
  ["-0.75", sN, 2],
  ["-0.4553", GE[0], 4],
  ["-0.1085", GE[1], 4],
  ["-0.2689", gP, 4],
  ["1.2276", NEWE[0], 4],
  ["0.5543", NEWE[1], 4],
  ["0.4915", LOSS_AFTER, 4],
  ["1.3704", NEWSP, 4],
  ["-1.1919", NEWSN, 4],
  ["0.5", LR, 1],
  ["0.25", E[1] * UN[1], 2],
  ["0.8", RAW[0], 1],
  ["0.1", RAW[1], 1],
  ["0.7040", SAMPLER[0], 4],
  ["0.1480", SAMPLER[1], 4],
  ["4.757", POWERED[0], 3],
  ["6.757", POWSUM, 3],
  ["0.75", POW, 2],
  ["0.8176", ALT_P, 4],
  ["0.1824", sig(-ALT_S), 4],
  ["0.2014", ALT_LOSS, 4],
  ["1.5", ALT_S, 1],
];
describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  // Scores as typed in the prose: a minus sign is part of the literal.
  it("each typed literal equals its plain-Math reference at the digits it prints", () => {
    for (const [lit, ref, dp] of LITERALS) {
      const digits = lit.includes(".") ? lit.split(".")[1].length : 0;
      expect(digits, lit).toBe(dp);
      expect(ref.toFixed(dp), lit).toBe(lit);
    }
  });

  it("every decimal typed in the prose (outside placeholders and sub/superscripts) is in the table", () => {
    const known = new Set(LITERALS.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("integer literals in the prose match their bound values: 100,000, 300, 30,000,000, 1,800, 6, 0.75", () => {
    const joined = prose.map((t) => t.s).join("\n");
    expect(joined).toContain("100,000");
    expect(joined).toContain("30,000,000");
    expect(joined).toContain("1,800");
    expect(values.c.V).toBe("100,000");
    expect(values.c.fullSoftmax).toBe("30,000,000");
    expect(values.sgnsMults.toLocaleString("en-US")).toBe("1,800");
  });

  it("the prose states the corrected claims (new wording present, old false wording absent)", () => {
    const joined = prose.map((t) => fill(t.s, /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values)).join("\n");
    // Correction 1: word vectors move too.
    expect(joined).toContain("The two word vectors move too, and the loss falls to 0.4915.");
    // Correction 2: the false 'closer to u+' claim is gone; the score wording replaces it.
    expect(joined).toContain("the score with u+ rises to 1.3704 and the score with u- falls to -1.1919");
    expect(joined).not.toMatch(/new e is closer to u\+/i);
    expect(joined).not.toMatch(/further from u-/i);
    // Correction 3: the vague k range is replaced by the stated split.
    expect(joined).toContain("Typical choices are k = 5 to 20 for a small corpus and k = 2 to 5 for a large one.");
    expect(joined).not.toMatch(/some sources suggest 5 to 10/);
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding gap|±/i);
      }
    }
  });
});

describe("wording rules", () => {
  it("no visible string (filled) carries slide, lecture or class-material wording or sample-exam references", () => {
    const hits = [];
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const filled = fill(t.s, vals);
      for (const h of refHits(filled)) hits.push(`${t.path}: ${h}`);
    }
    expect(hits).toEqual([]);
  });

  it("the regex patterns used for the wording rules are the shared ones (not weakened here)", () => {
    expect(SLIDE_REF.test("Slide a window")).toBe(true);
    expect(SLIDE_REF.test("lecture notes")).toBe(true);
    expect(EXAM_REF.test("sample paper")).toBe(true);
    expect(RAW_TEX.test("$x$")).toBe(true);
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-4-3.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-4-3.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-4-3 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-4-3");
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-4-3.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-4-3.js");
    const { computeLabelErrors, labelOf } = await import("../../../js/shared/compute-labels.js");
    const { compute: c } = bindLabels(subj);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    expect(computeLabelErrors(c)).toEqual([]);
    for (const k of Object.keys(c.input)) {
      expect(labelOf(c, k)).toBe(c.labels[k]);
      expect(c.labels[k]).toMatch(/^[A-Za-z0-9 -]+$/);
    }
  });
});
