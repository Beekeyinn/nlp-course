// 5.3.2 Alignment: binding values, content rules, compute question, typed-literal guard, fact-check fixes (R38, R40, Unit 5 extras).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u5/text/u5-3-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u5-3-2.js";
import { rawLeaves, texts } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Closed forms here, not js/core: second route.
const sig = (x) => 1 / (1 + Math.exp(-x));
const lossOf = (p) => -Math.log(p);

const bound = bind(subject);
const { values, compute } = bound;

// Visible strings, filled as the app fills them (author notes and raw data skipped).
// Compute check fills with { ...values, input }, as Check.jsx does.
const PROSE = texts(subject).map((t) => {
  const m = /^s\.check\.(\d+)\./.exec(t.path);
  const v = m && subject.check[Number(m[1])].compute === true ? { ...values, input: compute.input } : values;
  return { ...t, filled: fill(t.s, v) };
});
const filledOf = (path) => PROSE.find((t) => t.path === path)?.filled;
const vals = (i) => (subject.check[i].compute === true ? { ...values, input: compute.input } : values);
const theoryGroup = (label) => subject.theory.find((g) => g.label === label);

describe("bind(subject): raw values and the worked pair", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, s: undefined });
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the worked pair (2.0, 0.5) matches the independent closed forms: gap 1.5, P 0.8176, loss 0.2014", () => {
    expect(values.rewardA).toBe(2);
    expect(values.rewardB).toBe(0.5);
    expect(values.gap).toBe(1.5);
    expect(values.p).toBeCloseTo(sig(1.5), 12);
    expect(values.pB).toBeCloseTo(sig(-1.5), 12);
    expect(values.loss).toBeCloseTo(lossOf(sig(1.5)), 12);
    expect(values.lossSwap).toBeCloseTo(lossOf(sig(-1.5)), 12);
    expect(values.expNeg).toBeCloseTo(Math.exp(-1.5), 12);
  });

  it("the swapped-pick loss is 1.7014, and it is larger than the picked-pair loss 0.2014", () => {
    expect(fmt(values.lossSwap)).toBe("1.7014");
    expect(fmt(values.loss)).toBe("0.2014");
    expect(values.lossSwap).toBeGreaterThan(values.loss);
  });

  it("the KL objective is 2.0 - 0.1 x 3 = 1.7; penalty 0.3; klReward and kl are the bound inputs", () => {
    expect(values.klReward).toBe(2);
    expect(values.beta).toBe(0.1);
    expect(values.kl).toBe(3);
    expect(values.penalty).toBeCloseTo(0.3, 12);
    expect(values.objective).toBeCloseTo(2 - 0.1 * 3, 12);
    expect(values.objective).toBeCloseTo(1.7, 12);
  });

  it("the alternative penalty case (4, 0.2, 5): penalty 1, objective 3, slips 5, 3.8 and 19", () => {
    const k = values.klAlt;
    expect(k).toMatchObject({ reward: 4, beta: 0.2, kl: 5 });
    expect(k.penalty).toBeCloseTo(1, 12);
    expect(k.objective).toBeCloseTo(3, 12);
    expect(k.added).toBeCloseTo(5, 12);
    expect(k.betaOnly).toBeCloseTo(3.8, 12);
    expect(k.product).toBeCloseTo(19, 12);
  });

  it("the Check compute pair (3, 1): P is sigmoid(2) = 0.8808 and the three slips are sigmoid(1), 3/4 and sigmoid(3)", () => {
    expect(values.alt.gap).toBe(2);
    expect(values.alt.p).toBeCloseTo(sig(2), 12);
    expect(values.alt.sigA).toBeCloseTo(sig(3), 12);
    expect(values.alt.sigB).toBeCloseTo(sig(1), 12);
    expect(values.alt.ratio).toBeCloseTo(0.75, 12);
  });

  it("values.f holds 4-decimal strings for the printed probabilities, loss and objective; integers stay plain", () => {
    expect(values.f.p).toBe("0.8176");
    expect(values.f.pB).toBe("0.1824");
    expect(values.f.loss).toBe("0.2014");
    expect(values.f.lossSwap).toBe("1.7014");
    expect(values.f.expNeg).toBe("0.2231");
    expect(values.f.penalty).toBe("0.3000");
    expect(values.f.objective).toBe("1.7000");
    expect(values.f.kl).toBe("3");
    expect(values.f.klReward).toBe("2");
    expect(values.f.gap).toBe("1.5000");
    expect(values.f.klAlt.objective).toBe("3");
    expect(values.f.klAlt.added).toBe("5");
    expect(values.f.klAlt.betaOnly).toBe("3.8000");
    expect(values.f.klAlt.product).toBe("19");
    expect(values.f.alt.p).toBe("0.8808");
    expect(values.f.alt.sigA).toBe("0.9526");
    expect(values.f.alt.sigB).toBe("0.7311");
    expect(values.f.alt.ratio).toBe("0.7500");
  });

  it("every f leaf is a string shaped like a plain integer or a 4-decimal number; no NaN, dash or undefined", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s, s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞|0\.0000|e[-+]\d/);
  });

  it("the live pair values (values.s, values.rlhf) carry the prompt and the two answers as text", () => {
    expect(values.s).toEqual({
      prompt: "Why is the sky blue?",
      answerA: "Shorter blue light scatters more.",
      answerB: "The sky reflects the sea.",
    });
    expect(values.rlhf.answers.map((a) => a.reward)).toEqual([2, 0.5]);
    expect(values.rlhf.objective).toBeCloseTo(1.7, 12);
  });
});

describe("compute question", () => {
  it("exactly one compute:true question, at index 2, whose answer index is 2", () => {
    const idx = subject.check.flatMap((q, i) => (q.compute === true ? [i] : []));
    expect(idx).toEqual([2]);
    expect(subject.check[2].answer).toBe(2);
  });

  it("the compute input is the alternative pair (3, 1) and its labels are plain words", () => {
    expect(compute.input).toEqual({ rewardA: 3, rewardB: 1 });
    expect(compute.labels).toEqual({ rewardA: "reward of answer A", rewardB: "reward of answer B" });
    expect(validateCompute(compute, "u5-3-2")).toEqual([]);
  });

  it("the four options are finite, distinct at 4 dp, ascending: 0.7311, 0.7500, 0.8808, 0.9526", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4).toEqual(["0.7311", "0.7500", "0.8808", "0.9526"]);
    expect([...compute.options]).toEqual([...compute.options].sort((a, b) => a - b));
  });

  it("the correct value, recomputed from the compute input, appears exactly once and sits at check answer 2", () => {
    const { rewardA, rewardB } = compute.input;
    const right = sig(rewardA - rewardB);
    const hits = compute.options.filter((n) => Math.abs(n - right) < 1e-9);
    expect(hits).toHaveLength(1);
    expect(compute.options.indexOf(hits[0])).toBe(subject.check[2].answer);
    expect(fmt(right)).toBe("0.8808");
  });

  it("the compute stem fills with the input: 'Answer A scores 3 and answer B scores 1'", () => {
    expect(filledOf("s.check.2.q")).toBe("Answer A scores 3 and answer B scores 1. What is the probability that a human prefers answer A?");
  });

  it("the compute reasons name the three slips with their printed values and the right one", () => {
    const why = subject.check[2].why.map((w) => fill(w, vals(2)));
    expect(why[0]).toContain("0.7311 is the sigmoid of 1");
    expect(why[1]).toContain("0.7500 is 3 / (3 + 1)");
    expect(why[2]).toContain("the gap is 3 − 1 = 2, and the sigmoid of 2 is 0.8808");
    expect(why[3]).toContain("0.9526 is the sigmoid of 3");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("theory: six groups, the DPO formula sits in Simpler routes with inWords; each point at most 60 words", () => {
    expect(subject.theory.map((g) => g.label)).toEqual([
      "What alignment means",
      "RLHF in three steps",
      "The reward model",
      "Stay close to the base",
      "Simpler routes",
      "Limits",
    ]);
    const simpler = theoryGroup("Simpler routes");
    expect(simpler.formula).toContain("\\mathcal{L}_{\\text{DPO}}");
    expect(simpler.inWords).toMatch(/chosen answer/);
    for (const g of subject.theory) {
      if (g.formula) expect(g.inWords, g.label).toBeTruthy();
    }
  });

  it("the check has five questions, four options and four why entries each, and answers [1, 3, 2, 0, 1]", () => {
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
    }
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 1]);
  });

  it("no option says all of the above", () => {
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("the correct option is at most 1.25 times the mean length of the other three (filled text, compute included)", () => {
    subject.check.forEach((q, i) => {
      const shown = q.compute === true ? compute.options.map((n) => fmt(n)) : q.options.map((o) => fill(o, vals(i)));
      const lens = shown.map((s) => s.length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((t, x) => t + x, 0) / others.length;
      expect(lens[q.answer] / mean, `Q${i + 1} lengths ${lens.join("/")}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("workItOut has six steps and seeIt has six captions, one per RlhfFlow stage", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("the intuition text names the placeholders the figure reads", () => {
    expect(subject.intuition.text).toContain("{{f.p}}");
    expect(subject.intuition.text).toContain("{{gap}}");
    expect(subject.intuition.text).toContain("{{klReward}}");
    expect(subject.intuition.text).toContain("{{beta}}");
    expect(subject.intuition.text).toContain("{{kl}}");
    expect(subject.intuition.text).toContain("{{f.objective}}");
    expect(filledOf("s.intuition.text")).toBe(
      "Two answers get reward scores. The reward model turns the gap between them into a preference probability: 0.8176 for a gap of 1.5. The RLHF objective then takes the reward and subtracts β times the KL drift: 2 − 0.1 × 3 = 1.7000. A larger β makes the same drift cost more.",
    );
  });

  it("no exam and no trainer on 5.3.2: the subject has no Exam and no Practise tab", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
    expect(subject.practise).toBeUndefined();
  });

  it("every check question fills against the bound values; a compute stem with no input throws", () => {
    subject.check.forEach((q, i) => {
      expect(() => fill(q.q, vals(i)), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals(i)), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals(i)), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value for \{\{input\.rewardA\}\}/);
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u5-3-2.js")).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-3-2 and wires its two lazy figures", async () => {
    await expectRegistryWired("u5-3-2");
  });
});

describe("fill and render over every string field", () => {
  it("every string field fills with no throw and no leftover brace, undefined or NaN", () => {
    expect(PROSE.length).toBeGreaterThan(60);
    for (const t of PROSE) {
      // Formulas: TeX braces (}}) are legal, so only placeholder and word leaks count there.
      const re = t.key === "formula" || t.key === "tex" ? /\{\{|undefined|NaN|null/ : /\{\{|\}\}|undefined|NaN|null/;
      expect(t.filled, t.path).not.toMatch(re);
    }
  });

  it("no rendered text keeps a stray dollar sign outside a $...$ pair", () => {
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      expect(t.filled.replace(/\$[^$]*\$/g, ""), t.path).not.toMatch(/\$/);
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
    // 3 Theory formulas (reward model, stay close, DPO) + 2 $y$ in the DPO inWords + 1 $e^{-1.5}$ in Work it out,
    // + 20 in the symbol lists (10 + 8 entries, 2 more maths in their means) + 5 step formulas + 3 in the question and the penalty ask.
    expect(maths).toBe(34);
  });

  it("the swapped-loss calc line fills with its printed loss", () => {
    const calc = subject.workItOut.steps[4].calc;
    expect(fill(calc, values)).toContain("loss = −ln σ(−1.5) = 1.7014");
  });

  it("no visible string prints e-notation or a zero-padded tiny value (e- / e+ / 0.0000)", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(/\d[eE][-+]?\d/);
      expect(t.filled, t.path).not.toMatch(/\be[-+]\d/);
      expect(t.filled, t.path).not.toMatch(/0\.0000/);
    }
  });
});

describe("forbidden wording", () => {
  it("no visible string names class slides, lectures or class materials, or the sample paper (SLIDE_REF, EXAM_REF)", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(SLIDE_REF);
      expect(t.filled, t.path).not.toMatch(EXAM_REF);
    }
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no rendered text keeps raw TeX once maths is removed (RAW_TEX)", () => {
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      expect(t.filled.replace(/\$[^$]*\$/g, ""), t.path).not.toMatch(RAW_TEX);
    }
  });

  it("no visible string says a hand-set or learned model 'learned', 'understands' or was 'trained' on this pair", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(/\b(understands?|learned)\b/i);
    }
  });
});

// R38: every decimal and two-digit number typed in the prose equals a bound value at the digits it prints.
const TYPED = [
  ["2.0", "rewardA", 1],
  ["0.5", "rewardB", 1],
  ["1.5", "gap", 1],
  ["0.8176", "p", 4],
  ["0.1", "beta", 1],
  ["1.7", "objective", 1],
];

describe("typed-literal guard (R38)", () => {
  it("each typed decimal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, path, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      expect(values[path].toFixed(dp), `${lit} vs ${path}`).toBe(lit);
    }
  });

  it("every decimal or two-digit number typed in the prose is in the table (placeholders and maths removed)", () => {
    const found = new Map();
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d{2,}(?:\.\d+)?|\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    expect([...found.keys()].sort()).toEqual(["0.1", "0.5", "0.8176", "1.5", "1.7", "2.0"]);
  });

  it("the typed theory sentences carry the bound values, word for word", () => {
    const pts = theoryGroup("The reward model").points;
    expect(pts[3]).toBe("For answer a scoring 2.0 and answer b scoring 0.5 the gap is 1.5, so P(a preferred) = 0.8176.");
    expect(theoryGroup("Stay close to the base").points[2]).toBe("With reward 2.0, β = 0.1 and KL 3, the objective is 2.0 − 0.1 × 3 = 1.7.");
  });

  it("the workItOut steps fill to the printed values (probabilities, loss, swap and penalty)", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[1]).toBe("gap = 2 − 0.5 = 1.5");
    expect(calc[2]).toContain("= 1 / (1 + 0.2231) = 0.8176");
    expect(calc[2]).toContain("$e^{-1.5}$");
    expect(calc[3]).toBe("loss = −ln(P) = −ln(0.8176) = 0.2014");
    expect(calc[4]).toContain("gap = 0.5 − 2 = −1.5");
    expect(calc[4]).toContain("P(B preferred) = σ(−1.5) = 0.1824");
    expect(calc[4]).toContain("loss = −ln σ(−1.5) = 1.7014");
    expect(calc[5]).toBe("penalty = β × KL = 0.1 × 3 = 0.3000\nobjective = reward − penalty = 2 − 0.3000 = 1.7000");
  });

  it("the fixed step 5 line no longer takes the log of the rounded probability", () => {
    const calc5 = subject.workItOut.steps[4].calc;
    expect(calc5).toContain("loss = −ln σ(−{{gap}}) = {{f.lossSwap}}");
    expect(calc5).not.toContain("−ln({{f.pB}})");
    expect(subject.workItOut.steps[4].why).toContain("Take the log of the unrounded probability");
  });
});

// Fact-check rewordings from the writer report (R40). The new wording must be present, the old absent.
describe("fact-check rewordings (R40)", () => {
  it("DPO: 'with no explicit reward model', and the old 'no reward model, no reinforcement-learning loop' is gone", () => {
    const pt = theoryGroup("Simpler routes").points[0];
    expect(pt).toBe("Direct preference optimisation (DPO) trains on preference pairs directly, with no explicit reward model and no reinforcement-learning loop.");
    expect(pt).not.toContain("no reward model, no reinforcement-learning loop");
  });

  it("'Both pursue the same alignment goal as RLHF' replaces 'Both aim at the same target at lower cost.'", () => {
    const pts = theoryGroup("Simpler routes").points.join(" ");
    expect(pts).toContain("Both pursue the same alignment goal as RLHF: DPO with less machinery, Constitutional AI with fewer human labels.");
    expect(pts).not.toContain("Both aim at the same target at lower cost.");
  });

  it("'alignment tax' is hedged to lower performance, and the old 'reduce some abilities' sentence is gone", () => {
    const pts = theoryGroup("Limits").points.join(" ");
    expect(pts).toContain("Alignment can lower performance on some tasks, a cost the InstructGPT authors call an alignment tax.");
    expect(pts).not.toContain("Alignment can reduce some abilities, an alignment tax.");
  });
});

describe("student-facing checks: sample numbers and the wrong options", () => {
  it("Check Q2 keyed option is the loss 0.2014 with its minus-log wording", () => {
    const q = subject.check[1];
    expect(fill(q.options[q.answer], values)).toBe("0.2014, minus the log of P(A preferred)");
    expect(fill(q.why[q.answer], values)).toBe("Correct: the gap 1.5 gives P = 0.8176, and the loss is −ln 0.8176 = 0.2014.");
  });

  it("Check Q2 distractors print 0.8176, 1.5 and 1.7014 in the right roles", () => {
    const q = subject.check[1];
    const opts = q.options.map((o) => fill(o, values));
    expect(opts).toEqual([
      "0.8176, the probability that A is preferred",
      "1.5, the gap between the two scores",
      "1.7014, the loss if the human had picked B",
      "0.2014, minus the log of P(A preferred)",
    ]);
  });

  it("Check Q4 options print the alternative case: 3 (keyed), 5, 3.8000 and 19", () => {
    const q = subject.check[3];
    expect(q.options.map((o) => fill(o, values))).toEqual([
      "3, the reward minus β times KL",
      "5, the reward plus β times KL",
      "3.8000, the reward minus β alone",
      "19, the reward minus β, then times KL",
    ]);
    expect(q.answer).toBe(0);
  });

  it("Check Q5 keyed option names the reward model and the RL loop, the stem is about DPO, every option carries ', because'", () => {
    const q = subject.check[4];
    expect(q.options[q.answer]).toBe("The reward model and the RL loop, because DPO folds in the reward");
    expect(q.q).toContain("direct preference optimisation (DPO)");
    for (const o of q.options) expect(o).toMatch(/, because /);
  });

  it("Check Q1 keyed option is the one-line contrast, 90 characters", () => {
    const q = subject.check[0];
    expect(q.options[q.answer]).toBe("Instruction tuning trains on demonstrations of replies; alignment uses answer preferences.");
    expect(q.options[q.answer]).toHaveLength(90);
  });
});

describe("why entries: prefix by index and placeholder values", () => {
  // Leading number of a filled option, e.g. "0.8176" from "0.8176, the probability ...".
  const leadOf = (s) => /^-?\d[\d.]*/.exec(s)?.[0];

  it("each why starts Correct for the answer and Not correct for every other option, in option order", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} option ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} option ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("Q2 and Q4: each why[j] carries the filled leading value of options[j]", () => {
    for (const i of [1, 3]) {
      const q = subject.check[i];
      q.options.forEach((o, j) => {
        const lead = leadOf(fill(o, values));
        expect(lead, `Q${i + 1} option ${j}`).toBeTruthy();
        expect(fill(q.why[j], values), `Q${i + 1} why ${j}`).toContain(lead);
      });
    }
  });

  it("Q2 why[0] fills the probability 0.8176; Q4 why[2] fills the beta-only slip 3.8000", () => {
    expect(fill(subject.check[1].why[0], values)).toBe("Not correct: 0.8176 is P(A preferred) itself. The loss is the minus log of that probability, so it is small when the probability is high.");
    expect(fill(subject.check[3].why[2], values)).toContain("3.8000 subtracts β alone.");
  });
});

describe("See-it captions", () => {
  it("six captions, each filled with the pair, rewards, gap, probability, loss and objective", () => {
    const caps = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(caps).toEqual([
      "A supervised policy receives the prompt “Why is the sky blue?”, and a frozen copy of it is kept as the reference.",
      "The policy samples two answers: A is “Shorter blue light scatters more.” and B is “The sky reflects the sea.”",
      "A human compares the two answers and picks A, so A is marked chosen and B rejected.",
      "The reward model scores A at 2 and B at 0.5, a gap of 1.5.",
      "The sigmoid of the gap gives P(A over B) = 0.8176, and the loss is minus the log of that value, 0.2014.",
      "The policy update takes reward 2 and subtracts β × KL = 0.1 × 3, which leaves an objective of 1.7000, and the updated policy returns to the start of the loop.",
    ]);
  });
});
