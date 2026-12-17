// 5.3.1 instruction tuning: binding values, content rules, compute question, typed-literal guard (R38, R40, Unit 5 extras).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u5/text/u5-3-1.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u5-3-1.js";
import { rawLeaves, texts } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent of js/core: minus ln p written out here, so the golden values are checked by a second route.
const lossOf = (p) => -Math.log(p);
const mean = (xs) => xs.reduce((t, x) => t + x, 0) / xs.length;
const sum = (xs) => xs.reduce((t, x) => t + x, 0);

const bound = bind(subject);
const { values, compute } = bound;
const { prompt, response } = subject.data.examples;
const PROBS_ALL = [...prompt.probs, ...response.probs];
const MASK = [0, 0, 0, 0, 0, 1, 1, 1, 1];

// Filled text of a check question or option: compute question gets { ...values, input }, as Check.jsx does.
const vals = (i) => (subject.check[i].compute ? { ...values, input: compute.input } : values);

// Visible-string walk: every string field except author notes (figure) and raw inputs (data), filled as the app fills it.
const PROSE = texts(subject).map((t) => {
  const m = /^s\.check\.(\d+)\./.exec(t.path);
  const v = m && subject.check[Number(m[1])].compute ? { ...values, input: compute.input } : values;
  return { ...t, filled: fill(t.s, v) };
});

describe("bind(subject): raw values and the worked pair", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, s: undefined });
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("counts: 5 instruction tokens, 4 response tokens, 9 in all, 6 words (role tokens are not words)", () => {
    expect(values.nPrompt).toBe(5);
    expect(values.nResp).toBe(4);
    expect(values.nAll).toBe(9);
    expect(values.nWords).toBe(6);
    expect(values.mask).toEqual(MASK);
  });

  it("each token's loss is minus ln p, recomputed here", () => {
    expect(values.rows).toHaveLength(9);
    values.rows.forEach((r, i) => {
      expect(r.p, r.word).toBe(PROBS_ALL[i]);
      expect(r.loss, r.word).toBeCloseTo(lossOf(PROBS_ALL[i]), 12);
    });
  });

  it("response-only sum 4.4228 and mean 1.1057; all nine tokens sum 13.4666 and mean 1.4963; instruction sum 9.0438", () => {
    const resp = PROBS_ALL.slice(5).map(lossOf);
    const prm = PROBS_ALL.slice(0, 5).map(lossOf);
    expect(values.sumResp).toBeCloseTo(sum(resp), 12);
    expect(values.meanResp).toBeCloseTo(mean(resp), 12);
    expect(values.sumAll).toBeCloseTo(sum([...prm, ...resp]), 12);
    expect(values.meanAll).toBeCloseTo(mean([...prm, ...resp]), 12);
    expect(values.sumPrompt).toBeCloseTo(sum(prm), 12);
    expect(fmt(values.sumResp)).toBe("4.4228");
    expect(fmt(values.meanResp)).toBe("1.1057");
    expect(fmt(values.sumAll)).toBe("13.4666");
    expect(fmt(values.meanAll)).toBe("1.4963");
    expect(fmt(values.sumPrompt)).toBe("9.0438");
  });

  it("the response mean is over the four scored tokens only, not the nine (divisor 4)", () => {
    expect(values.meanResp).toBeCloseTo(values.sumResp / 4, 12);
    expect(values.meanAll).toBeCloseTo(values.sumAll / 9, 12);
  });

  it("the compute input is the research set: instruction [0.2, 0.1] masked, response [0.5, 0.25, 0.125]", () => {
    expect(compute.input).toEqual({ promptProbs: [0.2, 0.1], responseProbs: [0.5, 0.25, 0.125] });
  });
});

describe("display strings and f formats", () => {
  it("values.f holds 4-decimal strings for every printed loss and mean; integers stay plain", () => {
    expect(values.f.sumResp).toBe("4.4228");
    expect(values.f.meanResp).toBe("1.1057");
    expect(values.f.sumAll).toBe("13.4666");
    expect(values.f.meanAll).toBe("1.4963");
    expect(values.f.sumPrompt).toBe("9.0438");
    expect(values.f.resp[0].p).toBe("0.4000");
    expect(values.f.resp[0].loss).toBe("0.9163");
    expect(values.f.resp[3].loss).toBe("0.6931");
    expect(values.f.nResp).toBe("4"); // integer stays plain
  });

  it("every numeric f leaf is a plain integer or a 4-decimal string; words and sides are text", () => {
    const words = new Set([...subject.data.examples.prompt.tokens, ...subject.data.examples.response.tokens, "instruction", "response"]);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) {
      if (words.has(s)) continue;
      expect(s, s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.s display strings: template, mask row, role-token-free instruction and response, 4-dp probabilities", () => {
    expect(values.s.instruction).toBe("Name a fruit");
    expect(values.s.response).toBe("A red apple");
    expect(values.s.template).toBe("<user> Name a fruit <assistant> A red apple <end>");
    expect(values.s.maskRow).toBe("0 0 0 0 0 1 1 1 1");
    expect(values.s.promptProbs).toBe("<user> 0.4500, Name 0.0500, a 0.3500, fruit 0.1000, <assistant> 0.1500");
    expect(values.s.respProbs).toBe("A 0.4000, red 0.2000, apple 0.3000, <end> 0.5000");
  });

  it("changing a bound probability changes the printed mean (no literal number carries the result)", () => {
    const edited = structuredClone(subject);
    edited.data.examples.response.probs[0] = 0.8;
    const v = bind(edited).values;
    const resp = [0.8, 0.2, 0.3, 0.5].map(lossOf);
    expect(v.f.meanResp).toBe(fmt(mean(resp)));
    expect(v.f.meanResp).not.toBe("1.1057");
    expect(fill(edited.seeIt.steps[3].caption, v)).toContain(`average to ${fmt(mean(resp))}`);
    expect(fill(edited.workItOut.steps[4].calc, v)).toContain(`= ${fmt(mean(resp))}`);
  });
});

describe("compute question", () => {
  it("exactly one check question is compute:true, at index 3", () => {
    const idx = subject.check.flatMap((q, i) => (q.compute === true ? [i] : []));
    expect(idx).toEqual([3]);
  });

  it("the four options are 0.2917, 1.3863, 1.6142, 4.1589 at 4 dp, distinct, ascending", () => {
    expect(compute.options).toHaveLength(4);
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4).toEqual(["0.2917", "1.3863", "1.6142", "4.1589"]);
    expect(new Set(at4).size).toBe(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("the options match the independent recomputation: mean of probabilities, right, masked included, sum", () => {
    const rp = [0.5, 0.25, 0.125];
    const pp = [0.2, 0.1];
    const right = mean(rp.map(lossOf));
    const withMasked = mean([...pp.map(lossOf), ...rp.map(lossOf)]);
    expect(compute.options[0]).toBeCloseTo(mean(rp), 12);
    expect(compute.options[1]).toBeCloseTo(right, 12);
    expect(compute.options[2]).toBeCloseTo(withMasked, 12);
    expect(compute.options[3]).toBeCloseTo(sum(rp.map(lossOf)), 12);
  });

  it("the correct value (response mean of minus ln p) appears once, and its index equals check answer 1", () => {
    const right = fmt(mean([0.5, 0.25, 0.125].map(lossOf)));
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4.filter((s) => s === right)).toHaveLength(1);
    expect(at4.indexOf(right)).toBe(subject.check[3].answer);
    expect(subject.check[3].answer).toBe(1);
  });

  it("option display follows the Check rule: a whole number prints plain, anything else at 4 dp; no e-notation", () => {
    for (const n of compute.options) {
      const shown = Number.isInteger(n) ? String(n) : fmt(n);
      expect(shown, String(n)).toMatch(/^\d\.\d{4}$/);
      expect(shown).not.toMatch(/e[-+]?\d/i);
    }
  });

  it("the compute stem, options and reasons fill with the input and the bound values", () => {
    const stem = fill(subject.check[3].q, vals(3));
    expect(stem).toContain("0.5, 0.25 and 0.125");
    expect(stem).toContain("0.2 and 0.1");
    expect(() => fill(subject.check[3].q, values)).toThrow(/missing value/);
    expect(fill(subject.check[3].why[1], vals(3))).toContain("1.3863");
    expect(fill(subject.check[3].why[1], vals(3))).toContain("4.1589");
  });

  it("compute labels cover the input keys as plain words; validateCompute passes", () => {
    expect(Object.keys(bound.compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(bound.compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
    expect(validateCompute(compute, "u5-3-1")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("no Exam and no Practise on 5.3.1: the subject has neither exam nor trainer", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("theory: six groups, each point at most 60 words, no point or pitfall text is empty", () => {
    expect(subject.theory).toHaveLength(6);
    const wc = (t) => t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
    for (const g of subject.theory) {
      expect(g.points.length, g.label).toBeGreaterThan(0);
      for (const p of g.points) {
        expect(p.trim().length, g.label).toBeGreaterThan(0);
        expect(wc(p), `${g.label}: ${p}`).toBeLessThanOrEqual(60);
      }
    }
  });

  it("the check has five questions with four options and four why entries each", () => {
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options, q.q).toHaveLength(4);
      expect(q.why, q.q).toHaveLength(4);
    }
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
  });

  it("no option says all of the above", () => {
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("option length: the correct option is at most 1.25 times the mean of the other three (filled text, compute included)", () => {
    subject.check.forEach((q, i) => {
      const shown = q.compute ? compute.options.map((n) => fmt(n)) : q.options.map((o) => fill(o, vals(i)));
      const lens = shown.map((s) => s.length);
      const others = lens.filter((_, j) => j !== q.answer);
      const ratio = lens[q.answer] / mean(others);
      expect(ratio, `Q${i + 1} lengths ${lens.join("/")}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("the worked calc has six steps and the seeIt has five captions", () => {
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("the intuition field exists and carries exactly the two placeholders the figure reads", () => {
    expect(typeof subject.intuition.text).toBe("string");
    expect(subject.intuition.text).toContain("{{f.meanResp}}");
    expect(subject.intuition.text).toContain("{{f.meanAll}}");
  });

  it("check questions fill with the bound values; a compute stem with no input throws", () => {
    subject.check.forEach((q, i) => {
      expect(() => fill(q.q, vals(i)), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals(i)), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals(i)), `check ${i} option`).not.toThrow();
    });
  });
});

describe("fill and render", () => {
  it("every string field fills with no throw and no leftover brace, undefined or NaN", () => {
    expect(PROSE.length).toBeGreaterThan(80);
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      expect(t.filled, t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("no stray dollar sign survives fill outside a $...$ pair", () => {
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
    expect(maths).toBeGreaterThanOrEqual(4);
  });

  it("the Work it out loss line writes minus ln p as a maths segment", () => {
    const calc = subject.workItOut.steps[3].calc;
    expect(fill(calc, values)).toContain("$-\\ln$");
  });

  it("no visible string prints e-notation or a zero-padded tiny value (e- / e+ / 0.0000)", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(/\d[eE][-+]?\d/);
      expect(t.filled, t.path).not.toMatch(/\be[-+]\d/);
      expect(t.filled, t.path).not.toMatch(/0\.0000/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/0\.0000|e[-+]\d/);
  });
});

describe("student-facing wording", () => {
  it("no visible string names class slides, lectures or class materials, or the sample paper (SLIDE_REF, EXAM_REF)", () => {
    for (const t of PROSE) {
      expect(t.filled, t.path).not.toMatch(SLIDE_REF);
      expect(t.filled, t.path).not.toMatch(EXAM_REF);
    }
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no rendered text keeps raw TeX once maths is removed (RAW_TEX)", () => {
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      expect(t.filled.replace(/\$[^$]*\$/g, ""), t.path).not.toMatch(RAW_TEX);
    }
  });

  it("toy honesty: a sentence about the toy probabilities never says learned, understands or trained", () => {
    for (const t of PROSE) {
      for (const sentence of t.filled.split(/(?<=[.!?])\s+/)) {
        if (/\btoy\b|illustrative|hand-set/i.test(sentence)) {
          expect(sentence, t.path).not.toMatch(/\b(learn\w*|understand\w*|trained)\b/i);
        }
      }
    }
  });
});

// R38: the only typed number in the prose is the FLAN year; every computed value is a placeholder.
describe("typed-literal guard (R38)", () => {
  it("the only 2+ digit run or decimal left in the prose (after placeholders and maths are removed) is the year 2022", () => {
    const found = new Map();
    for (const t of PROSE) {
      if (t.key === "formula" || t.key === "tex") continue;
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d{2,}(?:\.\d+)?|\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    expect([...found.keys()]).toEqual(["2022"]);
  });

  it("the FLAN attribution keeps the year and drops the old unhedged sentence", () => {
    const theory = subject.theory.find((g) => g.label === "What generalises");
    expect(theory.points[0]).toBe("Models tuned on many tasks often follow instructions they never saw, as reported for the FLAN line of work (Wei et al. 2022).");
  });

  it("the typed sentences that carry bound values print the bound value (intuition, worked steps, seeIt, check)", () => {
    const intuition = fill(subject.intuition.text, values);
    expect(intuition).toContain("the 4 response tokens give a mean loss of 1.1057");
    expect(intuition).toContain("scoring all 9 tokens gives 1.4963 instead");
    expect(fill(subject.workItOut.steps[2].calc, values)).toContain("tokens in the loss = 4 of 9");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("sum = 4.4228");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("mean = 4.4228 / 4 = 1.1057");
    expect(fill(subject.workItOut.steps[5].calc, values)).toContain("all 9 tokens: sum = 13.4666");
    expect(fill(subject.workItOut.steps[5].calc, values)).toContain("mean = 13.4666 / 9 = 1.4963");
    expect(fill(subject.workItOut.steps[5].why, values)).toContain("from 1.1057 to 1.4963");
    expect(fill(subject.seeIt.steps[2].caption, values)).toContain("0 0 0 0 0 1 1 1 1");
    expect(fill(subject.seeIt.steps[3].caption, values)).toContain("sum to 4.4228 and average to 1.1057");
    expect(fill(subject.check[0].why[2], values)).toContain("4 of 9 tokens carry a 1 in the mask");
    expect(fill(subject.check[3].why[0], vals(3))).toContain("(0.5 + 0.25 + 0.125) / 3");
    expect(fill(subject.check[3].why[2], vals(3))).toContain("1.6094 and 2.3026");
    expect(fill(subject.check[3].why[3], vals(3))).toContain("4.1589");
  });
});

// Reworded claims (writer's corrected claims, R40): the new wording is present and the false old wording is absent.
describe("reworded claims (R40)", () => {
  const all = PROSE.map((t) => t.filled).join("\n");
  it("l12: the rain poem reply is a likely continuation, not the web-text story", () => {
    expect(all).toContain("because a likely continuation often looks like more text of the same kind.");
    expect(all).not.toContain("because lists of instructions look natural in web text");
  });
  it("l16: tuning mostly changes responses; knowledge comes from pretraining", () => {
    expect(all).toContain("It mostly changes how the model responds; most of what it knows comes from pretraining.");
    expect(all).not.toContain("It changes how the model responds, not most of what it knows.");
  });
  it("l29: example quality and variety often matter more than count", () => {
    expect(all).toContain("Quality and variety of examples often matter more than raw count.");
    expect(all).not.toContain("Quality and variety of examples matter more than raw count.");
  });
  it("l46: many-task models often follow unseen instructions, as reported for FLAN", () => {
    expect(all).toContain("Models tuned on many tasks often follow instructions they never saw, as reported for the FLAN line of work");
    expect(all).not.toContain("Models tuned on many tasks follow instructions they never saw, a result shown by the FLAN line of work.");
  });
  it("check Q5 keyed option reads and can still state false things (not only untruthful)", () => {
    const q5 = subject.check[4];
    expect(q5.options[q5.answer]).toBe("It follows requests better, but it can still state false things");
    expect(all).not.toContain("but is not guaranteed truthful");
  });
  it("the response-only choice is called common, not universal (work step 3)", () => {
    expect(all).toContain("Giving the instruction side 0 and the response side 1 is a common choice, not the only one.");
  });
});

describe("keyed options and pinned reasons", () => {
  it("each check reason starts Correct at the keyed option and Not correct at every other", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} keyed`).toMatch(/^Correct:/);
        else expect(w, `check ${i} option ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  // Keyed option per non-compute Check question (question index; the compute question is index 3): exact text.
  const KEYED = [
    [0, "Only the response tokens, the part the model should write"],
    [1, "How it responds, so the prompt is treated as a request"],
    [2, "An instruction, an optional input and a good response"],
    [4, "It follows requests better, but it can still state false things"],
  ];
  it.each(KEYED)("check %i keyed option is pinned to its exact text", (i, want) => {
    const q = subject.check[i];
    expect(fill(q.options[q.answer], values)).toBe(want);
  });

  it("compute question: all four filled reasons print the bound probabilities, losses, sums and divisors", () => {
    const why = subject.check[3].why.map((w) => fill(w, vals(3)));
    expect(why[0]).toBe("Not correct: 0.2917 is the mean of the probabilities, (0.5 + 0.25 + 0.125) / 3. The loss averages minus ln p of each token, not the probabilities.");
    expect(why[1]).toBe("Correct: the response losses are 0.6931, 1.3863 and 2.0794. They sum to 4.1589, and the mean over 3 tokens is 1.3863.");
    expect(why[2]).toBe("Not correct: 1.6142 also averages the two masked instruction tokens, whose losses are 1.6094 and 2.3026. Masked tokens leave both the sum and the count, so the divisor is 3, not 5.");
    expect(why[3]).toBe("Not correct: 4.1589 is the sum of the 3 losses. The mean divides that sum by 3.");
  });

  it("Work it out step 6 says the instruction side adds to the sum and to the divisor nPrompt (5), not nResp", () => {
    const calc = fill(subject.workItOut.steps[5].why, values);
    expect(calc).toBe("Scoring the instruction side adds its 9.0438 to the sum and 5 to the divisor, so the mean moves from 1.1057 to 1.4963. The five printed instruction losses add to 9.0437, one digit off the exact 9.0438. Adding all 9 printed losses by hand gives 13.4665, also one digit off the exact 13.4666.");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u5-3-1.js");
    expect(body).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-3-1 and wires its two lazy figures", async () => {
    await expectRegistryWired("u5-3-1");
  });
});

describe("cleanup pass wording (retrieval pointer)", () => {
  it("retrieval is pointed to Unit 6, not to the next topics", () => {
    const t = JSON.stringify(subject.theory);
    expect(t).toContain("Alignment, the next topic, and retrieval, covered in Unit 6, address those.");
    expect(t).not.toContain("as the next topics show");
  });
});
