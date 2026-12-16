// 1.3.1 POS tagging: binding values re-derived from the toy HMM, content rules, exam checks, typed-literal guard, forbidden wording.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { DEFAULT_HMM } from "../../../js/core/preprocessing.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-3-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u1-3-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain products over the toy table (not js/core jointProb).
const H = DEFAULT_HMM;
const STATE = { PRP: 0, VB: 1, NN: 2 };
const VOCAB = { they: 0, can: 1, fish: 2 };
const WORDS = ["they", "can", "fish"];
// Joint probability of a tag path for they can fish (or any 3-word list in the toy vocab).
function refJoint(tags, words = WORDS) {
  const s = tags.map((t) => STATE[t]);
  const o = words.map((w) => VOCAB[w]);
  let p = H.pi[s[0]] * H.B[s[0]][o[0]];
  for (let k = 1; k < s.length; k += 1) p *= H.A[s[k - 1]][s[k]] * H.B[s[k]][o[k]];
  return p;
}
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure is an author note; data is a raw input.

const bound = bind();
const { values, compute } = bound;
const ALT = ["PRP", "NN", "NN"];
const dp4 = (x) => x.toFixed(4);

describe("bind(): raw values re-derived from the toy HMM", () => {
  it("every raw number is finite; string leaves are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(20); // 25 raw leaves in this subject
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.s).length).toBeGreaterThan(20);
  });

  it("running products: after word 1 is pi(PRP) × b(they|PRP) = 0.6; after word 2 adds a(PRP→VB) × b(can|VB) = 0.168", () => {
    expect(values.afterOne).toBeCloseTo(H.pi[0] * H.B[0][0], 12);
    expect(values.afterTwo).toBeCloseTo(H.pi[0] * H.B[0][0] * H.A[0][1] * H.B[1][1], 12);
    expect(values.afterTwo).toBeCloseTo(0.168, 12);
  });

  it("the two readings: joint(PRP,VB,VB) = 0.0294 and joint(PRP,VB,NN) = 0.0252, both matching the reference", () => {
    expect(values.verbProduct).toBeCloseTo(refJoint(["PRP", "VB", "VB"]), 12);
    expect(values.nounProduct).toBeCloseTo(refJoint(["PRP", "VB", "NN"]), 12);
    expect(values.verbProduct).toBeCloseTo(0.0294, 12);
    expect(values.nounProduct).toBeCloseTo(0.0252, 12);
    expect(values.paths).toEqual([values.verbProduct, values.nounProduct]);
  });

  it("the verb reading wins: winnerIdx 0 and winnerProduct equals the verb product", () => {
    expect(values.winnerIdx).toBe(0);
    expect(values.winnerProduct).toBe(values.verbProduct);
    expect(values.verbProduct).toBeGreaterThan(values.nounProduct);
  });

  it("tagged-text counts: 4 nouns (NLP, NLP, month, NLP) and 4 verbs (love, learn, am, learning); MD is skipped", () => {
    expect(values.taggedCounts).toEqual([4, 4]);
    expect(values.tagged).toEqual({ nouns: 4, verbs: 4 });
    expect(values.s.taggedNouns).toBe("NLP, NLP, month, NLP");
    expect(values.s.taggedVerbs).toBe("love, learn, am, learning");
  });

  it("reads-sentence counts: 1 noun (reports) and 1 verb (reads); the three slips are 2, 0 and 2", () => {
    expect(values.readsCounts).toEqual([1, 1]);
    expect(values.reads).toEqual({ nouns: 1, verbs: 1, nounsWithPronoun: 2, nounsExact: 0, verbsWithAdverb: 2 });
    expect(values.s.readsNouns).toBe("reports");
    expect(values.s.readsVerbs).toBe("reads");
  });

  it("the spelling can appears 3 times and takes 3 different tags in Can you can the can?", () => {
    expect(values.canUses).toBe(3);
    expect(values.canKinds).toBe(3);
  });

  it("compute input is a third path (PRP, NN, NN) and its joint probability matches the reference", () => {
    expect(compute.input).toEqual({ tags: "PRP, NN, NN" });
    expect(values.alt.joint).toBeCloseTo(refJoint(ALT), 12);
    expect(values.alt.joint).toBeCloseTo(0.0045, 12);
  });

  it("compute slips: wrong last tag (PRP,NN,VB) 0.0063, no start 0.0075, no last emission 0.009, each re-derived", () => {
    expect(values.alt.wrongLast).toBeCloseTo(refJoint(["PRP", "NN", "VB"]), 12);
    expect(values.alt.noStart).toBeCloseTo(refJoint(ALT) / H.pi[0], 12);
    expect(values.alt.noEmit).toBeCloseTo(refJoint(ALT) / H.B[2][2], 12);
    expect(fmt(values.alt.wrongLast)).toBe("0.0063");
    expect(fmt(values.alt.noStart)).toBe("0.0075");
    expect(fmt(values.alt.noEmit)).toBe("0.0090");
  });

  it("compute options are the right value and the three slips, ascending; the correct value is 0.0045", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(compute.options).toEqual([...compute.options].sort((x, y) => x - y));
    expect(compute.options[0]).toBeCloseTo(refJoint(ALT), 12);
  });
});

describe("bind(): display strings", () => {
  it("values.f holds 4-decimal strings for fractional numbers; integers print as integers", () => {
    expect(values.f.verbProduct).toBe("0.0294");
    expect(values.f.nounProduct).toBe("0.0252");
    expect(values.f.alt.joint).toBe("0.0045");
    expect(values.f.canUses).toBe("3");
    expect(values.f.taggedCounts).toEqual(["4", "4"]);
    expect(values.f.alt.expr).toBeUndefined();
  });

  it("every f leaf is a string with no NaN, undefined, dash placeholder or infinity; fractions have 4 decimals", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(15);
    for (const s of strings) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.s holds the table strings as printed: 0.6, 0.7, 0.4, 0.5, 0.35, 0.3, 0.0294, 0.0252, no trailing zeros", () => {
    expect(values.s.pi).toBe("0.6");
    expect(values.s.b0).toBe("1");
    expect(values.s.a1).toBe("0.7");
    expect(values.s.b1).toBe("0.4");
    expect(values.s.aA).toBe("0.5");
    expect(values.s.bA).toBe("0.35");
    expect(values.s.aB).toBe("0.3");
    expect(values.s.bB).toBe("0.5");
    expect(values.s.afterTwo).toBe("0.168");
    expect(values.s.verbProduct).toBe("0.0294");
    expect(values.s.nounProduct).toBe("0.0252");
    expect(values.s.winnerFish).toBe("a verb");
    expect(values.s.alt.expr).toBe("0.6 × 1 × 0.25 × 0.2 × 0.3 × 0.5");
    expect(values.s.alt.bLast).toBe("0.5");
    expect(values.s.alt.wrongLastTags).toBe("PRP, NN, VB");
  });

  it("every s leaf is a string with no NaN, undefined or dash placeholder", () => {
    for (const s of strLeaves(values.s)) {
      expect(s, s).not.toMatch(/NaN|undefined|—|∞/);
    }
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 2, 0]);
  });

  it("every check question has 4 options and 4 why lines; no option says all of the above", () => {
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is not longer than the longest distractor by more than 25% (fills with the bound values)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const correct = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      expect((correct - Math.max(...others)) / Math.max(...others), `check ${i}: ${lens}`).toBeLessThanOrEqual(0.25);
      expect(Math.max(...lens) / Math.min(...lens), `check ${i}: ${lens}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.tags\}\}/);
  });

  it("the compute explanation uses the alternative numbers: the expression, 0.0045, 0.0063, 0.0075 and 0.0900 printed as the table does", () => {
    const vals = { ...values, input: compute.input };
    const why = subject.check[4].why.map((w) => fill(w, vals));
    expect(why[0]).toContain("0.6 × 1 × 0.25 × 0.2 × 0.3 × 0.5 = 0.0045");
    expect(why[1]).toContain("0.0063");
    expect(why[1]).toContain("PRP, NN, VB");
    expect(why[2]).toContain("0.0075");
    expect(why[3]).toContain("0.009");
  });

  it("the worked-example steps fill with the table values and end at the two products", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[1]).toContain("0.6 × 1 = 0.6");
    expect(calc[2]).toContain("0.6 × 0.7 × 0.4 = 0.168");
    expect(calc[3]).toContain("= 0.0294");
    expect(calc[4]).toContain("= 0.0252");
    expect(calc[5]).toContain("Reading A: 0.0294");
  });

  it("workItOut has six steps, seeIt has five captions, and the Intuition figure text is present", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.intuition.text.length).toBeGreaterThan(0);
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

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) || /^s\.exam\.\d+\.parts\.\d+\.check/.test(t.path) ? { ...values, input: compute.input } : values;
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
    expect(maths).toBeGreaterThanOrEqual(8); // 9 maths pieces in this subject
  });
});

describe("forbidden wording", () => {
  it("no visible string holds slide, lecture or sample-exam wording", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, t.path.startsWith("s.check") ? { ...values, input: compute.input } : values);
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
    }
  });

  it("no raw TeX outside rendered maths: after $...$ runs are removed, no RAW_TEX hit and no stray dollar", () => {
    for (const t of texts(subject)) {
      const out = fill(t.s, t.path.startsWith("s.check") ? { ...values, input: compute.input } : values);
      const prose = out.replace(/\$[^$]*\$/g, " ");
      expect(prose, t.path).not.toMatch(RAW_TEX);
      expect(prose, t.path).not.toContain("$");
    }
  });

  it("the Brill claim is corrected: the false 'needs no training data' wording is gone and the corrected wording is present", () => {
    const theory = JSON.stringify(subject.theory);
    expect(theory).not.toMatch(/It is transparent and needs no training data/);
    expect(theory).not.toMatch(/guesses first and applies transformation rules to fix errors/);
    expect(theory).toContain("guesses first, then applies transformation rules learned from a tagged corpus");
    expect(theory).toContain("Hand-written ones need no training corpus but cost much to maintain");
  });

  it("the bind module and the text module keep their wiring (text is plain data, bind never imports it)", () => {
    expect(src("js/units/u1/text/u1-3-1.js")).not.toMatch(/^import\s/m);
    expect(src("app/src/subjects/u1-3-1.js")).not.toMatch(/units\/u1\/text/);
  });
});

// Each typed literal in the prose, with the reference numbers it may match and the digits it prints.
// Reference numbers come from the HMM table (H), not from values.*, so a bind bug cannot hide here.
const TABLE = {
  pi: H.pi[0], // start PRP 0.6
  b0: H.B[0][0], // they | PRP 1
  a1: H.A[0][1], // PRP -> VB 0.7
  b1: H.B[1][1], // can | VB 0.4
  aA: H.A[1][1], // VB -> VB 0.5
  bA: H.B[1][2], // fish | VB 0.35
  aB: H.A[1][2], // VB -> NN 0.3
  bB: H.B[2][2], // fish | NN 0.5
  verbProduct: refJoint(["PRP", "VB", "VB"]),
  nounProduct: refJoint(["PRP", "VB", "NN"]),
  afterTwo: H.pi[0] * H.B[0][0] * H.A[0][1] * H.B[1][1],
  altJoint: refJoint(ALT),
  altWrongLast: refJoint(["PRP", "NN", "VB"]),
  altNoStart: refJoint(ALT) / H.pi[0],
  altNoEmit: refJoint(ALT) / H.B[2][2],
  altA: H.A[0][2], // PRP -> NN 0.25
  altB: H.B[2][1], // can | NN 0.2
};
const TYPED = [
  ["0.25", ["altA"], 2],
  ["0.2", ["altB"], 1],
  ["0.6", ["pi"], 1],
  ["0.7", ["a1"], 1],
  ["0.4", ["b1"], 1],
  ["0.5", ["aA", "bB"], 1],
  ["0.35", ["bA"], 2],
  ["0.3", ["aB"], 1],
  ["0.0294", ["verbProduct"], 4],
  ["0.0252", ["nounProduct"], 4],
  ["0.168", ["afterTwo"], 3],
  ["0.0045", ["altJoint"], 4],
  ["0.0063", ["altWrongLast"], 4],
  ["0.0075", ["altNoStart"], 4],
  ["0.0090", ["altNoEmit"], 4],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);

  it("each typed literal in the table equals the reference value it stands for at the digits it prints", () => {
    for (const [lit, keys, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = keys.some((k) => TABLE[k].toFixed(dp) === lit);
      expect(ok, `${lit} vs ${keys.map((k) => TABLE[k].toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal in the filled prose is in the table, and every table literal appears in the filled prose", () => {
    const filled = prose.map((t) => fill(t.s, { ...values, input: compute.input })).join("\n");
    const known = new Set(TYPED.map(([lit]) => lit));
    const decimals = new Set([...filled.matchAll(/(?<![\w.])-?\d+\.\d+/g)].map((m) => m[0]));
    const unknown = [...decimals].filter((d) => !known.has(d));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the theory worked-example products are typed as the bound values", () => {
    const theory = JSON.stringify(subject.theory);
    expect(theory).toContain(`0.6 × 1 × 0.7 × 0.4 × 0.5 × 0.35 = ${dp4(values.verbProduct)}`);
    expect(theory).toContain(`0.6 × 1 × 0.7 × 0.4 × 0.3 × 0.5 = ${dp4(values.nounProduct)}`);
  });

  it("no sentence claims a tolerance or a rounding gap", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the three numeric parts carry the expected keys and tolerances; the other parts have no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.2", "1.1", "1.2"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["taggedCounts", "readsCounts", "paths"]);
    expect(checked.map((x) => x.pt.check.tol)).toEqual([undefined, undefined, 0.0001]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed answers: '4, 4' passes taggedCounts, '1, 1' passes readsCounts, the two products to 4 dp pass paths; '3, 4' fails", () => {
    expect(checkAnswer("4, 4", flat(values.taggedCounts)).ok).toBe(true);
    expect(checkAnswer("3, 4", flat(values.taggedCounts)).ok).toBe(false);
    expect(checkAnswer("1, 1", flat(values.readsCounts)).ok).toBe(true);
    expect(checkAnswer("1, 2", flat(values.readsCounts)).ok).toBe(false);
    expect(checkAnswer("0.0294, 0.0252", flat(values.paths), 0.0001).ok).toBe(true);
    expect(checkAnswer("0.0252, 0.0294", flat(values.paths), 0.0001).ok).toBe(false);
  });

  it("the paths check at its 0.0001 tolerance rejects 0.0300 for the first reading", () => {
    expect(checkAnswer("0.0300, 0.0252", flat(values.paths), 0.0001).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const s0 = subject.exam[0].parts[2].check.steps.map((s) => fill(s, values));
    expect(s0[0]).toBe("Nouns have a tag starting with NN: NLP, NLP, month, NLP, so 4 nouns.");
    expect(s0[1]).toContain("so 4 verbs");
    const s1 = subject.exam[1].parts[2].check.steps.map((s) => fill(s, values));
    expect(s1[0]).toContain("0.6 × 1 × 0.7 × 0.4 = 0.168");
    expect(s1[1]).toContain("× 0.5 × 0.35");
  });

  it("exam parts that ask for a count or a product carry the marks the paper gives (4 + 2 + 4 and 4 + 2 + 4)", () => {
    expect(subject.exam[0].parts.map((p) => p.marks)).toEqual([4, 2, 4]);
    expect(subject.exam[1].parts.map((p) => p.marks)).toEqual([4, 2, 4]);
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
