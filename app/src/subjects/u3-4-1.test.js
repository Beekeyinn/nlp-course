// 3.4.1 cross-entropy and seq2seq: binding values re-derived from -ln, content rules, exam checks, typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-4-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF, RAW_TEX } from "../../../tests/lib/patterns.js";
import { bind } from "./u3-4-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

// Independent reference: plain Math, not js/core.
const nl = (p) => -Math.log(p);
const PROBS = [0.5, 0.25, 0.8];
const ALT = [0.4, 0.3];
const QUAD = [0.5, 0.5, 0.25, 0.25];

const flat = (v) => [v].flat(Infinity);
const bound = bind(subject);
const { values, compute } = bound;
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
// Check question 4 is the compute question: it fills with its own input, as Check does.
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input: compute.input } : values);

// Every string a reader can see or fill, with its path. Figure ids and raw data are not prose.


describe("validators", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });
});

describe("bind(subject): values re-derived from -ln", () => {
  it("every raw number is finite and the string leaves are the documented token lists only", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    // inputs and targets are the only raw strings: teacher-forcing token names, documented in bind.
    const rawStrings = Object.entries(values).filter(([, v]) => Array.isArray(v) && v.some((x) => typeof x === "string"));
    expect(rawStrings.map(([k]) => k).sort()).toEqual(["inputs", "targets"]);
    expect(values.inputs).toEqual(["<START>", "I", "love", "AI"]);
    expect(values.targets).toEqual(["I", "love", "AI", "<EOS>"]);
  });

  it("main example: probabilities, product, costs, sum, mean and the rounded sum", () => {
    const losses = PROBS.map(nl);
    const sum = losses.reduce((a, b) => a + b, 0);
    expect(values.n).toBe(3);
    expect(values.probs).toEqual(PROBS);
    values.losses.forEach((x, i) => expect(x).toBeCloseTo(losses[i], 12));
    expect(values.product).toBeCloseTo(0.1, 12);
    expect(values.lossSum).toBeCloseTo(sum, 12);
    expect(values.lossMean).toBeCloseTo(sum / 3, 12);
    expect(values.nllProduct).toBeCloseTo(values.lossSum, 12);
    // Four-decimal costs added: 0.6931 + 1.3863 + 0.2231 = 2.3025, not 2.3026.
    expect(values.lossRoundedSum.toFixed(4)).toBe("2.3025");
    expect(values.lossSum.toFixed(4)).toBe("2.3026");
  });

  it("runSum: the costs added up after each step, ending at the sentence cost (-ln of the product)", () => {
    const losses = PROBS.map(nl);
    expect(values.runSum).toHaveLength(3);
    expect(values.runSum[0]).toBeCloseTo(losses[0], 12);
    expect(values.runSum[1]).toBeCloseTo(losses[0] + losses[1], 12);
    expect(values.runSum[2]).toBeCloseTo(values.lossSum, 12);
    expect(values.runSum[2]).toBeCloseTo(nl(values.product), 12);
    expect(values.f.runSum).toEqual(["0.6931", "2.0794", "2.3026"]);
  });

  it("language-model example: 0.2 x 0.5 x 0.1 = 0.0100", () => {
    expect(values.lmProbs).toEqual([0.2, 0.5, 0.1]);
    expect(values.lmProduct).toBeCloseTo(0.01, 12);
    expect(values.f.lmProduct).toBe("0.0100");
  });

  it("costliest and most likely word: word 2 (0.25, cost 1.3863) and word 3 (0.8, cost 0.2231)", () => {
    expect(values.bigWord).toBe(2);
    expect(values.bigP).toBe(0.25);
    expect(values.bigLoss).toBeCloseTo(nl(0.25), 12);
    expect(values.highWord).toBe(3);
    expect(values.highP).toBe(0.8);
    expect(values.highLoss).toBeCloseTo(nl(0.8), 12);
  });

  it("second worked example (four tokens) matches the reference", () => {
    const l = QUAD.map(nl);
    expect(values.quad.probs).toEqual(QUAD);
    expect(values.quad.n).toBe(4);
    expect(values.quad.sum).toBeCloseTo(l.reduce((a, b) => a + b, 0), 12);
    expect(values.quad.sum).toBeCloseTo(4.1589, 4);
    expect(values.quad.mean).toBeCloseTo(values.quad.sum / 4, 12);
    expect(values.quad.mean).toBeCloseTo(1.0397, 4);
    expect(values.quad.meanProb).toBeCloseTo(0.375, 12);
    expect(values.quad.firstLoss).toBeCloseTo(nl(0.5), 12);
  });

  it("compute example (0.4, 0.3): product 0.12, sum 2.1203, mean 1.0601", () => {
    const l = ALT.map(nl);
    expect(values.alt.probs).toEqual(ALT);
    expect(values.alt.product).toBeCloseTo(0.12, 12);
    expect(values.alt.sum).toBeCloseTo(l[0] + l[1], 12);
    expect(values.alt.sum).toBeCloseTo(-Math.log(0.12), 12);
    expect(values.alt.sum).toBeCloseTo(2.1203, 4);
    expect(values.alt.mean).toBeCloseTo(values.alt.sum / 2, 12);
    expect(values.alt.mean).toBeCloseTo(1.0601, 4);
    expect(values.alt.losses[0]).toBeCloseTo(0.9163, 4);
    expect(values.alt.losses[1]).toBeCloseTo(1.204, 4);
  });

  it("display strings: four decimals, integers plain, and the typed claims", () => {
    expect(values.f.probs).toEqual(["0.5000", "0.2500", "0.8000"]);
    expect(values.f.product).toBe("0.1000");
    expect(values.f.losses).toEqual(["0.6931", "1.3863", "0.2231"]);
    expect(values.f.lossSum).toBe("2.3026");
    expect(values.f.lossRoundedSum).toBe("2.3025");
    expect(values.f.lossMean).toBe("0.7675");
    expect(values.f.alt.sum).toBe("2.1203");
    expect(values.f.quad.mean).toBe("1.0397");
    expect(values.n.toString()).toBe("3");
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
    // Integers print plain ("3"); every other leaf is four decimals.
    const numeric = strLeaves(values.f).filter((s) => !/^[<A-Za-z]/.test(s)); // skip inputs and targets
    expect(numeric.length).toBeGreaterThan(40);
    for (const s of numeric) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
  });

  it("the bind output has no compute object leaking a string or NaN", () => {
    expect(compute.input).toEqual({ probs: ALT });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });
});

describe("compute question", () => {
  const expected = [-Math.log(0.12), 0.12, nl(0.4) / 1, 2.1203].filter(() => true);
  const reference = [0.12, -Math.log10(0.12), (nl(0.4) + nl(0.3)) / 2, nl(0.4) + nl(0.3)].sort((a, b) => a - b);

  it("options are the four numbers recomputed here, sorted, distinct at 4 dp", () => {
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(reference[i], 9));
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4).toEqual(["0.1200", "0.9208", "1.0601", "2.1203"]);
    expect(expected.length).toBe(4); // keeps the reference list honest
  });

  it("the correct value (minus ln of the product, recomputed from the input) appears once, at the checked index", () => {
    const correct = nl(compute.input.probs[0] * compute.input.probs[1]);
    const hits = compute.options.filter((n) => fmt(n) === fmt(correct));
    expect(hits).toHaveLength(1);
    const idx = compute.options.indexOf(hits[0]);
    const q = subject.check.find((x) => x.compute);
    expect(idx).toBe(q.answer);
    expect(idx).toBe(3);
  });

  it("exactly one compute question, and it is check index 4", () => {
    const computes = subject.check.map((q, i) => (q.compute ? i : -1)).filter((i) => i >= 0);
    expect(computes).toEqual([4]);
  });
});

describe("content rules", () => {
  it("the check has five questions with the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 3]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("option-length rule: the correct option is at most 1.25 times the mean length of the other three", () => {
    for (const [i, q] of subject.check.entries()) {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const opts = q.options.map((o) => fill(o, vals));
      const others = opts.filter((_, j) => j !== q.answer);
      const meanOther = others.reduce((t, o) => t + o.length, 0) / others.length;
      expect(opts[q.answer].length / meanOther, `check ${i}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("every check question fills against the bound values, the compute question with its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
    });
  });

  it("the rounding trap: the text says the printed costs add to 2.3025, never that they add to 2.3026", () => {
    const why = subject.workItOut.steps[3].why;
    expect(fill(why, values)).toContain("2.3025");
    expect(fill(why, values)).toContain("the exact sum is 2.3026");
    for (const t of texts(subject)) {
      const out = fill(t.s, valsFor(t.path));
      for (const sentence of out.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/(printed|rounded)[^.]*2\.3026|2\.3026[^.]*(printed|rounded)/i);
      }
    }
  });

  it("every string field fills with no leftover placeholder, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("every $...$ segment and formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    let maths = 0;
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
    expect(maths).toBeGreaterThanOrEqual(10);
  });

  it("forbidden wording: no slide, lecture or class-material reference and no exam-question reference in any visible string", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
    }
  });

  it("no raw TeX dollar-fragments leak as visible prose outside math (check via splitMath)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const plain = splitMath(fill(t.s, valsFor(t.path)))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });
});

// Typed decimals in prose must equal the bound value at the digits they print (R38).
const TYPED = [
  ["0.5", "probs.0", 1],
  ["0.25", "probs.1", 2],
  ["0.8", "probs.2", 1],
  ["0.6931", "losses.0", 4],
  ["1.3863", "losses.1", 4],
  ["0.2231", "losses.2", 4],
  ["2.3026", "lossSum", 4],
  ["0.7675", "lossMean", 4],
  ["0.0100", "lmProduct", 4],
  ["0.1000", "product", 4],
  ["0.2", "lmProbs.0", 1],
  ["0.1", "lmProbs.2", 1],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, path, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      expect(at(values, path).toFixed(dp), lit).toBe(lit);
    }
  });

  it("every typed decimal in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const unknown = new Set();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) unknown.add(m[0]);
    }
    const stray = [...unknown].filter((lit) => !known.has(lit));
    // Typed numbers outside math are placeholders for the ones in TYPED; any other must be justified.
    expect(stray, stray.join(", ")).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the rounded-cost sentence in the Cross-entropy theory: -ln 0.1 = 2.3026", () => {
    expect(joined).toContain("2.3026");
    expect(values.nllProduct.toFixed(4)).toBe("2.3026");
  });
});

describe("perplexity (hand-derived: exp(0.7675) = 2.1544 = 0.1^(-1/3); quad 64^(1/4) = 2.8284)", () => {
  it("e to the mean cost equals the sentence probability to the power -1/n and 2 to the bits per word", () => {
    expect(values.pp).toBeCloseTo(Math.exp(0.76752836), 6);
    expect(values.pp).toBeCloseTo(Math.pow(0.1, -1 / 3), 12);
    expect(values.ppProduct).toBeCloseTo(values.pp, 12);
    expect(values.ppBits).toBeCloseTo(values.pp, 12);
    expect(values.bits).toBeCloseTo(0.76752836 / Math.LN2, 6);
    expect(values.f.pp).toBe("2.1544");
  });

  it("four tokens 0.5, 0.5, 0.25, 0.25: sum 4.1589, mean 1.0397, perplexity 2.8284 = 64^(1/4)", () => {
    expect(values.quadSum).toBeCloseTo(2 * Math.log(2) + 2 * Math.log(4), 12);
    expect(values.f.quad.sum).toBe("4.1589");
    expect(values.f.quad.mean).toBe("1.0397");
    expect(values.quadPP).toBeCloseTo(Math.pow(64, 0.25), 12);
    expect(values.f.quad.pp).toBe("2.8284");
  });

  it("a model that gave every token 0.5 has perplexity 2 (two equally likely choices)", () => {
    expect(values.uniformPP).toBeCloseTo(2, 12);
    expect(values.f.uniform.mean).toBe("0.6931");
  });

  it("theory has a Perplexity group with its formula and ends with Remember (3 to 5 points)", () => {
    const g = subject.theory.find((t) => t.label === "Perplexity");
    expect(g.formula).toBeTruthy();
    expect(g.inWords).toBeTruthy();
    expect(subject.theory.at(-1).label).toBe("Remember");
    expect(subject.theory.at(-1).points.length).toBeGreaterThanOrEqual(3);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
  });

  it("every exam part answer is marked mark by mark; the new problem sums to 10 marks", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer, pt.ask).toMatch(/1 mark/);
    expect(subject.exam[2].parts.reduce((n, p) => n + p.marks, 0)).toBe(10);
    expect(subject.exam[2].prompt).toMatch(/\(10 marks\)/);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const EXPECTED = [
    ["0.1", "product"],
    ["0.2", "lossSum"],
    ["0.3", "lossMean"],
    ["2.1", "quadSum"],
    ["2.2", "quadMean"],
    ["2.3", "quadPP"],
    ["2.4", "uniformPP"],
  ];

  it("the seven numeric parts carry the expected keys; item 1 parts 1 and 2 have no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key is accepted at its true value and rejects a changed value", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      const tol = x.pt.check.tol ?? 1e-3;
      expect(checkAnswer(want, want, tol).ok, x.pt.check.expectedKey).toBe(true);
      expect(checkAnswer(want.map((n) => n + 0.01), want, tol).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed four-decimal answers pass: 0.1000, 2.3026, 0.7675", () => {
    expect(checkAnswer("0.1000", flat(values.product)).ok).toBe(true);
    expect(checkAnswer("2.3026", flat(values.lossSum)).ok).toBe(true);
    expect(checkAnswer("0.7675", flat(values.lossMean)).ok).toBe(true);
  });

  it("the printed-cost sum 2.3025 sits inside the 1e-3 tolerance of the exact sum: accepted, and 2.30 is rejected", () => {
    expect(checkAnswer("2.3025", flat(values.lossSum)).ok).toBe(true);
    expect(checkAnswer("2.30", flat(values.lossSum)).ok).toBe(false);
  });

  it("the exam step texts fill with the real numbers", () => {
    const s = subject.exam[0].parts[2].check.steps[0];
    expect(fill(s, values)).toBe("The cost of each word is minus ln of its probability: 0.6931, 1.3863 and 0.2231. Add the three.");
  });
});

describe("wiring", () => {
  it("the bind module imports only the formatter, never the text module or calc", async () => {
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u3-4-1.js"), "utf8");
    expect(body).not.toMatch(/units\/u3\/text/);
    expect(body).not.toMatch(/from ["'][^"']*calc\.js/);
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
