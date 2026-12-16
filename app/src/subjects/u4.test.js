// 4.2.2 pilot: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-2-2.js";
import { validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-2-2.js";
import { texts, rawLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Closed-form Q1 values, computed here (not from js/core) so the golden check is independent.
const SQRT2 = Math.SQRT2;
const W1 = 1 / (1 + Math.exp(-(2 - 1) / SQRT2)); // softmax of [2, 1] / sqrt(2), first entry
const EXACT = [1 + 2 * W1, 4 - 2 * W1]; // W1*[3,2] + (1-W1)*[1,4]
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined });
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("matches the Q1 golden values (scores, scaled, weights, exact and hand output)", () => {
    expect(values.scores).toEqual([2, 1]);
    expect(values.scaled[0]).toBeCloseTo(SQRT2, 12);
    expect(values.scaled[1]).toBeCloseTo(1 / SQRT2, 12);
    expect(values.weights[0]).toBeCloseTo(W1, 12);
    expect(values.weights[1]).toBeCloseTo(1 - W1, 12);
    expect(values.out[0]).toBeCloseTo(EXACT[0], 12);
    expect(values.out[1]).toBeCloseTo(EXACT[1], 12);
    expect(values.outRounded[0]).toBeCloseTo(0.6698 * 3 + 0.3302, 9);
    expect(values.outRounded[1]).toBeCloseTo(0.6698 * 2 + 0.3302 * 4, 9);
    expect(values.dk).toBe(2);
    expect(values.sqrtDk).toBeCloseTo(SQRT2, 12);
  });

  it("scale example: d_k = 64 gives an 8 raw gap and saturated weights", () => {
    expect(values.bigDk).toBe(64);
    expect(values.sdRaw).toBeCloseTo(8, 12);
    expect(values.bigWeights[0]).toBeCloseTo(1 / (1 + Math.exp(-8)), 12);
    expect(values.sdScaled).toBeCloseTo(1, 12);
  });

  it("second example and alice are the expected shapes", () => {
    expect(values.var1Scaled.flat()).toHaveLength(2);
    expect(values.var1OutRounded).toHaveLength(2);
    expect(values.aliceWeights).toHaveLength(2);
    expect(values.aliceOut).toHaveLength(2);
    expect(values.aliceOut.flat()).toHaveLength(4);
    expect(values.aliceScaled.flat()).toHaveLength(4);
    expect(values.aliceWeights.flat().every((x) => x > 0 && x < 1)).toBe(true);
  });

  it("flattened exam chains have the counts the checker asks for", () => {
    expect(flat(values.q1Chain)).toHaveLength(6);
    expect(flat(values.var1ScoresScaled)).toHaveLength(4);
    expect(flat(values.var1Result)).toHaveLength(4);
    expect(flat(values.aliceScoresScaled)).toHaveLength(8);
    expect(flat(values.aliceWeights)).toHaveLength(4);
    expect(flat(values.aliceOut)).toHaveLength(4);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the golden numbers", () => {
    expect(values.f.weights).toEqual(["0.6698", "0.3302"]);
    expect(values.f.outRounded).toEqual(["2.3396", "2.6604"]);
    expect(values.f.out).toEqual(["2.3395", "2.6605"]);
    expect(values.f.sqrtDk).toBe("1.4142");
    expect(values.f.scaled).toEqual(["1.4142", "0.7071"]);
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined or dash placeholder", () => {
    const leaves = rawLeaves(values.f).length; // numbers would be counted here by mistake
    expect(leaves).toBe(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute input is the alternative example and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ score1: 5, score2: 1, dk: 4 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are distinct at 4 decimals and the correct value appears exactly once, at index 2", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.8808")).toHaveLength(1);
    expect(at4[2]).toBe("0.8808");
  });

  it("the three distractors are the named mistakes: unscaled, divided by d_k, second key", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4).toEqual(["0.1192", "0.7311", "0.8808", "0.9820"]);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.score1\}\}/);
  });

  it("seeIt has five captions and workItOut has five steps", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      // The compute question is filled with its input, as Check does.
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
    expect(maths).toBeGreaterThan(50);
  });
});

describe("exam checks", () => {
  // Expected keys per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.2", "q1Chain"],
    ["0.3", "outRounded"],
    ["1.1", "var1ScoresScaled"],
    ["1.2", "var1Result"],
    ["2.0", "aliceScoresScaled"],
    ["2.1", "aliceWeights"],
    ["2.2", "aliceOut"],
    ["3.0", "var4ScoresScaled"],
    ["3.1", "var4Weights"],
    ["3.2", "var4OutRounded"],
    ["4.0", "wideSd"],
    ["4.1", "wideRaw"],
    ["4.2", "wideScaled"],
    ["4.3", "wideSlope"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the fourteen numeric parts carry the expected keys", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    const keys = checked.map((x) => x.pt.check.expectedKey);
    expect(keys).toEqual(EXPECTED.map(([, k]) => k));
    for (const k of keys) expect(values).toHaveProperty(k);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("answers typed at 4 decimals pass, and the answer order matters", () => {
    const chain = flat(values.q1Chain);
    expect(checkAnswer(chain.map((n) => fmt(n)).join(", "), flat(values.q1Chain)).ok).toBe(true);
    const swapped = [chain[0], chain[1], chain[2], chain[3], chain[5], chain[4]];
    expect(checkAnswer(swapped, chain).ok).toBe(false);
  });

  it("the Q1 output accepts both the hand value and the exact value", () => {
    const want = flat(values.outRounded);
    expect(checkAnswer("2.3396, 2.6604", want).ok).toBe(true);
    expect(checkAnswer("2.3395, 2.6605", want).ok).toBe(true);
  });

  it("the 3-decimal alice output is accepted within the tolerance", () => {
    expect(checkAnswer("1.340, 1.320, 0.660, 2.680", flat(values.aliceOut)).ok).toBe(true);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("2.3396, 9.9", flat(values.outRounded));
    expect(r.ok).toBe(false);
    expect(r.results.map((x) => x.ok)).toEqual([true, false]);
  });
});

// R38: every decimal typed in the prose must equal a bound value at the digits it prints.
const TYPED = [
  ["1.4142", ["sqrtDk", "scaled.0"], 4],
  ["0.7071", ["scaled.1"], 4],
  ["0.6698", ["weights.0"], 4],
  ["0.3302", ["weights.1"], 4],
  ["2.3396", ["outRounded.0"], 4],
  ["2.6604", ["outRounded.1"], 4],
  ["2.3395", ["out.0"], 4],
  ["2.6605", ["out.1"], 4],
  ["0.67", ["weights.0"], 2],
  ["0.33", ["weights.1"], 2],
  ["2.34", ["hand2dp.0"], 2],
  ["2.66", ["hand2dp.1"], 2],
  ["0.670", ["weights.0"], 3],
  ["0.330", ["weights.1"], 3],
  ["0.9997", ["bigWeights.0"], 4],
  ["0.0003", ["bigWeights.1", "bigSlope"], 4],
  ["0.7311", ["unscaled.0"], 4],
  ["0.2689", ["unscaled.1"], 4],
  ["0.6225", ["dividedByDk.0"], 4],
  ["0.3775", ["dividedByDk.1"], 4],
  ["1.3395", ["aliceOut.0.0"], 4],
  ["1.3210", ["aliceOut.0.1"], 4],
  ["0.6605", ["aliceOut.1.0"], 4],
  ["2.6790", ["aliceOut.1.1"], 4],
  ["1.340", ["aliceOut3dp.0.0"], 3],
  ["1.320", ["aliceOut3dp.0.1"], 3],
  ["0.660", ["aliceOut3dp.1.0"], 3],
  ["2.680", ["aliceOut3dp.1.1"], 3],
  ["2.1213", ["var1Scaled.1"], 4],
  ["0.1956", ["var1Weights.0"], 4],
  ["0.8044", ["var1Weights.1"], 4],
  ["3.6088", ["var1OutRounded.0"], 4],
  ["2.6088", ["var1OutRounded.1"], 4],
  ["3.6089", ["var1Out.0"], 4],
  ["2.6089", ["var1Out.1"], 4],
];
const TOLERANCE_LITERALS = new Set(["0.001"]); // the checker tolerance, not a computed value

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => !t.path.startsWith("s.data"));
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table (or is the checker tolerance)", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !TOLERANCE_LITERALS.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("no sentence claims the 2-decimal output is off by more than 0.001 (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        if (!/2\.34|2\.66/.test(sentence)) continue;
        expect(sentence, t.path).not.toMatch(/more than 0\.001|off by more than|by more than 0\.001/);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    // Any mention of the text path (static, side-effect or dynamic import) fails: bind takes the loaded subject instead.
    const body = src("app/src/subjects/u4-2-2.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("registry loads { subject, bind } for u4-2-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-2-2");
  });
});

// R52 polish: verbatim wording, option lengths, the reworded pitfall, and one SPREAD constant.
describe("R52 wording (verbatim after fill)", () => {
  it("intuition text fills to the reworded two-key sentence", () => {
    expect(fill(subject.intuition.text, values)).toBe(
      "Picture two keys, where the raw score of one sits one standard deviation (about $\\sqrt{d_k}$) above the other. A longer key vector makes the raw scores spread wider, so softmax piles nearly all the weight on one key. With $d_k$ = 64 the raw gap is 8 and the weights are 0.9997 and 0.0003. Dividing by $\\sqrt{d_k}$ brings the gap back to one, and the weights stay near 0.7311 and 0.2689.",
    );
    expect(subject.intuition.text.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).length).toBeLessThanOrEqual(80);
  });

  it("See step 3 caption fills to the procedural sentence", () => {
    expect(fill(subject.seeIt.steps[2].caption, values)).toBe("Divide each score by 1.4142: 2 becomes 1.4142 and 1 becomes 0.7071.");
  });

  it("check Q2 question is the reworded independent-entries sentence", () => {
    expect(fill(subject.check[1].q, values)).toBe(
      "The entries of q and k are independent, with mean 0 and variance 1, and $d_k$ = 64. What is the standard deviation of q·k before scaling?",
    );
  });

  it("check Q4 option 0 is the reworded hand-value option, and the four options stay close in length", () => {
    const opts = subject.check[3].options;
    expect(opts[0]).toBe("The hand value: it is within 0.001 of the exact one, and the method earns marks.");
    expect(opts[1]).toBe("Only the calculator value, because rounded weights give a wrong answer.");
    expect(opts[2]).toBe("Neither: rounding the weights is never allowed anywhere in an exam answer.");
    expect(opts[3]).toBe("The average of the two, so the rounding error is split between them.");
    expect(subject.check[3].answer).toBe(0);
    const lens = opts.map((o) => o.length);
    expect(Math.max(...lens) / Math.min(...lens)).toBeLessThanOrEqual(1.25);
    expect(subject.check[3].why[0]).toBe(
      "Correct: rounding the weights to four decimals moves the output by less than 0.001, so the hand value is accepted and the method earns the marks.",
    );
  });

  it("check Q3 correct option is the reworded one and is no longer the longest option", () => {
    const { options, answer } = subject.check[2];
    expect(answer).toBe(3);
    expect(options[3]).toBe("Nearly all the weight lands on one key and learning stalls.");
    // R52 claims the correct option is no longer the longest; current lengths are [64, 69, 58, 59].
    expect(options[answer].length).toBeLessThan(Math.max(...options.map((o) => o.length)));
  });

  it("the reworded pitfall keeps its typed literals and claims no 2-decimal error above 0.001", () => {
    const p = subject.theory[2].pitfalls[0].text;
    expect(p).toBe(
      "Weights of 0.67 and 0.33 give an output of [2.34,2.66] instead of [2.3395,2.6605]: the last digits differ, and an answer asked to 4 decimals loses marks. An exam answer asked to 4 decimals should match them. Keep 4 decimals, then multiply by V.",
    );
    for (const lit of ["0.67", "0.33", "2.34", "2.66", "2.3395", "2.6605"]) expect(p).toContain(lit);
    expect(p).not.toMatch(/more than 0\.001|off by more than/);
  });
});

describe("R52 SPREAD: one constant, exported from the bind module", () => {
  it("bind exports SPREAD and derives values.steady from it", () => {
    const bindSrc = src("app/src/subjects/u4-2-2.js");
    expect(bindSrc).toMatch(/export const SPREAD = 1;/);
    expect(bindSrc).toMatch(/steady: softmax\(\[SPREAD, 0\]\)/);
    expect(values.steady[0]).toBeCloseTo(1 / (1 + Math.exp(-1)), 12);
  });

  it("the figure imports SPREAD and declares no constant or [1, 0] literal of its own", () => {
    const figSrc = src("app/src/figures/u4/u4-2-2-intuition.jsx");
    expect(figSrc).toMatch(/import \{ SPREAD \} from "\.\.\/\.\.\/subjects\/u4-2-2\.js";/);
    expect(figSrc).not.toMatch(/const SPREAD\b/);
    expect(figSrc).not.toMatch(/\[1, 0\]/);
    expect(src("app/src/subjects/u4-2-2.js")).not.toMatch(/\[1, 0\]/);
  });

  it("the 4.2.2 figures declare no SPREAD; the bind module declares the one", () => {
    const fig = src("app/src/figures/u4/u4-2-2-see.jsx") + src("app/src/figures/u4/u4-2-2-intuition.jsx");
    expect(fig).not.toMatch(/const SPREAD\b/);
    expect(src("app/src/subjects/u4-2-2.js").match(/const SPREAD\b/g) ?? []).toHaveLength(1); // the single declaration
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});

describe("extra exam problems (optimise batch O3)", () => {
  // Closed forms, not js/core. var4: Q = [2,1,1,0], K rows [1,1,1,0] and [0,1,0,0], V = [[1,3],[5,1]], d_k = 4.
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const w1 = sig(4 / 2 - 1 / 2); // scores [4, 1] over sqrt 4 = [2, 0.5]: gap 1.5
  const hand = [Math.round(w1 * 1e4) / 1e4, Math.round((1 - w1) * 1e4) / 1e4];
  // wide: d_k = 16, raw scores [8, 4].
  const raw1 = sig(4);
  const sc1 = sig(1);

  it("var4: scores [4, 1], scaled [2, 0.5], weights and both outputs match the closed forms", () => {
    expect(values.var4.scores).toEqual([4, 1]);
    expect(values.var4.scaled).toEqual([2, 0.5]);
    expect(values.var4.dk).toBe(4);
    expect(values.var4.sqrtDk).toBe(2);
    expect(values.var4Weights[0]).toBeCloseTo(w1, 12);
    expect(values.var4.out[0]).toBeCloseTo(w1 * 1 + (1 - w1) * 5, 12);
    expect(values.var4.out[1]).toBeCloseTo(w1 * 3 + (1 - w1) * 1, 12);
    expect(values.var4OutRounded[0]).toBeCloseTo(hand[0] * 1 + hand[1] * 5, 12);
    expect(values.var4OutRounded[1]).toBeCloseTo(hand[0] * 3 + hand[1] * 1, 12);
    expect(values.f.var4.outRounded).toEqual(["1.7296", "2.6352"]);
    expect(values.f.var4.out).toEqual(["1.7297", "2.6351"]);
  });

  it("wide: the standard deviation is 4, and the weights and slopes match the closed forms", () => {
    expect(values.wideSd).toEqual([4]);
    expect(values.wideRaw[0]).toBeCloseTo(raw1, 12);
    expect(values.wideScaled[0]).toBeCloseTo(sc1, 12);
    expect(values.wideSlope[0]).toBeCloseTo(raw1 * (1 - raw1), 12);
    expect(values.wideSlope[1]).toBeCloseTo(sc1 * (1 - sc1), 12);
    expect(values.f.wide.raw).toEqual(["0.9820", "0.0180"]);
    expect(values.f.wide.scaled).toEqual(["0.7311", "0.2689"]);
    expect(values.f.wide.slope).toEqual(["0.0177", "0.1966"]);
    expect(values.wideSlope[1]).toBeGreaterThan(10 * values.wideSlope[0]);
  });

  it("the printed strings carry the vectors and matrices", () => {
    expect(values.m.var4.Q).toBe("[2, 1, 1, 0]");
    expect(values.m.var4.K).toBe("[[1, 1, 1, 0], [0, 1, 0, 0]]");
    expect(values.m.var4.scores).toBe("[4, 1]");
    expect(values.m.var4.weights).toBe("[0.8176, 0.1824]");
    expect(values.m.var4.outRounded).toBe("[1.7296, 2.6352]");
    expect(values.m.wide.raw).toBe("[0.9820, 0.0180]");
    expect(values.m.wide.scaledScores).toBe("[2, 1]");
  });

  it("the checkers accept the typed answers (hand output or exact output) and reject a swapped pair", () => {
    expect(checkAnswer("4, 1, 2, 0.5", flat(values.var4ScoresScaled)).ok).toBe(true);
    expect(checkAnswer("0.8176, 0.1824", flat(values.var4Weights)).ok).toBe(true);
    expect(checkAnswer("1.7296, 2.6352", flat(values.var4OutRounded)).ok).toBe(true);
    expect(checkAnswer("1.7297, 2.6351", flat(values.var4OutRounded)).ok).toBe(true);
    expect(checkAnswer("0.1824, 0.8176", flat(values.var4Weights)).ok).toBe(false);
    expect(checkAnswer("4", flat(values.wideSd)).ok).toBe(true);
    expect(checkAnswer("0.9820, 0.0180", flat(values.wideRaw)).ok).toBe(true);
    expect(checkAnswer("0.7311, 0.2689", flat(values.wideScaled)).ok).toBe(true);
    expect(checkAnswer("0.0177, 0.1966", flat(values.wideSlope)).ok).toBe(true);
    expect(checkAnswer("0.1966, 0.0177", flat(values.wideSlope)).ok).toBe(false);
  });

  it("every exam part fills, the marks of each problem add to ten, and each answer is marked one mark at a time", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0), p.prompt).toBe(10);
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        const ans = fill(pt.answer, values);
        expect(ans, pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        expect(ans, pt.ask).toMatch(/^1 mark:/);
        expect(ans.match(/\d mark:/g).length, pt.ask).toBeGreaterThanOrEqual(2);
      }
    }
    expect(subject.exam).toHaveLength(5);
  });

  it("the Q1 golden numbers are untouched: weights 0.6698 and 0.3302, hand output 2.3396 and 2.6604", () => {
    expect(values.f.weights).toEqual(["0.6698", "0.3302"]);
    expect(values.f.outRounded).toEqual(["2.3396", "2.6604"]);
    expect(values.f.out).toEqual(["2.3395", "2.6605"]);
  });

  it("the Remember group is last with five bullets", () => {
    expect(subject.theory.at(-1).label).toBe("Remember");
    expect(subject.theory.at(-1).points).toHaveLength(5);
  });
});
