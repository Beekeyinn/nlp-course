// 5.3.3 Scaling and emerging trends: binding values, content rules, compute question, typed-literal guard (R38, R40, Unit 5 extras).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u5/text/u5-3-3.js";
import { optionText } from "../sections/Check.jsx";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u5-3-3.js";
import { rawLeaves, strLeaves, texts } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const bound = bind(subject);
const { values, compute } = bound;

// Independent closed forms: no js/core, so the golden values are checked by a second route.
const N0 = 7e9; // 7 billion parameters
const D0 = 20 * N0; // 20 tokens per parameter: 1.4e11
const C0 = 6 * N0 * D0; // 6 N D: 5.88e21
const SCORES = subject.data.examples.router;
const softmaxOwn = (z) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const PROBS = softmaxOwn(SCORES);
const TOP2 = PROBS.map((p, i) => [p, i])
  .sort((a, b) => b[0] - a[0])
  .slice(0, 2)
  .map(([, i]) => i); // [4, 1]: expert 5 and expert 2 on the page
const KEPT = TOP2.map((i) => PROBS[i]);
const KEPT_SUM = KEPT[0] + KEPT[1];
const W = KEPT.map((p) => p / KEPT_SUM);
const f4 = (x) => x.toFixed(4);

// Checked Check question 3 (compute) uses its own input; every other path fills against the bound values.
const valsAt = (path) => (/^s\.check\.2\./.test(path) ? { ...values, input: compute.input } : values);
const PROSE = texts(subject).map((t) => ({ ...t, filled: fill(t.s, valsAt(t.path)) }));
const ALL_VISIBLE = [...PROSE.map((t) => t.filled), ...compute.options.map(optionText), ...strLeaves(values.f)].join("\n");

// Rendered-length guard, as option-length.test.js: TeX counted as its glyphs, plain text as typed.
const FN = /^(tanh|sinh|cosh|sin|cos|tan|exp|log|ln|max|min|argmax|argmin|softmax|lim|det|arg|Pr|text|mathrm|mathbf|operatorname)$/;
const texLen = (tex) =>
  tex
    .replace(/\\[,;:!]/g, "")
    .replace(/\\(text|mathrm|mathbf|operatorname)\s*\{([^{}]*)\}/g, "$2")
    .replace(/\\([A-Za-z]+)/g, (_, w) => (FN.test(w) ? w : "x"))
    .replace(/[_^{}\\]/g, "").length;
const visibleLength = (s) => splitMath(s).reduce((n, p) => n + (p.math ? texLen(p.text) : p.text.length), 0);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

describe("bind(subject): raw values and the closed forms", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, s: undefined, c: undefined });
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("budget: N = 7e9, D = 1.4e11, C = 6 N D = 5.88e21, recomputed here", () => {
    expect(values.N).toBe(N0);
    expect(values.D).toBe(D0);
    expect(values.C / C0).toBeCloseTo(1, 12);
    expect(D0).toBe(1.4e11);
    expect(C0 / 1e21).toBeCloseTo(5.88, 12);
  });

  it("C is the printed operation count times N times D (values.C === opsPerToken * N * D)", () => {
    expect(values.C).toBe(values.opsPerToken * values.N * values.D);
    expect(values.opsPerToken).toBe(6);
  });

  it("the rule of thumb is one number in two places: data.scaling.tokensPerParam === facts.tokensPerParam.value === 20", () => {
    expect(subject.data.scaling.tokensPerParam).toBe(subject.data.facts.tokensPerParam.value);
    expect(values.tokensPerParam).toBe(20);
    expect(subject.data.facts.tokensPerParam.value).toBe(20);
  });

  it("the paper ratio: 1.4e12 tokens over 7e10 parameters is exactly 20 (chinRatio)", () => {
    expect(1.4e12 / 7e10).toBe(20);
    expect(values.chinRatio).toBe(20);
    expect(values.chinRatio).toBe(subject.data.facts.chinchillaTokens.value / subject.data.facts.chinchillaParams.value);
  });

  it("doubling N at a fixed ratio makes C 4 times as large (dbl.ratio), from the closed form", () => {
    const ratio = (6 * (2 * N0) * (20 * 2 * N0)) / C0;
    expect(ratio).toBeCloseTo(4, 12);
    expect(values.dbl.ratio).toBe(4);
  });

  it("the hand route to C is printed as mantissas and exponents: 7 x 1.4 x 6 = 58.8, 9 + 11 = 20, 58.8e20 = 5.88e21", () => {
    expect(values.s.Nmant).toBe("7");
    expect(values.Nexp).toBe(9);
    expect(values.s.Dmant).toBe("1.4");
    expect(values.Dexp).toBe(11);
    expect(values.s.prodMant).toBe("58.8");
    expect(6 * 7 * 1.4).toBeCloseTo(58.8, 9);
    expect(values.expSum).toBe(20);
    expect(values.s.Cmant).toBe("5.88");
    expect(values.Cexp).toBe(21);
    expect(values.s.Csup).toBe("5.88 × 10²¹");
    expect(values.s.Cwords).toBe("5.88 × 10 to the power 21");
  });

  it("the budget is never printed through fmt: values.f and values.c carry no C", () => {
    expect(values.f.C).toBeUndefined();
    expect(values.c.C).toBeUndefined();
    expect(JSON.stringify(values.f)).not.toMatch(/e\+21|5\.88e/);
  });

  it("a change to N moves every printed budget number; the hand route still agrees with the core", () => {
    const edited = structuredClone(subject);
    edited.data.scaling.N = 1e9;
    const v = bind(edited).values;
    expect(v.D).toBe(2e10);
    expect(v.s.Cmant).toBe("1.2");
    expect(v.Cexp).toBe(20);
    expect(v.c.N).toBe("1,000,000,000");
    expect(v.c.D).toBe("20,000,000,000");
  });
});

describe("bind(subject): mixture of experts routing", () => {
  it("experts 8, top 2, share 2/8 = 0.25, 25 percent, 6 idle, all 8 held in memory", () => {
    expect(values.experts).toBe(8);
    expect(values.topK).toBe(2);
    expect(values.share).toBe(0.25);
    expect(values.sharePct).toBe(25);
    expect(values.expertsIdle).toBe(6);
    expect(values.f.share).toBe("0.2500");
    // Text reads s.sharePct: the same 25 as a bare string (raw values.sharePct stays a number).
    expect(values.s.sharePct).toBe("25");
  });

  it("softmax over the eight router scores matches an independent softmax to 12 places", () => {
    expect(values.probs).toHaveLength(8);
    values.probs.forEach((p, i) => expect(p).toBeCloseTo(PROBS[i], 12));
    expect(PROBS[4]).toBeCloseTo(0.4289, 4);
    expect(PROBS[1]).toBeCloseTo(0.213, 3);
  });

  it("the top two are experts 5 and 2 (0-based 4 and 1), with the kept probabilities and their sum", () => {
    expect(values.chosen).toEqual(TOP2);
    expect(values.chosen).toEqual([4, 1]);
    expect(values.chosenNo).toEqual([5, 2]);
    expect(values.chosenProbs[0]).toBeCloseTo(KEPT[0], 12);
    expect(values.chosenProbs[1]).toBeCloseTo(KEPT[1], 12);
    expect(values.keptSum).toBeCloseTo(KEPT_SUM, 12);
    expect(values.f.keptSum).toBe(f4(KEPT_SUM));
    expect(values.f.chosenProbs).toEqual([f4(KEPT[0]), f4(KEPT[1])]);
  });

  it("the renormalised weights are 0.6682 and 0.3318, and they add to one", () => {
    expect(values.weights[0]).toBeCloseTo(W[0], 12);
    expect(values.weights[1]).toBeCloseTo(W[1], 12);
    expect(values.weights[0] + values.weights[1]).toBeCloseTo(1, 12);
    expect(values.f.weights).toEqual([f4(W[0]), f4(W[1])]);
    expect(values.f.weights).toEqual(["0.6682", "0.3318"]);
  });

  it("printed score and probability vectors match the independent numbers at their digits", () => {
    expect(values.s.scores).toBe(`[${SCORES.map((x) => x.toFixed(1)).join(", ")}]`);
    expect(values.s.scores).toBe("[0.2, 1.4, -0.5, 0.3, 2.1, -0.2, 0.0, 0.6]");
    expect(values.s.probs).toBe(`[${PROBS.map(f4).join(", ")}]`);
    expect(values.s.probs).toBe("[0.0641, 0.2130, 0.0319, 0.0709, 0.4289, 0.0430, 0.0525, 0.0957]");
  });

  it("a router with the wrong number of scores throws, so the page cannot show a route for another layer", () => {
    const edited = structuredClone(subject);
    edited.data.examples.router = SCORES.slice(0, 7);
    expect(() => bind(edited)).toThrow(/one entry per expert/);
  });

  it("changing top-k to 3 moves the share and the printed fraction together", () => {
    const edited = structuredClone(subject);
    edited.data.moe.topK = 3;
    const v = bind(edited).values;
    expect(v.sharePct).toBe(37.5);
    expect(v.f.share).toBe("0.3750");
    expect(v.expertsIdle).toBe(5);
  });
});

describe("bind(subject): Check question 2 budget (1 billion parameters)", () => {
  it("the four options are 1.2e11, 6e18, 2e19 and 1.2e20, ascending, right one last", () => {
    expect(values.chinN).toBe(1e9);
    expect(values.chinD).toBe(2e10);
    expect(values.s.chinMant).toEqual(["1.2", "6", "2", "1.2"]);
    expect(values.chinExp).toEqual([11, 18, 19, 20]);
    // Recomputed here: 6 x 20 x N, 6 x N x N, N x D, 6 x N x D.
    const want = [6 * 1e9 * 20, 6 * 1e9 * 1e9, 1e9 * 2e10, 6 * 1e9 * 2e10];
    const digits = [1.2e11, 6e18, 2e19, 1.2e20];
    want.forEach((x, i) => expect(x / digits[i]).toBeCloseTo(1, 12));
  });

  it("thousands separators on the counts, and none on the scientific pieces", () => {
    expect(values.c.chinN).toBe("1,000,000,000");
    expect(values.c.chinD).toBe("20,000,000,000");
    expect(values.c.chinParams).toBe("70,000,000,000");
    expect(values.c.chinTokens).toBe("1,400,000,000,000");
  });
});

describe("compute question: share of expert weights, 16 experts, top 2", () => {
  it("input is 16 experts and top 2, labelled in plain words", () => {
    expect(compute.input).toEqual({ experts: 16, topK: 2 });
    expect(compute.labels).toEqual({ experts: "experts", topK: "experts used per token" });
    expect(validateCompute(compute, "u5-3-3")).toEqual([]);
  });

  it("the options are 1/16, 2/16, 2/14 and 16/2 (top 1, right, left over, inverted), in that order", () => {
    expect(compute.options).toHaveLength(4);
    expect(compute.options[0]).toBeCloseTo(1 / 16, 12);
    expect(compute.options[1]).toBeCloseTo(2 / 16, 12);
    expect(compute.options[2]).toBeCloseTo(2 / 14, 12);
    expect(compute.options[3]).toBeCloseTo(16 / 2, 12);
  });

  it("printed at 4 dp with the Check rule (integers plain): 0.0625, 0.1250, 0.1429, 8", () => {
    const printed = compute.options.map(optionText);
    expect(printed).toEqual(["0.0625", "0.1250", "0.1429", "8"]);
    expect(new Set(printed).size).toBe(4);
  });

  it("exactly one compute question, at index 2, whose answer is the index of 2/16 (0.1250)", () => {
    const k = subject.check.flatMap((q, i) => (q.compute === true ? [i] : []));
    expect(k).toEqual([2]);
    expect(subject.check[2].answer).toBe(1);
    expect(compute.options.filter((x) => Math.abs(x - compute.input.topK / compute.input.experts) < 1e-12)).toHaveLength(1);
    expect(optionText(compute.options[subject.check[2].answer])).toBe("0.1250");
  });

  it("the compute options are numbers, so the option-length rule does not apply; the correct one is not the strictly longest printed", () => {
    const lens = compute.options.map(optionText).map((s) => s.length);
    const right = lens[subject.check[2].answer];
    expect(right).toBe(Math.max(...lens));
    expect(lens.filter((l) => l === right).length).toBeGreaterThan(1);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("no exam and no trainer on this subject: no Exam tab and no Practise tab", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("the check has five questions, answers 2, 3, 1, 0, 2 (compute third), each with 4 options and 4 why entries", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 1, 0, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("non-compute options: longest within 25% of shortest, correct at most 1.25 x mean of the others, and not the longest by more than 10%", () => {
    const checked = [];
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      const lens = q.options.map((o) => visibleLength(fill(o, values)));
      const right = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      checked.push(i);
      expect(right / mean(others), `Q${i + 1} ${lens.join("/")}`).toBeLessThanOrEqual(1.25);
      expect(right / Math.max(...others), `Q${i + 1} lead ${lens.join("/")}`).toBeLessThanOrEqual(1.1);
    });
    expect(checked).toEqual([0, 1, 3, 4]);
  });

  it("Check question 2 options print in ascending order: 1.2 x 10^11, 6 x 10^18, 2 x 10^19, and the right 1.2 x 10^20", () => {
    const opts = subject.check[1].options.map((o) => fill(o, values));
    expect(opts[0]).toContain("$ 1.2 \\times 10^{11}$ operations");
    expect(opts[1]).toContain("$ 6 \\times 10^{18}$ operations");
    expect(opts[2]).toContain("$ 2 \\times 10^{19}$ operations");
    expect(opts[3]).toContain("$ 1.2 \\times 10^{20}$ operations");
  });

  it("Check question 3 right why prints the share as 2 / 16 = 0.1250", () => {
    const why = fill(subject.check[2].why[1], { ...values, input: compute.input });
    expect(why).toContain("2 / 16 = 0.1250");
  });

  it("every Check why entry fills with no throw and no leftover brace", () => {
    subject.check.forEach((q, i) => {
      const vals = i === 2 ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `Q${i + 1} stem`).not.toThrow();
      for (const w of q.why) expect(fill(w, vals), `Q${i + 1} why`).not.toMatch(/\{\{|NaN|undefined/);
      for (const o of q.options) expect(fill(o, vals), `Q${i + 1} option`).not.toMatch(/\{\{|NaN|undefined/);
    });
  });

});

describe("check wording: keyed Q5, why prefixes and placeholder values", () => {
  // Leading number of a filled option, e.g. "0.0625" from a compute option.
  const leadOf = (s) => /^-?\d[\d.]*/.exec(s)?.[0];

  it("Check Q5 keyed option is the 'No, separate ideas' reason; every option is Yes/No, reason, so consequence", () => {
    const q = subject.check[4];
    expect(q.options[q.answer]).toBe("No, the two are separate ideas, so a model can use either one or both.");
    for (const o of q.options) expect(o).toMatch(/^(Yes|No), .+, so .+\.$/);
  });

  it("each why starts Correct for the answer and Not correct for every other option, in option order", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} option ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} option ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("compute Q3: each why[j] carries the printed leading value of options[j] (0.0625, 0.1250, 0.1429, 8)", () => {
    const q = subject.check[2];
    const vals = { ...values, input: compute.input };
    compute.options.forEach((n, j) => {
      const lead = leadOf(optionText(n));
      expect(lead, `option ${j}`).toBeTruthy();
      expect(fill(q.why[j], vals), `why ${j}`).toContain(lead);
    });
  });

  it("placeholder values: Q1 why[0] fills the expert count 8; Q4 why[3] fills the ratio 20", () => {
    expect(fill(subject.check[0].why[0], values)).toContain("keeps all 8. Only 2 of them run");
    expect(fill(subject.check[3].why[3], values)).toContain("Not correct: 20 is the ratio of tokens to parameters");
  });
});

describe("every string fills, renders and speaks", () => {
  it("every text field fills with no throw and no NaN, undefined, Infinity or leftover placeholder", () => {
    expect(PROSE.length).toBeGreaterThan(60);
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(/\{\{|\}\}|NaN|undefined|Infinity|\[object/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError, and its spoken form is non-empty with no backslash", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(t.filled, true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(t.filled)) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
        const spoken = speakTex(p.text);
        expect(spoken.trim().length, `${t.path}: ${p.text}`).toBeGreaterThan(0);
        expect(spoken, `${t.path}: ${p.text}`).not.toMatch(/\\/);
      }
    }
    expect(maths).toBeGreaterThanOrEqual(15);
  });

  it("no rendered text keeps raw TeX or a stray dollar sign once maths is removed (RAW_TEX)", () => {
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      expect(t.filled.replace(/\$[^$]*\$/g, ""), t.path).not.toMatch(RAW_TEX);
      expect(t.filled.replace(/\$[^$]*\$/g, ""), t.path).not.toMatch(/\$/);
    }
  });

  it("the Work it out steps carry the hand route with the printed numbers", () => {
    const steps = subject.workItOut.steps;
    expect(steps).toHaveLength(8);
    const calc = (i) => fill(steps[i].calc, values);
    expect(calc(0)).toContain("$N$ = 7,000,000,000 parameters");
    expect(calc(0)).toContain("$D$ = 20 × $N$ = 20 × 7,000,000,000 = 140,000,000,000 tokens");
    expect(calc(1)).toContain("$ 7 \\times 10^{9}$");
    expect(calc(1)).toContain("$ 1.4 \\times 10^{11}$");
    expect(calc(2)).toContain("6 × 7 × 1.4 = 58.8");
    expect(calc(2)).toContain("9 + 11 = 20");
    expect(calc(3)).toContain("$ 58.8 \\times 10^{20}$ = $ 5.88 \\times 10^{21}$ operations");
    expect(calc(4)).toContain("1,400,000,000,000 tokens ÷ 70,000,000,000 parameters = 20 tokens per parameter");
    expect(calc(5)).toContain("scores for one token: [0.2, 1.4, -0.5, 0.3, 2.1, -0.2, 0.0, 0.6]");
    expect(calc(5)).toContain(`softmax: [${PROBS.map(f4).join(", ")}]`);
    expect(calc(6)).toContain("expert 5 = 0.4289, expert 2 = 0.2130");
    expect(calc(6)).toContain("sum = 0.6419");
    expect(calc(6)).toContain("weights = 0.4289 / 0.6419 = 0.6682, 0.2130 / 0.6419 = 0.3318");
    expect(calc(7)).toContain("$K$ = 2 experts run per token, $E$ = 8 experts");
    expect(calc(7)).toContain("share = $K$ / $E$ = 2 / 8 = 0.2500 = 25%");
    expect(calc(7)).toContain("experts held in memory: 8 of 8");
    expect(calc(2)).toContain("$C$ = 6 × $N$ × $D$");
  });

  it("Work it out step 6 names experts from one, and the standard-form why explains 58.8 becoming 5.88", () => {
    expect(fill(subject.workItOut.steps[6].why, values)).toContain("numbered from one");
    expect(fill(subject.workItOut.steps[3].why, values)).toContain("58.8 becomes 5.88");
  });

  it("the See-it captions: eight steps, the caption count matches the figure, and the final caption prints 2 of 8 and 0.2500", () => {
    const caps = subject.seeIt.steps.map((s, i) => fill(s.caption, valsAt(`s.seeIt.steps.${i}.caption`)));
    expect(caps).toEqual([
      "Take a model with 7,000,000,000 parameters, so N = 7,000,000,000.",
      "Multiply by 20 tokens per parameter to get the data size: D = 140,000,000,000 tokens.",
      "Multiply 6, N and D to get the training operations: C = $ 5.88 \\times 10^{21}$.",
      `The router gives each of the 8 experts one score (illustrative numbers): [${SCORES.map((x) => x.toFixed(1)).join(", ")}].`,
      `Softmax turns the scores into probabilities that add to one: [${PROBS.map(f4).join(", ")}].`,
      "Keep the top 2: expert 5 with 0.4289 and expert 2 with 0.2130.",
      "Divide each kept probability by their sum 0.6419 to get the weights 0.6682 and 0.3318.",
      "Add the two chosen experts' outputs scaled by those weights: 2 of 8 experts ran, a share of 0.2500.",
    ]);
  });

  it("the Intuition text fills with the bound budget, the share and the 20 tokens per parameter", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("At about 20 tokens per parameter, doubling the parameters doubles the tokens");
    expect(out).toContain("makes the training operations 4 times as large");
    expect(out).toContain("the router picks the top 2 of 8 experts for each token, so 25 percent of the expert weights run, yet all 8 stay in memory");
    expect(out).toContain("For 7,000,000,000 parameters the budget is $ 5.88 \\times 10^{21}$ operations.");
  });
});

describe("content: reworded claims (R40 and the Unit 5 rulings) pinned in both directions", () => {
  const theory = (label) => subject.theory.find((t) => t.label === label);
  const scaling = theory("Scaling").points.join("\n");
  const compute = theory("Compute-optimal scaling").points.join("\n");
  const moe = theory("Mixture of experts").points.join("\n");
  const multimodal = theory("Multimodal models").points.join("\n");

  it("line 13: the ability claim is a reported effect with its author-year, not a causal story", () => {
    expect(scaling).toContain("were reported to appear only at larger scales (Wei et al. 2022)");
    expect(scaling).toContain("few-shot prompting");
    expect(scaling).not.toMatch(/in-context learning/i);
    expect(scaling).not.toMatch(/why labs/);
  });

  it("line 24: the 20 tokens per parameter is derived, works out to about 20, not is about 20", () => {
    expect(compute).toContain("works out to about 20 training tokens per parameter");
    expect(compute).not.toContain("is about 20 training tokens per parameter");
  });

  it("line 25 and the pitfall: 6ND is an operation count and 20 tokens per parameter a rule of thumb", () => {
    expect(compute).toContain("Training cost is roughly 6 × parameters × tokens.");
    const pit = subject.theory.find((t) => t.label === "Compute-optimal scaling").pitfalls[0].text;
    expect(pit).toContain("6ND is an approximate operation count");
    expect(pit).toContain("20 tokens per parameter is a rule of thumb");
    expect(pit).toContain("do not quote them as laws");
  });

  it("line 52: each modality is often tokenized, not always", () => {
    expect(multimodal).toContain("Each modality is often tokenized by its own front end");
    expect(multimodal).not.toContain("Each modality is tokenized");
  });

  it("MoE: 2/8 = 25% and the pitfall that all experts stay in memory", () => {
    expect(moe).toContain("With 8 experts and the top 2 used, only 2/8 = 25% of the expert weights run per token.");
    const pit = subject.theory.find((t) => t.label === "Mixture of experts").pitfalls[0].text;
    expect(pit).toContain("All experts still sit in memory");
  });

  it("Check question 5 stem ends with the mixture-of-experts question", () => {
    expect(subject.check[4].q).toMatch(/Does that alone make it a mixture of experts\?$/);
  });

  it("the theory item 'Beyond a single model' hedges open-weight control (l75)", () => {
    const pts = subject.theory.find((t) => t.label === "Beyond a single model").points;
    expect(pts).toContain("Open-weight models can give more control and privacy, because they can be run on your own hardware.");
    expect(pts).not.toContain("Open-weight models give control and privacy.");
  });
});

// Wording fixes from the Task 6 fact-check. New sentence present, old sentence absent (full sentence, so "matter as much as size" in "can matter as much as size" does not false-match).
describe("fact-check wording fixes (delta)", () => {
  const point = (label) => subject.theory.find((t) => t.label === label).points;
  const allTheory = JSON.stringify(subject.theory);

  it("l16 (Bigger is not automatically better): 'can matter as much as size', old sentence gone", () => {
    expect(allTheory).toContain("Data quality and the data-to-parameter balance can matter as much as size.");
    expect(allTheory).not.toContain("Data quality and the data-to-parameter balance matter as much as size.");
  });

  it("l39 (MoE router): 'one or a few experts for each token', old 'a few' sentence gone", () => {
    expect(point("Mixture of experts")).toContain("The router picks one or a few experts for each token.");
    expect(point("Mixture of experts")).not.toContain("The router picks a few experts for each token.");
  });

  it("l51 (multimodal): 'more than one kind of input', old sentence gone", () => {
    expect(point("Multimodal models")).toContain("Multimodal models take more than one kind of input, such as text, images, audio and video.");
    expect(point("Multimodal models")).not.toContain("Multimodal models take text, images, audio and video.");
  });

  it("l53 (Gemini): 'an example of a multimodal model', old 'Gemini is an example.' gone", () => {
    expect(point("Multimodal models")).toContain("Gemini is an example of a multimodal model.");
    expect(point("Multimodal models")).not.toContain("Gemini is an example.");
  });

  it("Kaplan cite in data.facts.opsPerParamToken is section 2.1 (metadata, never rendered)", () => {
    const cite = subject.data.facts.opsPerParamToken.cite;
    expect(cite).toContain("Kaplan et al. 2020, arXiv 2001.08361, section 2.1");
    expect(cite).not.toContain("section 2.2");
  });

  it("text module title is 'Scaling and emerging trends', old title gone", () => {
    expect(subject.title).toBe("Scaling and emerging trends");
    expect(subject.title).not.toBe("Emerging trends and scaling");
  });
});

describe("typed-literal guard (R38)", () => {
  // Typed in the authored prose (placeholders removed). Each must equal the bound value it stands for.
  const TYPED = {
    20: String(values.tokensPerParam),
    140: String(values.D / 1e9),
    "5.88": values.s.Cmant,
    21: String(values.Cexp),
    10: String(values.base),
    25: String(values.sharePct),
  };
  const CITATION_YEARS = new Set(["2020", "2022"]); // Kaplan 2020, Wei 2022, Hoffmann 2022: author-year, not computed
  const authored = texts(subject)
    .map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " "))
    .join("\n");

  it("every typed number of two digits or more, or with a decimal point, is pinned: a bound value or a citation year", () => {
    const found = new Set([...authored.matchAll(/(?<![\w.])(\d+\.\d+|\d{2,})(?![\w.])/g)].map((m) => m[1]));
    const unknown = [...found].filter((lit) => !(lit in TYPED) && !CITATION_YEARS.has(lit));
    expect(unknown).toEqual([]);
  });

  it("each typed number equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, want] of Object.entries(TYPED)) expect(lit, `${lit} vs ${want}`).toBe(want);
    expect(values.s.Cmant).toBe("5.88");
  });

  it("the single-digit typed values in their sentences match the bound values", () => {
    expect(values.N / 1e9).toBe(7); // "7 billion parameters"
    expect(values.D / 1e9).toBe(140); // "140 billion tokens"
    expect(values.experts).toBe(8); // "8 experts"
    expect(values.topK).toBe(2); // "the top 2 used", "2/8"
    expect(values.opsPerToken).toBe(6); // "6 × parameters × tokens"
  });

  it("the typed sentences carry the literal numbers as written", () => {
    const all = ALL_VISIBLE;
    expect(all).toContain("For 7 billion parameters and 140 billion tokens that is about 5.88 × $10^{21}$ floating-point operations.");
    expect(all).toContain("With 8 experts and the top 2 used, only 2/8 = 25% of the expert weights run per token.");
    expect(all).toContain("The Chinchilla result (Hoffmann et al. 2022) works out to about 20 training tokens per parameter.");
    expect(all).toContain("Training cost is roughly 6 × parameters × tokens.");
    expect(all).toContain("Cost and energy limits return in Unit 9.");
  });

  it("the rendered formula line keeps 6 and 20 as written", () => {
    const formula = subject.theory[1].formula;
    expect(formula).toContain("C\\approx 6\\,N\\,D");
    expect(formula).toContain("D\\approx 20\\,N");
  });
});

describe("numbers and wording in visible strings", () => {
  it("no visible string prints e-notation or a zero-padded tiny value (e- / e+ / 0.0000)", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(/\d[eE][-+]?\d/);
      expect(t.filled, t.path).not.toMatch(/\be[-+]\d/);
      expect(t.filled, t.path).not.toMatch(/0\.0000/);
    }
    expect(ALL_VISIBLE).not.toMatch(/\d[eE][-+]?\d/);
    expect(ALL_VISIBLE).not.toMatch(/0\.0000/);
  });

  it("the compute options and the scientific mantissas never print as scientific notation", () => {
    for (const o of compute.options.map(optionText)) expect(o).not.toMatch(/e/i);
    for (const i of subject.check.map((q, j) => j)) {
      for (const o of subject.check[i].options) expect(fill(o, valsAt(`s.check.${i}.options`)), `Q${i + 1}`).not.toMatch(/\d[eE][-+]?\d/);
    }
  });

  it("the facts carry a value and a non-empty cite, and no cite or source name reaches a visible string", () => {
    for (const [key, fact] of Object.entries(subject.data.facts)) {
      expect(Number.isFinite(fact.value), key).toBe(true);
      expect(fact.cite.trim().length, key).toBeGreaterThan(0);
      expect(ALL_VISIBLE, key).not.toContain(fact.cite);
    }
    expect(ALL_VISIBLE).not.toMatch(/arXiv|Table 3|section \d/i);
    expect(ALL_VISIBLE).not.toMatch(/published/i);
  });

  it("toy honesty: a sentence about the illustrative router scores never says learned, understands or trained", () => {
    for (const t of PROSE) {
      for (const sentence of t.filled.split(/(?<=[.!?])\s+/)) {
        if (/\btoy\b|illustrative|hand-set/i.test(sentence)) {
          expect(sentence, t.path).not.toMatch(/\b(learn\w*|understand\w*|trained)\b/i);
        }
      }
    }
  });

  it("no visible string names class slides, lectures, class materials or the sample paper (SLIDE_REF, EXAM_REF)", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(SLIDE_REF);
      expect(t.filled, t.path).not.toMatch(EXAM_REF);
    }
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("the wiring: the registry loads { subject, bind } for u5-3-3 and its figures are lazy", async () => {
    await expectRegistryWired("u5-3-3");
  });
});

describe("cleanup pass wording (size ties to the LLaMA family)", () => {
  it("step 1 names the LLaMA-7B size class and keeps counted and published figures apart", () => {
    const why = subject.workItOut.steps[0].why;
    expect(why).toContain("The example size is the round size class of LLaMA-7B, the model whose layers the T5 and LLaMA topic counted.");
    expect(why).not.toMatch(/\d{2,}|billion/);
  });
});
