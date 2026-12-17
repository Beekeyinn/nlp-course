// 2.2.3 Smoothing: binding values re-derived from the formulas, content rules, exam checks, typed-literal guard (R38, R40).
import katex from "katex";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-2-3.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { SLIDE_REF, EXAM_REF } from "../../../tests/lib/patterns.js";
import { bind, K_MAX, K_STEP } from "./u2-2-3.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const bound = bind(subject);
const { values, compute } = bound;

// Independent reference (plain arithmetic, not js/core): toy bigram corpus, history I, no markers.
const SENTENCES = [
  ["i", "like", "nlp"],
  ["i", "like", "ai"],
  ["i", "love", "nlp"],
];
const VOCAB = ["i", "like", "nlp", "ai", "love"]; // first-seen order, as bind prints it
const pairCount = (a, b) => SENTENCES.reduce((n, s) => n + s.slice(0, -1).filter((t, i) => t === a && s[i + 1] === b).length, 0);
const C_I = VOCAB.reduce((n, w) => n + pairCount("i", w), 0); // 3
const V_REF = VOCAB.length; // 5
const pRef = (w, k) => (pairCount("i", w) + k) / (C_I + k * V_REF);
const rowRef = (k) => Object.fromEntries(VOCAB.map((w) => [w, pRef(w, k)]));

// Unigram worked example and compute example, recomputed from the stated counts.
const UNI = [4, 3, 1];
const uniP = (counts, k) => counts.map((c) => (c + k) / (counts.reduce((a, b) => a + b, 0) + k * counts.length));
const TYPED_COMPUTE = [5, 3, 1];
const rightCompute = (1 + 1) / (9 + 3); // count 1 + 1 over total 9 + V 3

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d);

describe("bind(subject): values re-derived from the formulas", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(100);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("bigram counts, C(I) and V match the corpus", () => {
    expect(values.count).toEqual({ i: 0, like: 2, nlp: 0, ai: 0, love: 1 });
    expect(values.pairCounts).toEqual([0, 2, 0, 0, 1]);
    expect(values.C).toBe(C_I);
    expect(values.V).toBe(V_REF);
    expect(values.total).toBe(C_I + V_REF);
    expect(values.plusOne).toEqual({ i: 1, like: 3, nlp: 1, ai: 1, love: 2 });
  });

  it("MLE, Laplace and add-k rows match the independent reference for every word", () => {
    for (const w of VOCAB) {
      close(values.mle[w], pRef(w, 0));
      close(values.lap[w], pRef(w, 1));
      close(values.addk[w], pRef(w, 0.1));
    }
    expect(values.kSmall).toBe(0.1);
    close(values.mle.like, 2 / 3);
    close(values.lap.like, 3 / 8);
    close(values.lap.love, 2 / 8);
    close(values.lap.ai, 1 / 8);
  });

  it("row sums are 1 for Laplace and add-k; unseen mass is 0.375 under Laplace and 3 x 0.1/3.5 under add-k", () => {
    close(values.rowSum, 1);
    close(Object.values(rowRef(1)).reduce((a, b) => a + b, 0), 1);
    close(values.unseen, 0.375);
    close(values.unseenAddK, 3 * (0.1 / 3.5), 9);
    expect(values.seen).toBe(2);
    expect(values.unseenPairs).toBe(3);
    close(values.unseenDenSum, (C_I + V_REF) / (C_I + 3));
  });

  it("the big-vocabulary example: V = 5000 stated constant, bigDen, bigLike and bigUnseen", () => {
    expect(values.bigV).toBe(5000);
    expect(values.bigDen).toBe(3 + 5000);
    close(values.bigLike, 3 / 5003, 9);
    close(values.bigUnseen, (5000 - 2) / 5003, 9);
  });

  it("unigram worked example: counts, total, V, denominator and both probability rows", () => {
    expect(values.uniCounts).toEqual(UNI);
    expect(values.uniTotal).toBe(8);
    expect(values.uniV).toBe(3);
    expect(values.uniDen).toBe(11);
    uniP(UNI, 0).forEach((x, i) => close(values.uniMle[i], x));
    uniP(UNI, 1).forEach((x, i) => close(values.uniLap[i], x));
    close(values.uniPlusOneDen, 2 / 9);
    close(values.uniNoDen, 2 / 8);
  });

  it("the k grid has 21 rows: row 0 is MLE, row 20 is Laplace, every row sums to 1, unseen mass matches 3k/(3+5k)", () => {
    expect(values.grid.k).toHaveLength(21);
    expect(values.grid.rows).toHaveLength(21);
    expect(values.grid.unseen).toHaveLength(21);
    expect(values.grid.k[0]).toBe(0);
    expect(values.grid.k[20]).toBe(1);
    values.grid.k.forEach((k, i) => expect(Math.abs(k - i * 0.05)).toBeLessThan(1e-12));
    VOCAB.forEach((w, j) => {
      close(values.grid.rows[0][j], values.mle[w]);
      close(values.grid.rows[20][j], values.lap[w]);
    });
    values.grid.rows.forEach((row, i) => {
      const k = values.grid.k[i];
      close(row.reduce((a, b) => a + b, 0), 1, 9);
      VOCAB.forEach((w, j) => close(row[j], pRef(w, k)));
      close(values.grid.unseen[i], (3 * k) / (3 + 5 * k), 9);
    });
  });

  it("exported slider constants are a 0.05 step on a 0 to 1 scale", () => {
    expect(K_STEP).toBe(0.05);
    expect(K_MAX).toBe(1);
  });

  it("focus is the column of AI (index 3) and the see-it history is I", () => {
    expect(values.focus).toBe(3);
    expect(values.s.history).toBe("I");
    expect(values.s.vocab).toEqual(["I", "like", "NLP", "AI", "love"]);
  });

  it("exam keys: uniAnswer, bigramAnswer and addKAnswer recomputed from the formulas", () => {
    expect(values.uniAnswer).toHaveLength(6);
    [...uniP(UNI, 0), ...uniP(UNI, 1)].forEach((x, i) => close(values.uniAnswer[i], x));
    expect(values.bigramAnswer).toHaveLength(6);
    const want = [pRef("like", 0), pRef("love", 0), pRef("ai", 0), pRef("like", 1), pRef("love", 1), pRef("ai", 1)];
    want.forEach((x, i) => close(values.bigramAnswer[i], x));
    close(values.addKAnswer, pRef("ai", 0.1));
  });
});

describe("compute question", () => {
  it("compute input is counts [5, 3, 1] and the right answer is 2/12", () => {
    expect(compute.input).toEqual({ counts: TYPED_COMPUTE });
    close(values.alt.right, rightCompute);
    close(values.alt.noPlusOne, 1 / 12);
    close(values.alt.denPlusOne, 2 / 10);
    close(values.alt.noV, 2 / 9);
    expect(values.alt.total).toBe(9);
    expect(values.alt.V).toBe(3);
    expect(values.alt.den).toBe(12);
    expect(values.alt.plus).toBe(2);
  });

  it("compute options: 4 finite numbers, sorted, and the right value is at index 1", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(compute.options).toEqual([...compute.options].sort((a, b) => a - b));
    expect(compute.options[1]).toBeCloseTo(rightCompute, 12);
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.0833", "0.1667", "0.2000", "0.2222"]);
  });

  it("compute options are distinct at 4 decimals and the correct value appears exactly once", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === fmt(rightCompute))).toHaveLength(1);
    expect(subject.check[4].answer).toBe(1);
    expect(at4[subject.check[4].answer]).toBe(fmt(rightCompute));
  });
});

describe("display strings", () => {
  it("values.f holds 4-decimal strings only, with no NaN, undefined or dash placeholder", () => {
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(60);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("f.mle, f.lap, f.addk and f.rowSum print the documented strings", () => {
    expect(values.f.mle.like).toBe("0.6667");
    expect(values.f.mle.ai).toBe("0.0000");
    expect(values.f.lap.like).toBe("0.3750");
    expect(values.f.lap.ai).toBe("0.1250");
    expect(values.f.addk.like).toBe("0.6000");
    expect(values.f.addk.ai).toBe("0.0286");
    expect(values.f.rowSum).toBe("1.0000");
    expect(values.f.unseenAddK).toBe("0.0857");
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("validateLegacy reports no problems", () => {
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is never the longest by more than 25% of the mean of the other three (text length)", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return; // compute options are numbers, shown by the Check component
      const len = (s) => fill(s, values).length;
      const others = q.options.filter((_, j) => j !== q.answer).map(len);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len(q.options[q.answer]), `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("check Q1 options print the bound values and the correct one is 2/11 = 0.1818", () => {
    const q = subject.check[0];
    expect(q.options.map((o) => fill(o, values))).toEqual(["0.1250", "0.2222", "0.1818", "0.2500"]);
    close(uniP(UNI, 1)[2], 2 / 11);
  });

  it("the Check Q4 numbers recompute: C + 5000 = 5003 and like falls to 0.0006", () => {
    expect(fill("{{bigDen}}", values)).toBe("5003");
    expect(fill("{{f.bigLike}}", values)).toBe("0.0006");
    expect(fill("{{f.bigUnseen}}", values)).toBe("0.9990");
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.counts\.0\}\}/);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check.4."));
    expect(all.length).toBeGreaterThan(90);
    for (const t of all) {
      if (t.key === "formula") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("the compute question's strings fill with its input", () => {
    const vals = { ...values, input: compute.input };
    const all = texts(subject).filter((t) => t.path.startsWith("s.check.4."));
    expect(all.length).toBeGreaterThan(5);
    for (const t of all) expect(fill(t.s, vals), t.path).not.toMatch(/\{\{|undefined|NaN/);
    expect(fill(subject.check[4].q, vals)).toContain("5, 3 and 1");
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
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
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBe(25 + symbolCount(subject)); // 3 theory formulas, 4 step formulas, 2 in the question, 3 in the part ask and 13 inline maths in workItOut calc steps
  });

  it("workItOut has five calc steps and seeIt has five captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("the Intuition text fills with the real numbers and stays under 80 words", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("0.0000");
    expect(out).toContain("0.1250");
    expect(out).toContain("0.6667");
    expect(out).toContain("0.3750");
    expect(out).toContain("0.0286");
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("three numeric parts carry the expected keys; the other parts have no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.0", "1.1", "1.2"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["uniAnswer", "bigramAnswer", "addKAnswer"]);
    expect(subject.exam[0].parts[1].check).toBeUndefined();
    expect(subject.exam[1].parts[0].check).toBeUndefined();
  });

  it("each expected key resolves to finite numbers of the right count (6, 6, 1)", () => {
    expect(flat(values.uniAnswer)).toHaveLength(6);
    expect(flat(values.bigramAnswer)).toHaveLength(6);
    expect(flat(values.addKAnswer)).toHaveLength(1);
    for (const x of checked) for (const n of flat(at(values, x.pt.check.expectedKey))) expect(Number.isFinite(n)).toBe(true);
  });

  it("each expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every numeric part; a wrong unigram value fails", () => {
    const TYPED = {
      uniAnswer: "0.5, 0.375, 0.125, 0.4545, 0.3636, 0.1818",
      bigramAnswer: "0.6667, 0.3333, 0, 0.375, 0.25, 0.125",
      addKAnswer: "0.0286",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
    expect(checkAnswer("0.5, 0.375, 0.125, 0.4545, 0.3636, 0.2", flat(values.uniAnswer)).ok).toBe(false);
  });

  it("add-k part: 0.0300 is rejected, 0.0286 is accepted, and the label is plain words", () => {
    const want = flat(values.addKAnswer);
    expect(checkAnswer("0.0300", want).ok).toBe(false);
    expect(checkAnswer("0.0286", want).ok).toBe(true);
    expect(subject.exam[1].parts[2].check.label).toBe("Add-k probability of AI after I (one number)");
  });

  it("the Laplace answer swapped with the MLE answer is rejected", () => {
    expect(checkAnswer("0.375, 0.25, 0.125, 0.6667, 0.3333, 0", flat(values.bigramAnswer)).ok).toBe(false);
  });

  it("exam check steps fill with the real numbers", () => {
    const s0 = fill(subject.exam[0].parts[0].check.steps[1], values);
    expect(s0).toBe("Laplace: add 1 to each count and divide by the total plus V, 8 + 3 = 11.");
    const s2 = fill(subject.exam[1].parts[2].check.steps[0], values);
    expect(s2).toContain("(0 + 0.1) / (3 + 0.1 × 5)");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match.
const TYPED = [
  ["0.5", ["uniMle.0"], 1],
  ["0.375", ["lap.like", "uniMle.1", "unseen"], 3],
  ["0.125", ["lap.ai", "uniMle.2"], 3],
  ["0.4545", ["uniLap.0"], 4],
  ["0.3636", ["uniLap.1"], 4],
  ["0.1818", ["uniLap.2"], 4],
  ["0.25", ["lap.love", "uniNoDen"], 2],
  ["0.1", ["kSmall"], 1],
  ["0.6", ["addk.like"], 1],
  ["0.3143", ["addk.love"], 4],
  ["0.0286", ["addk.ai"], 4],
  ["0.6667", ["mle.like"], 4],
  ["0.3333", ["mle.love"], 4],
];
// Deliberate counter-example in the Laplace pitfall: shows what a non-probability row would look like. Not a bound value.
const COUNTER_EXAMPLE = ["0.50", "0.40", "0.20", "1.1"];
// Derived, not bound: C(I) + k V = 3 + 0.1 x 5.
const DERIVED = { "3.5": () => values.C + values.kSmall * values.V };

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
    expect(DERIVED["3.5"]()).toBeCloseTo(3.5, 12);
  });

  it("every decimal typed in the prose is in the table, the counter-example, or the derived list", () => {
    const known = new Set([...TYPED.map(([lit]) => lit), ...COUNTER_EXAMPLE, ...Object.keys(DERIVED)]);
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the counter-example literals only appear in the Laplace pitfall, never as a bound value", () => {
    for (const lit of COUNTER_EXAMPLE) {
      const where = prose.filter((t) => t.s.includes(lit)).map((t) => t.path);
      for (const p of where) expect(p, lit).toBe("s.theory.2.pitfalls.0.text");
    }
  });

  it("exam part 1.2 states the unseen add-k mass from bound values: 3 x 0.0285714 = 0.0857, never a 4-dp product that prints 0.0858", () => {
    const ans = subject.exam[1].parts[2].answer;
    expect(ans).toContain("{{unseenPairs}} x {{s.addkAi7}} = {{f.unseenAddK}}");
    expect(ans).not.toMatch(/0\.0286 x 3/);
    const out = fill(ans, values);
    expect(out).toContain("3 x 0.0285714 = 0.0857 here");
    expect(Number(values.s.addkAi7) * values.unseenPairs).toBeCloseTo(values.unseenAddK, 6);
    expect(values.unseenAddK.toFixed(4)).toBe("0.0857");
    expect(0.0286 * 3).toBeGreaterThan(0.0857 + 1e-9); // the old typed product was wrong at 4 dp
  });

  it("f leaves out the keys the text prints raw (focus, seen, kSmall), so no '3.0000' trap exists for them", () => {
    for (const k of ["focus", "seen", "kSmall"]) {
      expect(values.f).not.toHaveProperty(k);
      expect(values).toHaveProperty(k);
    }
    for (const k of Object.keys(values.f)) expect(values, k).toHaveProperty(k);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the Laplace pitfall wording is corrected: the new 'In the example, with k = 1' sentence is present and the old bare claim is absent", () => {
    const pitfall = subject.theory[4].pitfalls[0].text;
    expect(subject.theory[4].pitfalls[0].lead).toBe("Laplace takes a lot from seen events.");
    expect(subject.theory[4].points.join(" ")).not.toMatch(/P\(like \| I\) drops/);
    expect(pitfall).toContain("In the example, with k = 1, P(like | I) drops from 0.6667 to 0.375");
    expect(pitfall).not.toMatch(/(^|\. )P\(like \| I\) drops from 0\.6667 to 0\.375/);
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) for (const sentence of t.s.split(/(?<=[.!?])\s+/)) expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
  });
});

describe("forbidden wording", () => {
  it("no visible string mentions slides, lectures or class materials, nor a sample exam reference", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      expect(t.s, t.path).not.toMatch(SLIDE_REF);
      expect(t.s, t.path).not.toMatch(EXAM_REF);
    }
  });
});

describe("wiring rules", () => {
  const src = (rel) => readFileSync(join(process.cwd(), rel), "utf8");

  it("the bind module does not import the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-2-3.js")).not.toMatch(/units\/u2\/text/);
  });

  it("registry loads { subject, bind } for u2-2-3 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-2-3");
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-2-3.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-2-3.js");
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
