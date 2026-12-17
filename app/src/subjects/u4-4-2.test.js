// 4.4.2 encoder-only, decoder-only and encoder-decoder: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import katex from "katex";
import { beforeAll, describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u4/text/u4-4-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u4-4-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

// Independent reference (plain arithmetic, not js/core): bidirectional n*n, causal n(n+1)/2, cross target*source.
const full = (n) => n * n;
const causal = (n) => (n * (n + 1)) / 2;

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const ALT = { nSrc: 3, nTgt: 5 }; // compute question input: not the worked example
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: compute.input } : values);

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw leaf is finite; no string leaves among the raw values (token names are not used here)", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    const { f, ...raw } = values; // f holds the display strings, checked below
    expect(strLeaves(raw)).toEqual([]);
  });

  it("the worked example is n = 4, nSrc = 4, nTgt = 4 and nPlus1 = 5", () => {
    expect(values.n).toBe(4);
    expect(values.nSrc).toBe(4);
    expect(values.nTgt).toBe(4);
    expect(values.nPlus1).toBe(5);
  });

  it("pair counts for the worked example match the independent reference: 16, 10, 6, 16, 42", () => {
    const n = 4;
    expect(values.fullPairs).toBe(full(n));
    expect(values.causalPairs).toBe(causal(n));
    expect(values.blockedPairs).toBe(full(n) - causal(n));
    expect(values.crossPairs).toBe(4 * 4);
    expect(values.allPairs).toBe(full(4) + causal(4) + 4 * 4);
    expect(values.encPairs).toBe(full(4));
    expect(values.decPairs).toBe(causal(4));
  });

  it("causal rows are the visible cells per row: 1, 2, 3, 4 (sum 10)", () => {
    expect(values.causalRows).toEqual([1, 2, 3, 4]);
    expect(values.causalRows.reduce((a, b) => a + b, 0)).toBe(causal(4));
  });

  it("exam keys: causalVisibleBlocked = [10, 6] and layerPairs = [16, 10, 16, 42]", () => {
    expect(values.causalVisibleBlocked).toEqual([10, 6]);
    expect(values.layerPairs).toEqual([16, 10, 16, 42]);
  });

  it("alternative compute input (3 source, 5 target) gives the reference counts: enc 9, dec 15, cross 15, total 39", () => {
    const enc = full(ALT.nSrc);
    const dec = causal(ALT.nTgt);
    const cross = ALT.nSrc * ALT.nTgt;
    expect(values.alt).toEqual({
      enc,
      dec,
      cross,
      total: enc + dec + cross,
      decFull: full(ALT.nTgt),
      decNoDiag: causal(ALT.nTgt) - ALT.nTgt,
      noCross: enc + dec,
    });
    expect(values.alt.total).toBe(39);
  });

  it("compute input is the alternative example and the options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, sorted ascending, each matching the reference", () => {
    const enc = full(3);
    const dec = causal(5);
    const cross = 15;
    const expected = [enc + dec, enc + (causal(5) - 5) + cross, enc + dec + cross, enc + full(5) + cross].sort((a, b) => a - b);
    expect(compute.options).toEqual(expected);
    expect(compute.options).toEqual([24, 34, 39, 49]);
  });

  it("the correct compute value (39, recomputed from the input) appears once, at the index the check names", () => {
    const { nSrc, nTgt } = compute.input;
    const right = full(nSrc) + causal(nTgt) + nSrc * nTgt;
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(compute.options[subject.check[4].answer]).toBe(right);
    expect(new Set(compute.options.map((n) => n.toFixed(4))).size).toBe(4);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds plain strings for integers (no decimals to print)", () => {
    expect(values.f.fullPairs).toBe("16");
    expect(values.f.causalRows).toEqual(["1", "2", "3", "4"]);
    expect(values.f.alt.total).toBe("39");
    // The counts print plain; the sentences and the decimal probabilities are the only other strings in f.
    const counts = { ...values.f, words: undefined, mlmInput: undefined, mlmTarget: undefined, clmInput: undefined, clmTarget: undefined, spanInput: undefined, spanTarget: undefined, mlmShare: undefined, nextProbs: undefined, nextNll: undefined, clmSum: undefined, clmRoundedSum: undefined, clmMean: undefined, clmLoss: undefined };
    expect(strLeaves(counts).every((s) => /^-?\d+$/.test(s))).toBe(true);
  });

  it("values.f has no NaN, undefined, dash placeholder or infinity", () => {
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞|Infinity/);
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
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question has four options and four whys", () => {
    for (const [i, q] of subject.check.entries()) {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
    }
  });

  const lengthRatio = (q) => {
    const others = q.options.filter((_, j) => j !== q.answer).map((s) => s.length);
    const mean = others.reduce((a, b) => a + b, 0) / others.length;
    return q.options[q.answer].length / mean;
  };
  it("the correct option is not much longer than the others (at most 1.25 times their mean length), questions 1 to 4", () => {
    for (const [i, q] of subject.check.entries()) expect(lengthRatio(q), `check ${i}`).toBeLessThanOrEqual(1.25);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.nSrc\}\}/);
  });

  it("the compute question's explanations use the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[0], vals)).toContain("24");
    expect(fill(subject.check[4].why[0], vals)).toContain("15");
    expect(fill(subject.check[4].why[2], vals)).toContain("3·3 = 9");
    expect(fill(subject.check[4].why[2], vals)).toContain("The total is 39.");
  });

  it("seeIt has five captions and workItOut has nine calc steps (six for the pairs, three for the objectives)", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(9);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsFor(t.path);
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
    expect(maths).toBeGreaterThanOrEqual(5); // this subject has few maths pieces: 2 calc, 1 calc, 1 calc, 1 formula
  });

  it("visible strings carry no slide, lecture, class-material or sample-exam wording (SLIDE_REF, EXAM_REF)", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
    }
  });

  it("no raw TeX leaks into prose: outside $...$ there is no stray $ and no backslash command", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue; // display maths, rendered by the KaTeX test
      const out = fill(t.s, valsFor(t.path));
      for (const part of splitMath(out)) {
        if (part.math) continue;
        expect(part.text, t.path).not.toMatch(RAW_TEX);
        expect(part.text, t.path).not.toMatch(/\\[A-Za-z]+/);
      }
    }
  });
});

// Integer literals of 10 or more are checked against the bound values; single digits are the token counts in the prose.
const boundInts = new Set(
  [...rawLeaves(values), ...rawLeaves(values.alt), ...compute.options]
    .filter((n) => Number.isInteger(n))
    .map(String),
);

describe("typed-literal guard (R38)", () => {
  // Filled inside beforeAll so a bad placeholder fails one test, not the whole file at collection.
  let filled;
  beforeAll(() => {
    filled = texts(subject).map((t) => ({ path: t.path, key: t.key, out: fill(t.s, valsFor(t.path)) }));
  });
  // Prose without maths or placeholders: the numbers a student reads as written.
  const bare = (s) => s.replace(/\$[^$]*\$/g, " ");

  it("each claimed sentence matches its bound value: 4 tokens, 16 full and 10 causal pairs", () => {
    const theory = filled.find((t) => t.path === "s.theory.7.points.1")?.out;
    expect(theory).toBe("With 4 tokens, bidirectional attention allows 16 pairs and causal attention 10.");
    expect(values.n).toBe(4);
    expect(values.fullPairs).toBe(16);
    expect(values.causalPairs).toBe(10);
  });

  it("the encoder-decoder claim 16 (encoder) + 10 (decoder) + 16 (cross) equals the bound counts", () => {
    const line = filled.find((t) => t.path === "s.theory.7.points.2")?.out;
    expect(line).toBe("An encoder-decoder with 4 source and 4 target tokens uses 16 (encoder) + 10 (decoder) + 16 (cross).");
    expect([values.encPairs, values.decPairs, values.crossPairs]).toEqual([16, 10, 16]);
    expect(values.encPairs + values.decPairs + values.crossPairs).toBe(42);
  });

  it("the exam answers state 4 · 4 = 16, 10 visible with 16 − 10 = 6 blocked, and the total 42", () => {
    const part0 = subject.exam[1].parts[0].answer;
    const part1 = subject.exam[1].parts[1].answer;
    const part2 = subject.exam[1].parts[2].answer;
    expect(part0).toBe("1 mark: every token may read every token. 1 mark: 4 · 4 = 16.");
    expect(part1).toBe("1 mark: visible cells are those on and below the diagonal, n(n+1)/2 = 10. 2 marks: blocked cells are those above it, 16 − 10 = 6.");
    expect(part2).toContain("encoder 4 · 4 = 16");
    expect(part2).toContain("cross-attention 4 · 4 = 16");
    expect(part2).toContain("total 42 pairs");
    expect(values.fullPairs - values.causalPairs).toBe(values.blockedPairs);
  });

  it("every two-digit integer in the visible prose is a bound value (no stray counts)", () => {
    for (const t of filled) {
      for (const m of bare(t.out).matchAll(/(?<![\w.])\d{2,}(?![\d.])/g)) {
        expect(boundInts.has(m[0]), `${t.path}: ${m[0]}`).toBe(true);
      }
    }
  });

  it("the theory and intuition claims are never 'at most' or 'at least' loose: no rounding or tolerance words", () => {
    for (const t of filled) {
      for (const sentence of t.out.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("intuition wording", () => {
  it("says what each decoder-only token reads, then the visible count out of the full grid, both from bound values", () => {
    const text = fill(subject.intuition.text, values);
    expect(text).toContain("each token reads only itself and the tokens before it, and 10 of the 16 pairs remain.");
    expect(text).not.toMatch(/first token/);
  });
});

describe("exam checks", () => {
  // Expected keys per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["1.0", "fullPairs"],
    ["1.1", "causalVisibleBlocked"],
    ["1.2", "layerPairs"],
    ["2.0", "mlmRecipe"],
    ["2.1", "spanSizes"],
    ["2.2", "clmLoss"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the six numeric parts carry the expected keys; item 1 has no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(subject.exam[0].parts.every((p) => p.check === undefined)).toBe(true);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key resolves to finite numbers (1, 2 and 4 of them)", () => {
    for (const x of checked) {
      const nums = flat(at(values, x.pt.check.expectedKey));
      expect(nums.length, x.pt.check.expectedKey).toBeGreaterThan(0);
      for (const n of nums) expect(Number.isFinite(n), x.pt.check.expectedKey).toBe(true);
    }
    expect(flat(values.fullPairs)).toHaveLength(1);
    expect(flat(values.causalVisibleBlocked)).toHaveLength(2);
    expect(flat(values.layerPairs)).toHaveLength(4);
    expect(flat(values.mlmRecipe)).toHaveLength(4);
    expect(flat(values.spanSizes)).toHaveLength(2);
    expect(flat(values.clmLoss)).toHaveLength(2);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed answers pass each numeric part and a wrong count is named", () => {
    expect(checkAnswer("16", flat(values.fullPairs)).ok).toBe(true);
    expect(checkAnswer("10, 6", flat(values.causalVisibleBlocked)).ok).toBe(true);
    expect(checkAnswer("16, 10, 16, 42", flat(values.layerPairs)).ok).toBe(true);
    expect(checkAnswer("16, 10, 16, 41", flat(values.layerPairs)).ok).toBe(false);
    expect(checkAnswer("10", flat(values.causalVisibleBlocked))).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
  });

  it("the check labels are plain words: no maths, no TeX, no placeholders", () => {
    for (const x of checked) {
      expect(x.pt.check.label).not.toMatch(/[$\\{}_^]/);
      expect(x.pt.check.label.length).toBeGreaterThan(5);
    }
  });

  it("the exam step text fills with the real numbers", () => {
    expect(fill(subject.exam[1].parts[1].check.steps[0], values)).toBe(
      "Count the cells on and below the diagonal, then subtract that from the full grid.",
    );
    expect(fill(subject.exam[1].parts[2].check.steps[0], values)).toBe("Count each grid on its own, then add the three counts.");
  });
});

describe("pretraining objectives (optimised content)", () => {
  it("the BERT recipe on 200 tokens: 15% is 30 chosen, 80/10/10 gives 24, 3, 3 (typed by hand)", () => {
    expect(values.mlmN).toBe(200);
    expect(values.mlmPct).toBe(15);
    expect(values.mlmSplit).toEqual([80, 10, 10]);
    expect(values.mlmRecipe).toEqual([30, 24, 3, 3]);
    expect(values.mlmChosen).toBe(0.15 * 200);
    expect(values.mlmMask + values.mlmRandom + values.mlmKeep).toBe(values.mlmChosen);
  });

  it("span corruption on the ten-token sentence with spans [2,4) and [8,9): input 9 tokens, target 6 (T5 paper example)", () => {
    expect(values.spanTokens).toBe(10);
    expect(values.spanLens).toEqual([2, 1]);
    expect(values.spanCut).toBe(3);
    expect(values.spanCount).toBe(2);
    expect(values.spanSizes).toEqual([9, 6]);
    expect(values.spanInputLen).toBe(10 - 3 + 2);
    expect(values.spanTargetLen).toBe(3 + 2 + 1);
    expect(values.f.spanInput).toBe("Thank you <X> me to your party <Y> week");
    expect(values.f.spanTarget).toBe("<X> for inviting <Y> last <Z>");
    expect(values.f.mlmInput).toBe("Thank you for [MASK] me to your party [MASK] week");
    expect(values.f.mlmTarget).toBe("inviting, last");
  });

  it("causal loss on 0.5, 0.25, 0.8: -ln gives ln 2, ln 4, 0.2231; the product is 0.1 so the sum is ln 10 and the mean ln 10 / 3", () => {
    expect(values.clmCount).toBe(3);
    expect(values.nextNll[0]).toBeCloseTo(Math.LN2, 12);
    expect(values.nextNll[1]).toBeCloseTo(2 * Math.LN2, 12);
    expect(values.nextNll[2]).toBeCloseTo(0.22314355, 8);
    expect(values.clmSum).toBeCloseTo(Math.log(10), 12);
    expect(values.clmMean).toBeCloseTo(Math.log(10) / 3, 12);
    expect(values.f.clmSum).toBe("2.3026");
    expect(values.f.clmMean).toBe("0.7675");
  });

  it("the typed exam answers pass the three new parts", () => {
    expect(checkAnswer("30, 24, 3, 3", flat(values.mlmRecipe)).ok).toBe(true);
    expect(checkAnswer("9, 6", flat(values.spanSizes)).ok).toBe(true);
    expect(checkAnswer("2.3026, 0.7675", flat(values.clmLoss)).ok).toBe(true);
    expect(checkAnswer("30, 24, 3, 2", flat(values.mlmRecipe)).ok).toBe(false);
    expect(checkAnswer("9, 7", flat(values.spanSizes)).ok).toBe(false);
  });

  it("every decimal typed in the prose is a bound value at the digits it prints", () => {
    const allowed = new Map([
      ["0.15", values.mlmShare],
      ["0.5", 0.5],
      ["0.25", 0.25],
      ["0.8", 0.8],
    ]);
    const texts4 = texts(subject).map((t) => ({ path: t.path, out: fill(t.s, valsFor(t.path)).replace(/\$[^$]*\$/g, " ") }));
    const found = new Set();
    for (const t of texts4) for (const m of t.out.matchAll(/(?<![\w.])\d+\.\d+/g)) if (!/^\d\.\d{4}$/.test(m[0])) found.add(m[0]);
    for (const lit of found) expect(allowed.has(lit), lit).toBe(true);
    expect(values.nextProbs).toEqual([0.5, 0.25, 0.8]);
    expect(values.mlmShare).toBe(0.15);
  });

  it("the last Theory group is Remember with 3 to 5 bullets, and the objective groups come before Who can see whom", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels.at(-1)).toBe("Remember");
    expect(subject.theory.at(-1).points.length).toBeGreaterThanOrEqual(3);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
    expect(labels.slice(4, 8)).toEqual([
      "Encoder-only objective: masked language modelling",
      "Decoder-only objective: causal language modelling",
      "Encoder-decoder objective: span corruption",
      "Who can see whom",
    ]);
  });

  it("every exam model answer is written mark by mark, and the marks it names add up to the part's marks", () => {
    for (const [i, p] of subject.exam.entries()) {
      let total = 0;
      for (const [j, pt] of p.parts.entries()) {
        const named = [...pt.answer.matchAll(/(\d+) marks?:/g)].reduce((a, m) => a + Number(m[1]), 0);
        expect(named, `exam ${i}.${j}`).toBe(pt.marks);
        total += pt.marks;
      }
      expect(total, `exam ${i}`).toBe(10);
    }
  });

  it("the pairing question names the family objectives and its explanations fill with the recipe and span numbers", () => {
    const q = subject.check[3];
    expect(q.answer).toBe(2);
    expect(fill(q.why[2], values)).toContain("15% of the tokens (30 of 200)");
    expect(fill(q.why[2], values)).toContain("3 removed tokens of 10");
  });
});

describe("wiring rules", () => {
  it("the text module is plain data with no imports", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "js/units/u4/text/u4-4-2.js"), "utf8");
    expect(body).not.toMatch(/^import\s/m);
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u4-4-2.js"), "utf8");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("registry loads { subject, bind } for u4-4-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-4-2");
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});

describe("Work it out question and step asks (R117, R119)", () => {
  const steps = subject.workItOut.steps;
  it("the question names the layer total and ends with the parts that follow", () => {
    const q = fill(subject.workItOut.question, values);
    expect(q).toContain("the total pairs in one encoder layer plus one decoder layer with its cross-attention");
    expect(q).toMatch(/Further parts follow\.$/);
    expect(q).not.toMatch(/each states its givens/);
  });
  it("steps 7 to 9 carry an ask with the givens; no earlier step does", () => {
    steps.slice(0, 6).forEach((st) => expect(st.ask).toBeUndefined());
    const asks = steps.slice(6).map((st) => fill(st.ask, values));
    expect(asks[0]).toContain("200 tokens: 15% chosen, split 80%, 10% and 10%");
    expect(asks[1]).toContain("10-token sentence with spans of 2 and 1 tokens");
    expect(asks[2]).toContain("0.5000, 0.2500 and 0.8000");
  });
  it("step 9 says the exact sum and the rounded terms differ in the last digit", () => {
    const calc = fill(steps[8].calc, values);
    expect(calc).toContain("sum = 2.3026 (exact; the rounded terms add to 2.3025); mean = 2.3026 / 3 = 0.7675");
    expect(values.clmRoundedSum).toBeCloseTo(0.6931 + 1.3863 + 0.2231, 10);
  });
});
